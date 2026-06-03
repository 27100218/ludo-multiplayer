// src/components/DicePanel.tsx
// Shows the current dice value and a Roll button.
// The Roll button is only active when it's this player's turn AND they haven't rolled yet.

interface Props {
  diceValue: number | null;
  canRoll: boolean;           // true = it's my turn and I haven't rolled yet
  onRoll: () => void;
  rollHistory: number[];      // last 5 rolls (for display)
}


const DICE_FACES = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

export default function DicePanel({ diceValue, canRoll, onRoll, rollHistory }: Props) {
  return (
    <div className="panel">
      <div className="panel-hd">{canRoll ? "Your Turn — Roll Dice" : "Waiting…"}</div>
      <div className="panel-bd" style={{ textAlign: "center" }}>

        {/* Big die face */}
        <div className="die-number">
          {diceValue ? DICE_FACES[diceValue] : "?"}
        </div>

        {/* Roll button — greyed out when not your turn */}
        <button
          className="roll-btn"
          onClick={onRoll}
          disabled={!canRoll}
          style={{ opacity: canRoll ? 1 : 0.45 }}
        >
          {canRoll ? "Roll!" : "Wait…"}
        </button>

        {/* Recent roll history */}
        {rollHistory.length > 0 && (
          <div className="roll-hist">
            Recent:{" "}
            {rollHistory.slice(-5).map((r, i) => (
              <span key={i} className="rp">{r}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
