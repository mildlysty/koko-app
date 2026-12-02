"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { supabase } from "../supabase";
import { useRouter, useSearchParams } from "next/navigation";
import { Send, Search, ArrowLeft, CheckCheck, Mail } from "lucide-react";
import Link from "next/link";

function MessagesContent() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const targetUsername = searchParams.get('user');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    init();
  }, []);

  useEffect(() => {
    if (selectedUser && currentUser) {
      fetchMessages(selectedUser.id);
      markMessagesRead(selectedUser.id);
      
      // LIVE CHAT SUBSCRIPTION
      const channel = supabase.channel('live-chat')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages' },
          (payload) => {
            const newMsg = payload.new;
            if (
              (newMsg.sender_id === currentUser.id && newMsg.receiver_id === selectedUser.id) ||
              (newMsg.sender_id === selectedUser.id && newMsg.receiver_id === currentUser.id)
            ) {
              setMessages((prev) => {
                // Prevent duplicates
                if (prev.find(m => m.id === newMsg.id)) return prev;
                return [...prev, newMsg];
              });
              scrollToBottom();
              if (newMsg.receiver_id === currentUser.id) {
                markMessagesRead(selectedUser.id);
              }
            }
          }
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'messages' },
          (payload) => {
            const updatedMsg = payload.new;
            // Instantly update the "Read" checkmarks
            setMessages((prev) => 
              prev.map(m => m.id === updatedMsg.id ? { ...m, is_read: updatedMsg.is_read } : m)
            );
          }
        )
        .subscribe();

      return () => { supabase.removeChannel(channel); };
    }
  }, [selectedUser, currentUser]);

  const init = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return router.push("/login");
    setCurrentUser(session.user);

    const { data } = await supabase.from("profiles").select("*").neq("id", session.user.id);
    if (data) {
      setProfiles(data);
      if (targetUsername) {
        const foundUser = data.find(p => p.username === targetUsername);
        if (foundUser) setSelectedUser(foundUser);
      }
    }
  };

  const fetchMessages = async (otherUserId: string) => {
    const { data } = await supabase
      .from("messages").select("*")
      .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${currentUser.id})`)
      .order("created_at", { ascending: true });
    if (data) { setMessages(data); scrollToBottom(); }
  };

  const markMessagesRead = async (otherUserId: string) => {
    // Update specific messages to read
    const { error } = await supabase.from("messages")
      .update({ is_read: true })
      .eq("sender_id", otherUserId)
      .eq("receiver_id", currentUser.id)
      .eq("is_read", false);
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser) return;

    const content = newMessage;
    setNewMessage("");
    
    // Insert message
    await supabase.from("messages").insert([{ 
      sender_id: currentUser.id, 
      receiver_id: selectedUser.id, 
      content: content 
    }]);
  };

  const filteredProfiles = profiles.filter(p => p.username.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="flex justify-center mx-auto min-h-screen max-w-[1265px] w-full bg-black">
      {/* LEFT SIDEBAR: CHAT LIST */}
      <div className={`w-full md:w-[350px] border-r border-gray-800 flex-shrink-0 flex flex-col ${selectedUser ? 'hidden md:flex' : 'flex'}`}>
        <header className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:bg-gray-800 p-2 rounded-full transition"><ArrowLeft size={20} className="text-white" /></Link>
            <h2 className="text-xl font-bold text-white">Messages</h2>
          </div>
        </header>

        <div className="p-3 border-b border-gray-800">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input type="text" placeholder="Search Direct Messages" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-gray-900 rounded-full py-2 pl-10 pr-4 text-sm text-white outline-none focus:ring-1 focus:ring-green-500" />
          </div>
        </div>

        <div className="overflow-y-auto flex-1">
          {filteredProfiles.map(profile => (
            <div key={profile.id} onClick={() => setSelectedUser(profile)} className={`p-4 border-b border-gray-800 flex items-center gap-3 cursor-pointer transition ${selectedUser?.id === profile.id ? 'bg-gray-900' : 'hover:bg-gray-900/50'}`}>
              <img src={profile.avatar_url || "/logo.png"} alt="User" className="w-10 h-10 rounded-full object-cover bg-gray-700" />
              <div>
                <p className="font-bold text-white leading-tight">{profile.full_name}</p>
                <p className="text-gray-500 text-sm">@{profile.username}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* RIGHT SIDEBAR: CHAT WINDOW */}
      <div className={`flex-1 flex flex-col border-r border-gray-800 ${!selectedUser ? 'hidden md:flex' : 'flex'}`}>
        {selectedUser ? (
          <>
            <header className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex items-center gap-4">
              <button onClick={() => setSelectedUser(null)} className="md:hidden text-white"><ArrowLeft size={20} /></button>
              <img src={selectedUser.avatar_url || "/logo.png"} alt="User" className="w-8 h-8 rounded-full object-cover bg-gray-700" />
              <div>
                <h2 className="text-lg font-bold text-white leading-tight">{selectedUser.full_name}</h2>
                <p className="text-gray-500 text-xs">@{selectedUser.username}</p>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg, index) => {
                const isMe = msg.sender_id === currentUser.id;
                return (
                  <div key={msg.id || index} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className={`max-w-[70%] p-3 rounded-2xl ${isMe ? 'bg-green-500 text-black rounded-br-sm' : 'bg-gray-800 text-white rounded-bl-sm'}`}>
                      <p className="text-[15px]">{msg.content}</p>
                    </div>
                    {/* READ RECEIPTS */}
                    {isMe && (
                      <span className="text-[10px] text-gray-500 mt-1 flex items-center gap-1">
                        {msg.is_read ? <><CheckCheck size={14} className="text-green-500"/> Read</> : <><CheckCheck size={14} className="text-gray-500"/> Delivered</>}
                      </span>
                    )}
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={sendMessage} className="p-4 border-t border-gray-800 bg-black">
              <div className="flex gap-2">
                <input type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder="Start a new message" className="flex-1 bg-gray-900 border border-gray-700 rounded-full px-4 py-3 text-white outline-none focus:border-green-500 transition" />
                <button type="submit" disabled={!newMessage.trim()} className="bg-green-500 p-3 rounded-full text-black hover:bg-green-400 transition disabled:opacity-50"><Send size={20} /></button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-500 p-8 text-center">
            <div className="w-20 h-20 bg-gray-900 rounded-full flex items-center justify-center mb-4"><Send size={32} /></div>
            <h3 className="text-2xl font-bold text-white mb-2">Select a message</h3>
            <p className="max-w-xs">Choose from your existing conversations, start a new one, or just keep swimming.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-white bg-black min-h-screen">Loading messages...</div>}>
      <MessagesContent />
    </Suspense>
  );
}