"use client";

import { useState, useEffect, Suspense } from "react";
import { supabase } from "../../supabase";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Heart, Repeat, Share, BarChart2, Mail, Send, CheckCheck } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import EmojiButton from "../../components/EmojiPicker"; // Import the emoji picker

function PostDetailsContent() {
  const params = useParams();
  const postId = params.id as string;
  const router = useRouter();

  const [post, setPost] = useState<any>(null);
  const [replies, setReplies] = useState<any[]>([]);
  const [newReply, setNewReply] = useState("");
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isReplying, setIsReplying] = useState(false);

  useEffect(() => {
    init();
    
    // Subscribe to new replies in real-time
    const channel = supabase.channel(`post-replies-${postId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'replies', filter: `post_id=eq.${postId}` }, () => {
        fetchReplies();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [postId]);

  const init = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) setCurrentUser(session.user);
    fetchPost();
    fetchReplies();
  };

  const fetchPost = async () => {
    const { data } = await supabase.from("posts").select(`*, likes (user_id), reposts (user_id)`).eq("id", postId).single();
    if (data) setPost(data);
    setLoading(false);
  };

  const fetchReplies = async () => {
    const { data } = await supabase.from("replies").select("*").eq("post_id", postId).order("created_at", { ascending: true });
    if (data) setReplies(data);
  };

  const handleReply = async () => {
    if (!newReply.trim() || !currentUser) return;
    setIsReplying(true);

    const { data: profile } = await supabase.from("profiles").select("username, avatar_url").eq("id", currentUser.id).single();

    await supabase.from("replies").insert([{ 
      post_id: Number(postId), 
      user_id: currentUser.id, 
      content: newReply, 
      user_name: profile?.username || "user", 
      avatar_url: profile?.avatar_url || "" 
    }]);

    setNewReply("");
    setIsReplying(false);
    toast.success("Reply posted!");
  };

  if (loading) return <div className="p-8 text-center text-white min-h-screen bg-black">Loading post...</div>;
  if (!post) return <div className="p-8 text-center text-white min-h-screen bg-black">Post not found.</div>;

  const isLikedByMe = post.likes?.some((like: any) => like.user_id === currentUser?.id);
  const isRepostedByMe = post.reposts?.some((r: any) => r.user_id === currentUser?.id);

  return (
    <div className="w-full max-w-[600px] mx-auto border-r border-l border-gray-800 min-h-screen bg-black pb-20">
      <div className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex items-center gap-4">
        <button onClick={() => router.back()} className="hover:bg-gray-900 p-2 rounded-full transition text-white">
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-xl font-bold text-white">Post</h2>
      </div>

      {/* MAIN POST */}
      <div className="p-4 border-b border-gray-800 flex gap-3">
        <img src={post.avatar_url || "/logo.png"} alt="User" className="w-12 h-12 rounded-full object-cover bg-gray-700" />
        <div className="w-full">
          <div className="flex items-center gap-2">
            <span className="font-bold text-white text-lg">{post.user_name}</span>
            <span className="text-gray-500">@{post.user_name.toLowerCase()}</span>
          </div>
          <p className="mt-2 text-xl leading-relaxed text-white whitespace-pre-wrap">{post.content}</p>
          {post.image_url && (
            <div className="mt-4 rounded-2xl border border-gray-800 overflow-hidden">
              <img src={post.image_url} alt="Post" className="w-full object-contain max-h-[500px] bg-black" />
            </div>
          )}
          <div className="mt-4 text-gray-500 text-sm border-b border-gray-800 pb-4 flex gap-4">
             <span>{new Date(post.created_at).toLocaleTimeString()} · {new Date(post.created_at).toLocaleDateString()}</span>
             <span className="text-white font-bold">{post.views || 0} Views</span>
          </div>
          <div className="flex justify-between mt-4 text-gray-400 max-w-[425px]">
            <div className="flex items-center gap-1"><Mail size={20}/> <span>{replies.length}</span></div>
            <div className={`flex items-center gap-1 ${isRepostedByMe ? "text-green-500" : ""}`}><Repeat size={20}/> <span>{post.reposts?.length || 0}</span></div>
            <div className={`flex items-center gap-1 ${isLikedByMe ? "text-pink-500" : ""}`}><Heart size={20} fill={isLikedByMe ? "currentColor" : "none"}/> <span>{post.likes?.length || 0}</span></div>
            <BarChart2 size={20}/>
            <Share size={20}/>
          </div>
        </div>
      </div>

      {/* REPLY BOX */}
      <div className="p-4 border-b border-gray-800 flex gap-3">
        <img src={currentUser?.user_metadata?.avatar_url || "/logo.png"} alt="User" className="w-10 h-10 rounded-full object-cover bg-gray-700" />
        <div className="w-full">
          <textarea 
            value={newReply} 
            onChange={(e) => setNewReply(e.target.value)} 
            placeholder="Post your reply" 
            className="w-full bg-transparent outline-none text-lg text-white resize-none pt-2" 
            rows={2}
          />
          <div className="flex justify-between items-center mt-2 border-t border-gray-800 pt-3">
            <div className="flex gap-2 text-green-500">
              <EmojiButton onSelect={(emoji) => setNewReply(prev => prev + emoji)} />
            </div>
            <button onClick={handleReply} disabled={!newReply.trim() || isReplying} className="bg-green-500 text-black font-bold px-5 py-1.5 rounded-full hover:bg-green-400 transition disabled:opacity-50 flex items-center gap-2">
              {isReplying ? "Replying..." : "Reply"} <Send size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* REPLIES LIST */}
      <div>
        {replies.map(reply => (
          <div key={reply.id} className="p-4 border-b border-gray-800 flex gap-3 hover:bg-gray-900/30 transition">
            <img src={reply.avatar_url || "/logo.png"} alt="User" className="w-10 h-10 rounded-full object-cover bg-gray-700" />
            <div className="w-full">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white">{reply.user_name}</span>
                <span className="text-gray-500 text-sm">@{reply.user_name.toLowerCase()}</span>
              </div>
              <p className="mt-1 text-[15px] text-white">{reply.content}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PostDetailsPage() {
  return <Suspense fallback={<div className="p-8 text-center text-white bg-black min-h-screen">Loading...</div>}><PostDetailsContent /></Suspense>;
}