"use client";

import { useState, useEffect } from "react";
import { supabase } from "../supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Heart,
  MessageCircle,
  UserPlus,
  Repeat,
  Bell,
  Home as HomeIcon,
  Search,
  Mail,
  User,
  Bookmark,
  LogOut,
} from "lucide-react";
import { toast, Toaster } from "sonner";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const router = useRouter();

  useEffect(() => {
    checkUser();
  }, []);

  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel("live-notifications-page")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (payload.new.type !== "message") {
            fetchNotifications();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const checkUser = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      router.push("/login");
      return;
    }

    setUserId(session.user.id);

    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", session.user.id)
      .single();

    if (profile) {
      setUserProfile(profile);
    }

    await fetchNotifications();
  };

  const fetchNotifications = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("notifications")
      .select(`
        *,
        actor:actor_id (username, full_name, avatar_url)
      `)
      .eq("user_id", session.user.id)
      .neq("type", "message")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Fetch notifications error:", error);
      toast.error("Failed to load notifications.");
      setLoading(false);
      return;
    }

    if (data) {
      setNotifications(data);
      setUnreadCount(data.filter((n) => !n.is_read).length);
    }

    setLoading(false);
  };

  const markAsRead = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) return;

    // Mark all unread non-message notifications as read.
    const { error: updateError } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", session.user.id)
      .eq("is_read", false)
      .neq("type", "message");

    if (updateError) {
      console.error("Mark notifications read error:", updateError);
      toast.error("Could not update notifications.");
      return;
    }

    // Delete read non-message notifications.
    // This preserves your original "Clear all read" behavior.
    const { error: deleteError } = await supabase
      .from("notifications")
      .delete()
      .eq("user_id", session.user.id)
      .eq("is_read", true)
      .neq("type", "message");

    if (deleteError) {
      console.error("Delete notifications error:", deleteError);
      toast.error("Notifications marked as read, but could not be cleared.");
      await fetchNotifications();
      return;
    }

    setNotifications([]);
    setUnreadCount(0);

    toast.success("Notifications cleared!");
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "like":
        return (
          <Heart
            size={24}
            className="text-pink-500"
            fill="currentColor"
          />
        );

      case "reply":
        return (
          <MessageCircle
            size={24}
            className="text-blue-400"
            fill="currentColor"
          />
        );

      case "follow":
        return <UserPlus size={24} className="text-green-500" />;

      case "repost":
        return <Repeat size={24} className="text-green-500" />;

      default:
        return <Bell size={24} className="text-gray-400" />;
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-500 bg-black min-h-screen">
        Loading...
      </div>
    );
  }

  return (
    <div className="flex justify-center mx-auto min-h-screen max-w-[1265px] w-full bg-black">
      <Toaster position="bottom-left" richColors />

      {/* LEFT SIDEBAR */}
      <aside className="hidden md:flex flex-col w-[68px] lg:w-[275px] p-2 lg:p-4 sticky top-0 h-screen justify-between border-r border-gray-800 flex-shrink-0">
        <div>
          <div className="flex items-center gap-3 mb-6 px-2 cursor-pointer justify-center lg:justify-start">
            <img
              src="/logo.png"
              alt="KOKO"
              className="w-10 h-10 rounded-xl object-cover"
            />

            <h1 className="text-2xl font-black tracking-widest hidden lg:block text-white">
              KOKO
            </h1>
          </div>

          <nav className="space-y-2 text-lg font-medium">
            <Link
              href="/"
              className="p-3 hover:bg-gray-900 rounded-full lg:rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 w-fit lg:w-full transition"
            >
              <HomeIcon size={26} />
              <span className="hidden lg:block">Home</span>
            </Link>

            <Link
              href="/explore"
              className="p-3 hover:bg-gray-900 rounded-full lg:rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 w-fit lg:w-full transition"
            >
              <Search size={26} />
              <span className="hidden lg:block">Explore</span>
            </Link>

            <Link
              href="/notifications"
              className="p-3 bg-gray-900 text-green-500 rounded-full lg:rounded-xl cursor-pointer flex items-center gap-4 w-fit lg:w-full transition"
            >
              <div className="relative">
                <Bell size={26} />

                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-green-500 text-black text-[10px] font-bold px-1.5 h-5 flex items-center justify-center rounded-full min-w-[20px]">
                    {unreadCount > 20 ? "20+" : unreadCount}
                  </span>
                )}
              </div>

              <span className="hidden lg:block">Notifications</span>
            </Link>

            <Link
              href="/messages"
              className="relative p-3 hover:bg-gray-900 rounded-full lg:rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 w-fit lg:w-full transition"
            >
              <Mail size={26} />
              <span className="hidden lg:block">Messages</span>
            </Link>

            <Link
              href="/bookmarks"
              className="p-3 hover:bg-gray-900 rounded-full lg:rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 w-fit lg:w-full transition"
            >
              <Bookmark size={26} />
              <span className="hidden lg:block">Bookmarks</span>
            </Link>

            {userProfile && (
              <Link
                href={`/profile/${userProfile.username}`}
                className="p-3 hover:bg-gray-900 rounded-full lg:rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 w-fit lg:w-full transition"
              >
                <User size={26} />
                <span className="hidden lg:block">Profile</span>
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center justify-between p-3 hover:bg-gray-900 rounded-full cursor-pointer transition mb-4">
          <div className="flex items-center gap-3">
            <img
              src={userProfile?.avatar_url || "/logo.png"}
              alt="User"
              className="w-10 h-10 rounded-full object-cover bg-gray-700"
            />

            <div className="hidden lg:block">
              <p className="font-bold text-sm text-white">
                {userProfile?.full_name}
              </p>
              <p className="text-gray-500 text-sm">
                @{userProfile?.username}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="text-gray-500 hover:text-red-500 transition p-2 hidden lg:block"
          >
            <LogOut size={20} />
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-[600px] border-r border-gray-800 min-h-screen">
        <div className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="hover:bg-gray-900 p-2 rounded-full transition text-white md:hidden"
            >
              <ArrowLeft size={20} />
            </Link>

            <h2 className="text-xl font-bold text-white">Notifications</h2>
          </div>

          <button
            onClick={markAsRead}
            className="text-green-500 text-sm font-bold hover:underline"
          >
            Clear all read
          </button>
        </div>

        <div>
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No new notifications.
            </div>
          ) : (
            notifications.map((notif) => {
              const actorName = notif.actor?.full_name || "Someone";
              const actorUsername = notif.actor?.username || "user";
              const actorAvatar = notif.actor?.avatar_url || "/logo.png";

              return (
                <Link
                  href={
                    notif.post_id
                      ? `/post/${notif.post_id}`
                      : `/profile/${actorUsername}`
                  }
                  key={notif.id}
                  className={`p-4 border-b border-gray-800 flex gap-3 hover:bg-gray-900/30 transition cursor-pointer ${
                    !notif.is_read ? "bg-green-500/5" : ""
                  }`}
                >
                  <div className="w-10 flex justify-end pt-1">
                    {getIcon(notif.type)}
                  </div>

                  <div className="w-full">
                    <div className="flex items-center gap-2">
                      <img
                        src={actorAvatar}
                        alt="User"
                        className="w-8 h-8 rounded-full object-cover"
                      />

                      <span className="font-bold text-white">
                        {actorName}
                      </span>

                      <span className="text-gray-500 text-sm">
                        @{actorUsername}
                      </span>

                      {!notif.is_read && (
                        <div className="w-2 h-2 rounded-full bg-green-500 ml-auto" />
                      )}
                    </div>

                    <p className="mt-2 text-[15px] text-gray-300">
                      {notif.type === "like" && "liked your post."}
                      {notif.type === "reply" && "replied to your post."}
                      {notif.type === "follow" && "followed you."}
                      {notif.type === "repost" && "reposted your post."}
                    </p>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}