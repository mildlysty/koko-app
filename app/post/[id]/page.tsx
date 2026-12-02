import { Metadata } from "next";
import { supabase } from "../../supabase"; // Make sure this path is correct
import Link from "next/link";
import { Suspense } from "react";

// 1. This creates the amazing preview when pasting the link on WhatsApp, X, iMessage, etc.
export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const { data: post } = await supabase.from("posts").select("*").eq("id", params.id).single();

  if (!post) return { title: "Post not found on KOKO" };

  const title = `${post.user_name} on KOKO`;
  const description = post.content || "Check out this post on KOKO!";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: post.image_url ? [post.image_url] : ["/logo.png"],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: post.image_url ? [post.image_url] : ["/logo.png"],
    },
  };
}

// 2. This loads the actual post content
async function PostContent({ id }: { id: string }) {
  const { data: post } = await supabase.from("posts").select("*").eq("id", id).single();

  if (!post) return <div className="p-8 text-center text-white">Post not found.</div>;

  return (
    <div className="p-4 border-b border-gray-800 flex gap-3">
      <img src={post.avatar_url || "/logo.png"} alt="User" className="w-12 h-12 rounded-full object-cover bg-gray-700" />
      <div>
        <div className="flex items-center gap-1">
          <span className="font-bold text-white text-lg">{post.user_name}</span>
          <span className="text-gray-500">@{post.user_name.toLowerCase()}</span>
        </div>
        <p className="mt-2 text-xl leading-relaxed text-white">{post.content}</p>
        {post.image_url && (
           <img src={post.image_url} alt="Post" className="mt-4 rounded-2xl border border-gray-800" />
        )}
        <div className="mt-4 text-gray-500 text-sm">
          {new Date(post.created_at).toLocaleString()}
        </div>
      </div>
    </div>
  );
}

// 3. This displays the page and uses Suspense to fix the Vercel error
export default function PostPage({ params }: { params: { id: string } }) {
  return (
    <div className="max-w-xl mx-auto min-h-screen border-x border-gray-800 bg-black">
      <header className="sticky top-0 bg-black/80 backdrop-blur-xl p-4 border-b border-gray-800 flex items-center gap-4 z-10">
        <Link href="/" className="text-white hover:bg-gray-800 p-2 rounded-full transition">← Back</Link>
        <h1 className="text-xl font-bold text-white">Post</h1>
      </header>

      <Suspense fallback={<div className="p-8 text-center text-gray-500">Loading post...</div>}>
        <PostContent id={params.id} />
      </Suspense>
    </div>
  );
}