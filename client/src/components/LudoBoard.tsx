

import { PlayerState } from "./GameTypes.ts";

interface Props {
  players: PlayerState[];
  validTokenIds: number[];        // which token IDs the active player can move
  activeColor: string;            // whose turn it is
  myColor: string;                // this client's colour
  onTokenClick: (tokenId: number) => void;
}



interface Square {
  classes: string[];   // CSS classes for this square
  tokens: TokenInfo[]; // tokens sitting on this square
}

interface TokenInfo {
  color: string;
  tokenId: number;
  label: string;
  isValid: boolean;
  isMyToken: boolean;
}

// Helper to build a blank square
function blankSq(extra = ""): Square {
  return { classes: extra ? [extra] : [], tokens: [] };
}




const COLOR_OFFSET: Record<string, number> = {
  red: 0, blue: 13, yellow: 26, green: 39,
};

// Compute absolute track position (0-51) for steps 1-51
function absPos(color: string, steps: number): number {
  return (COLOR_OFFSET[color] + steps - 1) % 52;
}



const TRACK_MAP: Record<number, string> = {
  
  0: "left/2/0",  // Red start square
  1: "left/2/1",
  2: "left/2/2",
  3: "left/2/3",
  4: "left/2/4",
  5: "left/2/5",  // connects to top track
  
  6:  "top/5/2",
  7:  "top/4/2",
  8:  "top/3/2",  // safe square
  9:  "top/2/2",
  10: "top/1/2",
  11: "top/0/2",  // top-right corner area
  
  12: "top/0/0",
  // Blue start is abs 13
  13: "top/1/0",  // Blue start square
  14: "top/2/0",
  15: "top/3/0",
  16: "top/4/0",
  17: "top/5/0",  // connects to right track
  
  18: "right/0/0",
  19: "right/0/1",
  20: "right/0/2",
  21: "right/0/3",  // safe square
  22: "right/0/4",
  23: "right/0/5",  // top-right corner
  
  24: "right/2/5",
  25: "right/2/4",
  26: "right/2/3",  // Green start
  27: "right/2/2",
  28: "right/2/1",
  29: "right/2/0",  // connects to bot track
  
  30: "bot/0/2",
  31: "bot/1/2",
  32: "bot/2/2",
  33: "bot/3/2",
  34: "bot/4/2",  // safe square
  35: "bot/5/2",
  
  36: "bot/5/0",
  37: "bot/4/0",
  38: "bot/3/0",
  39: "bot/2/0",  // Yellow start
  40: "bot/1/0",
  41: "bot/0/0",  // connects to left track
  
  42: "left/0/5",
  43: "left/0/4",
  44: "left/0/3",
  45: "left/0/2",
  46: "left/0/1",
  47: "left/0/0",  // safe square
  48: "left/2/0", 
};



// Complete corrected map:
const TRACK_POS: Record<number, string> = {
  // Left arm Row A going EAST (Red start at abs 0)
  0:  "left/0/1",   // Red start
  1:  "left/0/2",
  2:  "left/0/3",
  3:  "left/0/4",
  4:  "left/0/5",
  // Top arm Col A going NORTH (abs 5-10)
  5:  "top/5/0",
  6:  "top/4/0",
  7:  "top/3/0",
  8:  "top/2/0",   // safe
  9:  "top/1/0",
  10: "top/0/0",
  // Top arm top row corner (abs 11-12)
  11: "top/0/1",
  12: "top/0/2",
 
  13: "top/1/2",   // Blue start
  14: "top/2/2",
  15: "top/3/2",
  16: "top/4/2",
  17: "top/5/2",
  
  18: "right/0/0",
  19: "right/0/1",
  20: "right/0/2",
  21: "right/0/3",  // safe
  22: "right/0/4",
  23: "right/0/5",
  // Right arm far-right column (corner, abs 24)
  24: "right/1/5",
  
  25: "right/2/5",
  26: "right/2/4",  // Yellow start
  27: "right/2/3",
  28: "right/2/2",
  29: "right/2/1",
  30: "right/2/0",
  // Bot arm Col C going SOUTH (abs 31-36)
  31: "bot/0/2",
  32: "bot/1/2",
  33: "bot/2/2",
  34: "bot/3/2",   // safe
  35: "bot/4/2",
  36: "bot/5/2",
  
  37: "bot/5/1",
  // Bot arm Col A going NORTH (abs 38-43)
  38: "bot/5/0",
  39: "bot/4/0",   // Green start
  40: "bot/3/0",
  41: "bot/2/0",
  42: "bot/1/0",
  43: "bot/0/0",
  
  44: "left/2/5",
  45: "left/2/4",
  46: "left/2/3",
  47: "left/2/2",  // safe
  48: "left/2/1",
  49: "left/2/0",
  // Left arm far-left corner (abs 50)
  50: "left/1/0",
  
  51: "left/0/0",
};

// Safe squares by absolute position
const SAFE_ABS = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
// Start squares by colour
const START_ABS: Record<string, number> = { red: 0, blue: 13, yellow: 26, green: 39 };



function buildSection(
  section: string,
  rows: number,
  cols: number,
  tokensByKey: Map<string, TokenInfo[]>,
  specialClasses: Record<string, string[]>
): Square[][] {
  const grid: Square[][] = [];
  for (let r = 0; r < rows; r++) {
    grid.push([]);
    for (let c = 0; c < cols; c++) {
      const key = `${section}/${r}/${c}`;
      const sq: Square = {
        classes: [...(specialClasses[key] ?? [])],
        tokens: tokensByKey.get(key) ?? [],
      };
      grid[r].push(sq);
    }
  }
  return grid;
}



export default function LudoBoard({ players, validTokenIds, activeColor, myColor, onTokenClick }: Props) {

 
  const tokensByKey = new Map<string, TokenInfo[]>();

 
  const HOME_STRETCH_KEYS: Record<string, string[]> = {
    
    red:    ["left/1/1","left/1/2","left/1/3","left/1/4","left/1/5"],   // steps 52→56
    
    blue:   ["top/1/1","top/2/1","top/3/1","top/4/1","top/5/1"],
    
    green:  ["bot/4/1","bot/3/1","bot/2/1","bot/1/1","bot/0/1"],
    
    yellow: ["right/1/4","right/1/3","right/1/2","right/1/1","right/1/0"],
  };

  for (const player of players) {
    for (const token of player.tokens) {
      if (token.steps === -1 || token.steps === 57) continue; // home yard or finished — not on track

      let key: string | undefined;

      if (token.steps >= 1 && token.steps <= 51) {
        // On main track
        const ap = absPos(player.color, token.steps);
        key = TRACK_POS[ap];
      } else if (token.steps >= 52 && token.steps <= 56) {
        // On home stretch
        const stretchIdx = token.steps - 52; // 0→4
        key = HOME_STRETCH_KEYS[player.color]?.[stretchIdx];
      }

      if (!key) continue;

      const isMyToken = player.color === myColor;
      const isValid   = isMyToken && validTokenIds.includes(token.id);
      const info: TokenInfo = {
        color: player.color,
        tokenId: token.id,
        label: `${player.color[0].toUpperCase()}${token.id + 1}`,
        isValid,
        isMyToken,
      };

      if (!tokensByKey.has(key)) tokensByKey.set(key, []);
      tokensByKey.get(key)!.push(info);
    }
  }


  const specialClasses: Record<string, string[]> = {};

  // Safe squares
  for (const [ap, key] of Object.entries(TRACK_POS)) {
    if (SAFE_ABS.has(Number(ap))) {
      specialClasses[key] = [...(specialClasses[key] ?? []), "sq--safe"];
    }
  }
  // Start squares
  for (const [color, ap] of Object.entries(START_ABS)) {
    const key = TRACK_POS[ap];
    if (key) specialClasses[key] = [...(specialClasses[key] ?? []), `sq--start-${color}`];
  }
  // Home stretch squares
  const HOME_STRETCH_CSS: Record<string, string> = {
    red: "sq--home-red", blue: "sq--home-blue",
    green: "sq--home-green", yellow: "sq--home-yellow",
  };
  for (const [color, keys] of Object.entries(HOME_STRETCH_KEYS)) {
    for (const key of keys) {
      specialClasses[key] = [...(specialClasses[key] ?? []), HOME_STRETCH_CSS[color]];
    }
  }

  // Build each section grid
  const topGrid    = buildSection("top",   6, 3, tokensByKey, specialClasses);
  const leftGrid   = buildSection("left",  3, 6, tokensByKey, specialClasses);
  const rightGrid  = buildSection("right", 3, 6, tokensByKey, specialClasses);
  const botGrid    = buildSection("bot",   6, 3, tokensByKey, specialClasses);


  const homeTokens: Record<string, number[]> = {};
  for (const player of players) {
    homeTokens[player.color] = player.tokens
      .filter((t) => t.steps === -1)
      .map((t) => t.id);
  }

  // Render a single track square
  const renderSq = (sq: Square, key: string) => (
    <div key={key} className={["sq", ...sq.classes].join(" ")}>
      {sq.tokens.map((ti) => (
        <div
          key={`${ti.color}-${ti.tokenId}`}
          className={[
            "token",
            `token--${ti.color === "yellow" ? "yel" : ti.color}`,
            ti.isValid ? "token--valid" : "",
          ].join(" ")}
          title={`${ti.label}`}
          onClick={() => ti.isValid && onTokenClick(ti.tokenId)}
        >
          {ti.label}
          <span className="token-tip">{ti.label}</span>
        </div>
      ))}
    </div>
  );

  // Render a home-yard token (inside the coloured corner)
  const renderHomeToken = (color: string, tokenId: number) => {
    const isMyToken = color === myColor;
    const isValid   = isMyToken && validTokenIds.includes(tokenId);
    const label     = `${color[0].toUpperCase()}${tokenId + 1}`;
    return (
      <div
        key={tokenId}
        className={[
          "token",
          `token--${color === "yellow" ? "yel" : color}`,
          isValid ? "token--valid" : "",
        ].join(" ")}
        onClick={() => isValid && onTokenClick(tokenId)}
      >
        {label}
        <span className="token-tip">{label} – Home base</span>
      </div>
    );
  };

  // Render a yard (the inner 4-slot grid inside each home zone)
  const renderYard = (color: string) => {
    const ids = homeTokens[color] ?? [];
    return (
      <div className="yard">
        {[0, 1, 2, 3].map((slot) => {
          const tokenId = ids[slot];
          return (
            <div key={slot} className="token-slot">
              {tokenId !== undefined ? renderHomeToken(color, tokenId) : null}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="ludo-board">

      {/* ── ROW 1: Red Home | Top Track | Blue Home ── */}
      <div className="board-row board-row--top">
        <div className="home home--red">{renderYard("red")}</div>

        <div className="track-col track-col--top">
          {topGrid.flat().map((sq, i) => renderSq(sq, `top-${i}`))}
        </div>

        <div className="home home--blue">{renderYard("blue")}</div>
      </div>

      {/* ── ROW 2: Left Track | Centre | Right Track ── */}
      <div className="board-row board-row--mid">
        <div className="track-col track-col--left">
          {leftGrid.flat().map((sq, i) => renderSq(sq, `left-${i}`))}
        </div>

        <div className="centre">
          <div className="tri tri--top"></div>
          <div className="tri tri--right"></div>
          <div className="tri tri--bot"></div>
          <div className="tri tri--left"></div>
          <span className="centre-star">★</span>
        </div>

        <div className="track-col track-col--right">
          {rightGrid.flat().map((sq, i) => renderSq(sq, `right-${i}`))}
        </div>
      </div>

      {/* ── ROW 3: Green Home | Bot Track | Yellow Home ── */}
      <div className="board-row board-row--bot">
        <div className="home home--green">{renderYard("green")}</div>

        <div className="track-col track-col--bot">
          {botGrid.flat().map((sq, i) => renderSq(sq, `bot-${i}`))}
        </div>

        <div className="home home--yellow">{renderYard("yellow")}</div>
      </div>

    </div>
  );
}
