

import { useState, useEffect, useRef } from "react";
import { ChatMessage } from "./GameTypes.ts";

interface Props {
  messages: ChatMessage[];
  onSend: (text: string) => void;
  myColor: string;
}

const QUICK_REACTS = ["👏", "😂", "😱", "👍", "😬", "🎉"];

const SENDER_CLASS: Record<string, string> = {
  red: "msg-sender-red", blue: "msg-sender-blue",
  green: "msg-sender-green", yellow: "msg-sender-yellow", system: "",
};

export default function ChatBox({ messages, onSend, myColor }: Props) {
  const [text,    setText]    = useState("");
  const bottomRef             = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom whenever new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSend();
  };

  return (
    <div className="panel">
      <div className="panel-hd">Live Chat</div>
      <div className="chat-window">
        <div className="chat-messages">
          {messages.map((msg, i) => {
            const isSystem = msg.color === "system";
            const isMine   = msg.color === myColor;

            return (
              <div
                key={i}
                className={`chat-msg ${isSystem ? "sys" : ""} ${isMine ? "mine" : ""}`}
              >
                {isSystem ? (
                  <div className="msg-bubble">{msg.text}</div>
                ) : (
                  <>
                    <div className={`msg-meta ${isMine ? "flex-end-justify" : ""}`}>
                      {!isMine && (
                        <span className={`msg-sender ${SENDER_CLASS[msg.color]}`}>
                          {msg.sender}
                        </span>
                      )}
                      <span className="msg-time">{msg.time}</span>
                      {isMine && (
                        <span className={`msg-sender ${SENDER_CLASS[msg.color]}`}>
                          You
                        </span>
                      )}
                    </div>
                    <div className="msg-bubble">{msg.text}</div>
                  </>
                )}
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Quick-react emoji buttons */}
        <div className="quick-react">
          {QUICK_REACTS.map((emoji) => (
            <button key={emoji} className="qr-btn" onClick={() => onSend(emoji)}>
              {emoji}
            </button>
          ))}
        </div>

        {/* Text input */}
        <div className="chat-input-row">
          <input
            type="text"
            placeholder="Type a message…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKey}
          />
          <button onClick={handleSend}>Send</button>
        </div>
      </div>
    </div>
  );
}
