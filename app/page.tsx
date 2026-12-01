"use client";

import { useState, useEffect, useRef } from "react";
import { Home as HomeIcon, Search, Bell, Mail, User, Image as ImageIcon, Smile, ListTodo, LogOut, X, Heart, Repeat } from "lucide-react";
import { supabase } from "./supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Toaster, toast } from "sonner";

export default function HomePage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [newPost, setNewPost] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isPosting, setIsPosting] = useState(false);
  
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    checkUser();
    fetchPosts();

    // Real-time Live Feed
    const channel = supabase
      .channel('schema-db-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, () => fetchPosts())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'likes' }, () => fetchPosts())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const checkUser = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return router.push("/login");
    
    setUserId(session.user.id);
    const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
    if (data) setUserProfile(data);
  };

  const fetchPosts = async () => {
    const { data: postsData } = await supabase
      .from("posts")
      .select(`*, likes (user_id)`)
      .order("created_at", { ascending: false });
    
    if (postsData) setPosts(postsData);
    setLoading(false);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handlePost = async () => {
    if ((!newPost.trim() && !imageFile) || !userProfile || !userId) return;
    setIsPosting(true);

    let uploadedImageUrl = null;

    if (imageFile) {
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('media').upload(`posts/${fileName}`, imageFile);
      
      if (!uploadError) {
        const { data } = supabase.storage.from('media').getPublicUrl(`posts/${fileName}`);
        uploadedImageUrl = data.publicUrl;
      }
    }

    const { error } = await supabase.from("posts").insert([{ 
      content: newPost, 
      user_name: userProfile.username,
      user_id: userId, // Crucial for the RLS policy
      image_url: uploadedImageUrl,
      avatar_url: userProfile.avatar_url
    }]);

    if (!error) {
      setNewPost("");
      setImageFile(null);
      setImagePreview(null);
      toast.success("Post published!");
      fetchPosts();
    } else {
      toast.error("Error: " + error.message);
    }
    setIsPosting(false);
  };

  const handleLike = async (postId: number, isLikedByMe: boolean) => {
    if (!userId) return;

    setPosts((prevPosts) =>
      prevPosts.map((post) => {
        if (post.id === postId) {
          if (isLikedByMe) return { ...post, likes: post.likes.filter((l: any) => l.user_id !== userId) };
          return { ...post, likes: [...post.likes, { user_id: userId }] };
        }
        return post;
      })
    );

    if (isLikedByMe) {
      await supabase.from("likes").delete().match({ post_id: postId, user_id: userId });
    } else {
      await supabase.from("likes").insert([{ post_id: postId, user_id: userId }]);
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
    <>
      <Toaster position="top-center" richColors />
      
      {/* X-STYLE PERFECT CENTERED LAYOUT */}
      <div className="flex justify-center mx-auto min-h-screen max-w-[1265px] w-full">
        
        {/* LEFT SIDEBAR (Fixed Width) */}
        <aside className="hidden md:flex flex-col w-[68px] lg:w-[275px] p-2 lg:p-4 sticky top-0 h-screen justify-between border-r border-gray-800 flex-shrink-0">
          <div>
            <div className="flex items-center gap-3 mb-6 px-2 cursor-pointer justify-center lg:justify-start">
              <img src="/logo.png" alt="KOKO Logo" className="w-10 h-10 rounded-xl object-cover" />
              <h1 className="text-2xl font-black tracking-widest hidden lg:block">KOKO</h1>
            </div>
            <nav className="space-y-2 text-lg font-medium">
              <Link href="/" className="p-3 bg-gray-900 text-green-500 rounded-full lg:rounded-xl cursor-pointer flex items-center gap-4 w-fit lg:w-full transition">
                <HomeIcon size={26} /> <span className="hidden lg:block">Home</span>
              </Link>
              <div className="p-3 hover:bg-gray-900 rounded-full lg:rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 w-fit lg:w-full transition">
                <Search size={26} /> <span className="hidden lg:block">Explore</span>
              </div>
              {userProfile && (
                <Link href={`/profile/${userProfile.username}`} className="p-3 hover:bg-gray-900 rounded-full lg:rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 w-fit lg:w-full transition">
                  <User size={26} /> <span className="hidden lg:block">Profile</span>
                </Link>
              )}
            </nav>
            
            <button className="mt-4 w-full bg-green-500 text-black font-bold text-lg py-3 rounded-full hover:bg-green-400 transition hidden lg:block shadow-[0_0_15px_rgba(34,197,94,0.3)]">
              Post
            </button>
          </div>
          
          <div className="flex items-center justify-between p-3 hover:bg-gray-900 rounded-full cursor-pointer transition mb-4">
            <div className="flex items-center gap-3">
              <img src={userProfile?.avatar_url || "/logo.png"} alt="User" className="w-10 h-10 rounded-full object-cover bg-gray-700" />
              <div className="hidden lg:block">
                <p className="font-bold text-sm">{userProfile?.full_name || "Loading..."}</p>
                <p className="text-gray-500 text-sm">@{userProfile?.username || "user"}</p>
              </div>
            </div>
            <button onClick={handleLogout} className="text-gray-500 hover:text-red-500 transition p-2 hidden lg:block">
              <LogOut size={20} />
            </button>
          </div>
        </aside>

        {/* MAIN FEED (Perfectly Centered Max-Width) */}
        <main className="flex-1 max-w-[600px] border-r border-gray-800 pb-20 md:pb-0 min-h-screen">
          
          <header className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex justify-between items-center">
            <h2 className="text-xl font-bold">Home</h2>
            <img src="/logo.png" alt="KOKO" className="md:hidden w-8 h-8 rounded-lg object-cover" />
          </header>

          {/* Post Composer */}
          <div className="p-4 border-b border-gray-800 flex gap-3">
            <img src={userProfile?.avatar_url || "/logo.png"} alt="User" className="w-10 h-10 rounded-full object-cover bg-gray-700 flex-shrink-0" />
            <div className="w-full flex flex-col">
              <textarea 
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                placeholder="What's happening?!" 
                className="bg-transparent w-full outline-none text-xl placeholder-gray-600 py-2 resize-none text-white"
                rows={2}
                maxLength={280}
              />

              {imagePreview && (
                <div className="relative mt-2 rounded-2xl overflow-hidden border border-gray-800">
                  <img src={imagePreview} alt="Preview" className="w-full max-h-80 object-cover" />
                  <button onClick={() => { setImageFile(null); setImagePreview(null); }} className="absolute top-2 right-2 bg-black/70 p-1.5 rounded-full text-white hover:bg-black transition">
                    <X size={16} />
                  </button>
                </div>
              )}

              <div className="flex justify-between items-center mt-2 border-t border-gray-800 pt-3">
                <div className="flex gap-2 text-green-500">
                  <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageChange} />
                  <button onClick={() => fileInputRef.current?.click()} className="hover:bg-green-500/10 p-2 rounded-full transition"><ImageIcon size={20} /></button>
                  <button className="hover:bg-green-500/10 p-2 rounded-full transition"><Smile size={20} /></button>
                </div>
                
                <div className="flex items-center gap-4">
                  <span className={`text-sm ${newPost.length > 260 ? "text-red-500" : "text-gray-500"}`}>
                    {newPost.length} / 280
                  </span>
                  <button 
                    onClick={handlePost}
                    disabled={(!newPost.trim() && !imageFile) || newPost.length > 280 || isPosting}
                    className="bg-green-500 text-black font-bold px-5 py-1.5 rounded-full hover:bg-green-400 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isPosting ? "Posting..." : "Post"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Live Feed Posts */}
          {loading ? (
            <div className="p-8 text-center text-gray-500">Loading posts...</div>
          ) : posts.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No posts yet. Be the first to post!</div>
          ) : (
            posts.map((post) => {
              const isLikedByMe = post.likes?.some((like: any) => like.user_id === userId);
              const likeCount = post.likes?.length || 0;

              return (
                <div key={post.id} className="p-4 border-b border-gray-800 flex gap-3 hover:bg-gray-900/30 transition cursor-pointer">
                  
                  <Link href={`/profile/${post.user_name}`} className="w-10 h-10 rounded-full bg-gray-700 flex-shrink-0 overflow-hidden hover:opacity-80 transition">
                    <img src={post.avatar_url || "/logo.png"} alt="User" className="w-full h-full object-cover" />
                  </Link>

                  <div className="w-full">
                    <div className="flex items-center gap-1">
                      <Link href={`/profile/${post.user_name}`} className="font-bold hover:underline text-white">{post.user_name}</Link>
                      <span className="text-gray-500 text-sm">@{post.user_name.toLowerCase()} · {formatTime(post.created_at)}</span>
                    </div>
                    
                    {post.content && <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-wrap text-white">{post.content}</p>}
                    
                    {post.image_url && (
                      <div className="mt-3 rounded-2xl overflow-hidden border border-gray-800">
                        <img src={post.image_url} alt="Post" className="w-full object-cover" />
                      </div>
                    )}
                    
                    {/* X-STYLE INTERACTION BAR */}
                    <div className="flex justify-between mt-1 text-gray-500 max-w-[425px]">
                      <button className="hover:text-blue-400 transition flex items-center gap-1 text-sm group">
                        <div className="p-2 rounded-full group-hover:bg-blue-500/10 transition"><Mail size={18}/></div>
                        <span>0</span>
                      </button>
                      
                      <button className="hover:text-green-400 transition flex items-center gap-1 text-sm group">
                        <div className="p-2 rounded-full group-hover:bg-green-500/10 transition"><Repeat size={18}/></div>
                        <span>0</span>
                      </button>

                      <button 
                        onClick={() => handleLike(post.id, isLikedByMe)}
                        className={`transition flex items-center gap-1 text-sm group ${isLikedByMe ? "text-pink-500" : "hover:text-pink-500"}`}
                      >
                        <div className="p-2 rounded-full group-hover:bg-pink-500/10 transition">
                          <Heart size={18} fill={isLikedByMe ? "currentColor" : "none"} />
                        </div>
                        <span>{likeCount > 0 ? likeCount : ""}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </main>

        {/* RIGHT SIDEBAR (Trends & Search) */}
        <aside className="hidden lg:flex flex-col w-[350px] p-4 sticky top-0 h-screen flex-shrink-0">
          <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-4 sticky top-4">
            <h3 className="font-bold text-xl mb-4 text-white">Trends for you</h3>
            <div className="space-y-4 cursor-pointer">
              <div className="hover:bg-gray-800/50 p-2 -m-2 rounded-lg transition">
                <p className="text-gray-500 text-xs">Trending in Tech</p>
                <p className="font-bold mt-0.5 text-white">#KOKO</p>
                <p className="text-gray-500 text-xs mt-0.5">15.4K posts</p>
              </div>
              <div className="hover:bg-gray-800/50 p-2 -m-2 rounded-lg transition">
                <p className="text-gray-500 text-xs">Free Speech</p>
                <p className="font-bold mt-0.5 text-white">#AllFree</p>
                <p className="text-gray-500 text-xs mt-0.5">50.2K posts</p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* MOBILE BOTTOM NAVIGATION (Hidden on Desktop) */}
      <nav className="md:hidden fixed bottom-0 w-full bg-black/90 backdrop-blur-xl border-t border-gray-800 flex justify-around p-4 pb-safe z-50 text-gray-400">
        <Link href="/"><HomeIcon size={26} className="text-green-500" /></Link>
        {userProfile && (
          <Link href={`/profile/${userProfile.username}`}>
            <User size={26} className="hover:text-white transition" />
          </Link>
        )}
      </nav>
    </>
  );
}