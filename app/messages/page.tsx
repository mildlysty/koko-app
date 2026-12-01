"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "../supabase";
import { useRouter } from "next/navigation";
import { Send, Search, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function MessagesPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    init();
  }, []);

  useEffect(() => {
    if (selectedUser) {
      fetchMessages(selectedUser.id);
      
      // Subscribe to real-time messages for this chat
      const channel = supabase.channel('messages')
        .on('postgres_changes', { 
          event: 'INSERT', schema: 'public', table: 'messages' 
        }, payload => {
          const newMsg = payload.new;
          // If it belongs to this conversation, add it
          if (
            (newMsg.sender_id === currentUser.id && newMsg.receiver_id === selectedUser.id) ||
            (newMsg.sender_id === selectedUser.id && newMsg.receiver_id === currentUser.id)
          ) {
            setMessages(prev => [...prev, newMsg]);
            scrollToBottom();
          }
        })
        .subscribe();

      return () => { supabase.removeChannel(channel); };
    }
  }, [selectedUser]);

  const init = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return router.push("/login");
    setCurrentUser(session.user);

    // Get all users to chat with
    const { data } = await supabase.from("profiles").select("*").neq("id", session.user.id);
    if (data) setProfiles(data);
  };

  const fetchMessages = async (otherUserId: string) => {
    const { data } = await supabase
      .from("messages")
      .select("*")
      .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${currentUser.id})`)
      .order("created_at", { ascending: true });
    
    if (data) {
      setMessages(data);
      scrollToBottom();
    }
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
    setNewMessage(""); // clear instantly for UI snappiness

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
        <header className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex items-center gap-4">
          <Link href="/" className="hover:bg-gray-800 p-2 rounded-full transition"><ArrowLeft size={20} className="text-white" /></Link>
          <h2 className="text-xl font-bold text-white">Messages</h2>
        </header>

        <div className="p-3 border-b border-gray-800">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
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
          {filteredProfiles.map(profile => (
            <div 
              key={profile.id} 
              onClick={() => setSelectedUser(profile)}
              className={`p-4 border-b border-gray-800 flex items-center gap-3 cursor-pointer transition ${selectedUser?.id === profile.id ? 'bg-gray-900' : 'hover:bg-gray-900/50'}`}
            >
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
            {/* Chat Header */}
            <header className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex items-center gap-4">
              <button onClick={() => setSelectedUser(null)} className="md:hidden text-white"><ArrowLeft size={20} /></button>
              <img src={selectedUser.avatar_url || "/logo.png"} alt="User" className="w-8 h-8 rounded-full object-cover bg-gray-700" />
              <div>
                <h2 className="text-lg font-bold text-white leading-tight">{selectedUser.full_name}</h2>
                <p className="text-gray-500 text-xs">@{selectedUser.username}</p>
              </div>
            </header>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg, index) => {
                const isMe = msg.sender_id === currentUser.id;
                return (
                  <div key={index} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] p-3 rounded-2xl ${isMe ? 'bg-green-500 text-black rounded-br-sm' : 'bg-gray-800 text-white rounded-bl-sm'}`}>
                      <p className="text-[15px]">{msg.content}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Chat Input */}
            <form onSubmit={sendMessage} className="p-4 border-t border-gray-800 bg-black">
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Start a new message" 
                  className="flex-1 bg-gray-900 border border-gray-700 rounded-full px-4 py-3 text-white outline-none focus:border-green-500 transition"
                />
                <button type="submit" disabled={!newMessage.trim()} className="bg-green-500 p-3 rounded-full text-black hover:bg-green-400 transition disabled:opacity-50">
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
            <h3 className="text-2xl font-bold text-white mb-2">Select a message</h3>
            <p className="max-w-xs">Choose from your existing conversations, start a new one, or just keep swimming.</p>
          </div>
        )}
      </div>

    </div>
  );
}