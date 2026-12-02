
import { Mail } from "lucide-react";
"use client";

import { useState, useEffect } from "react";
import { supabase } from "../supabase";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bookmark, Heart, Repeat } from "lucide-react";
import Link from "next/link";

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchBookmarks();
  }, []);

  const fetchBookmarks = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return router.push("/login");

    const { data } = await supabase
      .from("bookmarks")
      .select(`post_id, posts (*, likes(user_id), reposts(user_id))`)
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false });

    if (data) {
      // Flatten the data
      setBookmarks(data.map(d => d.posts));
    }
    setLoading(false);
  };

  const formatTime = (dateString: string) => {
    const diffInSeconds = Math.floor((new Date().getTime() - new Date(dateString).getTime()) / 1000);
    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    return `${Math.floor(diffInSeconds / 86400)}d`;
  };

  return (
    <div className="w-full max-w-[600px] mx-auto border-r border-l border-gray-800 min-h-screen pb-20 bg-black">
      <div className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex items-center gap-4">
        <Link href="/" className="hover:bg-gray-900 p-2 rounded-full transition"><ArrowLeft size={20} className="text-white" /></Link>
        <div>
          <h2 className="text-xl font-bold text-white">Bookmarks</h2>
          <p className="text-gray-500 text-sm">@{bookmarks[0]?.user_name || "you"}</p>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-gray-500">Loading bookmarks...</div>
      ) : bookmarks.length === 0 ? (
        <div className="p-8 text-center text-gray-500 flex flex-col items-center">
          <Bookmark size={48} className="mb-4 opacity-50" />
          <h2 className="text-2xl font-bold text-white mb-2">Save posts for later</h2>
          <p>Bookmark posts to easily find them again in the future.</p>
        </div>
      ) : (
        bookmarks.map((post: any) => (
          <div key={post.id} className="p-4 border-b border-gray-800 flex gap-3 hover:bg-gray-900/30 transition cursor-pointer">
            <img src={post.avatar_url || "/logo.png"} alt="User" className="w-10 h-10 rounded-full object-cover bg-gray-700" />
            <div className="w-full">
              <div className="flex items-center gap-1">
                <span className="font-bold hover:underline text-white">{post.user_name}</span>
                <span className="text-gray-500 text-sm">@{post.user_name.toLowerCase()} · {formatTime(post.created_at)}</span>
              </div>
              {post.content && <p className="mt-1 text-[15px] text-white leading-relaxed">{post.content}</p>}
              {post.image_url && <div className="mt-3 rounded-2xl overflow-hidden border border-gray-800"><img src={post.image_url} alt="Post" className="w-full object-cover" /></div>}
              
              <div className="flex justify-between mt-3 text-gray-500 max-w-[425px]">
                <button className="hover:text-blue-400 transition flex items-center gap-1 text-sm"><div className="p-2 rounded-full"><Mail size={18}/></div></button>
                <button className="hover:text-green-400 transition flex items-center gap-1 text-sm"><div className="p-2 rounded-full"><Repeat size={18}/></div></button>
                <button className="hover:text-pink-500 transition flex items-center gap-1 text-sm"><div className="p-2 rounded-full"><Heart size={18}/></div></button>
                <button className="text-green-500 transition flex items-center gap-1 text-sm"><div className="p-2 rounded-full"><Bookmark size={18} fill="currentColor"/></div></button>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}