"use client";

import { useState, useEffect } from "react";
import { supabase } from "../supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Heart, MessageCircle, UserPlus, Repeat, Bell } from "lucide-react";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchNotifications();

    // LIVE NOTIFICATION LISTENER
    const channel = supabase.channel('live-notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, () => {
        fetchNotifications();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchNotifications = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return router.push("/login");

    // Fetch notifications and join with the actor's profile details
    const { data } = await supabase
      .from("notifications")
      .select(`
        *,
        actor:actor_id (username, full_name, avatar_url)
      `)
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false });

    if (data) setNotifications(data);
    setLoading(false);
  };

  const markAsRead = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    await supabase.from("notifications").update({ is_read: true }).eq("user_id", session.user.id).eq("is_read", false);
    fetchNotifications(); // Refresh to remove the blue dot
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'like': return <Heart size={24} className="text-pink-500" fill="currentColor" />;
      case 'reply': return <MessageCircle size={24} className="text-blue-400" fill="currentColor" />;
      case 'follow': return <UserPlus size={24} className="text-green-500" />;
      case 'repost': return <Repeat size={24} className="text-green-500" />;
      default: return <Bell size={24} className="text-gray-400" />;
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading Notifications...</div>;

  return (
    <div className="w-full max-w-[600px] mx-auto border-r border-l border-gray-800 min-h-screen pb-20 bg-black">
      <div className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="hover:bg-gray-900 p-2 rounded-full transition text-white">
            <ArrowLeft size={20} />
          </button>
          <h2 className="text-xl font-bold text-white">Notifications</h2>
        </div>
        <button onClick={markAsRead} className="text-green-500 text-sm font-bold hover:underline">Mark all as read</button>
      </div>

      <div>
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No notifications yet.</div>
        ) : (
          notifications.map((notif) => (
            <Link 
              href={notif.post_id ? `/post/${notif.post_id}` : `/profile/${notif.actor.username}`} 
              key={notif.id} 
              className={`p-4 border-b border-gray-800 flex gap-3 hover:bg-gray-900/30 transition cursor-pointer ${!notif.is_read ? "bg-green-500/5" : ""}`}
            >
              <div className="w-10 flex justify-end pt-1">
                {getIcon(notif.type)}
              </div>
              <div className="w-full">
                <div className="flex items-center gap-2">
                  <img src={notif.actor.avatar_url || "/logo.png"} alt="User" className="w-8 h-8 rounded-full object-cover" />
                  <span className="font-bold text-white">{notif.actor.full_name}</span>
                  <span className="text-gray-500 text-sm">@{notif.actor.username}</span>
                  {!notif.is_read && <div className="w-2 h-2 rounded-full bg-green-500 ml-auto"></div>}
                </div>
                <p className="mt-2 text-[15px] text-gray-300">
                  {notif.type === 'like' && "liked your post."}
                  {notif.type === 'reply' && "replied to your post."}
                  {notif.type === 'follow' && "followed you."}
                  {notif.type === 'repost' && "reposted your post."}
                </p>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}