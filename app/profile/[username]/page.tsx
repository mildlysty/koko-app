"use client";

import { useState, useEffect, Suspense } from "react"; // Added Suspense
import { supabase } from "../../supabase";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, CalendarDays } from "lucide-react";
import Link from "next/link";

// 1. Move your logic into this inner component
function ProfileContent() {
  const params = useParams();
  const username = params.username as string;
  
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchProfileData();
  }, [username]);

  const fetchProfileData = async () => {
    // 1. Get the profile
    const { data: profileData, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", username)
      .single();

    if (!profileData) {
      router.push("/"); // If profile doesn't exist, go home
      return;
    }
    setProfile(profileData);

    // 2. Get their specific posts
    const { data: postsData } = await supabase
      .from("posts")
      .select("*")
      .eq("user_name", profileData.username)
      .order("created_at", { ascending: false });

    if (postsData) setPosts(postsData);
    setLoading(false);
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

  if (loading) return <div className="p-8 text-center text-white min-h-screen bg-[#0F172A]">Loading profile...</div>;

  return (
    <div className="w-full max-w-2xl mx-auto border-r border-l border-gray-800 min-h-screen pb-20 bg-[#0F172A]">
      {/* Header */}
      <div className="sticky top-0 bg-[#0F172A]/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex items-center gap-4">
        <Link href="/" className="hover:bg-gray-800 p-2 rounded-full transition"><ArrowLeft size={20} className="text-white" /></Link>
        <div>
          <h2 className="text-xl font-bold text-white">{profile?.full_name}</h2>
          <p className="text-gray-500 text-sm">{posts.length} posts</p>
        </div>
      </div>

      {/* Banner */}
      <div className="h-48 bg-gradient-to-r from-green-900 to-emerald-900 relative">
        {profile?.header_url && <img src={profile.header_url} className="w-full h-full object-cover" />}
      </div>

      {/* Avatar & Info */}
      <div className="px-4 relative">
        <div className="w-32 h-32 rounded-full border-4 border-[#0F172A] bg-gray-700 absolute -top-16 overflow-hidden">
          <img src={profile?.avatar_url || "/logo.png"} className="w-full h-full object-cover" />
        </div>
      </div>

      <div className="mt-20 px-4 pb-4 border-b border-gray-800">
        <h1 className="text-2xl font-bold text-white">{profile?.full_name}</h1>
        <p className="text-gray-500">@{profile?.username}</p>
        
        {profile?.bio && <p className="mt-3 text-white text-[15px]">{profile.bio}</p>}
        
        <div className="flex items-center gap-2 mt-4 text-gray-500 text-sm">
          <CalendarDays size={16} />
          <span>Joined KOKO</span>
        </div>
      </div>

      {/* User's Posts */}
      <div>
        {posts.map((post) => (
          <div key={post.id} className="p-4 border-b border-gray-800 flex gap-3 hover:bg-gray-900/30 transition">
            <div className="w-10 h-10 rounded-full bg-gray-700 flex-shrink-0 overflow-hidden">
              <img src={profile?.avatar_url || "/logo.png"} alt="User" className="w-full h-full object-cover" />
            </div>
            <div className="w-full">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white">{profile?.full_name}</span>
                <span className="text-gray-500 text-sm">@{profile?.username} · {formatTime(post.created_at)}</span>
              </div>
              {post.content && <p className="mt-1 text-[15px] text-white leading-relaxed">{post.content}</p>}
              {post.image_url && (
                <div className="mt-3 rounded-2xl overflow-hidden border border-gray-800">
                  <img src={post.image_url} alt="Post" className="w-full object-cover" />
                </div>
              )}
            </div>
          </div>
        ))}
        {posts.length === 0 && <div className="p-8 text-center text-gray-500">No posts yet.</div>}
      </div>
    </div>
  );
}

// 2. The default export wraps the content in Suspense
export default function DynamicProfilePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-white min-h-screen bg-[#0F172A]">Loading profile...</div>}>
      <ProfileContent />
    </Suspense>
  );
}