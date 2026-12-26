"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Login() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        "https://krikbuzz-live-wkwl.onrender.com/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password }),
        }
      );

      const data = await response.json();
      console.log("Login response:", data);
      console.log("Token received:", !!data.token);
      if (!response.ok) {
        setMessage(data.message || "Login failed.");
        return;
      }

      sessionStorage.setItem("token", data.token);
      sessionStorage.setItem("user", JSON.stringify(data.user));

      setMessage("Login successful!");

      router.push("/");
    } catch (error) {
      setMessage("Backend connection failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#07111f] flex items-center justify-center p-5">
      <div className="w-full max-w-md bg-[#111f30] p-8 rounded-2xl border border-slate-700">

        <h1 className="text-3xl font-bold text-green-400 text-center">
          KRIKBUZZ LIVE
        </h1>

        <h2 className="text-xl text-white text-center mt-4">
          Welcome Back!
        </h2>

        <p className="text-slate-400 text-center mt-2">
          Login to your account
        </p>

        <form onSubmit={handleLogin} className="mt-8 space-y-5">

          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-500 hover:bg-green-400 disabled:opacity-50 text-black font-bold p-3 rounded-lg"
          >
            {loading ? "Logging in..." : "Login"}
          </button>

        </form>

        {message && (
          <p className="text-center text-green-400 mt-5">
            {message}
          </p>
        )}

        <p className="text-slate-400 text-center mt-6">
          Don't have an account?{" "}
          <a href="/register" className="text-green-400">
            Register
          </a>
        </p>

      </div>
    </main>
  );
}
