

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext.tsx";

interface GamePlayer {
  username: string;
  color: string;
  rank: number;
  coins_earned: number;
}

interface GameRecord {
  _id: string;
  total_players: number;
  players: GamePlayer[];
  finished_at: string;
  started_at: string;
}

const POSITION_LABEL: Record<number, string> = {
  1: "1st Place 🥇", 2: "2nd Place 🥈", 3: "3rd Place 🥉", 4: "4th Place",
};
const POSITION_CLASS: Record<number, string> = {
  1: "position-1st", 2: "position-2nd", 3: "position-3rd", 4: "position-4th",
};

function formatDate(dateStr: string): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    + " - " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
}

export default function History() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [games, setGames] = useState<GameRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    axios.get(`/api/stats/history/${user.userId}`)
      .then((res) => setGames(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) return <div className="page-loading">Loading history…</div>;

  return (
    <div className="page">
      <div className="history-container">

        {/* ── Header ── */}
        <div className="history-header">
          <div className="header-top">
            <h2>Game History</h2>
            <a
              className="back-link"
              onClick={() => navigate("/home")}
              style={{ cursor: "pointer" }}
            >
              ← Back to Home
            </a>
          </div>
          <p className="header-subtitle">Review all your past matches</p>
        </div>

        {/* ── List ── */}
        {games.length === 0 ? (
          <div className="history-empty">No games played yet. Go play one!</div>
        ) : (
          <div className="history-list">
            {games.map((game, idx) => {
              const sorted = [...game.players].sort((a, b) => a.rank - b.rank);
              const me = game.players.find((p) => p.username === user?.username);
              const playerList = sorted.map((p) => {
                const name = p.username === user?.username ? "You" : p.username;
                const colorCap = p.color.charAt(0).toUpperCase() + p.color.slice(1);
                return `${name} (${colorCap})`;
              }).join(", ");
              const gameLabel = `Game #${String(idx + 1).padStart(3, "0")}`;

              return (
                <div key={game._id} className="history-item" style={{ padding: 0, overflow: "hidden" }}>
                  <div className="game-header">
                    <span className="game-id" style={{ color: "#ffe0b2" }}>{gameLabel}</span>
                    <span className="game-date" style={{ color: "#ffe0b2" }}>{formatDate(game.finished_at)}</span>
                  </div>
                  <div className="game-details">
                    <div className="detail-row">
                      <span className="label">Players:</span>
                      <span className="value">{playerList}</span>
                    </div>
                    {me && (
                      <>
                        <div className="detail-row">
                          <span className="label">Finish Position:</span>
                          <span className={`value ${POSITION_CLASS[me.rank] ?? ""}`}>
                            {POSITION_LABEL[me.rank] ?? `${me.rank}th Place`}
                          </span>
                        </div>
                        <div className="detail-row">
                          <span className="label">Coins Earned:</span>
                          <span className="coins">+{me.coins_earned}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}
