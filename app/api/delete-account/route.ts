import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { userId } = await req.json();

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // We use the Service Role Key here to bypass RLS and delete the user from Auth
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!, // <-- MUST BE IN YOUR ENV FILE
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    // Deleting the user from auth.users will automatically cascade delete
    // their profile, posts, likes, follows, and messages (if you set up Cascades in SQL)
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}