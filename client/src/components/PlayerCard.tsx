

import { PlayerState } from "./GameTypes.ts";

interface Props {
  player: PlayerState;
  isActive: boolean;   // is it this player's turn?
  isMe: boolean;       // is this the local client's player?
}

const COLOR_DOT: Record<string, string> = {
  red: "dot-red", blue: "dot-blue", green: "dot-green", yellow: "dot-yellow",
};

export default function PlayerCard({ player, isActive, isMe }: Props) {
  // Count token states
  const inHome    = player.tokens.filter((t) => t.steps === -1).length;
  const onBoard   = player.tokens.filter((t) => t.steps > 0 && t.steps < 57).length;
  const finished  = player.tokens.filter((t) => t.steps === 57).length;
  const pct       = Math.round((finished / 4) * 100);

  return (
    <div className={`player-card ${isActive ? "active" : ""}`}>
      {isActive && <span className="active-badge">{isMe ? "Your Turn" : "Their Turn"}</span>}

      <div className="p-name">
        <div className={`p-dot ${COLOR_DOT[player.color]}`}></div>
        {isMe ? `You (${player.color})` : `${player.username} (${player.color})`}
        {player.isAI && <span className="opacity-70 text-sm"> [AI]</span>}
        {player.finishRank && (
          <span className="text-sm opacity-70"> #{player.finishRank}</span>
        )}
      </div>

      <div className="p-stats">
        On board: {onBoard} &nbsp;|&nbsp; Home: {inHome} &nbsp;|&nbsp; Fin: {finished}
      </div>

      <div className="prog-wrap">
        <div
          className={`prog-fill bg-${player.color}`}
          style={{ width: `${pct}%` }}
        ></div>
      </div>
    </div>
  );
}
