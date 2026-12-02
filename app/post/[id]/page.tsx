import { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Tells Next.js 16 to bypass static generation for this route
export const instant = false;

async function getPost(id: string) {
  const numericId = Number(id); 
  
  const { data, error } = await supabase
    .from("posts")
    .select("*")
    .eq("id", numericId)
    .single();
    
  if (error) {
    return { error: error.message, details: error.details, hint: error.hint };
  }
  return data;
}

// THIS CREATES THE PREMIUM X-STYLE PREVIEW
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const resolvedParams = await params;
  const post = await getPost(resolvedParams.id);

  if (!post || post.error) {
    return { title: "Post not found on KOKO" };
  }

  const title = `${post.user_name} on KOKO`;
  const rawDescription = post.content || "Check out this post on KOKO!";
  const description = `${rawDescription} - Read more and join the conversation on KOKO, the new live social feed app.`;
  
  // Use the post image if it exists, otherwise use the KOKO logo
  const imageUrl = post.image_url || "https://koko-app-alpha.vercel.app/logo.png";

  return {
    title: title,
    description: description,
    openGraph: {
      title: title,
      description: description,
      images: [{ url: imageUrl }],
      siteName: "KOKO",
      type: "article",
    },
    twitter: {
      // summary_large_image makes the preview huge and attractive like X
      card: "summary_large_image", 
      title: title,
      description: description,
      images: [imageUrl],
      creator: `@${post.user_name.toLowerCase()}`,
    },
  };
}

// THIS DISPLAYS THE ACTUAL POST
async function PostContent({ id }: { id: string }) {
  const post = await getPost(id);

  if (!post) {
    return <div className="p-8 text-center text-white text-xl">This post has been deleted or does not exist.</div>;
  }

  if (post.error) {
    return (
      <div className="p-8 text-center text-red-500 text-lg">
        <p className="font-bold">Database Error:</p>
        <p>{post.error}</p>
      </div>
    );
  }

  // Format the time exactly like X: "9:44 AM · Dec 2, 2026"
  const timeString = new Date(post.created_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const dateString = new Date(post.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="p-4 flex gap-3">
      <img src={post.avatar_url || "/logo.png"} alt="User" className="w-12 h-12 rounded-full object-cover bg-gray-700" />
      <div className="w-full">
        <div className="flex items-center gap-1">
          <span className="font-bold text-white text-lg hover:underline cursor-pointer">{post.user_name}</span>
          <span className="text-gray-500">@{post.user_name.toLowerCase()}</span>
        </div>
        <p className="mt-2 text-xl leading-relaxed text-white whitespace-pre-wrap">{post.content}</p>
        
        {post.image_url && (
           <img src={post.image_url} alt="Post" className="mt-4 rounded-2xl border border-gray-800 w-full object-cover max-h-[500px]" />
        )}
        
        {/* X-Style Timestamp */}
        <div className="mt-4 text-gray-500 text-sm border-b border-gray-800 pb-4">
          {timeString} · {dateString} · <span className="text-white font-bold">{post.views || 0}</span> Views
        </div>
        
        <div className="mt-4 flex justify-center">
           <Link href="/" className="bg-green-500 text-black font-bold px-6 py-2 rounded-full hover:bg-green-400 transition">
             Open in KOKO App
           </Link>
        </div>
      </div>
    </div>
  );
}

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;

  return (
    <div className="max-w-xl mx-auto min-h-screen border-x border-gray-800 bg-black">
      <header className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 flex items-center gap-4 z-10">
        <Link href="/" className="text-white hover:bg-gray-800 p-2 rounded-full transition">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        </Link>
        <h1 className="text-xl font-bold text-white">Post</h1>
      </header>

      <Suspense fallback={<div className="p-8 text-center text-gray-500">Loading post...</div>}>
        <PostContent id={resolvedParams.id} />
      </Suspense>
    </div>
  );
}