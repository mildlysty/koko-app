"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../supabase"; // Make sure this path is correct
import { useRouter } from "next/navigation";
import { Lock, ArrowRight, Loader2, Sparkles } from "lucide-react";
import { toast, Toaster } from "sonner";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [isRecovery, setIsRecovery] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Supabase puts a #access_token in the URL hash when you click the email link.
    // We listen for the auth state change to confirm the user is in "recovery" mode.
    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsRecovery(true);
      }
    });
  }, []);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error("Passwords do not match!");
      return;
    }
    
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Password updated successfully! You can now log in.");
      await supabase.auth.signOut();
      router.push("/login");
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen w-full relative overflow-hidden bg-[#FDFBF7]">
      <Toaster position="top-center" richColors />
      
      <div className="absolute inset-0 bg-gradient-to-b from-[#FDFBF7]/60 via-transparent to-[#FDFBF7]/90 z-0"></div>

      <div className="relative z-20 bg-white/30 backdrop-blur-2xl border border-white/50 p-8 sm:p-10 rounded-[2.5rem] w-full max-w-md shadow-[0_20px_50px_rgba(0,0,0,0.1)]">
        
        <div className="flex flex-col items-center gap-3 mb-8">
          <div className="relative">
            <div className="absolute inset-0 bg-green-400 blur-xl opacity-40 rounded-full"></div>
            <img src="/logo.png" alt="Logo" className="relative w-20 h-20 rounded-full border-2 border-white shadow-lg" />
          </div>
          <h1 className="text-4xl font-black text-gray-800 tracking-widest drop-shadow-sm mt-2">KOKO</h1>
          <p className="text-gray-600 text-sm flex items-center gap-1 font-medium">
            <Sparkles size={14} className="text-green-600" /> Reset your password
          </p>
        </div>

        <form onSubmit={handleUpdatePassword} className="space-y-4">
          <div className="relative group">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-green-600 transition-colors" size={20} />
            <input 
              type="password" 
              placeholder="New Password" 
              required 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              className="w-full bg-white/50 border border-white/60 py-4 pl-12 pr-4 rounded-2xl outline-none focus:ring-2 focus:ring-green-500/50 text-gray-800 transition-all font-medium" 
            />
          </div>

          <div className="relative group">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-green-600 transition-colors" size={20} />
            <input 
              type="password" 
              placeholder="Confirm New Password" 
              required 
              value={confirmPassword} 
              onChange={(e) => setConfirmPassword(e.target.value)} 
              className="w-full bg-white/50 border border-white/60 py-4 pl-12 pr-4 rounded-2xl outline-none focus:ring-2 focus:ring-green-500/50 text-gray-800 transition-all font-medium" 
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white font-bold text-lg py-4 rounded-2xl hover:from-green-400 hover:to-emerald-400 transition-all duration-300 shadow-[0_10px_20px_rgba(34,197,94,0.3)] hover:shadow-[0_15px_30px_rgba(34,197,94,0.5)] transform hover:-translate-y-1 mt-4 disabled:opacity-50"
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : "Update Password"}
            {!loading && <ArrowRight size={20} />}
          </button>
        </form>
      </div>
    </div>
  );
}