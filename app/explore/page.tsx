"use client";

import { useState, useEffect, Suspense } from "react";
import { supabase } from "../supabase";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Search, X } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

function ExploreContent() {
  const [searchQuery, setSearchQuery] = useState("");
  const [profiles, setProfiles] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlTag = searchParams.get('tag');

  useEffect(() => {
    // If we came from clicking a trend on the home page (e.g., ?tag=trending)
    if (urlTag) {
      setSearchQuery(`#${urlTag}`);
    }
    init();
  }, [urlTag]);

  // Debounce the search
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchQuery.trim()) {
        performSearch(searchQuery);
      } else {
        setProfiles([]);
        setPosts([]);
      }
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const init = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) setCurrentUser(session.user);
  };

  const performSearch = async (query: string) => {
    setLoading(true);
    
    // Clean the query for user search (remove the # symbol)
    const cleanUserQuery = query.replace('#', '');
    
    // 1. Search Users (Only if it's NOT a hashtag search)
    if (!query.startsWith('#')) {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .or(`username.ilike.%${cleanUserQuery}%,full_name.ilike.%${cleanUserQuery}%`)
        .limit(5);
      if (profileData) setProfiles(profileData);
    } else {
      setProfiles([]); // Don't show users if searching for a hashtag
    }

    // 2. Search Posts
    const { data: postData } = await supabase
      .from('posts')
      .select(`*, likes (user_id), replies (id), reposts (user_id)`)
      .ilike('content', `%${query}%`) // Search for the exact text (e.g., %#trending%)
      .order('created_at', { ascending: false })
      .limit(20);

    if (postData) setPosts(postData);
    
    setLoading(false);
  };

  const handleFollowToggle = async (e: React.MouseEvent, targetUserId: string) => {
    e.preventDefault();
    if (!currentUser) return;

    const { error } = await supabase.from('follows').insert([{ follower_id: currentUser.id, following_id: targetUserId }]);
    
    if (!error) {
      toast.success("Followed user!");
      performSearch(searchQuery); 
    } else {
      await supabase.from('follows').delete().match({ follower_id: currentUser.id, following_id: targetUserId });
      toast.success("Unfollowed user!");
      performSearch(searchQuery);
    }
  };

  const isSearching = searchQuery.trim().length > 0;

  return (
    <div className="flex justify-center mx-auto min-h-screen max-w-[1265px] w-full bg-black">
      {/* LEFT SIDEBAR */}
      <aside className="hidden md:flex flex-col w-[68px] lg:w-[275px] p-2 lg:p-4 sticky top-0 h-screen border-r border-gray-800 flex-shrink-0">
        <button onClick={() => router.push("/")} className="flex items-center gap-4 p-3 hover:bg-gray-900 rounded-full transition text-white w-fit lg:w-full">
          <ArrowLeft size={24} />
          <span className="hidden lg:block font-bold text-xl">Back</span>
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-[600px] border-r border-gray-800 min-h-screen">
        
        {/* SEARCH HEADER */}
        <div className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
            <input 
              type="text" 
              placeholder="Search KOKO" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-900 text-white pl-12 pr-10 py-3 rounded-full outline-none focus:ring-1 focus:ring-green-500 transition"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">
                <X size={18} />
              </button>
            )}
          </div>
        </div>

        {/* LOADING STATE */}
        {loading && (
          <div className="p-8 text-center text-gray-500">Searching...</div>
        )}

        {/* NO RESULTS STATE */}
        {!loading && isSearching && profiles.length === 0 && posts.length === 0 && (
          <div className="p-8 text-center text-gray-500">
            No results found for "{searchQuery}"
          </div>
        )}

        {/* USERS RESULTS */}
        {!loading && profiles.length > 0 && (
          <div className="border-b border-gray-800">
            <h3 className="px-4 py-3 font-bold text-white bg-gray-900/30">People</h3>
            {profiles.map(profile => (
              <Link href={`/profile/${profile.username}`} key={profile.id} className="p-4 border-b border-gray-800 flex items-center justify-between hover:bg-gray-900/50 transition">
                <div className="flex items-center gap-3">
                  <img src={profile.avatar_url || "/logo.png"} alt="User" className="w-10 h-10 rounded-full object-cover bg-gray-700" />
                  <div>
                    <p className="font-bold text-white leading-tight">{profile.full_name}</p>
                    <p className="text-gray-500 text-sm">@{profile.username}</p>
                  </div>
                </div>
                <button 
                  onClick={(e) => handleFollowToggle(e, profile.id)} 
                  className="bg-white text-black text-sm font-bold px-4 py-1.5 rounded-full hover:bg-gray-200 transition"
                >
                  Follow
                </button>
              </Link>
            ))}
          </div>
        )}

        {/* POSTS RESULTS */}
        {!loading && posts.length > 0 && (
          <div>
            <h3 className="px-4 py-3 font-bold text-white bg-gray-900/30">Posts</h3>
            {posts.map(post => (
              <Link href={`/post/${post.id}`} key={post.id} className="p-4 border-b border-gray-800 flex gap-3 hover:bg-gray-900/30 transition cursor-pointer block">
                <div className="w-10 h-10 rounded-full bg-gray-700 flex-shrink-0 overflow-hidden">
                  <img src={post.avatar_url || "/logo.png"} alt="User" className="w-full h-full object-cover" />
                </div>
                <div className="w-full">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{post.user_name}</span>
                    <span className="text-gray-500 text-sm">@{post.user_name.toLowerCase()}</span>
                  </div>
                  <p className="mt-1 text-[15px] text-white">{post.content}</p>
                  {post.image_url && (
                    <div className="mt-2 rounded-2xl overflow-hidden border border-gray-800">
                      <img src={post.image_url} alt="Post" className="w-full object-cover" />
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* DEFAULT STATE (When search is empty) */}
        {!isSearching && (
          <div className="p-8 text-center text-gray-500 mt-10">
            <Search size={48} className="mx-auto mb-4 opacity-50" />
            <h2 className="text-2xl font-bold text-white mb-2">Search KOKO</h2>
            <p>Look for users, posts, and trending hashtags.</p>
          </div>
        )}

      </main>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-white bg-black min-h-screen">Loading...</div>}>
      <ExploreContent />
    </Suspense>
  );
}