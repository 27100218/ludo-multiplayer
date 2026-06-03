
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext.tsx";

interface LeaderboardEntry {
  _id: string;
  username: string;
  coins: number;
  total_played: number;
}

const RANK_MEDALS = ["🥇", "🥈", "🥉"];

export default function Leaderboard() {
  const navigate              = useNavigate();
  const { user }              = useAuth();
  const [all,    setAll]      = useState<LeaderboardEntry[]>([]);
  const [search, setSearch]   = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get("/api/stats/leaderboard")
      .then((res) => setAll(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = all.filter((e) =>
    e.username.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="page-loading">Loading leaderboard…</div>;

  return (
    <div className="page">
      <div className="leaderboard-container">
        <div className="leaderboard-header">
          <div className="header-top">
            <h2>Global Leaderboard</h2>
            <a className="back-link" onClick={() => navigate("/home")} style={{ cursor: "pointer" }}>
              ← Back to Home
            </a>
          </div>

          <div className="search-section">
            <input
              type="text"
              className="search-input"
              placeholder="Search by username..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="leaderboard-wrapper">
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th className="rank-col">Rank</th>
                <th className="name-col">Username</th>
                <th className="games-col">Games Played</th>
                <th className="coins-col">Coins</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", padding: "20px", color: "#999" }}>
                    No players found
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => {
                  const origRank = all.findIndex((e) => e._id === entry._id) + 1;
                  const isMe = entry.username === user?.username;
                  const medal = RANK_MEDALS[origRank - 1];

                  return (
                    <tr key={entry._id} className={isMe ? "highlight" : ""}>
                      <td className="rank">
                        {medal ? `${medal} ${origRank === 1 ? "1st" : origRank === 2 ? "2nd" : "3rd"}` : `${origRank}th`}
                      </td>
                      <td className="username">
                        {entry.username}
                        {isMe && <span className="lb-you"> (You)</span>}
                      </td>
                      <td className="games">{entry.total_played}</td>
                      <td className="coins">{entry.coins}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}