
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext.tsx";

interface UserStats {
  total_played: number;
  total_wins: number;
  coins: number;
}

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [showJoin, setShowJoin] = useState(false);
  const [roomCode, setRoomCode] = useState("");
  const [joinError, setJoinError] = useState("");
  const [stats, setStats] = useState<UserStats | null>(null);

  useEffect(() => {
    if (!user) return;
    axios.get(`/api/auth/user/${user.userId}`)
      .then((res) => setStats({
        total_played: res.data.total_played ?? 0,
        total_wins: res.data.total_wins ?? 0,
        coins: res.data.coins ?? 0,
      }))
      .catch(() => {
        setStats({ total_played: 0, total_wins: 0, coins: user.coins });
      });
  }, [user]);

  const handleCreate = () => navigate("/newgame/lobby");

  const handleJoin = () => {
    const code = roomCode.trim().toUpperCase();
    if (!code) { setJoinError("Please enter a room code"); return; }
    navigate("/newgame/lobby?room=" + code);
  };

  const winRate = stats && stats.total_played > 0
    ? Math.round((stats.total_wins / stats.total_played) * 100)
    : 0;

  return (
    <div className="page">
      <div className="dashboard-container">
        <div className="dashboard-header">
          <h2>Welcome, {user?.username}!</h2>
          <p>Choose an option below to continue</p>
        </div>

        <div className="dashboard-grid">

          {/* PLAY CARD */}
          <div className="dashboard-card">
            <div className="card-icon">🎮</div>
            <h3>Play Game</h3>
            <p>Join a lobby and play with other players</p>
            <button className="card-button" onClick={handleCreate}>
              + Create Room
            </button>
            <div style={{ marginTop: "10px" }}>
              <button
                className="card-button"
                style={{ background: "#1565c0", borderColor: "#0d47a1" }}
                onClick={() => { setShowJoin(!showJoin); setJoinError(""); setRoomCode(""); }}
              >
                Join Room
              </button>
            </div>

            {showJoin && (
              <div style={{ marginTop: "12px" }}>
                <div style={{ display: "flex", gap: "6px" }}>
                  <input
                    type="text"
                    placeholder="e.g. LUDO-AB12"
                    value={roomCode}
                    onChange={(e) => { setRoomCode(e.target.value.toUpperCase()); setJoinError(""); }}
                    onKeyDown={(e) => e.key === "Enter" && handleJoin()}
                    style={{ flex: 1, padding: "8px 10px", borderRadius: "6px",
                      border: "2px solid #a08060", fontSize: "13px" }}
                  />
                  <button className="card-button" onClick={handleJoin}
                    style={{ padding: "8px 16px" }}>Go</button>
                </div>
                {joinError && <p style={{ color: "#c62828", fontSize: "12px", marginTop: "4px" }}>{joinError}</p>}
                <p style={{ fontSize: "11px", color: "#888", marginTop: "4px" }}>
                  Ask the host to share their room code.
                </p>
              </div>
            )}
          </div>

          {/* LEADERBOARD CARD */}
          <div className="dashboard-card" onClick={() => navigate("/leaderboard")}
            style={{ cursor: "pointer" }}>
            <div className="card-icon">🏆</div>
            <h3>Leaderboard</h3>
            <p>Check global rankings and player stats</p>
            <button className="card-button">View Rankings</button>
          </div>

          {/* HISTORY CARD */}
          <div className="dashboard-card" onClick={() => navigate("/history")}
            style={{ cursor: "pointer" }}>
            <div className="card-icon">📊</div>
            <h3>Game History</h3>
            <p>Review your past matches and results</p>
            <button className="card-button">View History</button>
          </div>

        </div>

        {/* STATS SECTION */}
        <div className="stats-section">
          <h3>Your Stats</h3>
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-label">Total Games</span>
              <span className="stat-value">{stats?.total_played ?? 0}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Wins</span>
              <span className="stat-value">{stats?.total_wins ?? 0}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Win Rate</span>
              <span className="stat-value">{winRate}%</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Total Coins</span>
              <span className="stat-value">{stats?.coins ?? user?.coins ?? 0}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}