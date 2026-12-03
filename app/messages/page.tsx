
"use client";

import { useState, useEffect, useRef, Suspense, useCallback } from "react";
import { supabase } from "../supabase";
import { useRouter, useSearchParams } from "next/navigation";
import { Send, Search, ArrowLeft, CheckCheck, MessageCircle } from "lucide-react";
import Link from "next/link";
import { toast, Toaster } from "sonner";

function MessagesContent() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [latestMessages, setLatestMessages] = useState<{ [key: string]: any }>({});
  const [isTyping, setIsTyping] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);

  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const targetUsername = searchParams.get("user");

  // Get unread message count
  const fetchUnreadMessageCount = useCallback(async () => {
    if (!currentUser) return;

    const { count, error } = await supabase
      .from("messages")
      .select("*", { count: "exact", head: true })
      .eq("receiver_id", currentUser.id)
      .eq("is_read", false);

    if (error) {
      console.error("Unread count error:", error);
      return;
    }

    setUnreadMessageCount(count || 0);
  }, [currentUser]);

  // Initialize account
  useEffect(() => {
    const init = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/login");
        return;
      }

      setCurrentUser(session.user);

      const { data } = await supabase
        .from("profiles")
        .select("*")
        .neq("id", session.user.id);

      if (data) {
        setProfiles(data);

        if (targetUsername) {
          const foundUser = data.find(
            (p) => p.username === targetUsername
          );

          if (foundUser) setSelectedUser(foundUser);
        }
      }

      const { data: allMsgs } = await supabase
        .from("messages")
        .select("*")
        .or(
          `sender_id.eq.${session.user.id},receiver_id.eq.${session.user.id}`
        )
        .order("created_at", { ascending: false });

      if (allMsgs) {
        const latestMap: any = {};

        allMsgs.forEach((msg) => {
          const otherId =
            msg.sender_id === session.user.id
              ? msg.receiver_id
              : msg.sender_id;

          if (!latestMap[otherId]) {
            latestMap[otherId] = msg;
          }
        });

        setLatestMessages(latestMap);
      }
    };

    init();
  }, [router, targetUsername]);

  // Load unread count
  useEffect(() => {
    if (currentUser) {
      fetchUnreadMessageCount();
    }
  }, [currentUser, fetchUnreadMessageCount]);

  // Delete messages older than 7 days
  useEffect(() => {
    if (!currentUser) return;

    const cleanupOldMessages = async () => {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const { error } = await supabase
        .from("messages")
        .delete()
        .or(
          `sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`
        )
        .lt("created_at", sevenDaysAgo.toISOString());

      if (error) {
        console.error("Message cleanup error:", error);
      }
    };

    cleanupOldMessages();
  }, [currentUser]);

  // Scroll chat to bottom
  const scrollToBottom = (smooth = true) => {
    if (chatContainerRef.current) {
      const { scrollHeight, clientHeight } =
        chatContainerRef.current;

      chatContainerRef.current.scrollTo({
        top: scrollHeight - clientHeight,
        behavior: smooth ? "smooth" : "auto",
      });
    }
  };

  // Mark messages as read
  const markMessagesRead = async (otherUserId: string) => {
    if (!currentUser) return;

    const { error } = await supabase
      .from("messages")
      .update({ is_read: true })
      .eq("sender_id", otherUserId)
      .eq("receiver_id", currentUser.id)
      .eq("is_read", false);

    if (error) {
      console.error("Mark messages read error:", error);
      return;
    }

    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", currentUser.id)
      .eq("actor_id", otherUserId)
      .eq("type", "message");

    await fetchUnreadMessageCount();
  };

  // Fetch conversation
  const fetchMessages = async (otherUserId: string) => {
    if (!currentUser) return;

    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .or(
        `and(sender_id.eq.${currentUser.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${currentUser.id})`
      )
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Fetch messages error:", error);
      toast.error("Could not load messages.");
      return;
    }

    if (data) {
      setMessages(data);

      setTimeout(() => {
        scrollToBottom(false);
      }, 100);
    }
  };

  // Load conversation and mark incoming messages read
  useEffect(() => {
    if (!selectedUser || !currentUser) return;

    const loadConversation = async () => {
      await fetchMessages(selectedUser.id);
      await markMessagesRead(selectedUser.id);
    };

    loadConversation();
  }, [selectedUser, currentUser]);

  // Real-time incoming and outgoing messages
  useEffect(() => {
    if (!currentUser) return;

    const inboxChannel = supabase
      .channel(`inbox-live-${currentUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        async (payload) => {
          const newMsg = payload.new as any;

          if (
            newMsg.sender_id !== currentUser.id &&
            newMsg.receiver_id !== currentUser.id
          ) {
            return;
          }

          const otherId =
            newMsg.sender_id === currentUser.id
              ? newMsg.receiver_id
              : newMsg.sender_id;

          setLatestMessages((prev) => ({
            ...prev,
            [otherId]: newMsg,
          }));

          // Incoming message
          if (newMsg.receiver_id === currentUser.id) {
            const conversationIsOpen =
              selectedUser?.id === newMsg.sender_id;

            if (conversationIsOpen) {
              setMessages((prev) => {
                if (prev.some((m) => m.id === newMsg.id)) {
                  return prev;
                }

                return [...prev, newMsg];
              });

              scrollToBottom();

              // Automatically mark messages read in the open chat
              await markMessagesRead(newMsg.sender_id);
            } else {
              // Show popup when another user sends a message
              toast.message("New message", {
                description: "You received a new message.",
                action: {
                  label: "Open chat",
                  onClick: () => {
                    router.push(
                      `/messages?user=${encodeURIComponent(
                        profiles.find((p) => p.id === newMsg.sender_id)
                          ?.username || ""
                      )}`
                    );
                  },
                },
              });

              await fetchUnreadMessageCount();
            }
          }

          // Add own sent messages to an open conversation
          if (
            newMsg.sender_id === currentUser.id &&
            selectedUser?.id === newMsg.receiver_id
          ) {
            setMessages((prev) => {
              if (prev.some((m) => m.id === newMsg.id)) {
                return prev;
              }

              return [...prev, newMsg];
            });

            scrollToBottom();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(inboxChannel);
    };
  }, [
    currentUser,
    selectedUser,
    profiles,
    router,
    fetchUnreadMessageCount,
  ]);

  // Real-time read receipts
  useEffect(() => {
    if (!selectedUser || !currentUser) return;

    const readChannel = supabase
      .channel(`read-receipts-${currentUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const updatedMsg = payload.new as any;

          setMessages((prev) =>
            prev.map((m) =>
              m.id === updatedMsg.id
                ? { ...m, is_read: updatedMsg.is_read }
                : m
            )
          );

          if (
            updatedMsg.receiver_id === currentUser.id ||
            updatedMsg.sender_id === currentUser.id
          ) {
            fetchUnreadMessageCount();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(readChannel);
    };
  }, [selectedUser, currentUser, fetchUnreadMessageCount]);

  // Typing indicator and online presence
  useEffect(() => {
    if (!currentUser || !selectedUser) return;

    const chatRoom = supabase.channel(
      `chat_room_${selectedUser.id}`,
      {
        config: {
          presence: {
            key: currentUser.id,
          },
        },
      }
    );

    chatRoom
      .on("broadcast", { event: "typing" }, (payload) => {
        if (payload.payload.userId === selectedUser.id) {
          setIsTyping(true);
        }
      })
      .on("broadcast", { event: "stop_typing" }, (payload) => {
        if (payload.payload.userId === selectedUser.id) {
          setIsTyping(false);
        }
      })
      .on("presence", { event: "sync" }, () => {
        const state = chatRoom.presenceState();
        setIsOnline(
          Object.keys(state).includes(selectedUser.id)
        );
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await chatRoom.track({
            online_at: new Date().toISOString(),
          });
        }
      });

    return () => {
      supabase.removeChannel(chatRoom);
      setIsTyping(false);
      setIsOnline(false);
    };
  }, [currentUser, selectedUser]);

  // Typing handler
  const handleTyping = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setNewMessage(e.target.value);

    if (!selectedUser || !currentUser) return;

    const chatRoom = supabase.channel(
      `chat_room_${selectedUser.id}`
    );

    chatRoom.send({
      type: "broadcast",
      event: "typing",
      payload: { userId: currentUser.id },
    });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      chatRoom.send({
        type: "broadcast",
        event: "stop_typing",
        payload: { userId: currentUser.id },
      });
    }, 2000);
  };

  // Send message
  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newMessage.trim() || !selectedUser || !currentUser) {
      return;
    }

    const content = newMessage.trim();
    setNewMessage("");

    const { error } = await supabase.from("messages").insert([
      {
        sender_id: currentUser.id,
        receiver_id: selectedUser.id,
        content,
      },
    ]);

    if (error) {
      console.error("Supabase Insert Error:", error);
      toast.error(`Failed to send: ${error.message}`);
      setNewMessage(content);
    }
  };

  // Sort conversations
  const sortedProfiles = [...profiles]
    .sort((a, b) => {
      const timeA = latestMessages[a.id]?.created_at || 0;
      const timeB = latestMessages[b.id]?.created_at || 0;

      return (
        new Date(timeB).getTime() -
        new Date(timeA).getTime()
      );
    })
    .filter((p) =>
      p.username?.toLowerCase().includes(searchQuery.toLowerCase())
    );

  return (
    <div className="flex justify-center mx-auto h-screen max-h-screen max-w-[1265px] w-full bg-black overflow-hidden">
      <Toaster position="bottom-left" richColors />

      {/* Conversation Sidebar */}
      <div
        className={`w-full md:w-[380px] border-r border-gray-800 flex-shrink-0 flex flex-col h-full ${
          selectedUser ? "hidden md:flex" : "flex"
        }`}
      >
        <header className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex items-center gap-4 flex-shrink-0">
          <Link
            href="/"
            className="hover:bg-gray-800 p-2 rounded-full transition"
          >
            <ArrowLeft size={20} className="text-white" />
          </Link>

          <div className="flex items-center gap-2">
            <MessageCircle size={23} className="text-white" />
            <h2 className="text-xl font-bold text-white">
              Chat
            </h2>

            {unreadMessageCount > 0 && (
              <span className="bg-blue-500 text-white text-xs font-bold rounded-full min-w-5 h-5 flex items-center justify-center px-1">
                {unreadMessageCount > 99
                  ? "99+"
                  : unreadMessageCount}
              </span>
            )}
          </div>
        </header>

        <div className="p-3 border-b border-gray-800 flex-shrink-0">
          <div className="relative">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              size={18}
            />

            <input
              type="text"
              placeholder="Search Direct Messages"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-900 rounded-full py-2 pl-10 pr-4 text-sm text-white outline-none focus:ring-1 focus:ring-green-500"
            />
          </div>
        </div>

        <div className="overflow-y-auto flex-1">
          {sortedProfiles.map((profile) => (
            <div
              key={profile.id}
              onClick={() => setSelectedUser(profile)}
              className={`p-4 border-b border-gray-800 flex items-center gap-3 cursor-pointer transition ${
                selectedUser?.id === profile.id
                  ? "bg-gray-900"
                  : "hover:bg-gray-900/50"
              }`}
            >
              <img
                src={profile.avatar_url || "/logo.png"}
                alt="User"
                className="w-10 h-10 rounded-full object-cover bg-gray-700 flex-shrink-0"
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-white leading-tight truncate">
                    {profile.full_name}
                  </p>

                  {latestMessages[profile.id] && (
                    <span className="text-xs text-gray-500">
                      {new Date(
                        latestMessages[profile.id].created_at
                      ).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>

                <p className="text-gray-500 text-sm truncate">
                  @{profile.username}
                </p>

                {latestMessages[profile.id] && (
                  <p
                    className={`text-sm truncate mt-1 ${
                      !latestMessages[profile.id].is_read &&
                      latestMessages[profile.id].receiver_id ===
                        currentUser?.id
                        ? "text-white font-bold"
                        : "text-gray-500"
                    }`}
                  >
                    {latestMessages[profile.id].content}
                  </p>
                )}
              </div>

              {latestMessages[profile.id] &&
                latestMessages[profile.id].receiver_id ===
                  currentUser?.id &&
                !latestMessages[profile.id].is_read && (
                  <span className="w-2.5 h-2.5 bg-blue-500 rounded-full flex-shrink-0" />
                )}
            </div>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div
        className={`flex-1 flex flex-col h-full ${
          !selectedUser ? "hidden md:flex" : "flex"
        }`}
      >
        {selectedUser ? (
          <>
            <header className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex items-center gap-4 flex-shrink-0">
              <button
                onClick={() => setSelectedUser(null)}
                className="md:hidden text-white"
              >
                <ArrowLeft size={20} />
              </button>

              <div className="relative">
                <img
                  src={selectedUser.avatar_url || "/logo.png"}
                  alt="User"
                  className="w-8 h-8 rounded-full object-cover bg-gray-700"
                />

                {isOnline && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-black rounded-full" />
                )}
              </div>

              <div>
                <h2 className="text-lg font-bold text-white leading-tight">
                  {selectedUser.full_name}
                </h2>

                <p className="text-gray-500 text-xs">
                  {isTyping ? (
                    <span className="text-green-500">
                      typing...
                    </span>
                  ) : isOnline ? (
                    "Online"
                  ) : (
                    `@${selectedUser.username}`
                  )}
                </p>
              </div>
            </header>

            <div
              ref={chatContainerRef}
              className="flex-1 overflow-y-auto p-4 space-y-4"
            >
              {messages.map((msg, index) => {
                const isMe = msg.sender_id === currentUser.id;

                return (
                  <div
                    key={msg.id || index}
                    className={`flex flex-col ${
                      isMe ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[70%] p-3 rounded-2xl ${
                        isMe
                          ? "bg-green-500 text-black rounded-br-sm"
                          : "bg-gray-800 text-white rounded-bl-sm"
                      }`}
                    >
                      <p className="text-[15px]">{msg.content}</p>
                    </div>

                    {isMe && (
                      <span className="text-[10px] text-gray-500 mt-1 flex items-center gap-1">
                        {msg.is_read ? (
                          <>
                            <CheckCheck
                              size={14}
                              className="text-green-500"
                            />
                            Read
                          </>
                        ) : (
                          <>
                            <CheckCheck
                              size={14}
                              className="text-gray-500"
                            />
                            Delivered
                          </>
                        )}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={sendMessage}
              className="p-4 border-t border-gray-800 bg-black flex-shrink-0"
            >
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={handleTyping}
                  placeholder="Start a new message"
                  className="flex-1 bg-gray-900 border border-gray-700 rounded-full px-4 py-3 text-white outline-none focus:border-green-500 transition"
                />

                <button
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="bg-green-500 p-3 rounded-full text-black hover:bg-green-400 transition disabled:opacity-50"
                >
                  <Send size={20} />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-500 p-8 text-center">
            <div className="w-20 h-20 bg-gray-900 rounded-full flex items-center justify-center mb-4">
              <Send size={32} />
            </div>

            <h3 className="text-2xl font-bold text-white mb-2">
              Select a message
            </h3>

            <p className="max-w-xs">
              Choose from your existing conversations, start a new
              one, or just keep swimming.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-white bg-black min-h-screen">
          Loading messages...
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
