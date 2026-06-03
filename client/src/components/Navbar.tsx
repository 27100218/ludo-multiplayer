
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.tsx";
import socket from "../socket.ts";

export default function Navbar() {
  const navigate         = useNavigate();
  const { user, logout } = useAuth();
  const [open, setOpen]  = useState(false);

  const handleLogout = () => {
    socket.disconnect();
    logout();
    navigate("/");
  };

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <span className="navbar-title" onClick={() => navigate("/home")}>🎲 LUDO</span>
      </div>

      <div className="navbar-right">
        <div className="coin-display">
          <span className="coin-icon">💰</span>
          <span className="coin-amount">{user?.coins ?? 0} Coins</span>
        </div>

        <div className={`user-dropdown${open ? " open" : ""}`}>
          <button className="dropdown-btn" onClick={() => setOpen(!open)}>
            {user?.username} {open ? "▲" : "▼"}
          </button>
          {open && (
            <div className="dropdown-menu" style={{ display: "block" }}>
              <span
                className="dropdown-item"
                onClick={() => { setOpen(false); navigate("/update-profile"); }}
              >
                Update Profile
              </span>
              <span
                className="dropdown-item logout-btn"
                onClick={handleLogout}
              >
                Logout
              </span>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}