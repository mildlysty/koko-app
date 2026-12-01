"use client";
import { useState } from "react";
import { supabase } from "../../supabase";
import { useRouter } from "next/navigation";
import { Toaster, toast } from "sonner"; // Import Sonner

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [message, setMessage] = useState("");
  const router = useRouter();

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setMessage("");

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setErrorMsg(error.message);
      toast.error(error.message);
    } else {
      setMessage("Password updated successfully! Redirecting to login...");
      toast.success("Password updated successfully!");
      setTimeout(() => router.push("/login"), 2000);
    }
  };

  return (
    <>
      <Toaster position="top-center" richColors />
      <div className="flex flex-col items-center justify-center min-h-screen w-full bg-[#0F172A] p-4">
        <div className="bg-gray-900/80 backdrop-blur-xl p-8 rounded-3xl border border-gray-800 w-full max-w-md shadow-2xl">
          <h2 className="text-2xl font-bold mb-6 text-center text-white">Set New Password</h2>
          
          {errorMsg && <p className="text-red-500 text-sm mb-4 text-center bg-red-500/10 p-3 rounded-lg">{errorMsg}</p>}
          {message && <p className="text-green-500 text-sm mb-4 text-center bg-green-500/10 p-3 rounded-lg">{message}</p>}

          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <input 
              type="password" 
              placeholder="New Password" 
              required
              value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-gray-800/50 border border-gray-700 p-4 rounded-xl outline-none focus:ring-2 focus:ring-green-500 text-white transition-all"
            />
            <button type="submit" className="w-full bg-green-500 text-black font-bold py-4 rounded-xl hover:bg-green-400 transition-all">
              Update Password
            </button>
          </form>
        </div>
      </div>
    </>
  );
}