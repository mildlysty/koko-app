"use client";
import { useState } from "react";
import { supabase } from "../supabase";
import { useRouter } from "next/navigation";
import { Mail, Lock, User, ArrowRight } from "lucide-react"; // Added icons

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
    <div 
      className="flex flex-col items-center justify-center min-h-screen w-full bg-cover bg-center relative p-4"
      // Using a stunning, high-quality image from Unsplash directly
      style={{ backgroundImage: "url('https://images.unsplash.com/photo-1497935586351-b67a49e012bf?q=80&w=2071&auto=format&fit=crop')" }}
    >
      {/* Dark gradient overlay so the text pops */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#0F172A]/90 via-[#0F172A]/60 to-black/80 z-0"></div>

      {/* Glassmorphism Card */}
      <div className="relative z-10 bg-white/5 backdrop-blur-2xl border border-white/10 p-8 sm:p-10 rounded-[2.5rem] w-full max-w-md shadow-[0_8px_32px_0_rgba(0,0,0,0.6)]">
        
        <div className="flex flex-col items-center gap-4 mb-8">
          <img src="/logo.png" alt="Logo" className="w-20 h-20 rounded-full shadow-[0_0_30px_rgba(34,197,94,0.5)] border-2 border-green-500/50" />
          <h1 className="text-4xl font-black text-white tracking-widest drop-shadow-lg">KOKO</h1>
          <p className="text-gray-300 text-sm">Where the world connects.</p>
        </div>
        
        <h2 className="text-xl font-semibold mb-6 text-center text-white">
          {isForgotPassword ? "Reset Password" : isSignUp ? "Create your account" : "Welcome back"}
        </h2>
        
        {errorMsg && <p className="text-red-400 text-sm mb-4 text-center bg-red-500/10 border border-red-500/20 p-3 rounded-xl backdrop-blur-md">{errorMsg}</p>}
        {message && <p className="text-green-400 text-sm mb-4 text-center bg-green-500/10 border border-green-500/20 p-3 rounded-xl backdrop-blur-md">{message}</p>}

        <form onSubmit={handleAuth} className="space-y-5">
          {isSignUp && (
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="text" 
                placeholder="Username" 
                required
                value={username} onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-black/30 border border-white/10 py-4 pl-12 pr-4 rounded-xl outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-white placeholder-gray-400 transition-all duration-300"
              />
            </div>
          )}
          
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="email" 
              placeholder="Email address" 
              required
              value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-black/30 border border-white/10 py-4 pl-12 pr-4 rounded-xl outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-white placeholder-gray-400 transition-all duration-300"
            />
          </div>

          {!isForgotPassword && (
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="password" 
                placeholder="Password" 
                required
                value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-black/30 border border-white/10 py-4 pl-12 pr-4 rounded-xl outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-white placeholder-gray-400 transition-all duration-300"
              />
            </div>
          )}

          <button 
            type="submit" 
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-emerald-600 text-black font-bold py-4 rounded-xl hover:from-green-400 hover:to-emerald-500 transition-all duration-300 shadow-[0_0_20px_rgba(34,197,94,0.4)] hover:shadow-[0_0_30px_rgba(34,197,94,0.6)] transform hover:-translate-y-0.5 mt-2"
          >
            {isForgotPassword ? "Send Reset Link" : isSignUp ? "Sign Up" : "Log In"}
            <ArrowRight size={20} />
          </button>
        </form>

        <div className="mt-8 text-center space-y-4">
          {!isForgotPassword && (
            <p className="text-gray-300 text-sm cursor-pointer hover:text-white transition-colors" onClick={() => setIsSignUp(!isSignUp)}>
              {isSignUp ? "Already have an account? Log in" : "Don't have an account? Sign up"}
            </p>
          )}
          <p className="text-gray-400 text-sm cursor-pointer hover:text-green-400 transition-colors" onClick={() => { setIsForgotPassword(!isForgotPassword); setIsSignUp(false); setErrorMsg(""); setMessage(""); }}>
            {isForgotPassword ? "Back to login" : "Forgot your password?"}
          </p>
        </div>
      </div>
    </div>
  );
}