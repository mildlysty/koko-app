import { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import PostClient from "./PostClient";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const resolvedParams = await params;
  const postId = Number(resolvedParams.id);
  
  const { data: post } = await supabase.from("posts").select("content, user_name, image_url").eq("id", postId).single();

  if (!post) return { title: "Post not found on KOKO" };

  const title = `${post.user_name} on KOKO`;
  const description = post.content || "Check out this post on KOKO!";
  const imageUrl = post.image_url || "https://koko-app-alpha.vercel.app/logo.png";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: imageUrl, width: 1200, height: 630 }],
      siteName: "KOKO",
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <PostClient />;
}