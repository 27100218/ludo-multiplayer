

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import socket from "../socket.ts";
import { useAuth } from "../context/AuthContext.tsx";

interface LobbyPlayer {
  username: string;
  color: "red" | "blue" | "green" | "yellow";
}

// Slot order matches server COLORS: Red→Blue→Yellow→Green (clockwise)
// Displayed as 2×2 grid: P1=red, P2=blue, P3=green, P4=yellow
const SLOTS: Array<{ color: "red" | "blue" | "green" | "yellow"; label: string }> = [
  { color: "red",    label: "Player 1" },
  { color: "blue",   label: "Player 2" },
  { color: "green",  label: "Player 3" },
  { color: "yellow", label: "Player 4" },
];

export default function Lobby() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [players, setPlayers] = useState<LobbyPlayer[]>([]);
  const [roomId,  setRoomId]  = useState<string>("");
  const [myColor, setMyColor] = useState<string>("");
  const [joining, setJoining] = useState(false);
  const [copied,  setCopied]  = useState(false);

  useEffect(() => {
    if (!user) return;
    if (!socket.connected) socket.connect();

    const params    = new URLSearchParams(window.location.search);
    const roomParam = params.get("room") || "";

    setJoining(true);
    socket.emit("room:join", {
      roomId: roomParam,
      username: user.username,
      userId: user.userId,
    });

    socket.on("room:joined", (data: { roomId: string; color: string; playerCount: number }) => {
      setRoomId(data.roomId);
      setMyColor(data.color);
      setJoining(false);
      sessionStorage.setItem("ludo_color_" + data.roomId, data.color);
    });

    socket.on("lobby:update", (data: { players: LobbyPlayer[]; roomId: string }) => {
      setPlayers(data.players);
    });

    socket.on("game:start", (data: { gameId: string }) => {
      navigate("/newgame/" + data.gameId);
    });

    socket.on("error", (data: { message: string }) => {
      alert("Error: " + data.message);
      navigate("/home");
    });

    return () => {
      socket.off("room:joined");
      socket.off("lobby:update");
      socket.off("game:start");
      socket.off("error");
    };
  }, [user, navigate]);

  const handleStart = () => {
    if (players.length < 2) return;
    socket.emit("game:start", { roomId });
  };

  const handleLeave = () => {
    socket.emit("room:leave", { roomId, color: myColor });
    navigate("/home");
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(roomId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const isHost   = myColor === "red";
  const canStart = players.length >= 2 && !joining;

  return (
    <div className="page">
      <div className="lobby-container">

        {/* ── Header ── */}
        <div className="lobby-header">
          <h1 className="lobby-title" style={{ color: "#f9a825", fontSize: "52px", fontWeight: 900 }}>🎲 LUDO</h1>
          <p className="lobby-subtitle" style={{ color: "#ffffff" }}>Classic Board Game Experience</p>
        </div>

        {/* ── Card ── */}
        <div className="lobby-card">
          <h2 style={{ textAlign: "center", color: "#4e342e", marginBottom: "24px", marginTop: "-10px" }}>Game Lobby</h2>

          {/* ── Room code – your UI addition, kept intact ── */}
          {roomId && (
            <div className="lobby-room-box">
              <p className="lobby-room-label">Share this code with friends to join:</p>
              <div className="lobby-room-code-row">
                <span className="lobby-room-code">{roomId}</span>
                <button
                  className="btn btn-muted"
                  style={{ fontSize: "12px", padding: "4px 12px" }}
                  onClick={handleCopy}
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
              <p className="lobby-room-hint">
                They click "Join Room" on the home page and enter this code.
              </p>
            </div>
          )}

          {/* ── 2×2 player grid ── */}
          <div className="players-grid">
            {SLOTS.map((slot) => {
              const joined = players.find((p) => p.color === slot.color);
              const isMe   = joined?.username === user?.username;
              const filled = !!joined;

              return (
                <div
                  key={slot.color}
                  className={`player-slot ${filled ? "filled" : "empty"}`}
                >
                  <div className="player-slot-label">{slot.label}</div>
                  <div className="player-slot-name">
                    {filled ? (isMe ? "You" : joined!.username) : "Waiting..."}
                  </div>
                  {/* .player-slot-color.red / .blue / .green / .yellow / .none are all defined in lobby.css */}
                  <div className={`player-slot-color ${filled ? slot.color : "none"}`} />
                </div>
              );
            })}
          </div>

          {/* ── Start button ── */}
          {isHost ? (
            <button
              className="start-button"
              disabled={!canStart}
              onClick={handleStart}
            >
              {joining
                ? "Connecting..."
                : !canStart
                ? "Start Game (Need 2+ Players)"
                : `Start Game (${players.length}/4 Players)`}
            </button>
          ) : (
            <button className="start-button" disabled>
              Waiting for host to start...
            </button>
          )}

          {/* ── Footer ── */}
          <div className="lobby-footer">
            <button className="back-button" onClick={handleLeave}>
              Go Back
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
