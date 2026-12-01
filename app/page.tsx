"use client";

import { useState, useEffect } from "react";
import { Home as HomeIcon, Search, Bell, Mail, User, Image as ImageIcon, Smile, ListTodo, LogOut } from "lucide-react";
import { supabase } from "./supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function HomePage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [newPost, setNewPost] = useState("");
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    checkUser();
    fetchPosts();
  }, []);

  const checkUser = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push("/login"); // Kick them to login if not authenticated
      return;
    }
    
    // Fetch their profile data
    const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
    if (data) setUserProfile(data);
  };

  const fetchPosts = async () => {
    const { data } = await supabase.from("posts").select("*").order("created_at", { ascending: false });
    if (data) setPosts(data);
    setLoading(false);
  };

  const handlePost = async () => {
    if (!newPost.trim() || !userProfile) return;

    const { error } = await supabase
      .from("posts")
      .insert([{ content: newPost, user_name: userProfile.username }]);

    if (!error) {
      setNewPost("");
      fetchPosts();
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    return `${Math.floor(diffInSeconds / 86400)}d`;
  };

  return (
    <div className="flex w-full selection:bg-green-500/30">
      
      {/* 1. DESKTOP SIDEBAR */}
      <aside className="hidden md:flex flex-col w-64 lg:w-72 p-4 border-r border-gray-800 sticky top-0 h-screen justify-between">
        <div>
          <div className="flex items-center gap-3 mb-8 px-2 cursor-pointer">
            <img src="/logo.png" alt="KOKO Logo" className="w-10 h-10 rounded-xl object-cover shadow-[0_0_15px_rgba(34,197,94,0.4)]" />
            <h1 className="text-2xl font-black tracking-widest">KOKO</h1>
          </div>

          <nav className="space-y-1 text-lg font-medium">
            <div className="p-3 bg-gray-800/50 text-green-500 rounded-xl cursor-pointer flex items-center gap-4">
              <HomeIcon size={24} /> <span>Home</span>
            </div>
            <div className="p-3 hover:bg-gray-800/50 rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 transition">
              <Search size={24} /> <span>Explore</span>
            </div>
            <div className="p-3 hover:bg-gray-800/50 rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 transition">
              <Bell size={24} /> <span>Notifications</span>
            </div>
            <div className="p-3 hover:bg-gray-800/50 rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 transition">
              <Mail size={24} /> <span>Messages</span>
            </div>
            
            {/* PROFILE LINK */}
            <Link href="/profile" className="p-3 hover:bg-gray-800/50 rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 transition">
              <User size={24} /> <span>Profile</span>
            </Link>
          </nav>
        </div>

        {/* Real User Profile Bottom */}
        <div className="flex items-center justify-between p-3 hover:bg-gray-800/50 rounded-full cursor-pointer transition">
          <div className="flex items-center gap-3">
            <img src={userProfile?.avatar_url || "/logo.png"} alt="User" className="w-10 h-10 rounded-full object-cover bg-gray-700" />
            <div>
              <p className="font-bold text-sm">{userProfile?.full_name || "Loading..."}</p>
              <p className="text-gray-500 text-sm">@{userProfile?.username || "user"}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="text-gray-500 hover:text-red-500 transition p-2">
            <LogOut size={20} />
          </button>
        </div>
      </aside>

      {/* 2. MAIN FEED */}
      <main className="flex-1 border-r border-gray-800 pb-20 md:pb-0 min-h-screen">
        <header className="sticky top-0 bg-[#0F172A]/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex justify-between items-center">
          <h2 className="text-xl font-bold">Home</h2>
          <img src="/logo.png" alt="KOKO" className="md:hidden w-8 h-8 rounded-lg object-cover" />
        </header>

        {/* Post Input Box */}
        <div className="p-4 border-b border-gray-800 flex gap-3">
          <img src={userProfile?.avatar_url || "/logo.png"} alt="User" className="w-10 h-10 rounded-full object-cover bg-gray-700 flex-shrink-0" />
          <div className="w-full flex flex-col">
            <textarea 
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
              placeholder="What's happening?!" 
              className="bg-transparent w-full outline-none text-xl placeholder-gray-600 py-2 resize-none"
              rows={2}
            />
            <div className="flex justify-between items-center mt-2 border-t border-gray-800 pt-3">
              <div className="flex gap-4 text-green-500">
                <button className="hover:bg-green-500/10 p-2 rounded-full transition"><ImageIcon size={20} /></button>
                <button className="hover:bg-green-500/10 p-2 rounded-full transition"><Smile size={20} /></button>
              </div>
              <button 
                onClick={handlePost}
                disabled={!newPost.trim()}
                className="bg-green-500 text-black font-bold px-5 py-1.5 rounded-full hover:bg-green-400 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Post
              </button>
            </div>
          </div>
        </div>

        {/* Real Feed Posts */}
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading posts...</div>
        ) : posts.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No posts yet. Be the first to post!</div>
        ) : (
          posts.map((post) => (
            <div key={post.id} className="p-4 border-b border-gray-800 flex gap-3 hover:bg-gray-900/30 transition cursor-pointer">
              <div className="w-10 h-10 rounded-full bg-gray-700 flex-shrink-0 overflow-hidden">
                <img src={post.user_name === userProfile?.username ? (userProfile?.avatar_url || "/logo.png") : "/logo.png"} alt="User" className="w-full h-full object-cover" />
              </div>
              <div className="w-full">
                <div className="flex items-center gap-2">
                  <span className="font-bold hover:underline">{post.user_name}</span>
                  <span className="text-gray-500 text-sm">@{post.user_name.toLowerCase()} · {formatTime(post.created_at)}</span>
                </div>
                <p className="mt-1 text-[15px] leading-relaxed">{post.content}</p>
                
                <div className="flex justify-between mt-3 text-gray-500 max-w-md">
                  <button className="hover:text-blue-400 transition flex items-center gap-1 text-sm"><Mail size={16}/> 0</button>
                  <button className="hover:text-green-400 transition flex items-center gap-1 text-sm"><ListTodo size={16}/> 0</button>
                  <button className="hover:text-pink-500 transition flex items-center gap-1 text-sm"><Smile size={16}/> 0</button>
                </div>
              </div>
            </div>
          ))
        )}
      </main>

      {/* 3. RIGHT SIDEBAR */}
      <aside className="hidden lg:block w-80 p-4">
        <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-4 sticky top-4">
          <h3 className="font-bold text-xl mb-4">Trends for you</h3>
          <div className="space-y-4 cursor-pointer">
            <div className="hover:bg-gray-800/50 p-2 -m-2 rounded-lg transition">
              <p className="text-gray-500 text-xs">Trending in Tech</p>
              <p className="font-bold mt-0.5">#KOKO</p>
              <p className="text-gray-500 text-xs mt-0.5">15.4K posts</p>
            </div>
          </div>
        </div>
      </aside>

      {/* 4. MOBILE BOTTOM NAVIGATION */}
      <nav className="md:hidden fixed bottom-0 w-full bg-[#0F172A]/90 backdrop-blur-xl border-t border-gray-800 flex justify-around p-4 pb-safe z-50 text-gray-400">
        <HomeIcon size={26} className="text-green-500" />
        <Search size={26} className="hover:text-white transition" />
        <Bell size={26} className="hover:text-white transition" />
        <Mail size={26} className="hover:text-white transition" />
        <Link href="/profile">
          <User size={26} className="hover:text-white transition" />
        </Link>
      </nav>
    </div>
  );
}