"use client";

import { useState, useEffect, Suspense } from "react";
import { supabase } from "../../supabase";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Heart, Repeat, Share, BarChart2, Mail, Send, X, Copy } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import EmojiButton from "../../components/EmojiPicker";

// --- ADDED THIS IMPORT FOR THE PREVIEW ---
import { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";

// --- ADDED THIS FUNCTION FOR X-STYLE PREVIEWS ---
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServer = createClient(supabaseUrl, supabaseAnonKey);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const resolvedParams = await params;
  const postId = Number(resolvedParams.id);
  
  const { data: post } = await supabaseServer.from("posts").select("content, user_name, image_url").eq("id", postId).single();

  if (!post) return { title: "Post not found on KOKO" };

  const title = `${post.user_name} on KOKO`;
  const description = post.content || "Check out this post on KOKO!";
  const imageUrl = post.image_url || "https://koko-app-alpha.vercel.app/logo.png";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: imageUrl, width: 1200, height: 630, alt: "KOKO Post" }],
      siteName: "KOKO",
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}
// ------------------------------------------------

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
  
  const [showShareModal, setShowShareModal] = useState(false);

  useEffect(() => {
    init();
    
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

  const postUrl = typeof window !== 'undefined' ? window.location.href : '';

  const copyLink = () => {
    navigator.clipboard.writeText(postUrl);
    toast.success("Copied to clipboard!");
    setShowShareModal(false);
  };

  const shareToX = () => {
    window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(postUrl)}&text=${encodeURIComponent("Check out this post on KOKO!")}`, '_blank');
  };

  const shareToFacebook = () => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(postUrl)}`, '_blank');
  };

  const shareToWhatsApp = () => {
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent("Check out this post on KOKO! " + postUrl)}`, '_blank');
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
            
            <button onClick={() => setShowShareModal(true)} className="hover:text-blue-400 transition cursor-pointer">
              <Share size={20}/>
            </button>

          </div>
        </div>
      </div>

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

      {showShareModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4" onClick={() => setShowShareModal(false)}>
          <div className="bg-black border border-gray-800 rounded-2xl w-full max-w-sm shadow-2xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">Share Post</h2>
              <button onClick={() => setShowShareModal(false)} className="text-gray-400 hover:text-white bg-gray-800 p-1.5 rounded-full transition"><X size={18}/></button>
            </div>
            
            <div className="space-y-3">
              <button onClick={copyLink} className="w-full flex items-center gap-4 bg-gray-900 hover:bg-gray-800 p-4 rounded-xl transition border border-gray-800 hover:border-gray-700">
                <div className="bg-gray-700 p-2 rounded-full"><Copy size={20} className="text-white"/></div>
                <span className="font-bold text-white">Copy Link</span>
              </button>

              <button onClick={shareToX} className="w-full flex items-center gap-4 bg-gray-900 hover:bg-gray-800 p-4 rounded-xl transition border border-gray-800 hover:border-gray-700">
                <div className="bg-black p-2 rounded-full border border-gray-700"><span className="text-white font-bold text-lg leading-none">𝕏</span></div>
                <span className="font-bold text-white">Share to X</span>
              </button>

              <button onClick={shareToFacebook} className="w-full flex items-center gap-4 bg-gray-900 hover:bg-gray-800 p-4 rounded-xl transition border border-gray-800 hover:border-gray-700">
                <div className="bg-blue-600 p-2 rounded-full"><span className="text-white font-bold text-lg leading-none">f</span></div>
                <span className="font-bold text-white">Share to Facebook</span>
              </button>

              <button onClick={shareToWhatsApp} className="w-full flex items-center gap-4 bg-gray-900 hover:bg-gray-800 p-4 rounded-xl transition border border-gray-800 hover:border-gray-700">
                <div className="bg-green-500 p-2 rounded-full"><span className="text-white font-bold text-lg leading-none">w</span></div>
                <span className="font-bold text-white">Share to WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PostDetailsPage() {
  return <Suspense fallback={<div className="p-8 text-center text-white bg-black min-h-screen">Loading...</div>}><PostDetailsContent /></Suspense>;
}