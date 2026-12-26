"use client";

import { useState } from "react";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const response = await fetch(
       "https://krikbuzz-live-wkwl.onrender.com/api/auth/register",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name, email, password }),
        }
      );

      const data = await response.json();
      setMessage(data.message);

    } catch (error) {
      setMessage("Backend connection failed.");
    }
  };

  return (
    <main className="min-h-screen bg-[#07111f] flex items-center justify-center p-5">
      <div className="w-full max-w-md bg-[#111f30] p-8 rounded-2xl border border-slate-700">

        <h1 className="text-3xl font-bold text-green-400 text-center">
          KRIKBUZZ LIVE
        </h1>

        <h2 className="text-xl text-white text-center mt-4">
          Create Your Account
        </h2>

        <p className="text-slate-400 text-center mt-2">
          Join the cricket community!
        </p>

        <form onSubmit={handleRegister} className="mt-8 space-y-5">

          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
          />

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
            placeholder="Password (minimum 8 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
            className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-600"
          />

          <button
            type="submit"
            className="w-full bg-green-500 hover:bg-green-400 text-black font-bold p-3 rounded-lg"
          >
            Create Account
          </button>

        </form>

        {message && (
          <p className="text-center text-green-400 mt-5">
            {message}
          </p>
        )}

        <p className="text-slate-400 text-center mt-6">
          Already registered?{" "}
          <a href="/login" className="text-green-400">
            Login
          </a>
        </p>

      </div>
    </main>
  );
}
