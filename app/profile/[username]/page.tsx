"use client";

import { useState, useEffect, Suspense } from "react";
import { supabase } from "../../supabase"; 
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, CalendarDays, Camera, X, MapPin, Link as LinkIcon, Mail } from "lucide-react";
import Link from "next/link";
import { Toaster, toast } from "sonner";

function ProfileContent() {
  const params = useParams();
  const username = params.username as string;
  
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  
  // Real-time counts
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  
  // Modal State
  const [showFollowersModal, setShowFollowersModal] = useState(false);
  const [modalData, setModalData] = useState<any[]>([]);
  const [modalTitle, setModalTitle] = useState("");
  const [modalType, setModalType] = useState<'followers' | 'following'>('followers');

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  const router = useRouter();

  useEffect(() => {
    fetchProfileData();

    // LIVE FOLLOWER SUBSCRIPTION (Updates counts in real-time)
    const channel = supabase.channel('live-follows')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'follows' }, () => {
        fetchProfileData(); 
        if (showFollowersModal) {
          openFollowList(modalType); // Refresh modal if it's open
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [username, showFollowersModal, modalType]);

  const fetchProfileData = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) setCurrentUser(session.user);
    
    const { data: profileData } = await supabase.from("profiles").select("*").eq("username", username).single();
    if (!profileData) return router.push("/");
    
    setProfile(profileData);
    setEditName(profileData.full_name || "");
    setEditBio(profileData.bio || "");

    if (session && session.user.id !== profileData.id) {
      const { data: followData } = await supabase.from("follows").select("*").eq("follower_id", session.user.id).eq("following_id", profileData.id).single();
      setIsFollowing(!!followData);
    }

    const { count: followers } = await supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', profileData.id);
    const { count: following } = await supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', profileData.id);
    setFollowersCount(followers || 0);
    setFollowingCount(following || 0);

    const { data: postsData } = await supabase.from("posts").select("*").eq("user_name", profileData.username).order("created_at", { ascending: false });
    if (postsData) setPosts(postsData);
    setLoading(false);
  };

  const handleFollowToggle = async () => {
    if (!currentUser || !profile) return;
    
    if (isFollowing) {
      await supabase.from("follows").delete().match({ follower_id: currentUser.id, following_id: profile.id });
      toast.success(`Unfollowed @${profile.username}`);
    } else {
      await supabase.from("follows").insert([{ follower_id: currentUser.id, following_id: profile.id }]);
      toast.success(`Followed @${profile.username}`);
    }
  };

  const openFollowList = async (type: 'followers' | 'following') => {
    setModalType(type);
    setModalTitle(type === 'followers' ? 'Followers' : 'Following');
    setShowFollowersModal(true);
    setModalData([]); // Clear previous data while loading
    
    // 1. Get the IDs from the follows table
    const { data: followsData, error } = await supabase
      .from('follows')
      .select(type === 'followers' ? 'follower_id' : 'following_id')
      .eq(type === 'followers' ? 'following_id' : 'follower_id', profile.id);

    if (error || !followsData || followsData.length === 0) {
      return; // No followers/following
    }

    // 2. Extract the IDs into an array
    const userIds = followsData.map((f: any) => type === 'followers' ? f.follower_id : f.following_id);

    // 3. Fetch the profiles for those specific IDs
    const { data: profilesData } = await supabase
      .from('profiles')
      .select('id, username, full_name, avatar_url')
      .in('id', userIds);

    if (profilesData) {
      setModalData(profilesData);
    }
  };

  const handleImageUpload = async (event: any, type: 'avatar_url' | 'header_url') => {
    try {
      setUploadingImage(true);
      const file = event.target.files[0];
      if (!file) return;

      const fileExt = file.name.split('.').pop();
      const fileName = `${profile.id}-${Math.random()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('media').upload(`${type}/${fileName}`, file);
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('media').getPublicUrl(`${type}/${fileName}`);
      await supabase.from('profiles').update({ [type]: data.publicUrl }).eq('id', profile.id);
      
      setProfile((prev: any) => ({ ...prev, [type]: data.publicUrl }));
      toast.success("Image updated!");
    } catch (error: any) { toast.error(error.message); } finally { setUploadingImage(false); }
  };

  const saveProfileChanges = async () => {
    setUploadingImage(true);
    await supabase.from("profiles").update({ full_name: editName, bio: editBio }).eq("id", profile.id);
    setProfile((prev: any) => ({ ...prev, full_name: editName, bio: editBio }));
    setIsEditing(false);
    toast.success("Profile saved!");
    setUploadingImage(false);
  };

  const formatTime = (dateString: string) => {
    const diffInSeconds = Math.floor((new Date().getTime() - new Date(dateString).getTime()) / 1000);
    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    return `${Math.floor(diffInSeconds / 86400)}d`;
  };

  if (loading) return <div className="p-8 text-center text-white min-h-screen bg-black">Loading...</div>;

  const isOwnProfile = currentUser && profile && currentUser.id === profile.id;

  return (
    <>
      <Toaster position="top-center" richColors />
      <div className="w-full max-w-[600px] mx-auto border-r border-l border-gray-800 min-h-screen pb-20 bg-black">
        <div className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex items-center gap-4">
          <Link href="/" className="hover:bg-gray-900 p-2 rounded-full transition"><ArrowLeft size={20} className="text-white" /></Link>
          <div>
            <h2 className="text-xl font-bold text-white">{profile?.full_name}</h2>
            <p className="text-gray-500 text-sm">{posts.length} posts</p>
          </div>
        </div>

        <div className="h-48 bg-gray-800 relative">
          {profile?.header_url && <img src={profile.header_url} className="w-full h-full object-cover" />}
        </div>

        <div className="px-4 relative flex justify-between items-end">
          <div className="w-32 h-32 rounded-full border-4 border-black bg-gray-700 absolute -top-16 overflow-hidden">
            <img src={profile?.avatar_url || "/logo.png"} className="w-full h-full object-cover" />
          </div>
          
          <div className="ml-auto mt-3 flex gap-2">
            {!isOwnProfile && (
               <button onClick={() => router.push(`/messages?user=${profile.username}`)} className="border border-gray-600 text-white font-bold p-2 px-3 rounded-full hover:bg-gray-900 transition flex items-center justify-center">
                 <Mail size={20} />
               </button>
            )}
            
            {isOwnProfile ? (
              <button onClick={() => setIsEditing(true)} className="border border-gray-600 text-white font-bold px-4 py-1.5 rounded-full hover:bg-gray-900 transition">Edit Profile</button>
            ) : (
              <button onClick={handleFollowToggle} className={`font-bold px-6 py-1.5 rounded-full transition ${isFollowing ? "border border-gray-600 text-white hover:border-red-500 hover:text-red-500" : "bg-white text-black hover:bg-gray-200"}`}>
                {isFollowing ? "Following" : "Follow"}
              </button>
            )}
          </div>
        </div>

        <div className="mt-20 px-4 pb-4 border-b border-gray-800">
          <h1 className="text-2xl font-bold text-white leading-tight">{profile?.full_name}</h1>
          <p className="text-gray-500">@{profile?.username}</p>
          {profile?.bio && <p className="mt-4 text-white text-[15px] whitespace-pre-wrap">{profile.bio}</p>}
          
          <div className="flex flex-wrap items-center gap-4 mt-4 text-gray-500 text-sm">
            <div className="flex items-center gap-1"><MapPin size={16} /><span>Earth</span></div>
            <div className="flex items-center gap-1 text-green-500"><LinkIcon size={16} /><a href={`https://koko-app-alpha.vercel.app/profile/${profile?.username}`} className="hover:underline">koko.app/{profile?.username}</a></div>
            <div className="flex items-center gap-1"><CalendarDays size={16} /><span>Joined KOKO</span></div>
          </div>
          
          <div className="flex items-center gap-4 mt-4 text-sm">
             <button onClick={() => openFollowList('following')} className="hover:underline">
               <span className="font-bold text-white">{followingCount}</span> <span className="text-gray-500">Following</span>
             </button>
             <button onClick={() => openFollowList('followers')} className="hover:underline">
               <span className="font-bold text-white">{followersCount}</span> <span className="text-gray-500">Followers</span>
             </button>
          </div>
        </div>

        <div>
          {posts.map((post) => (
            <div key={post.id} className="p-4 border-b border-gray-800 flex gap-3 hover:bg-gray-900/30 transition">
              <div className="w-10 h-10 rounded-full bg-gray-700 flex-shrink-0 overflow-hidden"><img src={profile?.avatar_url || "/logo.png"} alt="User" className="w-full h-full object-cover" /></div>
              <div className="w-full">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white">{profile?.full_name}</span>
                  <span className="text-gray-500 text-sm">@{profile?.username} · {formatTime(post.created_at)}</span>
                </div>
                {post.content && <p className="mt-1 text-[15px] text-white leading-relaxed">{post.content}</p>}
                {post.image_url && <div className="mt-3 rounded-2xl overflow-hidden border border-gray-800"><img src={post.image_url} alt="Post" className="w-full object-cover" /></div>}
              </div>
            </div>
          ))}
        </div>

        {/* FOLLOWERS / FOLLOWING MODAL */}
        {showFollowersModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-black border border-gray-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
              <div className="flex items-center p-4 border-b border-gray-800 bg-black/80 sticky top-0 z-10">
                <button onClick={() => setShowFollowersModal(false)} className="text-white hover:bg-gray-800 p-2 rounded-full transition mr-4"><X size={20} /></button>
                <h2 className="text-xl font-bold text-white">{modalTitle}</h2>
              </div>
              <div className="overflow-y-auto">
                {modalData.length === 0 ? <div className="p-8 text-center text-gray-500">No users yet.</div> : 
                  modalData.map((user, i) => (
                  <Link href={`/profile/${user.username}`} key={i} onClick={() => setShowFollowersModal(false)} className="p-4 border-b border-gray-800 flex items-center gap-3 hover:bg-gray-900/50 transition cursor-pointer">
                    <img src={user.avatar_url || "/logo.png"} alt="User" className="w-10 h-10 rounded-full object-cover bg-gray-700" />
                    <div>
                      <p className="font-bold text-white leading-tight">{user.full_name}</p>
                      <p className="text-gray-500 text-sm">@{user.username}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* EDIT MODAL */}
        {isEditing && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-black border border-gray-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
              <div className="flex items-center justify-between p-4 border-b border-gray-800">
                <div className="flex items-center gap-6">
                  <button onClick={() => setIsEditing(false)} className="text-white hover:bg-gray-800 p-2 rounded-full transition"><X size={20} /></button>
                  <h2 className="text-xl font-bold text-white">Edit Profile</h2>
                </div>
                <button onClick={saveProfileChanges} disabled={uploadingImage} className="bg-white text-black font-bold px-4 py-1.5 rounded-full hover:bg-gray-200 transition">Save</button>
              </div>
              <div className="p-4 space-y-4 overflow-y-auto">
                <div className="h-32 bg-gray-800 rounded-xl relative group overflow-hidden border border-gray-700">
                  {profile?.header_url && <img src={profile.header_url} className="w-full h-full object-cover" />}
                  <label className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center cursor-pointer transition">
                    <Camera className="text-white" size={24} /><input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, 'header_url')} />
                  </label>
                </div>
                <div className="w-20 h-20 rounded-full bg-gray-800 border-4 border-black relative -mt-10 ml-2 group overflow-hidden">
                  <img src={profile?.avatar_url || "/logo.png"} className="w-full h-full object-cover" />
                  <label className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center cursor-pointer transition">
                    <Camera className="text-white" size={16} /><input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, 'avatar_url')} />
                  </label>
                </div>
                <div className="border border-gray-700 rounded-lg p-3 focus-within:border-green-500 transition">
                  <label className="text-gray-500 text-xs font-bold">Name</label>
                  <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full bg-transparent outline-none text-white mt-1" />
                </div>
                <div className="border border-gray-700 rounded-lg p-3 focus-within:border-green-500 transition">
                  <label className="text-gray-500 text-xs font-bold">Bio</label>
                  <textarea value={editBio} onChange={(e) => setEditBio(e.target.value)} className="w-full bg-transparent outline-none text-white mt-1 resize-none" rows={3} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default function DynamicProfilePage() {
  return <Suspense fallback={<div className="p-8 text-center text-white bg-black min-h-screen">Loading...</div>}><ProfileContent /></Suspense>;
}