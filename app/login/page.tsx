"use client";
import { useState, useEffect } from "react";
import { supabase } from "../supabase";
import { useRouter } from "next/navigation";
import { Mail, Lock, User, ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";
import { Toaster, toast } from "sonner";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [message, setMessage] = useState("");
  const [petals, setPetals] = useState<any[]>([]);
  const router = useRouter();

  useEffect(() => {
    const newPetals = Array.from({ length: 15 }).map(() => ({
      left: Math.random() * 100,
      size: Math.random() * 10 + 10,
      duration: Math.random() * 5 + 5,
      delay: Math.random() * 5,
      opacity: Math.random() * 0.5 + 0.3,
    }));
    setPetals(newPetals);
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setMessage("");

    // --- FORGOT PASSWORD FLOW ---
    if (isForgotPassword) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });
      if (error) {
        setErrorMsg(error.message);
        toast.error(error.message);
        return;
      }
      setMessage("Check your email for the reset link!");
      toast.success("Reset link sent!");
      return;
    }

    // --- SIGN UP FLOW ---
    if (isSignUp) {
      const cleanUsername = username.toLowerCase().trim();

      // 1. Check if username is already taken
      const { data: existingUser } = await supabase
        .from("profiles")
        .select("username")
        .eq("username", cleanUsername)
        .single();

      if (existingUser) {
        setErrorMsg("This username is already taken.");
        toast.error("This username is already taken.");
        return;
      }

      // 2. Create Auth User
      const { data: authData, error: authError } = await supabase.auth.signUp({ 
        email, 
        password,
        options: {
          data: { username: cleanUsername, full_name: cleanUsername }
        }
      });

      if (authError) {
        setErrorMsg(authError.message);
        toast.error(authError.message);
        return;
      }
      
      // 3. FORCE LOGIN IMMEDIATELY (This fixes the permission error)
      if (authData.user) {
        const { error: signInError } = await supabase.auth.signInWithPassword({ 
          email, 
          password 
        });

        if (signInError) {
           setErrorMsg(signInError.message);
           toast.error(signInError.message);
           return;
        }

        // 4. Create Profile Row (now that we are logged in!)
        const { error: profileError } = await supabase.from("profiles").insert([
          {
            id: authData.user.id,
            username: cleanUsername,
            full_name: cleanUsername,
            avatar_url: "", 
          },
        ]);

        if (profileError) {
           setErrorMsg(profileError.message);
           toast.error(profileError.message);
           return;
        }
      }
      
      toast.success("Account created! Welcome to KOKO.");
      router.push("/"); 
      
    } else {
      // --- LOGIN FLOW ---
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      
      if (error) {
        setErrorMsg(error.message);
        toast.error(error.message);
        return;
      }
      
      toast.success("Welcome back to KOKO!");
      router.push("/"); 
    }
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
              <Sparkles size={14} className="text-green-600" /> Where conversations blossom
            </p>
          </div>
          
          <h2 className="text-xl font-bold mb-6 text-center text-gray-800">
            {isForgotPassword ? "Reset Password" : isSignUp ? "Create your account" : "Welcome back"}
          </h2>
          
          {errorMsg && (
            <div className="text-red-600 text-sm mb-4 text-center bg-red-500/10 border border-red-500/20 p-3 rounded-xl backdrop-blur-md font-medium flex flex-col items-center gap-2">
              <span>{errorMsg}</span>
            </div>
          )}
          
          {message && <p className="text-green-700 text-sm mb-4 text-center bg-green-500/10 border border-green-500/20 p-3 rounded-xl backdrop-blur-md font-medium flex items-center justify-center gap-2"><CheckCircle2 size={16} /> {message}</p>}

          <form onSubmit={handleAuth} className="space-y-4">
            {isSignUp && (
              <div className="relative group">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-green-600 transition-colors" size={20} />
                <input type="text" placeholder="Username" required value={username} onChange={(e) => setUsername(e.target.value)} className="w-full bg-white/50 border border-white/60 py-4 pl-12 pr-4 rounded-2xl outline-none focus:ring-2 focus:ring-green-500/50 text-gray-800 transition-all font-medium" />
              </div>
            )}
            
            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-green-600 transition-colors" size={20} />
              <input type="email" placeholder="Email address" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-white/50 border border-white/60 py-4 pl-12 pr-4 rounded-2xl outline-none focus:ring-2 focus:ring-green-500/50 text-gray-800 transition-all font-medium" />
            </div>

            {!isForgotPassword && (
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-green-600 transition-colors" size={20} />
                <input type="password" placeholder="Password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-white/50 border border-white/60 py-4 pl-12 pr-4 rounded-2xl outline-none focus:ring-2 focus:ring-green-500/50 text-gray-800 transition-all font-medium" />
              </div>
            )}

            <button type="submit" className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white font-bold text-lg py-4 rounded-2xl hover:from-green-400 hover:to-emerald-400 transition-all duration-300 shadow-[0_10px_20px_rgba(34,197,94,0.3)] hover:shadow-[0_15px_30px_rgba(34,197,94,0.5)] transform hover:-translate-y-1 mt-4">
              {isForgotPassword ? "Send Reset Link" : isSignUp ? "Sign Up" : "Log In"}
              <ArrowRight size={20} />
            </button>
          </form>

          <div className="mt-8 text-center space-y-4">
            {!isForgotPassword && (
              <p className="text-gray-700 text-sm cursor-pointer hover:text-green-700 font-medium transition-colors" onClick={() => { setIsSignUp(!isSignUp); setErrorMsg(""); setMessage(""); }}>
                {isSignUp ? "Already have an account? Log in" : "Don't have an account? Sign up"}
              </p>
            )}
            <p className="text-gray-500 text-sm cursor-pointer hover:text-green-700 font-medium transition-colors" onClick={() => { setIsForgotPassword(!isForgotPassword); setIsSignUp(false); setErrorMsg(""); setMessage(""); }}>
              {isForgotPassword ? "Back to login" : "Forgot your password?"}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}