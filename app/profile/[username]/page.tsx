"use client";

import { useState, useEffect, Suspense } from "react";
import { supabase } from "../../supabase";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, CalendarDays, Camera, X } from "lucide-react";
import Link from "next/link";

function ProfileContent() {
  const params = useParams();
  const username = params.username as string;
  
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  
  // Edit Modal State
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  const router = useRouter();

  useEffect(() => {
    fetchProfileData();
  }, [username]);

  const fetchProfileData = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    // 1. Get the profile
    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", username)
      .single();

    if (!profileData) {
      router.push("/");
      return;
    }
    setProfile(profileData);
    setEditName(profileData.full_name || "");
    setEditBio(profileData.bio || "");

    // Check if this is the logged-in user's profile
    if (session && session.user.id === profileData.id) {
      setIsOwnProfile(true);
    }

    // 2. Get their specific posts
    const { data: postsData } = await supabase
      .from("posts")
      .select("*")
      .eq("user_name", profileData.username)
      .order("created_at", { ascending: false });

    if (postsData) setPosts(postsData);
    setLoading(false);
  };

  const handleImageUpload = async (event: any, type: 'avatar_url' | 'header_url') => {
    try {
      setUploadingImage(true);
      const file = event.target.files[0];
      if (!file) return;

      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${type}-${fileName}`;

      const { error: uploadError } = await supabase.storage.from('media').upload(filePath, file);
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('media').getPublicUrl(filePath);

      // Update profile with new image URL
      await supabase.from('profiles').update({ [type]: data.publicUrl }).eq('id', profile.id);
      
      // Update local state instantly
      setProfile((prev: any) => ({ ...prev, [type]: data.publicUrl }));
    } catch (error: any) {
      alert(error.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const saveProfileChanges = async () => {
    await supabase.from("profiles").update({ 
      full_name: editName, 
      bio: editBio 
    }).eq("id", profile.id);

    setProfile((prev: any) => ({ ...prev, full_name: editName, bio: editBio }));
    setIsEditing(false);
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
      <div className="h-48 bg-gradient-to-r from-green-900 to-emerald-900 relative group">
        {profile?.header_url && <img src={profile.header_url} className="w-full h-full object-cover" />}
      </div>

      {/* Avatar & Edit Button */}
      <div className="px-4 relative flex justify-between items-end">
        <div className="w-32 h-32 rounded-full border-4 border-[#0F172A] bg-gray-700 absolute -top-16 overflow-hidden">
          <img src={profile?.avatar_url || "/logo.png"} className="w-full h-full object-cover" />
        </div>
        
        {/* Show Edit button only if it's your profile */}
        {isOwnProfile && (
          <button 
            onClick={() => setIsEditing(true)}
            className="ml-auto mt-3 border border-gray-600 text-white font-bold px-4 py-1.5 rounded-full hover:bg-gray-800 transition"
          >
            Edit Profile
          </button>
        )}
      </div>

      {/* Profile Info */}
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

      {/* --- EDIT PROFILE MODAL (Exactly like X) --- */}
      {isEditing && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0F172A] border border-gray-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-800">
              <div className="flex items-center gap-6">
                <button onClick={() => setIsEditing(false)} className="text-white hover:bg-gray-800 p-2 rounded-full transition"><X size={20} /></button>
                <h2 className="text-xl font-bold text-white">Edit Profile</h2>
              </div>
              <button 
                onClick={saveProfileChanges} 
                disabled={uploadingImage}
                className="bg-white text-black font-bold px-4 py-1.5 rounded-full hover:bg-gray-200 transition disabled:opacity-50"
              >
                Save
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
              
              {/* Header Image Upload */}
              <div className="h-32 bg-gray-800 rounded-xl relative group overflow-hidden">
                {profile?.header_url && <img src={profile.header_url} className="w-full h-full object-cover" />}
                <label className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center cursor-pointer transition">
                  <Camera className="text-white" size={24} />
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, 'header_url')} />
                </label>
              </div>

              {/* Avatar Image Upload */}
              <div className="w-20 h-20 rounded-full bg-gray-800 border-4 border-[#0F172A] relative -mt-10 ml-2 group overflow-hidden">
                <img src={profile?.avatar_url || "/logo.png"} className="w-full h-full object-cover" />
                <label className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center cursor-pointer transition">
                  <Camera className="text-white" size={16} />
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, 'avatar_url')} />
                </label>
              </div>

              {/* Name Input */}
              <div className="border border-gray-700 rounded-lg p-3 focus-within:border-green-500 transition">
                <label className="text-gray-500 text-xs font-bold">Name</label>
                <input 
                  type="text" 
                  value={editName} 
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-transparent outline-none text-white mt-1" 
                />
              </div>

              {/* Bio Input */}
              <div className="border border-gray-700 rounded-lg p-3 focus-within:border-green-500 transition">
                <label className="text-gray-500 text-xs font-bold">Bio</label>
                <textarea 
                  value={editBio} 
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Add a bio"
                  className="w-full bg-transparent outline-none text-white mt-1 resize-none" 
                  rows={3}
                />
              </div>
              
              <p className="text-gray-500 text-xs">Username (@{profile?.username}) cannot be changed currently.</p>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function DynamicProfilePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-white min-h-screen bg-[#0F172A]">Loading profile...</div>}>
      <ProfileContent />
    </Suspense>
  );
}