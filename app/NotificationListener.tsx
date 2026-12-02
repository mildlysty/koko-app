"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { toast, Toaster } from "sonner";
import { useRouter } from "next/navigation";

export default function NotificationListener() {
  const [userId, setUserId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setUserId(session.user.id);
    });
  }, []);

  useEffect(() => {
    if (!userId) return;

    // 1. Standard Notifications (Likes, Follows, Replies)
    const notifChannel = supabase.channel(`global-notifs-${userId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, async (payload) => {
        const newNotif = payload.new as any;
        if (newNotif.user_id === userId) {
          // Skip 'message' type here, we handle it below to prevent duplicates
          if (newNotif.type !== 'message') {
            const { data: actor } = await supabase.from('profiles').select('full_name').eq('id', newNotif.actor_id).single();
            const actorName = actor?.full_name || "Someone";

            if (newNotif.type === 'like') toast(`${actorName} liked your post`, { icon: '❤️' });
            if (newNotif.type === 'reply') toast(`${actorName} replied to your post`, { icon: '💬' });
            if (newNotif.type === 'follow') toast(`${actorName} followed you`, { icon: '👤' });
          }
        }
      })
      .subscribe();

    // 2. Custom Message Popup (Exactly like X)
    const msgChannel = supabase.channel(`global-msgs-${userId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, async (payload) => {
        const newMsg = payload.new as any;
        
        if (newMsg.receiver_id === userId) {
          const { data: actor } = await supabase.from('profiles').select('full_name, username, avatar_url').eq('id', newMsg.sender_id).single();
          
          toast.custom((t) => (
            <div 
              onClick={() => {
                router.push(`/messages?user=${actor?.username}`);
                toast.dismiss(t);
              }}
              className="w-[350px] bg-black border border-gray-800 rounded-2xl p-4 flex gap-3 cursor-pointer hover:bg-gray-900 transition shadow-lg"
            >
              <img src={actor?.avatar_url || "/logo.png"} className="w-10 h-10 rounded-full object-cover" />
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center">
                  <p className="font-bold text-white text-sm truncate">{actor?.full_name || "User"}</p>
                  <p className="text-xs text-gray-500">now</p>
                </div>
                <p className="text-gray-400 text-sm truncate mt-1">{newMsg.content}</p>
              </div>
            </div>
          ), { position: "bottom-left", duration: 4000 });
        }
      })
      .subscribe();

    return () => { 
      supabase.removeChannel(notifChannel); 
      supabase.removeChannel(msgChannel);
    };
  }, [userId, router]);

  return <Toaster position="bottom-left" richColors />;
}   