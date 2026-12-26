"use client";

import { useEffect, useState } from "react";
import {useRouter}from "next/navigation";

type Match = {
  id: string;
  name: string;
  score: {
    runs: number;
    wickets: number;
    overs: string;
    runRate: string;
  };
};

export default function Home() {
  const router=useRouter();
  const handleLogout = () => {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("user");
  router.push("/login");
};
  const[prediction,setPrediction]=useState<any>(null);
  const [myPredictions,setMyPredictions]=useState<any[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [predictedWinner, setPredictedWinner] = useState("India");
const [predictedRuns, setPredictedRuns] = useState("");
const [predictedWickets, setPredictedWickets] = useState("");
const [predictionMessage, setPredictionMessage] = useState("");
  const[leaderboard,setLeaderboard]=useState<any[]>([]);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
const [newMessage, setNewMessage] = useState("");
const [aiQuestion, setAiQuestion] = useState("");
const [aiAnswer, setAiAnswer] = useState("");
const [aiLoading, setAiLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [balls, setBalls] = useState<any[]>([]);

  useEffect(() => {
    const token = sessionStorage.getItem("token");

if (!token) {
  router.push("/login");
  return;
}
const fetchLeaderboard = async () => {
  try {
    const response = await fetch(
      "http://localhost:5000/api/leaderboard"
    );
const responseText = await response.text();
console.log("AI API response:", response.status, responseText);

const data = JSON.parse(responseText);
   

    setLeaderboard(data.leaderboard);
  } catch (error) {
    console.error("Leaderboard error:", error);
  }
};

fetchLeaderboard();
const fetchChatMessages = async () => {
  try {
    const token = sessionStorage.getItem("token");

    const response = await fetch(
     "https://krikbuzz-live-wkwl.onrender.com/api/auth/login",
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await response.json();

    if (response.ok) {
      setChatMessages(data.messages);
    }
  } catch (error) {
    console.error("Chat error:", error);
  }
};

fetchChatMessages();
const chatInterval=setInterval(()=>{
  fetchChatMessages();
},3000);
  const fetchMatches = async () => {
    try {
      const response = await fetch(
      "https://krikbuzz-live-wkwl.onrender.com/api/leaderboard"
      );

      if (!response.ok) {
        throw new Error("Unable to fetch matches");
      }

      const data = await response.json();
      setMatches(data.matches);
      setError("");
    } catch (err) {
      setError("Backend connection failed. Check your server.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch matches initially
  fetchMatches();
  const fetchPrediction = async () => {
  try {
    const response = await fetch(
      "http://localhost:5000/api/predictions?runs=120&wickets=3&overs=15&target=180"
    );

    const data = await response.json();

    setPrediction(data);
  } catch (err) {
    console.error("Prediction error:", err);
  }
};

fetchPrediction();
fetchMyPredictions();

  // Connect to WebSocket
  const socket = new WebSocket(
   "wss://krikbuzz-live-wkwl.onrender.com/ws?matchId=demo&since=0"
  );

  socket.onopen = () => {
    console.log("WebSocket connected!");
  };

  socket.onmessage = (event) => {
  const newBall = JSON.parse(event.data);

  console.log("New ball received:", newBall);

  setBalls((previousBalls) => [
    ...previousBalls,
    newBall
  ]);

  fetchMatches();
};

  socket.onerror = (error) => {
    console.error("WebSocket error:", error);
  };

  socket.onclose = () => {
    console.log("WebSocket disconnected");
  };

  // Keep 3-second polling as backup
  const interval = setInterval(fetchMatches, 3000);

  return () => {
    clearInterval(interval);
    clearInterval(chatInterval);
    socket.close();
  };
}, [router]);
const fetchMyPredictions = async () => {
  try {
    const token = sessionStorage.getItem("token");

    const response = await fetch(
      "http://localhost:5000/api/predictions/my",
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await response.json();

    if (response.ok) {
      setMyPredictions(data.predictions);
    }
  } catch (error) {
    console.error("Error fetching predictions:", error);
  }
};
const submitPrediction = async () => {
  try {
    const token = sessionStorage.getItem("token");

    const response = await fetch(
      "http://localhost:5000/api/predictions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          matchId: "demo",
          predictedWinner,
          predictedRuns,
          predictedWickets
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Prediction failed");
    }

    setPredictionMessage("Prediction submitted successfully!");

  } catch (error: any) {
    setPredictionMessage(
      error.message || "Unable to submit prediction."
    );
  }
};
const sendMessage = async () => {
  if (!newMessage.trim()) return;

  try {
    const token = sessionStorage.getItem("token");

    const response = await fetch(
      "http://localhost:5000/api/chat",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          message: newMessage
        })
      }
    );

    const data = await response.json();

    if (response.ok) {
      setNewMessage("");
      setChatMessages((prev) => [...prev, data.chat]);
    } else {
      alert(data.message);
    }
  } catch (error) {
    console.error("Send message error:", error);
  }
};

const askAI = async () => {
  if (!aiQuestion.trim()) return;

  setAiLoading(true);
  setAiAnswer("");

  try {
    const token = sessionStorage.getItem("token");

    const response = await fetch(
      "http://localhost:5000/api/ai",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          message: aiQuestion
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "AI request failed");
    }

    setAiAnswer(data.answer);
  } catch (error: any) {
    setAiAnswer(error.message || "Unable to contact AI assistant.");
  } finally {
    setAiLoading(false);
  }
};

const match = matches[0];
  return (
    
    <main className="min-h-screen bg-[#07111f] text-white">

      <nav className="flex items-center justify-between border-b border-slate-800 px-6 py-5">
        <h1 className="text-2xl font-black text-green-400">
          KRIKBUZZ <span className="text-white">LIVE</span>
        </h1>

        <div className="hidden gap-7 text-sm text-slate-300 md:flex">
          <a href="#matches">Matches</a>
          <a href="#predictions">Predictions</a>
          <a href="#leaderboard">Leaderboard</a>
          <a href="#chat">Fan Chat</a>
          <a href="#ask">Ask AI</a>
        </div>

       <button
  onClick={handleLogout}
  className="rounded-lg bg-red-500 px-4 py-2 font-semibold text-white hover:bg-red-600"
>
  Logout
</button>
      </nav>

      <section className="mx-auto max-w-6xl px-5 py-8">

        <p className="text-sm font-semibold text-green-400">
          YOUR LIVE CRICKET CENTRE
        </p>

        <h2 className="mt-2 text-3xl font-bold md:text-4xl">
          Experience Every Ball.
        </h2>

        <p className="mt-2 text-slate-400">
          Scores, predictions and cricket conversations in one place.
        </p>

        <div
          id="matches"
          className="mt-7 rounded-2xl border border-slate-700 bg-[#111f30] p-6"
        >

          <div className="flex justify-between">
            <span className="rounded-full bg-red-500/20 px-3 py-1 text-sm text-red-400">
              ● LIVE DEMO
            </span>

            <span className="text-sm text-slate-400">
              Match ID: {match?.id || "demo"}
            </span>
          </div>

          {loading ? (
            <p className="py-12 text-center text-green-400">
              Loading match information...
            </p>
          ) : error ? (
            <p className="py-12 text-center text-red-400">
              {error}
            </p>
          ) : match ? (
            <>
              <h3 className="mt-7 text-center text-lg font-bold">
                {match.name.toUpperCase()}
              </h3>

              <div className="mt-8 grid grid-cols-2 gap-4 text-center">

                <div>
                  <div className="text-5xl">🇮🇳</div>
                  <h3 className="mt-3 text-xl font-bold">IND</h3>

                  <p className="mt-2 text-3xl font-bold text-green-400">
                    {match.score.runs}/{match.score.wickets}
                  </p>

                  <p className="text-sm text-slate-400">
                    {match.score.overs} Overs
                  </p>
                </div>

                <div>
                  <div className="text-5xl">🇦🇺</div>
                  <h3 className="mt-3 text-xl font-bold">AUS</h3>

                  <p className="mt-2 text-xl font-bold">
                    Yet to bat
                  </p>

                  <p className="text-sm text-slate-400">
                    Second innings
                  </p>
                </div>

              </div>

              <div className="mt-8 rounded-xl bg-[#1b3045] p-5 text-center">
                <p className="text-sm text-green-400">
                  CURRENT SCORECARD
                </p>

                <p className="mt-2 text-xl font-bold">
                  India: {match.score.runs}/{match.score.wickets}
                </p>

                <p className="mt-2 text-sm text-slate-400">
                  Overs: {match.score.overs}
                </p>

                <p className="mt-1 text-sm text-slate-400">
                  Run Rate: {match.score.runRate}
                </p>
              </div>
              <div className="mt-7 rounded-xl border border-slate-700 bg-[#111f30] p-5">
  <h3 className="text-xl font-bold text-green-400">
    🏏 Live Ball-by-Ball Commentary
  </h3>

  <p className="mt-2 text-sm text-slate-400">
    Latest deliveries
  </p>

  <div className="mt-4 space-y-3">
    {balls.length > 0 ? (
      balls.slice(-12).reverse().map((ball: any) => (
        <div
          key={ball.seq}
          className="rounded-lg bg-[#1b3045] p-3"
        >
          <p className="font-bold text-green-400">
            Ball #{ball.seq}
          </p>
          <p className="text-sm text-white">
            {ball.wicket
              ? "WICKET"
              : `${ball.total} RUNS`}
          </p>
        </div>
      ))
    ) : (
      <p className="text-slate-400">
        Waiting for ball updates...
      </p>
    )}
  </div>
</div>
<div className="mt-7 rounded-xl border border-slate-700 bg-[#111f30] p-5">
  <h3 className="text-xl font-bold text-green-400">
    AI Match Predictions
  </h3>

  {prediction ? (
    <div className="mt-4">
      <p className="text-slate-300">
        Runs needed: {prediction.runsNeeded}
      </p>

      <p className="mt-3 text-slate-300">
        Estimated win probability
      </p>

      <p className="mt-2 text-4xl font-bold text-green-400">
        {prediction.estimatedWinProbability}%
      </p>

      <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-700">
        <div
          className="h-full rounded-full bg-green-500"
          style={{
            width: `${prediction.estimatedWinProbability}%`
          }}
        />
      </div>

      <p className="mt-3 text-xs text-slate-400">
        Demo estimate based on match details. Not a trained AI prediction.
      </p>
    </div>
  ) : (
    <p className="mt-4 text-slate-400">
      Loading predictions...
    </p>
  )}

</div>
<div className="mt-7 rounded-xl border border-slate-700 bg-[#111f30] p-5">
  <h3 className="text-xl font-bold text-green-400">
    🏆 Make Your Match Prediction
  </h3>

  <p className="mt-2 text-slate-400">
    Choose your predicted winner.
  </p>

  <select
    value={predictedWinner}
    onChange={(e) => setPredictedWinner(e.target.value)}
    className="mt-4 w-full rounded-lg bg-[#1b3045] p-3 text-white"
  >
    <option value="India">India</option>
    <option value="Australia">Australia</option>
 </select>

<label className="mt-4 block text-sm">
  Predicted Total Runs
</label>

<input
  type="number"
  value={predictedRuns}
  onChange={(e) => setPredictedRuns(e.target.value)}
  placeholder="Enter predicted runs"
  min="0"
  className="mt-2 w-full rounded-lg bg-[#1b3045] p-3 text-white"
/>
<label className="mt-4 block text-sm">
  Predicted Wickets
</label>

<input
  type="number"
  value={predictedWickets}
  onChange={(e) => setPredictedWickets(e.target.value)}
  placeholder="Enter wickets (0-10)"
  min="0"
  max="10"
  className="mt-2 w-full rounded-lg bg-[#1b3045] p-3 text-white"
/>
<button
  onClick={submitPrediction}
  className="mt-5 w-full rounded-lg bg-green-500 p-3 font-bold text-black"
>
  Submit Prediction
</button>

{predictionMessage && (
  <p className="mt-3 text-sm text-green-400">
    {predictionMessage}
  </p>
)}
</div>
<section className="mt-7 rounded-xl border border-slate-700 bg-[#111f30] p-5">
  <h3 className="text-xl font-bold text-green-400">
    📋 My Saved Predictions
  </h3>

  <div className="mt-4 space-y-3">
    {myPredictions.length > 0 ? (
      myPredictions.map((item: any) => (
        <div
          key={item.id}
          className="rounded-lg bg-[#1b3045] p-4"
        >
          <p className="font-bold text-white">
            Winner: {item.predictedWinner}
          </p>

          <p className="mt-1 text-slate-300">
            Predicted Runs: {item.predictedRuns}
          </p>

          <p className="mt-1 text-slate-300">
            Predicted Wickets: {item.predictedWickets}
          </p>
        </div>
      ))
    ) : (
      <p className="text-slate-400">
        No saved predictions yet.
      </p>
    )}
  </div>
</section>
              <p className="mt-4 text-center text-xs text-green-400">
                Score refreshes automatically every 3 seconds
              </p>
            </>
          ) : (
            <p className="py-12 text-center text-slate-400">
              No matches available.
            </p>
          )}

        </div>

        {match && (
          <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-4">

            {[
              ["Total Runs", match.score.runs],
              ["Wickets", match.score.wickets],
              ["Overs", match.score.overs],
              ["Run Rate", match.score.runRate]
            ].map((item) => (
              <div
                key={item[0]}
                className="rounded-xl border border-slate-700 bg-[#111f30] p-5"
              >
                <p className="text-sm text-slate-400">{item[0]}</p>
                <p className="mt-2 text-2xl font-bold text-green-400">
                  {item[1]}
                </p>
              </div>
            ))}

          </div>
        )}

        <section className="mt-9">
          <h3 className="text-2xl font-bold">
            Explore Krikbuzz Live
          </h3>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

            {[
              ["🏏", "Predictions", "Predict the next over runs.", "predictions"],
              ["🏆", "Leaderboard", "Compete with other fans.", "leaderboard"],
              ["💬", "Fan Chat", "Talk cricket with fans.", "chat"],
              ["🤖", "Ask the Match", "Ask AI about match statistics.", "ask"]
            ].map((feature) => (
              <div
                id={feature[1]==="Leaderboard"?"leaderboard-preview":feature[3]}
                key={feature[1]}
                className="rounded-xl border border-slate-700 bg-[#111f30] p-5"
              >
                <div className="text-3xl">{feature[0]}</div>
                <h4 className="mt-3 font-bold">{feature[1]}</h4>
                <p className="mt-2 text-sm text-slate-400">
                  {feature[2]}
                </p>
              </div>
            ))}

          </div>
        </section>
<section
  id="leaderboard"
  className="mt-9 rounded-2xl border border-slate-700 bg-[#111f30] p-6"
>
  <h3 className="text-2xl font-bold text-green-400">
    🏆 Cricket Fan Leaderboard
  </h3>

  <p className="mt-2 text-sm text-slate-400">
    Top fans ranked by prediction points.
  </p>

  <div className="mt-5 space-y-3">
    {leaderboard.length > 0 ? (
      leaderboard.map((player: any, index: number) => (
        <div
          key={index}
          className="flex items-center justify-between rounded-lg bg-[#1b3045] p-4"
        >
          <span className="font-semibold">
            #{index + 1} {player.name}
          </span>

          <span className="font-bold text-green-400">
            {player.points} points
          </span>
        </div>
      ))
    ) : (
      <p className="text-slate-400">
        No leaderboard players yet.
      </p>
    )}
  </div>

</section>
<section
  id="ask"
  className="mt-9 rounded-2xl border border-slate-700 bg-[#111f30] p-6"
>
  <h3 className="text-2xl font-bold text-green-400">
    🤖 Krikbuzz AI Assistant
  </h3>

  <p className="mt-2 text-sm text-slate-400">
    Ask questions about cricket, rules, and match situations.
  </p>

  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
    <input
      type="text"
      value={aiQuestion}
      onChange={(e) => setAiQuestion(e.target.value)}
      placeholder="Ask a cricket question..."
      maxLength={500}
      className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-[#07111f] px-4 py-3 text-white"
    />

    <button
      onClick={askAI}
      disabled={aiLoading}
      className="rounded-lg bg-green-500 px-6 py-3 font-bold text-black disabled:opacity-50"
    >
      {aiLoading ? "Thinking..." : "Ask AI"}
    </button>
  </div>

  {aiAnswer && (
    <div className="mt-5 rounded-lg bg-[#1b3045] p-4">
      <p className="font-bold text-green-400">Krikbuzz AI:</p>
      <p className="mt-2 whitespace-pre-wrap text-white">
        {aiAnswer}
      </p>
    </div>
  )}
</section>
<section
  id="chat"
  className="mt-9 rounded-2xl border border-slate-700 bg-[#111f30] p-6"
>
  <h3 className="text-2xl font-bold text-green-400">
    💬 Fan Chat
  </h3>

  <p className="mt-2 text-sm text-slate-400">
    Chat with other cricket fans.
  </p>

  <div className="mt-5 max-h-80 space-y-3 overflow-y-auto">
    {chatMessages.length > 0 ? (
      chatMessages.map((item: any) => (
        <div key={item.id} className="rounded-lg bg-[#1b3045] p-3">
          <p className="text-sm font-bold text-green-400">
            {item.user}
          </p>
          <p className="mt-1 text-white">{item.message}</p>
        </div>
      ))
    ) : (
      <p className="text-slate-400">
        No messages yet. Start the conversation!
      </p>
    )}
  </div>

  <div className="mt-5 flex gap-2">
    <input
      type="text"
      value={newMessage}
      onChange={(e) => setNewMessage(e.target.value)}
      placeholder="Write a message..."
      maxLength={300}
      className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-[#07111f] px-4 py-3 text-white"
    />

    <button
      onClick={sendMessage}
      className="rounded-lg bg-green-500 px-5 py-3 font-bold text-black"
    >
      Send
    </button>
  </div>
</section>
        <footer className="mt-12 border-t border-slate-800 py-7 text-center text-sm text-slate-500">
          © 2026 Krikbuzz Live | Built for Cricket Fans
        </footer>

      </section>
    </main>
  );
}
