

import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import socket from "../socket.ts";
import { useAuth } from "../context/AuthContext.tsx";
import LudoBoard    from "../components/LudoBoard.tsx";
import DicePanel    from "../components/DicePanel.tsx";
import PlayerCard   from "../components/PlayerCard.tsx";
import ChatBox      from "../components/ChatBox.tsx";
import { GameState, ChatMessage, LogEntry } from "../components/GameTypes.ts";

interface Standing {
  username: string;
  color: string;
  rank: number;
  coinsEarned: number;
}

export default function Game() {
  const { gameId }  = useParams<{ gameId: string }>();
  const navigate    = useNavigate();
  const { user, updateCoins } = useAuth();

  const [gameState,  setGameState]  = useState<GameState | null>(null);
  const [myColor,    setMyColor]    = useState<string>("");
  const [timer,      setTimer]      = useState(20);
  const [rollHistory,setRollHistory]= useState<number[]>([]);
  const [standings,  setStandings]  = useState<Standing[] | null>(null); // victory overlay
  const [extraTurn,  setExtraTurn]  = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // SOCKET SETUP
  useEffect(() => {
    if (!socket.connected) socket.connect();

    // Determine my colour from sessionStorage (set during lobby join)
    const storedColor = sessionStorage.getItem(`ludo_color_${gameId}`) || "";
    setMyColor(storedColor);

    // Receive full game state updates
    socket.on("game:state", (state: GameState) => {
      setGameState(state);
      setTimer(20);
      startTimer();
    });

  
    socket.on("room:joined", (data: { roomId: string; color: string }) => {
      if (data.color) {
        setMyColor(data.color);
        sessionStorage.setItem(`ludo_color_${gameId}`, data.color);
      }
    });

    // Handle server errors e.g. trying to rejoin a game we intentionally left.
    socket.on("error", () => {
      navigate("/home");
    });

    if (user) {
      socket.emit("room:join", {
        roomId: gameId,
        username: user.username,
        userId: user.userId,
      });
    }


    socket.emit("game:sync", { roomId: gameId });

    // After a dice roll we get the result
    socket.on("dice:result", (data: { dice: number; playerColor: string }) => {
      setRollHistory((prev) => [...prev, data.dice]);
      if (data.playerColor === storedColor) {
        setExtraTurn(false);
      }
    });

    
    socket.on("extra:turn", (data: { playerColor: string }) => {
      if (data.playerColor === storedColor) {
        setExtraTurn(true);
      }
    });

    // Game is over — show the victory screen and update coin balance
    socket.on("game:over", (data: { standings: Standing[] }) => {
      setStandings(data.standings);
      if (timerRef.current) clearInterval(timerRef.current);

      // Update the navbar coin count immediately so the player sees their new balance
      const myStanding = data.standings.find((s) => s.color === storedColor);
      if (myStanding && myStanding.coinsEarned > 0 && user) {
        updateCoins(user.coins + myStanding.coinsEarned);
      }
    });

    return () => {
      socket.off("game:state");
      socket.off("room:joined");
      socket.off("error");
      socket.off("dice:result");
      socket.off("extra:turn");
      socket.off("game:over");
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameId]);

 
  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setTimer(20);
    timerRef.current = setInterval(() => {
      setTimer((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  
  const handleRoll = () => {
    if (!gameState || !gameId) return;
    socket.emit("dice:roll", { roomId: gameId, color: myColor });
  };

  const handleTokenClick = (tokenId: number) => {
    if (!gameState || !gameId) return;
    socket.emit("token:move", { roomId: gameId, color: myColor, tokenId });
  };

  const handleSendChat = (text: string) => {
    if (!gameId || !user) return;
    socket.emit("chat:send", {
      roomId: gameId,
      sender: user.username,
      color: myColor,
      text,
    });
  };

  const handleLeave = () => {
    if (gameId) socket.emit("room:leave", { roomId: gameId, color: myColor });
    navigate("/home");
  };

 
  if (!gameState) {
    return <div className="page-loading">Connecting to game…</div>;
  }

  const me = gameState.players.find((p) => p.color === myColor);
  const isMyTurn = gameState.players[gameState.currentTurn]?.color === myColor;
  const canRoll  = isMyTurn && !gameState.diceRolled;

  // Which tokens can I move after rolling?
  const validTokenIds: number[] = [];
  if (isMyTurn && gameState.diceRolled && gameState.diceValue && me) {
    for (const token of me.tokens) {
      if (token.steps === 57) continue;
      if (token.steps === -1 && gameState.diceValue === 6) {
        validTokenIds.push(token.id);
      } else if (token.steps > 0) {
        const newSteps = token.steps + gameState.diceValue;
        if (newSteps <= 57) validTokenIds.push(token.id);
      }
    }
  }

  const activeColor = gameState.players[gameState.currentTurn]?.color || "";
  const totalPlayers = gameState.players.length;

  return (
    <div className="page">

      {/* ── TOP BAR ── */}
      <div className="topbar">
        <div className="topbar-info">
          <div><span>Room: </span><strong>#{gameId}</strong></div>
          <div><span>Mode: </span><strong>Classic ({totalPlayers} players)</strong></div>
        </div>

        {/* Turn timer */}
        <div className="timer" style={{ background: timer <= 5 ? "#b71c1c" : "#c62828" }}>
          {String(timer).padStart(2, "0")}
        </div>

        <div className="flex-row gap-8px">
          <button className="btn btn-danger" onClick={handleLeave}>✕ Leave Game</button>
        </div>
      </div>

      {/* ── MAIN LAYOUT ── */}
      <div className="layout">

        {/* ── LEFT SIDEBAR ── */}
        <aside>
          <DicePanel
            diceValue={gameState.diceValue}
            canRoll={canRoll}
            onRoll={handleRoll}
            rollHistory={rollHistory}
          />

          <div className="panel">
            <div className="panel-hd">Players</div>
            <div className="panel-bd">
              {gameState.players.map((player, idx) => (
                <PlayerCard
                  key={player.color}
                  player={player}
                  isActive={gameState.currentTurn === idx}
                  isMe={player.color === myColor}
                />
              ))}
            </div>
          </div>
        </aside>

        {/* ── BOARD AREA ── */}
        <div className="board-area">
          {extraTurn && isMyTurn && (
            <div className="status-bar" style={{ marginBottom: 8 }}>
              <div className="status-msg">🎉 You rolled a 6 — roll again!</div>
            </div>
          )}
          <LudoBoard
            players={gameState.players}
            validTokenIds={validTokenIds}
            activeColor={activeColor}
            myColor={myColor}
            onTokenClick={handleTokenClick}
          />
        </div>

        {/* ── RIGHT SIDEBAR ── */}
        <aside>
          <ChatBox
            messages={gameState.chatMessages}
            onSend={handleSendChat}
            myColor={myColor}
          />

          {/* Game Log */}
          <div className="panel">
            <div className="panel-hd" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>Game Log ({gameState.gameLog.length})</span>
              <button
                className="btn btn-muted"
                style={{ fontSize: "11px", padding: "2px 8px" }}
                onClick={() => {
                  const text = gameState.gameLog
                    .map((e: LogEntry) => `[${e.time}] ${e.text}`)
                    .join("\n");
                  navigator.clipboard.writeText(text);
                }}
              >
                Copy All
              </button>
            </div>
            <div className="game-log" style={{ maxHeight: 420, overflowY: "auto" }}>
              {gameState.gameLog.slice(-200).reverse().map((entry: LogEntry, i) => (
                <div key={i} className={`log-entry ${entry.type === "capture" ? "capture" : ""} ${entry.type === "finish" ? "finish" : ""}`}>
                  <span className="log-time">{entry.time}</span>
                  <div className={`log-dot log-dot-${entry.color}`}></div>
                  <span className="log-text">{entry.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Scores & Stats */}
          <div className="panel">
            <div className="panel-hd">Scores &amp; Stats</div>
            <div className="panel-bd">
              {/* Your stat grid — matches design/game.html score-grid */}
              {me && (
                <div className="score-grid">
                  <div className="score-cell">
                    <div className="sc-label">Tokens Finished</div>
                    <div className="sc-value sc-value-green">
                      {me.tokens.filter((t) => t.steps === 57).length}
                    </div>
                  </div>
                  <div className="score-cell">
                    <div className="sc-label">Captures</div>
                    <div className="sc-value" style={{ color: "#c62828" }}>
                      {me.captures ?? 0}
                    </div>
                  </div>
                  <div className="score-cell">
                    <div className="sc-label">Turns Taken</div>
                    <div className="sc-value">{me.turnsTaken ?? 0}</div>
                  </div>
                  <div className="score-cell">
                    <div className="sc-label">6s Rolled</div>
                    <div className="sc-value sc-value-blue">{me.sixesRolled ?? 0}</div>
                  </div>
                </div>
              )}
              {/* Current standings */}
              <div className="standings-wrap" style={{ marginTop: "10px" }}>
                <div className="standings-title">Current Standings</div>
                {[...gameState.players]
                  .sort((a, b) => {
                    const af = a.tokens.filter((t) => t.steps === 57).length;
                    const bf = b.tokens.filter((t) => t.steps === 57).length;
                    return bf - af;
                  })
                  .map((p, idx) => {
                    const fin = p.tokens.filter((t) => t.steps === 57).length;
                    return (
                      <div key={p.color} className="standing-row">
                        <span className="s-rank">{idx + 1}.</span>
                        <div className={`p-dot dot-${p.color}`}></div>
                        <span className="flex-1">{p.username}</span>
                        <strong className={`standing-strong-${p.color}`}>{fin} fin</strong>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </aside>

      </div>

      {/* ── VICTORY OVERLAY ── */}
      {standings && (
        <div className="victory-overlay" id="victory-overlay">
          <div className="victory-card">
            <div className="vc-trophy">🏆</div>
            <h2>Game Over!</h2>
            <div className={`vc-winner color-${standings[0]?.color}`}>
              {standings[0]?.username} Wins!
            </div>

            <div className="vc-stats">
              {standings.map((s) => (
                <div key={s.color}>
                  #{s.rank} {s.username} — 🪙 {s.coinsEarned} coins
                </div>
              ))}
            </div>

            <div className="vc-actions">
              <button className="btn btn-success" onClick={() => navigate("/newgame/lobby")}>
                Play Again
              </button>
              <button className="btn btn-muted" onClick={() => navigate("/home")}>
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
