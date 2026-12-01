"use client";
import { useState } from "react";
import { supabase } from "../supabase";
import { useRouter } from "next/navigation";
import { Mail, Lock, User, ArrowRight, Sparkles } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [message, setMessage] = useState("");
  const router = useRouter();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setMessage("");

    if (isForgotPassword) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });
      if (error) return setErrorMsg(error.message);
      return setMessage("Check your email for the reset link!");
    }

    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) return setErrorMsg(error.message);

      if (data.user) {
        const { error: profileError } = await supabase.from("profiles").insert([
          { id: data.user.id, username: username.toLowerCase(), full_name: username }
        ]);
        if (profileError) console.error("Profile creation error:", profileError.message);
      }
      alert("Account created! You can now log in.");
      setIsSignUp(false);
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return setErrorMsg(error.message);
      router.push("/"); 
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen w-full relative overflow-hidden bg-[#0a0a0a]">
      
      {/* --- ANIMATED BACKGROUND MESH GRADIENT --- */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-green-500/30 rounded-full blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-emerald-600/20 rounded-full blur-[120px]"></div>
      <div className="absolute top-[20%] right-[20%] w-[400px] h-[400px] bg-blue-500/20 rounded-full blur-[100px]"></div>

      {/* --- FLOATING "GHOST" POSTS (To simulate a live feed) --- */}
      <div className="absolute top-[15%] left-[10%] w-64 p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md hidden md:block opacity-40 rotate-[-6deg]">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-full bg-green-500/50"></div>
          <div className="h-3 w-20 bg-white/30 rounded"></div>
        </div>
        <div className="h-2 w-full bg-white/20 rounded mb-2"></div>
        <div className="h-2 w-3/4 bg-white/20 rounded"></div>
      </div>

      <div className="absolute bottom-[20%] right-[15%] w-72 p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md hidden md:block opacity-40 rotate-[8deg]">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-full bg-blue-500/50"></div>
          <div className="h-3 w-24 bg-white/30 rounded"></div>
        </div>
        <div className="h-2 w-full bg-white/20 rounded mb-2"></div>
        <div className="h-2 w-1/2 bg-white/20 rounded"></div>
      </div>

      {/* --- MAIN LOGIN GLASS CARD --- */}
      <div className="relative z-10 bg-black/40 backdrop-blur-3xl border border-white/10 p-8 sm:p-10 rounded-[2.5rem] w-full max-w-md shadow-[0_0_50px_rgba(0,0,0,0.8)]">
        
        <div className="flex flex-col items-center gap-3 mb-8">
          <div className="relative">
            <div className="absolute inset-0 bg-green-500 blur-xl opacity-50 rounded-full"></div>
            <img src="/logo.png" alt="Logo" className="relative w-20 h-20 rounded-full border-2 border-green-500/50 shadow-2xl" />
          </div>
          <h1 className="text-4xl font-black text-white tracking-widest drop-shadow-md mt-2">KOKO</h1>
          <p className="text-gray-400 text-sm flex items-center gap-1">
            <Sparkles size={14} className="text-green-500" /> The live social experience
          </p>
        </div>
        
        <h2 className="text-xl font-semibold mb-6 text-center text-white/90">
          {isForgotPassword ? "Reset Password" : isSignUp ? "Create your account" : "Welcome back"}
        </h2>
        
        {errorMsg && <p className="text-red-400 text-sm mb-4 text-center bg-red-500/10 border border-red-500/20 p-3 rounded-xl backdrop-blur-md">{errorMsg}</p>}
        {message && <p className="text-green-400 text-sm mb-4 text-center bg-green-500/10 border border-green-500/20 p-3 rounded-xl backdrop-blur-md">{message}</p>}

        <form onSubmit={handleAuth} className="space-y-4">
          {isSignUp && (
            <div className="relative group">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-green-500 transition-colors" size={20} />
              <input 
                type="text" 
                placeholder="Username" 
                required
                value={username} onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-white/5 border border-white/10 py-4 pl-12 pr-4 rounded-2xl outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500/50 text-white placeholder-gray-500 transition-all duration-300"
              />
            </div>
          )}
          
          <div className="relative group">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-green-500 transition-colors" size={20} />
            <input 
              type="email" 
              placeholder="Email address" 
              required
              value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white/5 border border-white/10 py-4 pl-12 pr-4 rounded-2xl outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500/50 text-white placeholder-gray-500 transition-all duration-300"
            />
          </div>

          {!isForgotPassword && (
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-green-500 transition-colors" size={20} />
              <input 
                type="password" 
                placeholder="Password" 
                required
                value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 py-4 pl-12 pr-4 rounded-2xl outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500/50 text-white placeholder-gray-500 transition-all duration-300"
              />
            </div>
          )}

          <button 
            type="submit" 
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-emerald-400 text-black font-bold text-lg py-4 rounded-2xl hover:from-green-400 hover:to-emerald-300 transition-all duration-300 shadow-[0_0_25px_rgba(34,197,94,0.4)] hover:shadow-[0_0_35px_rgba(34,197,94,0.6)] transform hover:-translate-y-1 mt-4"
          >
            {isForgotPassword ? "Send Reset Link" : isSignUp ? "Sign Up" : "Log In"}
            <ArrowRight size={20} />
          </button>
        </form>

        <div className="mt-8 text-center space-y-4">
          {!isForgotPassword && (
            <p className="text-gray-400 text-sm cursor-pointer hover:text-white transition-colors" onClick={() => setIsSignUp(!isSignUp)}>
              {isSignUp ? "Already have an account? Log in" : "Don't have an account? Sign up"}
            </p>
          )}
          <p className="text-gray-500 text-sm cursor-pointer hover:text-green-400 transition-colors" onClick={() => { setIsForgotPassword(!isForgotPassword); setIsSignUp(false); setErrorMsg(""); setMessage(""); }}>
            {isForgotPassword ? "Back to login" : "Forgot your password?"}
          </p>
        </div>
      </div>
    </div>
  );
}