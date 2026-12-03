"use client";

import { useState, useEffect, Suspense } from "react";
import { supabase } from "../../supabase"; 
import { useRouter, useParams } from "next/navigation";
import { 
  ArrowLeft, CalendarDays, Camera, X, MapPin, Link as LinkIcon, Mail, 
  MoreHorizontal, LogOut, Flag, Home as HomeIcon, Search, Bell, User, 
  Bookmark, Trash2, AlertTriangle 
} from "lucide-react";
import Link from "next/link";
import { Toaster, toast } from "sonner";

function ProfileContent() {
  const params = useParams();
  const rawUsername = params.username as string;
  
  // Clean the URL (remove spaces, decode URI)
  const username = decodeURIComponent(rawUsername).replace(/\s+/g, '');
  
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  
  const [showFollowersModal, setShowFollowersModal] = useState(false);
  const [modalData, setModalData] = useState<any[]>([]);
  const [modalTitle, setModalTitle] = useState("");
  const [modalType, setModalType] = useState<'followers' | 'following'>('followers');

  // Editing State
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editUsername, setEditUsername] = useState(""); 
  const [editBio, setEditBio] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [postToDelete, setPostToDelete] = useState<number | null>(null);
  const [isDeletingPost, setIsDeletingPost] = useState(false);

  const router = useRouter();

  useEffect(() => {
    if (username) fetchProfileData();

    const channel = supabase.channel('live-follows')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'follows' }, () => {
        if (username) fetchProfileData(); 
        if (showFollowersModal) openFollowList(modalType);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [username, showFollowersModal, modalType]);

  const fetchProfileData = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) setCurrentUser(session.user);
    
    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .ilike("username", username) 
      .single();
    
    if (!profileData) { 
      setLoading(false);
      return; 
    }
    
    setProfile(profileData);
    setEditName(profileData.full_name || "");
    setEditUsername(profileData.username || ""); 
    setEditBio(profileData.bio || "");

    if (session && session.user.id !== profileData.id) {
      const { data: followData } = await supabase
        .from("follows")
        .select("*")
        .eq("follower_id", session.user.id)
        .eq("following_id", profileData.id)
        .single();
      setIsFollowing(!!followData);
    }

    const { count: followers } = await supabase
      .from('follows')
      .select('*', { count: 'exact', head: true })
      .eq('following_id', profileData.id);
      
    const { count: following } = await supabase
      .from('follows')
      .select('*', { count: 'exact', head: true })
      .eq('follower_id', profileData.id);
      
    setFollowersCount(followers || 0);
    setFollowingCount(following || 0);

    const { data: postsData } = await supabase
      .from("posts")
      .select("*")
      .eq("user_id", profileData.id)
      .order("created_at", { ascending: false });
      
    if (postsData) setPosts(postsData);
    setLoading(false);
  };

  const handleFollowToggle = async () => {
    if (!currentUser || !profile) return;
    if (isFollowing) {
      await supabase.from("follows").delete().match({ follower_id: currentUser.id, following_id: profile.id });
      toast.success(`Unfollowed @${profile.username}`);
      setIsFollowing(false);
      setFollowersCount(prev => Math.max(0, prev - 1));
    } else {
      await supabase.from("follows").insert([{ follower_id: currentUser.id, following_id: profile.id }]);
      toast.success(`Followed @${profile.username}`);
      setIsFollowing(true);
      setFollowersCount(prev => prev + 1);
    }
  };

  const openFollowList = async (type: 'followers' | 'following') => {
    setModalType(type);
    setModalTitle(type === 'followers' ? 'Followers' : 'Following');
    setShowFollowersModal(true);
    setModalData([]); 
    
    const { data: followsData } = await supabase
      .from('follows')
      .select(type === 'followers' ? 'follower_id' : 'following_id')
      .eq(type === 'followers' ? 'following_id' : 'follower_id', profile.id);

    if (!followsData || followsData.length === 0) return;
    const userIds = followsData.map((f: any) => type === 'followers' ? f.follower_id : f.following_id);

    const { data: profilesData } = await supabase.from('profiles').select('id, username, full_name, avatar_url').in('id', userIds);
    if (profilesData) setModalData(profilesData);
  };

  const handleImageUpload = async (event: any, type: 'avatar_url' | 'header_url') => {
    try {
      setUploadingImage(true);
      const file = event.target.files[0];
      if (!file) return;

      // UPLOAD LIMIT: 2MB max
      const MAX_SIZE = 2 * 1024 * 1024; 
      if (file.size > MAX_SIZE) {
        toast.error("Image is too large. Max size is 2MB.");
        setUploadingImage(false);
        return;
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `${profile.id}-${Math.random()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('media').upload(`${type}/${fileName}`, file);
      if (uploadError) throw uploadError;
      
      const { data } = supabase.storage.from('media').getPublicUrl(`${type}/${fileName}`);
      await supabase.from('profiles').update({ [type]: data.publicUrl }).eq('id', profile.id);
      setProfile((prev: any) => ({ ...prev, [type]: data.publicUrl }));
      toast.success("Image updated!");
    } catch (error: any) { 
      toast.error(error.message); 
    } finally { 
      setUploadingImage(false); 
    }
  };

  const saveProfileChanges = async () => {
    setUploadingImage(true);
    
    // STRICT USERNAME VALIDATION
    if (editUsername.length < 3 || editUsername.length > 15) {
      toast.error("Username must be between 3 and 15 characters.");
      setUploadingImage(false);
      return;
    }

    // STRICT NAME VALIDATION
    if (editName.length > 50) {
      toast.error("Name cannot exceed 50 characters.");
      setUploadingImage(false);
      return;
    }

    // STRICT BIO VALIDATION
    if (editBio.length > 160) {
      toast.error("Bio cannot exceed 160 characters.");
      setUploadingImage(false);
      return;
    }

    // UNIQUE USERNAME CHECK
    if (editUsername !== profile.username) {
      const { data: existingUser } = await supabase
        .from("profiles")
        .select("id")
        .ilike("username", editUsername)
        .single();

      if (existingUser) {
        toast.error("Username is already taken. Please choose another.");
        setUploadingImage(false);
        return;
      }
    }

    // Update the profile in Supabase
    const { error } = await supabase.from("profiles").update({ 
      username: editUsername,
      full_name: editName, 
      bio: editBio 
    }).eq("id", profile.id);

    if (error) {
      toast.error("Failed to save: " + error.message);
    } else {
      setProfile((prev: any) => ({ ...prev, username: editUsername, full_name: editName, bio: editBio }));
      setIsEditing(false);
      toast.success("Profile saved!");
      
      // If the username changed, update the URL to reflect the new username
      if (editUsername !== username) {
        router.push(`/profile/${editUsername}`);
      }
    }
    setUploadingImage(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch('/api/delete-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      toast.success("Account deleted permanently.");
      await supabase.auth.signOut();
      router.push("/login");
    } catch (error: any) {
      toast.error("Failed to delete account: " + error.message);
      setIsDeleting(false);
    }
  };

  const confirmDeletePost = async () => {
    if (!postToDelete) return;
    setIsDeletingPost(true);
    setPosts(prev => prev.filter(p => p.id !== postToDelete));
    const { error } = await supabase.from("posts").delete().eq("id", postToDelete);
    if (error) {
      toast.error("Failed to delete post.");
      fetchProfileData();
    } else {
      toast.success("Post deleted.");
    }
    setPostToDelete(null);
    setIsDeletingPost(false);
  };

  const formatTime = (dateString: string) => {
    const diffInSeconds = Math.floor((new Date().getTime() - new Date(dateString).getTime()) / 1000);
    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    return `${Math.floor(diffInSeconds / 86400)}d`;
  };

  if (loading) return <div className="p-8 text-center text-white min-h-screen bg-black flex items-center justify-center">Loading profile...</div>;
  
  if (!profile) return (
    <div className="p-8 text-center text-white min-h-screen bg-black flex flex-col items-center justify-center">
      <h2 className="text-2xl font-bold mb-4">User not found</h2>
      <p className="text-gray-400 mb-6">The user @{username} does not exist.</p>
      <Link href="/" className="text-green-500 hover:underline">Go back home</Link>
    </div>
  );

  const isOwnProfile = currentUser && profile && currentUser.id === profile.id;

  return (
    <>
      <Toaster position="top-center" richColors />
      
      <div className="w-full max-w-[600px] mx-auto border-r border-l border-gray-800 min-h-screen pb-20 bg-black">
        
        {/* Header */}
        <div className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:bg-gray-900 p-2 rounded-full transition">
              <ArrowLeft size={20} className="text-white" />
            </Link>
            <div>
              <h2 className="text-xl font-bold text-white truncate max-w-[200px]">{profile?.full_name}</h2>
              <p className="text-gray-500 text-sm">{posts.length} posts</p>
            </div>
          </div>

          <div className="relative">
            <button onClick={() => setShowSettingsMenu(!showSettingsMenu)} className="hover:bg-gray-900 p-2 rounded-full transition text-white">
              <MoreHorizontal size={20} />
            </button>
            
            {showSettingsMenu && (
              <div className="absolute right-0 top-12 w-48 bg-black border border-gray-800 rounded-xl shadow-2xl z-50 py-1">
                <button onClick={() => { toast.success("Feedback submitted."); setShowSettingsMenu(false); }} className="w-full text-left px-4 py-3 text-white font-bold hover:bg-gray-900 flex items-center gap-3">
                  <Flag size={18} /> Report Feedback
                </button>
                
                {isOwnProfile && (
                  <>
                    <button onClick={() => { setShowSettingsMenu(false); setShowDeleteModal(true); }} className="w-full text-left px-4 py-3 text-red-500 font-bold hover:bg-red-500/10 flex items-center gap-3 border-t border-gray-800">
                      <Trash2 size={18} /> Delete Account
                    </button>
                    <button onClick={handleLogout} className="w-full text-left px-4 py-3 text-white font-bold hover:bg-gray-900 flex items-center gap-3 border-t border-gray-800">
                      <LogOut size={18} /> Log out
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Header Image */}
        <div className="h-48 bg-gray-800 relative">
          {profile?.header_url && <img src={profile.header_url} alt="Header" className="w-full h-full object-cover" />}
        </div>

        {/* Profile Info */}
        <div className="px-4 relative flex justify-between items-end">
          <div className="w-32 h-32 rounded-full border-4 border-black bg-gray-700 absolute -top-16 overflow-hidden">
            <img src={profile?.avatar_url || "/logo.png"} alt="Avatar" className="w-full h-full object-cover" />
          </div>
          
          <div className="ml-auto mt-3 flex gap-2">
            {!isOwnProfile && (
               <>
                 <button onClick={() => router.push(`/messages?user=${profile.username}`)} className="border border-gray-600 text-white font-bold p-2 px-3 rounded-full hover:bg-gray-900 transition flex items-center justify-center">
                   <Mail size={20} />
                 </button>
                 <button onClick={handleFollowToggle} className={`font-bold px-6 py-1.5 rounded-full transition ${isFollowing ? "border border-gray-600 text-white hover:border-red-500 hover:text-red-500" : "bg-white text-black hover:bg-gray-200"}`}>
                  {isFollowing ? "Following" : "Follow"}
                </button>
               </>
            )}
            
            {isOwnProfile && (
              <button onClick={() => setIsEditing(true)} className="border border-gray-600 text-white font-bold px-4 py-1.5 rounded-full hover:bg-gray-900 transition">Edit Profile</button>
            )}
          </div>
        </div>

        <div className="mt-20 px-4 pb-4 border-b border-gray-800">
          <h1 className="text-2xl font-bold text-white leading-tight break-words">{profile?.full_name}</h1>
          <p className="text-gray-500">@{profile?.username}</p>
          {profile?.bio && <p className="mt-4 text-white text-[15px] whitespace-pre-wrap break-words">{profile.bio}</p>}
          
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

        {/* User Posts */}
        <div>
          {posts.map((post) => (
            <Link href={`/post/${post.id}`} key={post.id} className="p-4 border-b border-gray-800 flex gap-3 hover:bg-gray-900/30 transition group cursor-pointer block">
              <div className="w-10 h-10 rounded-full bg-gray-700 flex-shrink-0 overflow-hidden">
                <img src={profile?.avatar_url || "/logo.png"} alt="User" className="w-full h-full object-cover" />
              </div>
              <div className="w-full relative">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white truncate max-w-[150px]">{profile?.full_name}</span>
                    <span className="text-gray-500 text-sm truncate">@{profile?.username} · {formatTime(post.created_at)}</span>
                  </div>
                  {isOwnProfile && (
                    <button onClick={(e) => { e.preventDefault(); setPostToDelete(post.id); }} className="text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition">
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
                {post.content && <p className="mt-1 text-[15px] text-white leading-relaxed whitespace-pre-wrap break-words">{post.content}</p>}
                {post.image_url && <div className="mt-3 rounded-2xl overflow-hidden border border-gray-800"><img src={post.image_url} alt="Post" className="w-full object-cover" /></div>}
              </div>
            </Link>
          ))}
          {posts.length === 0 && (
             <div className="p-8 text-center text-gray-500">No posts yet.</div>
          )}
        </div>

        {/* Modals */}
        {showDeleteModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[150] flex items-center justify-center p-4">
            <div className="bg-black border border-red-900/50 rounded-2xl w-full max-w-md p-6 shadow-2xl">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
                  <AlertTriangle size={32} className="text-red-500" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Delete Account?</h2>
                <p className="text-gray-400 mb-6">This will permanently delete your account, all your posts, likes, and messages. This action cannot be undone.</p>
                <div className="flex gap-3 w-full">
                  <button onClick={() => setShowDeleteModal(false)} className="flex-1 bg-gray-800 text-white font-bold py-3 rounded-full hover:bg-gray-700 transition">Cancel</button>
                  <button onClick={handleDeleteAccount} disabled={isDeleting} className="flex-1 bg-red-500 text-white font-bold py-3 rounded-full hover:bg-red-600 transition disabled:opacity-50">{isDeleting ? "Deleting..." : "Yes, Delete"}</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {postToDelete && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[150] flex items-center justify-center p-4">
            <div className="bg-black border border-red-900/50 rounded-2xl w-full max-w-md p-6 shadow-2xl">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
                  <AlertTriangle size={32} className="text-red-500" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Delete Post?</h2>
                <p className="text-gray-400 mb-6">This will permanently delete your post. This action cannot be undone.</p>
                <div className="flex gap-3 w-full">
                  <button onClick={() => setPostToDelete(null)} className="flex-1 bg-gray-800 text-white font-bold py-3 rounded-full hover:bg-gray-700 transition">Cancel</button>
                  <button onClick={confirmDeletePost} disabled={isDeletingPost} className="flex-1 bg-red-500 text-white font-bold py-3 rounded-full hover:bg-red-600 transition disabled:opacity-50">{isDeletingPost ? "Deleting..." : "Delete"}</button>
                </div>
              </div>
            </div>
          </div>
        )}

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
                      <p className="font-bold text-white leading-tight truncate max-w-[150px]">{user.full_name}</p>
                      <p className="text-gray-500 text-sm">@{user.username}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {isEditing && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-black border border-gray-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
              <div className="flex items-center justify-between p-4 border-b border-gray-800">
                <div className="flex items-center gap-6">
                  <button onClick={() => setIsEditing(false)} className="text-white hover:bg-gray-800 p-2 rounded-full transition"><X size={20} /></button>
                  <h2 className="text-xl font-bold text-white">Edit Profile</h2>
                </div>
                <button onClick={saveProfileChanges} disabled={uploadingImage} className="bg-white text-black font-bold px-4 py-1.5 rounded-full hover:bg-gray-200 transition">{uploadingImage ? "Saving..." : "Save"}</button>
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
                
                {/* Username Input */}
                <div className="border border-gray-700 rounded-lg p-3 focus-within:border-green-500 transition">
                  <label className="text-gray-500 text-xs font-bold flex justify-between">
                    <span>Username</span>
                    <span className={editUsername.length > 15 || editUsername.length < 3 ? "text-red-500" : "text-gray-500"}>
                      {editUsername.length}/15
                    </span>
                  </label>
                  <input 
                    type="text" 
                    value={editUsername} 
                    onChange={(e) => {
                      const val = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
                      if (val.length <= 15) setEditUsername(val);
                    }} 
                    className="w-full bg-transparent outline-none text-white mt-1" 
                    placeholder="3-15 characters"
                  />
                </div>

                {/* Name Input with Limit */}
                <div className="border border-gray-700 rounded-lg p-3 focus-within:border-green-500 transition">
                  <label className="text-gray-500 text-xs font-bold flex justify-between">
                    <span>Name</span>
                    <span className={editName.length > 50 ? "text-red-500" : "text-gray-500"}>
                      {editName.length}/50
                    </span>
                  </label>
                  <input 
                    type="text" 
                    value={editName} 
                    onChange={(e) => {
                      if (e.target.value.length <= 50) setEditName(e.target.value);
                    }} 
                    className="w-full bg-transparent outline-none text-white mt-1" 
                    placeholder="Your display name"
                  />
                </div>

                {/* Bio Input with Limit */}
                <div className="border border-gray-700 rounded-lg p-3 focus-within:border-green-500 transition">
                  <label className="text-gray-500 text-xs font-bold flex justify-between">
                    <span>Bio</span>
                    <span className={editBio.length > 160 ? "text-red-500" : "text-gray-500"}>
                      {editBio.length}/160
                    </span>
                  </label>
                  <textarea 
                    value={editBio} 
                    onChange={(e) => {
                      if (e.target.value.length <= 160) setEditBio(e.target.value);
                    }} 
                    className="w-full bg-transparent outline-none text-white mt-1 resize-none" 
                    rows={3}
                    placeholder="Tell us about yourself"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 w-full bg-black/90 backdrop-blur-xl border-t border-gray-800 flex justify-around p-4 pb-safe z-50 text-gray-400">
        <Link href="/"><HomeIcon size={26} /></Link>
        <Link href="/explore"><Search size={26} /></Link>
        <Link href="/notifications"><Bell size={26} /></Link>
        <Link href="/bookmarks"><Bookmark size={26} /></Link>
        {profile && <Link href={`/profile/${profile.username}`}><User size={26} className="text-green-500" /></Link>}
      </nav>
    </>
  );
}

export default function DynamicProfilePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-white bg-black min-h-screen flex items-center justify-center">Loading Profile...</div>}>
      <ProfileContent />
    </Suspense>
  );
}