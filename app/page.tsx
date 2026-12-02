"use client";

import { useState, useEffect, useRef } from "react";
import { Home as HomeIcon, Search, Bell, Mail, User, Image as ImageIcon, Smile, LogOut, X, Heart, Repeat, Send, BarChart2, MoreHorizontal, Trash2, VolumeX, ShieldAlert, Flag, Share, Bookmark } from "lucide-react";
import { supabase } from "./supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";

const formatNumber = (num: number) => {
  if (!num) return "";
  if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  return num.toString();
};

const ViewTracker = ({ postId, onViewed }: { postId: number, onViewed: () => void }) => {
  const ref = useRef<HTMLDivElement>(null);
  const hasViewed = useRef(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !hasViewed.current) {
          hasViewed.current = true;
          supabase.rpc('increment_post_views', { post_id_param: postId }).then(onViewed);
        }
      },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [postId, onViewed]);
  return <div ref={ref} className="absolute inset-0 pointer-events-none -z-10" />;
};

const LinkPreview = ({ url }: { url: string }) => {
  const [data, setData] = useState<any>(null);
  useEffect(() => {
    fetch(`https://api.microlink.io/?url=${encodeURIComponent(url)}`)
      .then(res => res.json())
      .then(res => { if (res.status === 'success') setData(res.data); })
      .catch(console.error);
  }, [url]);
  if (!data) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="mt-3 block border border-gray-800 rounded-2xl overflow-hidden hover:bg-gray-900/50 transition">
      {data.image && <img src={data.image.url} alt="preview" className="w-full h-48 object-cover" />}
      <div className="p-3">
        <p className="text-gray-500 text-sm truncate">{data.publisher || new URL(url).hostname}</p>
        <p className="font-bold text-white line-clamp-1">{data.title}</p>
        {data.description && <p className="text-gray-400 text-sm line-clamp-2 mt-1">{data.description}</p>}
      </div>
    </a>
  );
};

export default function HomePage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [newPost, setNewPost] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isPosting, setIsPosting] = useState(false);
  
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [userId, setUserId] = useState<string | null>(null);

  const [activeMenu, setActiveMenu] = useState<number | null>(null);
  const [mutedUsers, setMutedUsers] = useState<string[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<string[]>([]);
  const [bookmarkedPosts, setBookmarkedPosts] = useState<number[]>([]);
  const [postToDelete, setPostToDelete] = useState<number | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const [trends, setTrends] = useState<{tag: string, count: number}[]>([]);
  const [suggestedUsers, setSuggestedUsers] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const unreadCount = notifications.filter(n => !n.is_read).length;
  const [unreadMessages, setUnreadMessages] = useState(0);
  
  const [replyingTo, setReplyingTo] = useState<any>(null);
  const [replies, setReplies] = useState<any[]>([]);
  const [newReply, setNewReply] = useState("");
  const [isReplying, setIsReplying] = useState(false);

  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    checkUser(); 
    fetchPosts();
    fetchGlobalTrends(); // Fetch trends immediately on load
  }, []); 

  useEffect(() => {
    if (!userId) return; 

    const channel = supabase.channel(`user-realtime-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, (payload) => {
        if (payload.eventType === 'INSERT') setPosts(prev => [payload.new, ...prev]);
        if (payload.eventType === 'UPDATE') setPosts(prev => prev.map(p => p.id === payload.new.id ? { ...p, views: payload.new.views } : p));
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'likes' }, () => fetchPosts())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reposts' }, () => fetchPosts())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'replies' }, () => { fetchPosts(); if (replyingTo) fetchReplies(replyingTo.id); })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, () => {
        fetchNotifications();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        if (payload.new.receiver_id === userId) setUnreadMessages(prev => prev + 1);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, (payload) => {
        if (payload.new.receiver_id === userId && payload.new.is_read === true) fetchUnreadMessages(userId);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [userId, replyingTo]); 

  const checkUser = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return router.push("/login");
    setUserId(session.user.id);
    const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
    if (data) { 
      setUserProfile(data); 
      fetchNotifications(); 
      fetchModerationAndBookmarks(session.user.id); 
      fetchUnreadMessages(session.user.id); 
    }
  };

  const fetchUnreadMessages = async (uid: string) => {
    const { count } = await supabase.from('messages').select('*', { count: 'exact', head: true }).eq('receiver_id', uid).eq('is_read', false);
    setUnreadMessages(count || 0);
  };

  const fetchModerationAndBookmarks = async (uid: string) => {
    const { data: mutes } = await supabase.from('mutes').select('muted_user_id').eq('user_id', uid);
    const { data: blocks } = await supabase.from('blocks').select('blocked_user_id').eq('user_id', uid);
    const { data: bks } = await supabase.from('bookmarks').select('post_id').eq('user_id', uid);
    if (mutes) setMutedUsers(mutes.map(m => m.muted_user_id));
    if (blocks) setBlockedUsers(blocks.map(b => b.blocked_user_id));
    if (bks) setBookmarkedPosts(bks.map(b => b.post_id));
  };

  const fetchPosts = async () => {
    const { data } = await supabase.from("posts").select(`*, likes (user_id), replies (id), reposts (user_id)`).order("created_at", { ascending: false });
    if (data) {
      setPosts(data);
      fetchSuggestedUsers();
    }
    setLoading(false);
  };

  const fetchGlobalTrends = async () => {
    const { data, error } = await supabase.rpc('get_trending_hashtags');
    
    if (data && !error) {
      const formattedTrends = data.map((t: any) => ({
        tag: t.hashtag,
        count: t.post_count
      }));
      setTrends(formattedTrends);
    }
  };

  const handlePostViewed = (postId: number) => {
    setPosts(prev => prev.map(p => p.id === postId ? { ...p, views: (p.views || 0) + 1 } : p));
  };

  const fetchSuggestedUsers = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    // 1. Get the IDs of people the current user is already following
    const { data: followingData } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', session.user.id);

    const followingIds = followingData?.map(f => f.following_id) || [];
    followingIds.push(session.user.id);

    // 2. Fetch profiles that are NOT in that list
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .not('id', 'in', `(${followingIds.join(',')})`)
      .limit(3);
      
    if (data) setSuggestedUsers(data);
  };

  const handleQuickFollow = async (targetUserId: string, username: string) => {
    if (!userId) return;
    
    const { error } = await supabase
      .from('follows')
      .insert([{ follower_id: userId, following_id: targetUserId }]);
      
    if (!error) {
      toast.success(`Followed @${username}`);
      setSuggestedUsers(prev => prev.filter(u => u.id !== targetUserId));
    } else {
      toast.error("Failed to follow.");
    }
  };

  const fetchReplies = async (postId: number) => {
    const { data } = await supabase.from("replies").select("*").eq("post_id", postId).order("created_at", { ascending: true });
    if (data) setReplies(data);
  };

  const fetchNotifications = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false });

    if (error) console.error("Error fetching notifications:", error);
    if (data) setNotifications(data);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { setImageFile(file); setImagePreview(URL.createObjectURL(file)); }
  };

  const handlePost = async () => {
    if ((!newPost.trim() && !imageFile) || !userProfile || !userId) return;
    setIsPosting(true);
    let uploadedImageUrl = null;
    if (imageFile) {
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('media').upload(`posts/${fileName}`, imageFile);
      if (!uploadError) { const { data } = supabase.storage.from('media').getPublicUrl(`posts/${fileName}`); uploadedImageUrl = data.publicUrl; }
    }
    const { error } = await supabase.from("posts").insert([{ content: newPost, user_name: userProfile.username, user_id: userId, image_url: uploadedImageUrl, avatar_url: userProfile.avatar_url, views: 0 }]);
    if (!error) { setNewPost(""); setImageFile(null); setImagePreview(null); toast.success("Published!"); fetchPosts(); }
    setIsPosting(false);
  };

  const handleReply = async () => {
    if (!newReply.trim() || !replyingTo || !userProfile || !userId) return;
    setIsReplying(true);
    await supabase.from("replies").insert([{ post_id: replyingTo.id, user_id: userId, content: newReply, user_name: userProfile.username, avatar_url: userProfile.avatar_url }]);
    setNewReply(""); toast.success("Replied!"); fetchReplies(replyingTo.id); fetchPosts();
    setIsReplying(false);
  };

  const handleLike = async (e: React.MouseEvent, post: any, isLikedByMe: boolean) => {
    e.preventDefault(); e.stopPropagation();
    if (!userId) return;
    setPosts(prev => prev.map(p => p.id === post.id ? { ...p, likes: isLikedByMe ? p.likes.filter((l: any) => l.user_id !== userId) : [...p.likes, { user_id: userId }] } : p));
    if (isLikedByMe) await supabase.from("likes").delete().match({ post_id: post.id, user_id: userId });
    else await supabase.from("likes").insert([{ post_id: post.id, user_id: userId }]);
  };

  const handleRepost = async (e: React.MouseEvent, post: any, isRepostedByMe: boolean) => {
    e.preventDefault(); e.stopPropagation();
    if (!userId) return;
    setPosts(prev => prev.map(p => p.id === post.id ? { ...p, reposts: isRepostedByMe ? p.reposts.filter((r: any) => r.user_id !== userId) : [...p.reposts, { user_id: userId }] } : p));
    if (isRepostedByMe) await supabase.from("reposts").delete().match({ post_id: post.id, user_id: userId });
    else { await supabase.from("reposts").insert([{ post_id: post.id, user_id: userId }]); toast.success("Reposted!"); }
  };

  const handleBookmark = async (e: React.MouseEvent, postId: number, isBookmarked: boolean) => {
    e.preventDefault(); e.stopPropagation();
    if (!userId) return;
    setBookmarkedPosts(prev => isBookmarked ? prev.filter(id => id !== postId) : [...prev, postId]);
    if (isBookmarked) await supabase.from("bookmarks").delete().match({ post_id: postId, user_id: userId });
    else { await supabase.from("bookmarks").insert([{ post_id: postId, user_id: userId }]); toast.success("Added to Bookmarks"); }
  };

  const handleShare = async (e: React.MouseEvent, post: any) => {
    e.preventDefault(); e.stopPropagation();
    const url = `${window.location.origin}/post/${post.id}`;
    if (navigator.share) {
      try { await navigator.share({ title: `${post.user_name} on KOKO`, text: post.content || "Check out this post on KOKO!", url }); } catch (err) {}
    } else {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard!");
    }
  };

  const confirmDeletePost = async () => {
    if (!postToDelete) return;
    await supabase.from("posts").delete().eq("id", postToDelete);
    toast.success("Post deleted."); fetchPosts(); setPostToDelete(null);
  };

  const handleMute = async (e: React.MouseEvent, targetUserId: string) => { e.preventDefault(); e.stopPropagation(); if (!userId) return; await supabase.from('mutes').insert([{ user_id: userId, muted_user_id: targetUserId }]); setMutedUsers([...mutedUsers, targetUserId]); setActiveMenu(null); toast.success("User muted."); };
  const handleBlock = async (e: React.MouseEvent, targetUserId: string) => { e.preventDefault(); e.stopPropagation(); if (!userId) return; await supabase.from('blocks').insert([{ user_id: userId, blocked_user_id: targetUserId }]); setBlockedUsers([...blockedUsers, targetUserId]); setActiveMenu(null); toast.success("User blocked."); };
  const handleReport = async (e: React.MouseEvent, postId: number) => { e.preventDefault(); e.stopPropagation(); if (!userId) return; await supabase.from('reports').insert([{ reporter_id: userId, post_id: postId, reason: "Inappropriate" }]); setActiveMenu(null); toast.success("Post reported."); };

  const openReplyModal = async (e: React.MouseEvent, post: any) => { e.preventDefault(); e.stopPropagation(); setReplyingTo(post); fetchReplies(post.id); };
  const handleLogout = async () => { await supabase.auth.signOut(); router.push("/login"); };

  const formatTime = (dateString: string) => {
    const diffInSeconds = Math.floor((new Date().getTime() - new Date(dateString).getTime()) / 1000);
    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    return `${Math.floor(diffInSeconds / 86400)}d`;
  };

  const extractUrl = (text: string) => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const match = text.match(urlRegex);
    return match ? match[0] : null;
  };

  return (
    <>
      <div className="flex justify-center mx-auto min-h-screen max-w-[1265px] w-full" onClick={() => setActiveMenu(null)}>
        
        {/* LEFT SIDEBAR */}
        <aside className="hidden md:flex flex-col w-[68px] lg:w-[275px] p-2 lg:p-4 sticky top-0 h-screen justify-between border-r border-gray-800 flex-shrink-0">
          <div>
            <div className="flex items-center gap-3 mb-6 px-2 cursor-pointer justify-center lg:justify-start">
              <img src="/logo.png" alt="KOKO" className="w-10 h-10 rounded-xl object-cover" />
              <h1 className="text-2xl font-black tracking-widest hidden lg:block text-white">KOKO</h1>
            </div>
            <nav className="space-y-2 text-lg font-medium">
              <Link href="/" className="p-3 bg-gray-900 text-green-500 rounded-full lg:rounded-xl cursor-pointer flex items-center gap-4 w-fit lg:w-full transition"><HomeIcon size={26} /> <span className="hidden lg:block">Home</span></Link>
              <Link href="/explore" className="p-3 hover:bg-gray-900 rounded-full lg:rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 w-fit lg:w-full transition"><Search size={26} /> <span className="hidden lg:block">Explore</span></Link>
              
              <Link href="/notifications" className="relative p-3 hover:bg-gray-900 rounded-full lg:rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 w-fit lg:w-full transition">
                <div className="relative">
                  <Bell size={26} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-green-500 text-black text-[10px] font-bold px-1.5 h-5 flex items-center justify-center rounded-full min-w-[20px]">
                      {unreadCount > 20 ? '20+' : unreadCount}
                    </span>
                  )}
                </div>
                <span className="hidden lg:block">Notifications</span>
              </Link>

              <Link href="/messages" className="relative p-3 hover:bg-gray-900 rounded-full lg:rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 w-fit lg:w-full transition">
                <div className="relative">
                  <Mail size={26} />
                  {unreadMessages > 0 && (
                    <span className="absolute -top-1 -right-2 bg-[#1D9BF0] text-white text-[10px] font-bold px-1.5 h-5 flex items-center justify-center rounded-full border-2 border-black min-w-[20px]">
                      {unreadMessages > 9 ? '9+' : unreadMessages}
                    </span>
                  )}
                </div>
                <span className="hidden lg:block">Messages</span>
              </Link>
              
              <Link href="/bookmarks" className="p-3 hover:bg-gray-900 rounded-full lg:rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 w-fit lg:w-full transition"><Bookmark size={26} /> <span className="hidden lg:block">Bookmarks</span></Link>
              {userProfile && <Link href={`/profile/${userProfile.username}`} className="p-3 hover:bg-gray-900 rounded-full lg:rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 w-fit lg:w-full transition"><User size={26} /> <span className="hidden lg:block">Profile</span></Link>}
            </nav>
          </div>
          <div className="flex items-center justify-between p-3 hover:bg-gray-900 rounded-full cursor-pointer transition mb-4">
            <div className="flex items-center gap-3">
              <img src={userProfile?.avatar_url || "/logo.png"} alt="User" className="w-10 h-10 rounded-full object-cover bg-gray-700" />
              <div className="hidden lg:block"><p className="font-bold text-sm text-white">{userProfile?.full_name}</p><p className="text-gray-500 text-sm">@{userProfile?.username}</p></div>
            </div>
            <button onClick={handleLogout} className="text-gray-500 hover:text-red-500 transition p-2 hidden lg:block"><LogOut size={20} /></button>
          </div>
        </aside>

        {/* MAIN FEED */}
        <main className="flex-1 max-w-[600px] border-r border-gray-800 pb-20 md:pb-0 min-h-screen">
          <header className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex justify-between items-center">
            <h2 className="text-xl font-bold text-white">Home</h2>
          </header>

          <div className="p-4 border-b border-gray-800 flex gap-3">
            <img src={userProfile?.avatar_url || "/logo.png"} alt="User" className="w-10 h-10 rounded-full object-cover bg-gray-700 flex-shrink-0" />
            <div className="w-full flex flex-col">
              <textarea value={newPost} onChange={(e) => setNewPost(e.target.value)} placeholder="What's happening?!" className="bg-transparent w-full outline-none text-xl placeholder-gray-600 py-2 resize-none text-white" rows={2} maxLength={280} />
              {imagePreview && (
                <div className="relative mt-2 rounded-2xl overflow-hidden border border-gray-800">
                  <img src={imagePreview} alt="Preview" className="w-full max-h-80 object-cover" />
                  <button onClick={() => { setImageFile(null); setImagePreview(null); }} className="absolute top-2 right-2 bg-black/70 p-1.5 rounded-full text-white hover:bg-black transition"><X size={16} /></button>
                </div>
              )}
              <div className="flex justify-between items-center mt-2 border-t border-gray-800 pt-3">
                <div className="flex gap-2 text-green-500">
                  <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageChange} />
                  <button onClick={() => fileInputRef.current?.click()} className="hover:bg-green-500/10 p-2 rounded-full transition"><ImageIcon size={20} /></button>
                  <button className="hover:bg-green-500/10 p-2 rounded-full transition"><Smile size={20} /></button>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`text-sm ${newPost.length > 260 ? "text-red-500" : "text-gray-500"}`}>{newPost.length} / 280</span>
                  <button onClick={handlePost} disabled={(!newPost.trim() && !imageFile) || isPosting} className="bg-green-500 text-black font-bold px-5 py-1.5 rounded-full hover:bg-green-400 transition disabled:opacity-50">{isPosting ? "Posting..." : "Post"}</button>
                </div>
              </div>
            </div>
          </div>

          {/* Feed Posts */}
          {loading ? (
            <div>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="p-4 border-b border-gray-800 flex gap-3">
                  <div className="w-10 h-10 rounded-full skeleton-pulse flex-shrink-0"></div>
                  <div className="w-full space-y-3">
                    <div className="h-4 w-1/3 rounded skeleton-pulse"></div>
                    <div className="h-4 w-3/4 rounded skeleton-pulse"></div>
                    <div className="h-4 w-1/2 rounded skeleton-pulse"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : posts.filter(post => !mutedUsers.includes(post.user_id) && !blockedUsers.includes(post.user_id)).map((post) => {
            const isLikedByMe = post.likes?.some((like: any) => like.user_id === userId);
            const isRepostedByMe = post.reposts?.some((r: any) => r.user_id === userId);
            const isBookmarked = bookmarkedPosts.includes(post.id);
            const url = extractUrl(post.content);

            return (
              <Link href={`/post/${post.id}`} key={post.id} className="p-4 border-b border-gray-800 flex gap-3 hover:bg-gray-900/30 transition relative cursor-pointer block">
                <ViewTracker postId={post.id} onViewed={() => handlePostViewed(post.id)} />
                <div className="w-10 h-10 rounded-full bg-gray-700 flex-shrink-0 overflow-hidden">
                  <img src={post.avatar_url || "/logo.png"} alt="User" className="w-full h-full object-cover" />
                </div>
                <div className="w-full">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <span className="font-bold hover:underline text-white">{post.user_name}</span>
                      <span className="text-gray-500 text-sm">@{post.user_name.toLowerCase()} · {formatTime(post.created_at)}</span>
                    </div>
                    <div className="relative">
                      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setActiveMenu(activeMenu === post.id ? null : post.id); }} className="text-gray-500 hover:text-green-500 transition p-1 rounded-full hover:bg-green-500/10"><MoreHorizontal size={18} /></button>
                      {activeMenu === post.id && (
                        <div className="absolute right-0 top-8 w-48 bg-black border border-gray-800 rounded-xl shadow-2xl z-50 py-1" onClick={e => e.stopPropagation()}>
                          {post.user_id === userId ? (
                            <button onClick={(e) => { e.preventDefault(); setPostToDelete(post.id); setActiveMenu(null); }} className="w-full text-left px-4 py-3 text-red-500 font-bold hover:bg-red-500/10 flex items-center gap-3"><Trash2 size={18} /> Delete Post</button>
                          ) : (
                            <>
                              <button onClick={(e) => handleMute(e, post.user_id)} className="w-full text-left px-4 py-3 text-white font-bold hover:bg-gray-900 flex items-center gap-3"><VolumeX size={18} /> Mute</button>
                              <button onClick={(e) => handleBlock(e, post.user_id)} className="w-full text-left px-4 py-3 text-red-500 font-bold hover:bg-red-500/10 flex items-center gap-3"><ShieldAlert size={18} /> Block</button>
                              <button onClick={(e) => handleReport(e, post.id)} className="w-full text-left px-4 py-3 text-red-500 font-bold hover:bg-red-500/10 flex items-center gap-3"><Flag size={18} /> Report</button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {post.content && <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-wrap text-white">{post.content}</p>}
                  {url && !post.image_url && <div onClick={e => e.stopPropagation()}><LinkPreview url={url} /></div>}
                  {post.image_url && (
                    <div className="mt-3 rounded-2xl overflow-hidden border border-gray-800 cursor-pointer" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setLightboxImage(post.image_url); }}>
                      <img src={post.image_url} alt="Post" className="w-full object-cover hover:opacity-95 transition" />
                    </div>
                  )}
                  
                  <div className="flex justify-between mt-1 text-gray-500 max-w-[425px]">
                    <button onClick={(e) => openReplyModal(e, post)} className="hover:text-blue-400 transition flex items-center gap-1 text-sm group"><div className="p-2 rounded-full group-hover:bg-blue-500/10 transition"><Mail size={18}/></div><span>{post.replies?.length || ""}</span></button>
                    <button onClick={(e) => handleRepost(e, post, isRepostedByMe)} className={`transition flex items-center gap-1 text-sm group ${isRepostedByMe ? "text-green-500" : "hover:text-green-400"}`}><div className="p-2 rounded-full group-hover:bg-green-500/10 transition"><Repeat size={18}/></div><span>{post.reposts?.length || ""}</span></button>
                    <button onClick={(e) => handleLike(e, post, isLikedByMe)} className={`transition flex items-center gap-1 text-sm group ${isLikedByMe ? "text-pink-500" : "hover:text-pink-500"}`}><div className="p-2 rounded-full group-hover:bg-pink-500/10 transition"><Heart size={18} fill={isLikedByMe ? "currentColor" : "none"} /></div><span>{formatNumber(post.likes?.length || 0)}</span></button>
                    <button className="hover:text-blue-400 transition flex items-center gap-1 text-sm group"><div className="p-2 rounded-full group-hover:bg-blue-500/10 transition"><BarChart2 size={18}/></div><span>{formatNumber(post.views || 0)}</span></button>
                    
                    <div className="flex gap-2">
                      <button onClick={(e) => handleBookmark(e, post.id, isBookmarked)} className={`transition flex items-center gap-1 text-sm group ${isBookmarked ? "text-green-500" : "hover:text-green-500"}`}><div className="p-2 rounded-full group-hover:bg-green-500/10 transition"><Bookmark size={18} fill={isBookmarked ? "currentColor" : "none"}/></div></button>
                      <button onClick={(e) => handleShare(e, post)} className="hover:text-blue-400 transition flex items-center gap-1 text-sm group"><div className="p-2 rounded-full group-hover:bg-blue-500/10 transition"><Share size={18}/></div></button>
                    </div>
                  </div>
                </div>
              </Link>
            )
          })}
        </main>

        {/* RIGHT SIDEBAR */}
        <aside className="hidden lg:flex flex-col w-[350px] p-4 sticky top-0 h-screen flex-shrink-0 space-y-4">
          <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-4">
            <h3 className="font-bold text-xl mb-4 text-white">Trends for you</h3>
            <div className="space-y-4">
              {trends.length === 0 ? <p className="text-gray-500 text-sm">No trends yet. Make a post with #hashtags!</p> : 
                trends.map((trend, i) => (
                <div key={i} className="hover:bg-gray-800/50 p-2 -m-2 rounded-lg transition cursor-pointer" onClick={() => router.push(`/explore?tag=${trend.tag}`)}>
                  <p className="text-gray-500 text-xs">Trending in the world</p>
                  <p className="font-bold mt-0.5 text-white">{trend.tag}</p>
                  <p className="text-gray-500 text-xs mt-0.5">{formatNumber(trend.count)} posts</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-4">
            <h3 className="font-bold text-xl mb-4 text-white">Who to follow</h3>
            <div className="space-y-3">
              {suggestedUsers.map((u: any) => (
                <Link href={`/profile/${u.username}`} key={u.id} className="flex items-center justify-between hover:bg-gray-800/50 p-2 -m-2 rounded-lg transition">
                  <div className="flex items-center gap-3">
                    <img src={u.avatar_url || "/logo.png"} className="w-10 h-10 rounded-full object-cover bg-gray-700" />
                    <div>
                      <p className="font-bold text-sm text-white leading-tight">{u.full_name}</p>
                      <p className="text-gray-500 text-sm">@{u.username}</p>
                    </div>
                  </div>
                  <button 
                    onClick={(e) => { e.preventDefault(); handleQuickFollow(u.id, u.username); }}
                    className="bg-white text-black text-sm font-bold px-4 py-1.5 rounded-full hover:bg-gray-200 transition"
                  >
                    Follow
                  </button>
                </Link>
              ))}
              {suggestedUsers.length === 0 && (
                <p className="text-gray-500 text-sm">You're following everyone!</p>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* LIGHTBOX */}
      {lightboxImage && (
        <div className="fixed inset-0 bg-black/95 z-[200] flex items-center justify-center p-4" onClick={() => setLightboxImage(null)}>
          <button className="absolute top-4 right-4 text-white hover:bg-gray-800 p-2 rounded-full transition"><X size={24} /></button>
          <img src={lightboxImage} alt="Full screen" className="max-w-full max-h-full object-contain" />
        </div>
      )}

      {/* REPLY MODAL */}
      {replyingTo && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4" onClick={() => setReplyingTo(null)}>
          <div className="bg-black border border-gray-800 rounded-2xl w-full max-w-xl p-4" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-white">Reply</h3>
              <button onClick={() => setReplyingTo(null)} className="text-gray-500 hover:text-white"><X size={20} /></button>
            </div>
            <div className="flex gap-3 mb-4">
              <img src={replyingTo.avatar_url || "/logo.png"} className="w-10 h-10 rounded-full" />
              <div>
                <p className="font-bold text-white text-sm">{replyingTo.user_name}</p>
                <p className="text-gray-400 text-sm">{replyingTo.content}</p>
              </div>
            </div>
            <div className="flex gap-3 border-t border-gray-800 pt-4">
              <img src={userProfile?.avatar_url || "/logo.png"} className="w-10 h-10 rounded-full" />
              <div className="w-full">
                <textarea value={newReply} onChange={e => setNewReply(e.target.value)} placeholder="Post your reply" className="w-full bg-transparent outline-none text-white resize-none" rows={2} />
                <div className="flex justify-end mt-2">
                  <button onClick={handleReply} disabled={!newReply.trim() || isReplying} className="bg-green-500 text-black font-bold px-4 py-1.5 rounded-full disabled:opacity-50 flex items-center gap-2">
                    {isReplying ? "Replying..." : <><Send size={16} /> Reply</>}
                  </button>
                </div>
              </div>
            </div>
            <div className="mt-4 max-h-60 overflow-y-auto border-t border-gray-800 pt-4 space-y-3">
              {replies.map(reply => (
                <div key={reply.id} className="flex gap-3">
                  <img src={reply.avatar_url || "/logo.png"} className="w-8 h-8 rounded-full" />
                  <div>
                    <p className="font-bold text-white text-sm">{reply.user_name}</p>
                    <p className="text-gray-300 text-sm">{reply.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM NAV */}
      <nav className="md:hidden fixed bottom-0 w-full bg-black/90 backdrop-blur-xl border-t border-gray-800 flex justify-around p-4 pb-safe z-50 text-gray-400">
        <Link href="/"><HomeIcon size={26} className="text-green-500" /></Link>
        <Link href="/explore"><Search size={26} className="hover:text-white transition" /></Link>
        
        <Link href="/notifications" className="relative">
          <Bell size={26} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-2 bg-green-500 text-black text-[10px] font-bold px-1.5 h-5 flex items-center justify-center rounded-full min-w-[20px]">
              {unreadCount > 20 ? '20+' : unreadCount}
            </span>
          )}
        </Link>

        <Link href="/messages" className="relative">
          <Mail size={26} className="hover:text-white transition" />
          {unreadMessages > 0 && (
            <span className="absolute -top-1 -right-2 bg-[#1D9BF0] text-white text-[10px] font-bold px-1.5 h-5 flex items-center justify-center rounded-full border-2 border-black min-w-[20px]">
              {unreadMessages > 9 ? '9+' : unreadMessages}
            </span>
          )}
        </Link>
        
        {userProfile && <Link href={`/profile/${userProfile.username}`}><User size={26} className="hover:text-white transition" /></Link>}
      </nav>
    </>
  );
}