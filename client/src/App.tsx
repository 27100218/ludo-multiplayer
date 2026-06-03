

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext.tsx";

import Landing      from "./pages/Landing.tsx";
import Login        from "./pages/Login.tsx";
import Signup       from "./pages/Signup.tsx";
import Home         from "./pages/Home.tsx";
import Lobby        from "./pages/Lobby.tsx";
import Game         from "./pages/Game.tsx";
import History      from "./pages/History.tsx";
import Leaderboard  from "./pages/Leaderboard.tsx";
import UpdateProfile from "./pages/UpdateProfile.tsx";
import Navbar       from "./components/Navbar.tsx";


function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  const { user } = useAuth();

  return (
    <BrowserRouter>
      {/* Navbar only shows when logged in */}
      {user && <Navbar />}

      <Routes>
        {/* Public routes */}
        <Route path="/"       element={<Landing />} />
        <Route path="/login"  element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Protected routes — must be logged in */}
        <Route path="/home" element={<ProtectedRoute><Home /></ProtectedRoute>} />
        <Route path="/newgame/lobby" element={<ProtectedRoute><Lobby /></ProtectedRoute>} />
        <Route path="/newgame/:gameId" element={<ProtectedRoute><Game /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
        <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
        <Route path="/update-profile" element={<ProtectedRoute><UpdateProfile /></ProtectedRoute>} />

        {/* Catch-all: redirect unknown URLs to home */}
        <Route path="*" element={<Navigate to={user ? "/home" : "/"} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
