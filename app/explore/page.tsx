"use client";

import { useState, useEffect } from "react";
import { supabase } from "../supabase";
import { useRouter } from "next/navigation";
import { Search, UserPlus, UserCheck } from "lucide-react";
import Link from "next/link";
import { Toaster, toast } from "sonner";

export default function ExplorePage() {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [following, setFollowing] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    init();
  }, []);

  const init = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return router.push("/login");
    setCurrentUser(session.user);

    // Fetch all profiles
    const { data: profileData } = await supabase.from("profiles").select("*").neq("id", session.user.id);
    if (profileData) setProfiles(profileData);

    // Fetch who I am following
    const { data: followData } = await supabase.from("follows").select("following_id").eq("follower_id", session.user.id);
    if (followData) setFollowing(followData.map(f => f.following_id));

    setLoading(false);
  };

  const toggleFollow = async (targetId: string) => {
    if (!currentUser) return;
    const isFollowing = following.includes(targetId);

    if (isFollowing) {
      // Unfollow
      setFollowing(following.filter(id => id !== targetId));
      await supabase.from("follows").delete().match({ follower_id: currentUser.id, following_id: targetId });
    } else {
      // Follow
      setFollowing([...following, targetId]);
      await supabase.from("follows").insert([{ follower_id: currentUser.id, following_id: targetId }]);
      toast.success("Followed user!");
    }
  };

  const filteredProfiles = profiles.filter(p => 
    p.username.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
      <Toaster position="top-center" richColors />
      <div className="flex justify-center mx-auto min-h-screen max-w-[1265px] w-full">
        
        {/* Left Sidebar (Placeholder to keep layout centered) */}
        <aside className="hidden md:flex flex-col w-[68px] lg:w-[275px] p-2 lg:p-4 sticky top-0 h-screen border-r border-gray-800 flex-shrink-0">
          <Link href="/" className="p-3 hover:bg-gray-900 rounded-xl cursor-pointer flex items-center gap-4 text-white transition w-fit lg:w-full">
            <span className="text-2xl font-black">←</span> <span className="hidden lg:block text-lg font-bold">Back</span>
          </Link>
        </aside>

        {/* Main Explore Content */}
        <main className="flex-1 max-w-[600px] border-r border-gray-800 min-h-screen">
          <header className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
              <input 
                type="text" 
                placeholder="Search KOKO" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-900 border border-transparent focus:border-green-500 focus:bg-black rounded-full py-3 pl-12 pr-4 text-white outline-none transition"
              />
            </div>
          </header>

          <div>
            {loading ? (
              <div className="p-8 text-center text-gray-500">Loading users...</div>
            ) : filteredProfiles.length === 0 ? (
              <div className="p-8 text-center text-gray-500">No users found.</div>
            ) : (
              filteredProfiles.map(profile => {
                const isFollowing = following.includes(profile.id);
                return (
                  <div key={profile.id} className="p-4 border-b border-gray-800 flex items-center justify-between hover:bg-gray-900/30 transition cursor-pointer">
                    <Link href={`/profile/${profile.username}`} className="flex items-center gap-3">
                      <img src={profile.avatar_url || "/logo.png"} alt="User" className="w-12 h-12 rounded-full object-cover bg-gray-700" />
                      <div>
                        <p className="font-bold text-white hover:underline">{profile.full_name}</p>
                        <p className="text-gray-500">@{profile.username}</p>
                        {profile.bio && <p className="text-gray-400 text-sm mt-1 line-clamp-1">{profile.bio}</p>}
                      </div>
                    </Link>
                    
                    <button 
                      onClick={() => toggleFollow(profile.id)}
                      className={`px-4 py-1.5 rounded-full font-bold transition flex items-center gap-2 ${
                        isFollowing ? "border border-gray-600 text-white hover:bg-red-500/10 hover:text-red-500 hover:border-red-500" : "bg-white text-black hover:bg-gray-200"
                      }`}
                    >
                      {isFollowing ? "Following" : "Follow"}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </main>
      </div>
    </>
  );
}