"use client";
import { useState } from "react";
import { supabase } from "../supabase";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const router = useRouter();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) return setErrorMsg(error.message);

      if (data.user) {
        const { error: profileError } = await supabase.from("profiles").insert([
          { id: data.user.id, username: username.toLowerCase(), full_name: username }
        ]);
        if (profileError) return setErrorMsg(profileError.message);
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
    <div className="flex flex-col items-center justify-center min-h-screen w-full bg-[#0F172A] p-4">
      <div className="bg-gray-900 p-8 rounded-2xl border border-gray-800 w-full max-w-md shadow-2xl">
        <div className="flex items-center gap-3 mb-6 justify-center">
          <img src="/logo.png" alt="Logo" className="w-12 h-12 rounded-xl" />
          <h1 className="text-3xl font-black text-white">KOKO</h1>
        </div>
        
        <h2 className="text-xl font-bold mb-6 text-center text-white">{isSignUp ? "Create your account" : "Log in to KOKO"}</h2>
        
        {errorMsg && <p className="text-red-500 text-sm mb-4 text-center bg-red-500/10 p-2 rounded">{errorMsg}</p>}

        <form onSubmit={handleAuth} className="space-y-4">
          {isSignUp && (
            <input 
              type="text" 
              placeholder="Username (e.g. johndoe)" 
              required
              value={username} onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-gray-800 p-3 rounded-lg outline-none focus:ring-2 focus:ring-green-500 text-white"
            />
          )}
          <input 
            type="email" 
            placeholder="Email" 
            required
            value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-gray-800 p-3 rounded-lg outline-none focus:ring-2 focus:ring-green-500 text-white"
          />
          <input 
            type="password" 
            placeholder="Password" 
            required
            value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-gray-800 p-3 rounded-lg outline-none focus:ring-2 focus:ring-green-500 text-white"
          />
          <button type="submit" className="w-full bg-green-500 text-black font-bold py-3 rounded-full hover:bg-green-400 transition">
            {isSignUp ? "Sign Up" : "Log In"}
          </button>
        </form>

        <p className="text-center text-gray-400 text-sm mt-6 cursor-pointer hover:text-white" onClick={() => setIsSignUp(!isSignUp)}>
          {isSignUp ? "Already have an account? Log in" : "Don't have an account? Sign up"}
        </p>
      </div>
    </div>
  );
}