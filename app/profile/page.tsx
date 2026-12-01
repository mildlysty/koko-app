"use client";

import { useState, useEffect } from "react";
import { supabase } from "../supabase";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera } from "lucide-react";
import Link from "next/link";

export default function ProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const router = useRouter();

  useEffect(() => {
    getProfile();
  }, []);

  const getProfile = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return router.push("/login");

    const { data } = await supabase.from("profiles").select("*").eq("id", session.user.id).single();
    if (data) {
      setProfile(data);
      setFullName(data.full_name || "");
      setBio(data.bio || "");
    }
    setLoading(false);
  };

  const updateProfile = async () => {
    setUploading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    await supabase.from("profiles").update({ full_name: fullName, bio: bio }).eq("id", session.user.id);
    alert("Profile updated!");
    setUploading(false);
  };

  const uploadImage = async (event: any, type: 'avatar_url' | 'header_url') => {
    try {
      setUploading(true);
      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${type}-${fileName}`;

      // Upload to Supabase Storage
      let { error: uploadError } = await supabase.storage.from('media').upload(filePath, file);
      if (uploadError) throw uploadError;

      // Get public URL
      const { data } = supabase.storage.from('media').getPublicUrl(filePath);

      // Update Profile
      const { data: { session } } = await supabase.auth.getSession();
      await supabase.from('profiles').update({ [type]: data.publicUrl }).eq('id', session?.user.id);
      
      getProfile(); // Refresh data
      alert(`${type === 'avatar_url' ? 'Profile Picture' : 'Header'} updated!`);
    } catch (error: any) {
      alert(error.message);
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-white">Loading...</div>;

  return (
    <div className="w-full max-w-2xl mx-auto border-r border-l border-gray-800 min-h-screen pb-20">
      {/* Header */}
      <div className="sticky top-0 bg-[#0F172A]/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex items-center gap-4">
        <Link href="/" className="hover:bg-gray-800 p-2 rounded-full transition"><ArrowLeft size={20} /></Link>
        <h2 className="text-xl font-bold">{profile?.full_name}</h2>
      </div>

      {/* Banner */}
      <div className="h-48 bg-gray-800 relative group">
        {profile?.header_url && <img src={profile.header_url} className="w-full h-full object-cover" />}
        <label className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center cursor-pointer">
          <Camera className="text-white" size={32} />
          <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadImage(e, 'header_url')} />
        </label>
      </div>

      {/* Avatar */}
      <div className="px-4 relative">
        <div className="w-32 h-32 rounded-full border-4 border-[#0F172A] bg-gray-700 absolute -top-16 group overflow-hidden">
          <img src={profile?.avatar_url || "/logo.png"} className="w-full h-full object-cover" />
          <label className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center cursor-pointer">
            <Camera className="text-white" size={24} />
            <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadImage(e, 'avatar_url')} />
          </label>
        </div>
      </div>

      {/* Profile Info */}
      <div className="mt-20 px-4">
        <input 
          type="text" 
          value={fullName} 
          onChange={(e) => setFullName(e.target.value)}
          className="text-2xl font-bold bg-transparent outline-none border-b border-transparent focus:border-green-500 w-full"
        />
        <p className="text-gray-500 mb-4">@{profile?.username}</p>
        
        <textarea 
          placeholder="Add a bio..."
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full bg-transparent outline-none text-[15px] resize-none border-b border-transparent focus:border-green-500"
          rows={3}
        />
        
        <button 
          onClick={updateProfile}
          disabled={uploading}
          className="mt-4 bg-green-500 text-black font-bold px-6 py-2 rounded-full hover:bg-green-400 transition"
        >
          {uploading ? "Saving..." : "Save Profile"}
        </button>
      </div>
    </div>
  );
}