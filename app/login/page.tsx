"use client";
import { useState } from "react";
import { supabase } from "../supabase";
import { useRouter } from "next/navigation";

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
    // Background Image Container
    <div 
      className="flex flex-col items-center justify-center min-h-screen w-full bg-cover bg-center bg-no-repeat relative p-4"
      style={{ backgroundImage: "url('/bg-login.jpg')" }}
    >
      {/* Dark Overlay to make the form readable */}
      <div className="absolute inset-0 bg-[#0F172A]/70 backdrop-blur-sm z-0"></div>

      {/* Glassmorphism Login Box */}
      <div className="relative z-10 bg-black/40 backdrop-blur-xl border border-white/10 p-8 rounded-3xl w-full max-w-md shadow-[0_8px_32px_0_rgba(0,0,0,0.5)]">
        
        <div className="flex items-center gap-3 mb-8 justify-center">
          <img src="/logo.png" alt="Logo" className="w-14 h-14 rounded-2xl shadow-lg shadow-green-500/30" />
          <h1 className="text-4xl font-black text-white tracking-widest drop-shadow-md">KOKO</h1>
        </div>
        
        <h2 className="text-xl font-bold mb-6 text-center text-white/90 drop-shadow-sm">
          {isForgotPassword ? "Reset Password" : isSignUp ? "Create your account" : "Welcome back"}
        </h2>
        
        {errorMsg && <p className="text-red-400 text-sm mb-4 text-center bg-red-500/20 border border-red-500/30 p-3 rounded-lg backdrop-blur-md">{errorMsg}</p>}
        {message && <p className="text-green-400 text-sm mb-4 text-center bg-green-500/20 border border-green-500/30 p-3 rounded-lg backdrop-blur-md">{message}</p>}

        <form onSubmit={handleAuth} className="space-y-4">
          {isSignUp && (
            <input 
              type="text" 
              placeholder="Username" 
              required
              value={username} onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-black/40 border border-white/10 p-4 rounded-xl outline-none focus:ring-2 focus:ring-green-500 text-white placeholder-gray-400 transition-all"
            />
          )}
          <input 
            type="email" 
            placeholder="Email address" 
            required
            value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-black/40 border border-white/10 p-4 rounded-xl outline-none focus:ring-2 focus:ring-green-500 text-white placeholder-gray-400 transition-all"
          />
          {!isForgotPassword && (
            <input 
              type="password" 
              placeholder="Password" 
              required
              value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-black/40 border border-white/10 p-4 rounded-xl outline-none focus:ring-2 focus:ring-green-500 text-white placeholder-gray-400 transition-all"
            />
          )}
          <button type="submit" className="w-full bg-green-500 text-black font-bold py-4 rounded-xl hover:bg-green-400 transition-all shadow-[0_0_20px_rgba(34,197,94,0.4)] mt-2">
            {isForgotPassword ? "Send Reset Link" : isSignUp ? "Sign Up" : "Log In"}
          </button>
        </form>

        <div className="mt-6 text-center space-y-3">
          {!isForgotPassword && (
            <p className="text-gray-300 text-sm cursor-pointer hover:text-white transition" onClick={() => setIsSignUp(!isSignUp)}>
              {isSignUp ? "Already have an account? Log in" : "Don't have an account? Sign up"}
            </p>
          )}
          <p className="text-gray-400 text-sm cursor-pointer hover:text-green-400 transition" onClick={() => { setIsForgotPassword(!isForgotPassword); setIsSignUp(false); setErrorMsg(""); setMessage(""); }}>
            {isForgotPassword ? "Back to login" : "Forgot your password?"}
          </p>
        </div>
      </div>
    </div>
  );
}