
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext.tsx";

interface UserStats {
  total_played: number;
  total_wins: number;
  coins: number;
  created_at?: string;
}

export default function UpdateProfile() {
  const navigate = useNavigate();
  const { user, login } = useAuth();

  const [username,        setUsername]        = useState(user?.username || "");
  const [dob,             setDob]             = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword,     setNewPassword]     = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [msg,             setMsg]             = useState("");
  const [error,           setError]           = useState("");
  const [loading,         setLoading]         = useState(false);
  const [stats,           setStats]           = useState<UserStats | null>(null);

  useEffect(() => {
    if (!user) return;
    axios.get(`/api/auth/user/${user.userId}`)
      .then((res) => setStats({
        total_played: res.data.total_played ?? 0,
        total_wins:   res.data.total_wins   ?? 0,
        coins:        res.data.coins        ?? 0,
        created_at:   res.data.created_at   ?? "",
      }))
      .catch(() => {
        setStats({ total_played: 0, total_wins: 0, coins: user.coins });
      });
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(""); setError("");

    if (!username.trim()) { setError("Username is required"); return; }

    if (newPassword || confirmPassword) {
      if (!currentPassword) { setError("Enter your current password to change it"); return; }
      if (newPassword !== confirmPassword) { setError("New passwords do not match"); return; }
      if (newPassword.length < 4) { setError("New password must be at least 4 characters"); return; }
    }

    try {
      setLoading(true);
      const res = await axios.put("/api/auth/profile", {
        userId:          user!.userId,
        username:        username.trim(),
        currentPassword: currentPassword || undefined,
        newPassword:     newPassword     || undefined,
        dob:             dob             || undefined,
      });
      login({ userId: user!.userId, username: res.data.username, coins: res.data.coins });
      setMsg("Profile updated successfully!");
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Update failed");
      } else {
        setError("Update failed");
      }
    } finally {
      setLoading(false);
    }
  };

  const winRate = stats && stats.total_played > 0
    ? Math.round((stats.total_wins / stats.total_played) * 100)
    : 0;

  const memberSince = stats?.created_at
    ? new Date(stats.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    : "—";

  return (
    <div className="page">
      <div className="profile-container">
        <div className="profile-header">
          <h2>Update Profile</h2>
          <p>Edit your account information</p>
        </div>

        <div className="profile-card">
          {msg   && <div className="auth-success">{msg}</div>}
          {error && <div className="auth-error">{error}</div>}

          <form onSubmit={handleSave}>
            <div className="form-group">
              <label className="form-label" htmlFor="username">Username</label>
              <input
                type="text"
                id="username"
                className="form-input"
                placeholder="Your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                minLength={2}
                maxLength={20}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="dob">Date of Birth</label>
              <input
                type="date"
                id="dob"
                className="form-input"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
              />
            </div>

            <div className="form-divider">
              <span>Change Password (Optional)</span>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="current-password">Current Password</label>
              <input
                type="password"
                id="current-password"
                className="form-input"
                placeholder="Enter your current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="new-password">New Password</label>
              <input
                type="password"
                id="new-password"
                className="form-input"
                placeholder="Enter a new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={4}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="confirm-new-password">Confirm New Password</label>
              <input
                type="password"
                id="confirm-new-password"
                className="form-input"
                placeholder="Re-enter your new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={4}
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-save" disabled={loading}>
                {loading ? "Saving…" : "Save Changes"}
              </button>
              <button type="button" className="btn-cancel" onClick={() => navigate(-1)}>
                Cancel
              </button>
            </div>
          </form>
        </div>

        {/* Account Information section — matches design/update-profile.html */}
        <div className="profile-info">
          <h3>Account Information</h3>
          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Member Since</span>
              <span className="info-value">{memberSince}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Total Games</span>
              <span className="info-value">{stats?.total_played ?? 0}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Coin Balance</span>
              <span className="info-value">{stats?.coins ?? user?.coins ?? 0} Coins</span>
            </div>
            <div className="info-item">
              <span className="info-label">Win Rate</span>
              <span className="info-value">{winRate}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}