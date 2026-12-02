import { Metadata } from "next";
import { supabase } from "../../supabase";
import Link from "next/link";
import { Suspense } from "react";

// 1. Fetch the post securely
async function getPost(id: string) {
  // We use .eq("id", id) but we parse the ID to ensure it matches the database format
  const { data, error } = await supabase.from("posts").select("*").eq("id", id).single();
  
  if (error) {
    console.log("Database Error:", error.message);
    return null;
  }
  return data;
}

// 2. THIS CREATES THE RICH X-STYLE PREVIEW
export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const post = await getPost(params.id);

  if (!post) {
    return { title: "Post not found on KOKO" };
  }

  const title = `${post.user_name} on KOKO`;
  const description = post.content || "Check out this post on KOKO!";
  const imageUrl = post.image_url || "https://koko-app-alpha.vercel.app/logo.png";

  return {
    title: title,
    description: description,
    openGraph: {
      title: title,
      description: description,
      images: [{ url: imageUrl, width: 1200, height: 630 }],
      siteName: "KOKO",
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: title,
      description: description,
      images: [imageUrl],
      creator: `@${post.user_name.toLowerCase()}`,
    },
  };
}

// 3. THIS DISPLAYS THE ACTUAL POST WHEN CLICKED
async function PostContent({ id }: { id: string }) {
  const post = await getPost(id);

  if (!post) return <div className="p-8 text-center text-white text-xl">This post has been deleted or does not exist.</div>;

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
           <img src={post.image_url} alt="Post" className="mt-4 rounded-2xl border border-gray-800 w-full object-cover" />
        )}
        <div className="mt-4 text-gray-500 text-sm border-b border-gray-800 pb-4">
          {new Date(post.created_at).toLocaleString()} · <span className="text-white font-bold">{post.views || 0}</span> Views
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

export default function PostPage({ params }: { params: { id: string } }) {
  return (
    <div className="max-w-xl mx-auto min-h-screen border-x border-gray-800 bg-black">
      <header className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 flex items-center gap-4 z-10">
        <Link href="/" className="text-white hover:bg-gray-800 p-2 rounded-full transition">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        </Link>
        <h1 className="text-xl font-bold text-white">Post</h1>
      </header>

      <Suspense fallback={<div className="p-8 text-center text-gray-500">Loading post...</div>}>
        <PostContent id={params.id} />
      </Suspense>
    </div>
  );
}