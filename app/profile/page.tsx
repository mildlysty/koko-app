"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../supabase"; // Adjust path if needed
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, MapPin, Link as LinkIcon, MoreHorizontal } from "lucide-react";

export default function ProfilePage() {
  const { username } = useParams();
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("posts");

  useEffect(() => {
    if (!username) return;
    
    const fetchProfile = async () => {
      // 1. Fetch user profile data
      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", username)
        .single();

      if (error || !profileData) {
        setLoading(false);
        return;
      }
      setProfile(profileData);

      // 2. Fetch user's posts
      const { data: postsData } = await supabase
        .from("posts")
        .select(`*, likes (user_id), replies (count), reposts (user_id)`)
        .eq("user_name", profileData.username) // Make sure this matches your DB column
        .order("created_at", { ascending: false });

      if (postsData) setPosts(postsData);
      setLoading(false);
    };

    fetchProfile();
  }, [username]);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading Profile...</div>;
  if (!profile) return <div className="p-8 text-center text-white text-xl">User @{username} not found.</div>;

  return (
    <div className="max-w-[600px] mx-auto min-h-screen border-x border-gray-800 bg-black">
      {/* Header */}
      <header className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex items-center gap-6">
        <button onClick={() => router.back()} className="text-white hover:bg-gray-800 p-2 rounded-full transition">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h2 className="text-xl font-bold text-white leading-tight">{profile.full_name}</h2>
          <p className="text-gray-500 text-sm">{posts.length} posts</p>
        </div>
      </header>

      {/* Banner */}
      <div className="h-48 bg-gray-800 w-full relative">
        {profile.banner_url && <img src={profile.banner_url} alt="Banner" className="w-full h-full object-cover" />}
      </div>

      {/* Profile Info */}
      <div className="px-4 pb-4 relative">
        <div className="flex justify-between items-start">
          <div className="w-32 h-32 rounded-full border-4 border-black bg-gray-700 -mt-16 relative overflow-hidden">
            <img src={profile.avatar_url || "/logo.png"} alt="Avatar" className="w-full h-full object-cover" />
          </div>
          <button className="mt-4 border border-gray-600 text-white font-bold px-4 py-1.5 rounded-full hover:bg-gray-800 transition">
            Edit Profile
          </button>
        </div>

        <div className="mt-4">
          <h1 className="text-2xl font-bold text-white">{profile.full_name}</h1>
          <p className="text-gray-500">@{profile.username}</p>
        </div>

        <div className="mt-3 text-white text-[15px]">
          {profile.bio || "No bio yet."}
        </div>

        <div className="flex items-center gap-4 mt-3 text-gray-500 text-sm">
          {profile.location && <div className="flex items-center gap-1"><MapPin size={16} /> {profile.location}</div>}
          {profile.website && <div className="flex items-center gap-1 text-green-500"><LinkIcon size={16} /> <a href={profile.website} target="_blank" rel="noreferrer" className="hover:underline">{profile.website}</a></div>}
          <div className="flex items-center gap-1"><Calendar size={16} /> Joined {new Date(profile.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>
        </div>

        <div className="flex gap-4 mt-4 text-sm">
          <p className="text-gray-500"><span className="text-white font-bold">120</span> Following</p>
          <p className="text-gray-500"><span className="text-white font-bold">450</span> Followers</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-800">
        <button onClick={() => setActiveTab("posts")} className={`flex-1 py-4 font-bold text-sm hover:bg-gray-900 transition relative ${activeTab === "posts" ? "text-white" : "text-gray-500"}`}>
          Posts
          {activeTab === "posts" && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 bg-green-500 rounded-full" />}
        </button>
        <button onClick={() => setActiveTab("replies")} className={`flex-1 py-4 font-bold text-sm hover:bg-gray-900 transition relative ${activeTab === "replies" ? "text-white" : "text-gray-500"}`}>
          Replies
          {activeTab === "replies" && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 bg-green-500 rounded-full" />}
        </button>
        <button onClick={() => setActiveTab("media")} className={`flex-1 py-4 font-bold text-sm hover:bg-gray-900 transition relative ${activeTab === "media" ? "text-white" : "text-gray-500"}`}>
          Media
          {activeTab === "media" && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 bg-green-500 rounded-full" />}
        </button>
        <button onClick={() => setActiveTab("likes")} className={`flex-1 py-4 font-bold text-sm hover:bg-gray-900 transition relative ${activeTab === "likes" ? "text-white" : "text-gray-500"}`}>
          Likes
          {activeTab === "likes" && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 bg-green-500 rounded-full" />}
        </button>
      </div>

      {/* Feed */}
      <div className="pb-20">
        {posts.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No posts yet.</div>
        ) : (
          posts.map((post) => (
            <Link href={`/post/${post.id}`} key={post.id} className="p-4 border-b border-gray-800 flex gap-3 hover:bg-gray-900/30 transition cursor-pointer block">
              <img src={post.avatar_url || "/logo.png"} alt="User" className="w-10 h-10 rounded-full object-cover bg-gray-700" />
              <div className="w-full">
                <div className="flex items-center gap-1">
                  <span className="font-bold text-white">{post.user_name}</span>
                  <span className="text-gray-500 text-sm">@{post.user_name.toLowerCase()} · {new Date(post.created_at).toLocaleDateString()}</span>
                </div>
                <p className="mt-1 text-[15px] leading-relaxed text-white whitespace-pre-wrap">{post.content}</p>
                {post.image_url && (
                  <img src={post.image_url} alt="Post" className="mt-3 rounded-2xl border border-gray-800 max-h-80 object-cover" />
                )}
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}