"use client";

import { useState } from "react";

export default function AdminPage() {
  const [winner, setWinner] = useState("India");
  const [totalRuns, setTotalRuns] = useState("180");
  const [wickets, setWickets] = useState("5");
  const [message, setMessage] = useState("");

  const confirmResult = async () => {
    console.log("Confirm button clicked");
    try {
      const token = sessionStorage.getItem("token");
      console.log("Token available:",!!token);

      const response = await fetch(
        "http://localhost:5000/api/admin/result",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            matchId: "demo",
            winner,
            totalRuns: Number(totalRuns),
            wickets: Number(wickets)
          })
        }
      );

      const data = await response.json();

console.log("API Status:", response.status);
console.log("API Response:", data);

setMessage(data.message || "Request completed.");

    } catch {
      setMessage("Unable to connect to backend.");
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white p-8">
      <h1 className="text-3xl font-bold mb-6">
        Admin Result Panel
      </h1>

      <div className="max-w-md space-y-4">
        <label className="block">Match Winner</label>

        <select
          value={winner}
          onChange={(e) => setWinner(e.target.value)}
          className="w-full p-3 text-black rounded"
        >
          <option value="India">India</option>
          <option value="Australia">Australia</option>
        </select>

        <label className="block">Total Runs</label>

        <input
          type="number"
          value={totalRuns}
          onChange={(e) => setTotalRuns(e.target.value)}
          className="w-full p-3 text-black rounded"
        />

        <label className="block">Wickets</label>

        <input
          type="number"
          min="0"
          max="10"
          value={wickets}
          onChange={(e) => setWickets(e.target.value)}
          className="w-full p-3 text-black rounded"
        />

        <button type="button"
          onClick={()=>confirmResult()}
          className="bg-blue-600 px-6 py-3 rounded"
        >
          Confirm Match Result
        </button>

        <p>{message}</p>
      </div>
    </main>
  );
}