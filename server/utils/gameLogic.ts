


export type Color = "red" | "blue" | "green" | "yellow";

// Where each colour enters the main track abs index 0-51
export const COLOR_OFFSET: Record<Color, number> = {
  red:    0,
  blue:   13,
  yellow: 26,
  green:  39,
};


const SAFE_SQUARES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

//types

export interface Token {
  id: number;           
  steps: number;        
}

export interface PlayerState {
  userId: string;
  username: string;
  color: Color;
  tokens: Token[];      // always exactly 4 tokens
  isAI: boolean;        // true when player has disconnected or left
  leftPermanently?: boolean; // true when player clicked "Leave Game"  cannot rejoin
  finishRank?: number;  
  captures: number;     
  turnsTaken: number;   
  sixesRolled: number;  
}

export interface RoomState {
  gameId: string;
  players: PlayerState[];
  currentTurn: number;  // index into players[]
  diceValue: number | null;
  diceRolled: boolean;  
  turnTimer: ReturnType<typeof setTimeout> | null;
  finishedCount: number; 
  status: "waiting" | "playing" | "finished";
  chatMessages: ChatMessage[];
  gameLog: LogEntry[];
  turnNumber: number;   // global turn counter for debug logs
  startedAt?: Date;     
}

export interface ChatMessage {
  sender: string;
  color: Color | "system";
  text: string;
  time: string;
}

export interface LogEntry {
  time: string;
  color: Color | "system";
  text: string;
  type: "move" | "capture" | "finish" | "roll" | "system";
}


export function absoluteTrackPos(color: Color, steps: number): number {
  if (steps <= 0 || steps > 51) return -2; // not on main track
  return (COLOR_OFFSET[color] + steps - 1) % 52;
}


export function isSafeSquare(absPos: number): boolean {
  return SAFE_SQUARES.has(absPos);
}


export function freshTokens(): Token[] {
  return [0, 1, 2, 3].map((id) => ({ id, steps: -1 }));
}


export function getValidMoves(player: PlayerState, dice: number): number[] {
  const valid: number[] = [];

  for (const token of player.tokens) {
    
    if (token.steps === -1) {
      if (dice === 6) valid.push(token.id);
      continue;
    }

    if (token.steps === 57) continue;

    const newSteps = token.steps + dice;

    if (newSteps <= 57) {
      valid.push(token.id);
    }
  }

  return valid;
}



export interface MoveResult {
  captured: boolean;
  capturedColor?: Color;
  capturedTokenId?: number;
  finished: boolean;
  allFinished: boolean;
}


export function applyMove(
  room: RoomState,
  playerIndex: number,
  tokenId: number
): MoveResult {
  const player = room.players[playerIndex];
  const token = player.tokens[tokenId];
  const dice = room.diceValue!;

  // Move the token
  token.steps = token.steps === -1 ? 1 : token.steps + dice;

  const result: MoveResult = {
    captured: false,
    finished: false,
    allFinished: false,
  };

  
  if (token.steps === 57) {
    result.finished = true;
    const allDone = player.tokens.every((t) => t.steps === 57);
    if (allDone) {
      result.allFinished = true;
      room.finishedCount += 1;
      player.finishRank = room.finishedCount;
    }
    return result; // finished tokens can't capture
  }


  if (token.steps >= 1 && token.steps <= 51) {
    const myAbsPos = absoluteTrackPos(player.color, token.steps);

    if (!isSafeSquare(myAbsPos)) {
      for (const other of room.players) {
        if (other.color === player.color) continue; //can't capture own tokens

        for (const otherToken of other.tokens) {
          if (otherToken.steps < 1 || otherToken.steps > 51) continue;
          const otherAbsPos = absoluteTrackPos(other.color, otherToken.steps);

          if (otherAbsPos === myAbsPos) {
            //Send the enemy token back to home yard
            otherToken.steps = -1;
            result.captured = true;
            result.capturedColor = other.color;
            result.capturedTokenId = otherToken.id;
          }
        }
      }
    }
  }

  return result;
}


export function getCoinsForRank(totalPlayers: number, rank: number): number {
  if (totalPlayers === 4) {
    return [100, 50, 25, 0][rank - 1] ?? 0;
  }
  if (totalPlayers === 3) {
    return [50, 25, 0][rank - 1] ?? 0;
  }
  if (totalPlayers === 2) {
    return [25, 0][rank - 1] ?? 0;
  }
  return 0;
}



export function nowTime(): string {
  return new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
}
