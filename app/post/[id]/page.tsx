import { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import PostClient from "./PostClient";

// Initialize Supabase for server-side metadata generation
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Tell Next.js to bypass static generation for this route
export const instant = false;

// Fetch the post data for metadata
async function getPost(id: string) {
  const numericId = Number(id);
  const { data, error } = await supabase
    .from("posts")
    .select("content, user_name, image_url")
    .eq("id", numericId)
    .single();
    
  if (error) return null;
  return data;
}

// THIS CREATES THE X-STYLE RICH PREVIEW
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const resolvedParams = await params;
  const post = await getPost(resolvedParams.id);

  if (!post) {
    return { title: "Post not found on KOKO" };
  }

  const title = `${post.user_name} on KOKO`;
  const description = post.content || "Check out this post on KOKO!";
  // Fallback to your KOKO logo if no image exists on the post
  const imageUrl = post.image_url || "https://koko-app-alpha.vercel.app/logo.png";

  return {
    metadataBase: new URL('https://koko-app-alpha.vercel.app'),
    title,
    description,
    openGraph: {
      title,
      description,
      url: `/post/${resolvedParams.id}`,
      siteName: "KOKO",
      images: [
        {
          url: imageUrl,
          width: 1200,   // Forces the huge preview
          height: 630,   // Forces the huge preview
          alt: "KOKO Post Image",
        },
      ],
      type: "article",
    },
    twitter: {
      card: "summary_large_image", // This makes X show the big image
      title,
      description,
      images: [imageUrl],
    },
  };
}

// THIS RENDERS THE PAGE
export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <PostClient />;
}