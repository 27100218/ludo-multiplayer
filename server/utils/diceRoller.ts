
export function rollDice(): number {
  // Math.random() gives 0 to <1, so * 6 gives 0 to <6, floor gives 0-5, +1 gives 1-6
  return Math.floor(Math.random() * 6) + 1;
}
