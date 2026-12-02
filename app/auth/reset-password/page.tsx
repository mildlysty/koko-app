"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../supabase"; 
import { useRouter } from "next/navigation";
import { Lock, ArrowRight, Loader2, Sparkles, CheckCircle2, AlertCircle } from "lucide-react";
import { toast, Toaster } from "sonner";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [success, setSuccess] = useState(false);
  const [petals, setPetals] = useState<any[]>([]);
  const router = useRouter();

  useEffect(() => {
    // 1. Generate the petals
    const newPetals = Array.from({ length: 15 }).map(() => ({
      left: Math.random() * 100,
      size: Math.random() * 10 + 10,
      duration: Math.random() * 5 + 5,
      delay: Math.random() * 5,
      opacity: Math.random() * 0.5 + 0.3,
    }));
    setPetals(newPetals);

    // 2. Check URL for Supabase errors (like expired links)
    const hash = window.location.hash;
    if (hash.includes("error=access_denied") || hash.includes("error_description")) {
      setErrorMsg("This password reset link is invalid or has expired. Please request a new one.");
    }
  }, []);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error("Passwords do not match!");
      return;
    }
    
    setLoading(true);
    setErrorMsg("");

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setErrorMsg(error.message);
      toast.error(error.message);
    } else {
      setSuccess(true);
      toast.success("Password updated successfully!");
      setTimeout(() => {
        router.push("/login");
      }, 2000); // Redirect after 2 seconds
    }
    setLoading(false);
  };

  return (
    <>
      <Toaster position="top-center" richColors />
      
      <div className="flex flex-col items-center justify-center min-h-screen w-full relative overflow-hidden bg-[#FDFBF7]">
        
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes fall {
            0% { transform: translateY(-10vh) translateX(0) rotate(0deg); opacity: 0; }
            10% { opacity: 0.8; }
            100% { transform: translateY(110vh) translateX(100px) rotate(360deg); opacity: 0; }
          }
          @keyframes slowZoom {
            0% { transform: scale(1); }
            50% { transform: scale(1.1); }
            100% { transform: scale(1); }
          }
          .petal {
            position: absolute;
            background: #ffb7c5;
            border-radius: 15px 0 15px 0;
            box-shadow: 0 0 10px rgba(255, 183, 197, 0.5);
            animation: fall linear infinite;
          }
          .bg-image { animation: slowZoom 30s ease-in-out infinite; }
        `}} />

        {/* THE BACKGROUND IMAGE IS BACK */}
        <div 
          className="bg-image absolute inset-0 bg-cover bg-center z-0 opacity-80"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1522383225653-ed111181a951?q=80&w=2076&auto=format&fit=crop')" }}
        ></div>

        <div className="absolute inset-0 bg-gradient-to-b from-[#FDFBF7]/60 via-transparent to-[#FDFBF7]/90 z-0"></div>

        {petals.map((petal, i) => (
          <div key={i} className="petal z-10" style={{ left: `${petal.left}%`, width: `${petal.size}px`, height: `${petal.size}px`, animationDuration: `${petal.duration}s`, animationDelay: `${petal.delay}s`, opacity: petal.opacity }}></div>
        ))}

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

          {errorMsg && (
            <div className="text-red-600 text-sm mb-4 text-center bg-red-500/10 border border-red-500/20 p-3 rounded-xl backdrop-blur-md font-medium flex items-center justify-center gap-2">
              <AlertCircle size={16} /> {errorMsg}
            </div>
          )}

          {success ? (
            <div className="text-green-700 text-center bg-green-500/10 border border-green-500/20 p-6 rounded-2xl backdrop-blur-md font-medium flex flex-col items-center gap-3">
              <CheckCircle2 size={40} className="text-green-600" />
              <p className="text-lg">Password Updated!</p>
              <p className="text-sm text-green-600/80">Redirecting you to login...</p>
            </div>
          ) : (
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
                disabled={loading || !!errorMsg}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white font-bold text-lg py-4 rounded-2xl hover:from-green-400 hover:to-emerald-400 transition-all duration-300 shadow-[0_10px_20px_rgba(34,197,94,0.3)] hover:shadow-[0_15px_30px_rgba(34,197,94,0.5)] transform hover:-translate-y-1 mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? <Loader2 className="animate-spin" size={20} /> : "Update Password"}
                {!loading && <ArrowRight size={20} />}
              </button>
            </form>
          )}

          {errorMsg && (
             <div className="mt-6 text-center">
               <button onClick={() => router.push("/login")} className="text-gray-700 text-sm font-bold hover:text-green-700 underline">
                 Back to Login
               </button>
             </div>
          )}

        </div>
      </div>
    </>
  );
}