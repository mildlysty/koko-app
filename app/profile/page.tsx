"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../supabase"; // Make sure this path is correct
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Camera, Calendar, MapPin, Link as LinkIcon, MoreHorizontal } from "lucide-react";
import Link from "next/link";

export default function ProfilePage() {
  const { username } = useParams();
  const router = useRouter();
  
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState("posts");
  
  // Edit states
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    fetchProfileAndPosts();
  }, [username]);

  const fetchProfileAndPosts = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();

    // 1. Fetch Profile Data
    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", username)
      .single();

    if (!profileData) {
      setLoading(false);
      return;
    }

    setProfile(profileData);
    setFullName(profileData.full_name || "");
    setBio(profileData.bio || "");
    
    // Check if this is the logged-in user's own profile
    if (session?.user.id === profileData.id) {
      setIsOwnProfile(true);
    }

    // 2. Fetch User's Posts
    const { data: postsData } = await supabase
      .from("posts")
      .select(`*, likes (user_id), replies (count), reposts (user_id)`)
      .eq("user_name", profileData.username)
      .order("created_at", { ascending: false });

    if (postsData) setPosts(postsData);
    setLoading(false);
  };

  const updateProfile = async () => {
    setUploading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    await supabase.from("profiles").update({ full_name: fullName, bio: bio }).eq("id", session.user.id);
    setIsEditing(false);
    fetchProfileAndPosts();
    setUploading(false);
  };

  const uploadImage = async (event: any, type: 'avatar_url' | 'header_url') => {
    try {
      setUploading(true);
      const file = event.target.files[0];
      if (!file) return;
      
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${type}-${fileName}`;

      let { error: uploadError } = await supabase.storage.from('media').upload(filePath, file);
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('media').getPublicUrl(filePath);
      const { data: { session } } = await supabase.auth.getSession();
      
      await supabase.from('profiles').update({ [type]: data.publicUrl }).eq('id', session?.user.id);
      fetchProfileAndPosts(); 
    } catch (error: any) {
      alert(error.message);
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading Profile...</div>;
  if (!profile) return <div className="p-8 text-center text-white text-xl">User @{username} not found.</div>;

  const filteredPosts = posts.filter(post => {
    if (activeTab === "media") return post.image_url;
    if (activeTab === "replies") return post.replies?.[0]?.count > 0;
    return true; // posts
  });

  return (
    <div className="w-full max-w-[600px] mx-auto border-r border-l border-gray-800 min-h-screen pb-20 bg-black">
      {/* Header */}
      <div className="sticky top-0 bg-black/80 backdrop-blur-xl px-4 py-2 border-b border-gray-800 z-10 flex items-center gap-6">
        <button onClick={() => router.back()} className="hover:bg-gray-800 p-2 rounded-full transition text-white">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h2 className="text-xl font-bold text-white leading-tight">{profile.full_name}</h2>
          <p className="text-gray-500 text-sm">{posts.length} posts</p>
        </div>
      </div>

      {/* Banner */}
      <div className="h-48 bg-gray-800 relative group">
        {profile.header_url && <img src={profile.header_url} className="w-full h-full object-cover" />}
        {isOwnProfile && (
          <label className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center cursor-pointer transition">
            <Camera className="text-white" size={32} />
            <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadImage(e, 'header_url')} disabled={uploading} />
          </label>
        )}
      </div>

      {/* Avatar */}
      <div className="px-4 relative flex justify-between items-end -mt-16 mb-4">
        <div className="w-32 h-32 rounded-full border-4 border-black bg-gray-700 relative group overflow-hidden">
          <img src={profile.avatar_url || "/logo.png"} className="w-full h-full object-cover" />
          {isOwnProfile && (
            <label className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center cursor-pointer transition">
              <Camera className="text-white" size={24} />
              <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadImage(e, 'avatar_url')} disabled={uploading} />
            </label>
          )}
        </div>
        
        {/* Follow or Edit Button */}
        {isOwnProfile ? (
          <button onClick={() => setIsEditing(!isEditing)} className="mb-2 border border-gray-600 text-white font-bold px-4 py-1.5 rounded-full hover:bg-gray-800 transition">
            {isEditing ? "Cancel" : "Edit Profile"}
          </button>
        ) : (
          <button className="mb-2 bg-white text-black font-bold px-6 py-1.5 rounded-full hover:bg-gray-200 transition">
            Follow
          </button>
        )}
      </div>

      {/* Profile Info */}
      <div className="px-4">
        {isEditing ? (
          <div className="bg-gray-900/50 p-4 rounded-2xl border border-gray-800 mb-4">
            <label className="text-gray-500 text-sm font-bold">Name</label>
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full bg-black border border-gray-700 rounded-lg p-2 text-white outline-none focus:border-green-500 mb-3" />
            <label className="text-gray-500 text-sm font-bold">Bio</label>
            <textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Add a bio..." className="w-full bg-black border border-gray-700 rounded-lg p-2 text-white outline-none focus:border-green-500 resize-none" rows={3} />
            <button onClick={updateProfile} disabled={uploading} className="mt-3 w-full bg-green-500 text-black font-bold px-6 py-2 rounded-full hover:bg-green-400 transition">
              {uploading ? "Saving..." : "Save"}
            </button>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-white">{profile.full_name}</h1>
            <p className="text-gray-500">@{profile.username}</p>
            <p className="mt-3 text-white text-[15px]">{profile.bio || "No bio yet."}</p>
            
            <div className="flex items-center gap-4 mt-3 text-gray-500 text-sm">
              <div className="flex items-center gap-1"><Calendar size={16} /> Joined {new Date(profile.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>
              <div className="flex items-center gap-1"><MapPin size={16} /> Earth</div>
            </div>

            <div className="flex gap-4 mt-4 text-sm">
              <p className="text-gray-500 hover:underline cursor-pointer"><span className="text-white font-bold">120</span> Following</p>
              <p className="text-gray-500 hover:underline cursor-pointer"><span className="text-white font-bold">450</span> Followers</p>
            </div>
          </>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-800 mt-4">
        {["posts", "replies", "media", "likes"].map((tab) => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab)} 
            className={`flex-1 py-4 font-bold text-sm hover:bg-gray-900 transition relative capitalize ${activeTab === tab ? "text-white" : "text-gray-500"}`}
          >
            {tab}
            {activeTab === tab && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 bg-green-500 rounded-full" />}
          </button>
        ))}
      </div>

      {/* Feed */}
      <div>
        {filteredPosts.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No {activeTab} yet.</div>
        ) : (
          filteredPosts.map((post) => (
            <Link href={`/post/${post.id}`} key={post.id} className="p-4 border-b border-gray-800 flex gap-3 hover:bg-gray-900/30 transition cursor-pointer block">
              <img src={post.avatar_url || "/logo.png"} alt="User" className="w-10 h-10 rounded-full object-cover bg-gray-700" />
              <div className="w-full">
                <div className="flex items-center gap-1">
                  <span className="font-bold text-white">{post.user_name}</span>
                  <span className="text-gray-500 text-sm">@{post.user_name.toLowerCase()} · {new Date(post.created_at).toLocaleDateString()}</span>
                </div>
                <p className="mt-1 text-[15px] leading-relaxed text-white whitespace-pre-wrap">{post.content}</p>
                {post.image_url && (
                  <img src={post.image_url} alt="Post" className="mt-3 rounded-2xl border border-gray-800 max-h-80 w-full object-cover" />
                )}
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}