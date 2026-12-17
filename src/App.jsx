import { Navigate, Route, Routes, useLocation } from "react-router";
import { Toaster } from "react-hot-toast";
import Login from "./pages/auth/Login";
import SignUp from "./pages/auth/SignUp";
import HomePage from "./pages/user/HomePage"
import LandingPage from "./pages/auth/LandingPage";
import Navbar from "./components/common/navbar"
import { checkAuth } from "./store/authSlice";
import { useDispatch, useSelector } from "react-redux";
import { useEffect } from "react";
import PracticePage from "./pages/user/PracticePage";
import AdminPanel from "./pages/admin/AdminPanel";
import ProblemPage from "./pages/user/ProblemPage";
import Leaderboard from "./components/common/LeaderBoard";
import ProfilePage from "./pages/profile/ProfilePage";
import NotificationPage from "./pages/profile/NotificationPage";
import ContestPage from './pages/contest/ContestPage';
import ContestDetailsPage from "./pages/contest/ContestDetailsPage";
import DiscussPage from "./pages/user/Discuss";
import HackathonPage from "./pages/hackathon/Hackathon";
import HackathonDetailsPage from "./pages/hackathon/HackathonDetailsPage";
import UpdateProfilePage from "./pages/profile/UpdateProfilePage";

function App() {
  const { isAuthenticated, loading, user } = useSelector((state) => state.auth);
  const isDark = useSelector((state) => state.theme?.isDark ?? true);
  const dispatch = useDispatch();
  const location = useLocation();

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  const hideNavbar = location.pathname.startsWith("/problem");

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#020617]">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#010208] text-foreground">
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: isDark ? '#0c0d14' : '#ffffff',
            color: isDark ? '#f8fafc' : '#0f172a',
            border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(15, 23, 42, 0.12)',
            borderRadius: '16px',
            fontSize: '12px',
            fontFamily: "'Space Grotesk', sans-serif",
            fontWeight: 600,
            boxShadow: isDark 
              ? '0 20px 40px -10px rgba(0,0,0,0.8), 0 0 20px rgba(6,182,212,0.15)' 
              : '0 10px 30px -5px rgba(0,0,0,0.1)',
            backdropFilter: 'blur(16px)',
            zIndex: 99999
          },
          success: {
            iconTheme: {
              primary: '#10b981',
              secondary: isDark ? '#0c0d14' : '#ffffff',
            },
          },
          error: {
            iconTheme: {
              primary: '#f43f5e',
              secondary: isDark ? '#0c0d14' : '#ffffff',
            },
          },
        }}
      />
      {!hideNavbar && (
        <Navbar user={user} isAuthenticated={isAuthenticated} />
      )}

      <main className="flex-1 overflow-y-auto no-scrollbar relative">
        <Routes>
          {/* Root Route: If logged in, go home. If not, show landing. */}
          <Route path="/" element={isAuthenticated ? <Navigate to="/home" replace /> : <LandingPage />} />
          
          {/* Auth Routes: If logged in, don't allow access to Login/Signup */}
          <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/home" replace />} />
          <Route path="/signup" element={!isAuthenticated ? <SignUp /> : <Navigate to="/home" replace />} />
          
          {/* Protected Routes */}
          <Route path="/home" element={isAuthenticated ? <HomePage /> : <Navigate to="/login" replace />} />
          <Route path="/practice" element={isAuthenticated ? <PracticePage /> : <Navigate to="/login" replace />} />
          <Route path="/admin" element={isAuthenticated && user?.role === "admin" ? <AdminPanel /> : <Navigate to="/" replace />} />
          <Route path="/leaderboard" element={isAuthenticated ? <Leaderboard /> : <Navigate to="/login" replace />} />
          <Route path="/problem/:problemId" element={isAuthenticated ? <ProblemPage /> : <Navigate to="/login" replace />} />
          <Route path="/profile" element={isAuthenticated ? <ProfilePage /> : <Navigate to="/login" replace />} />
          <Route path="/notifications" element={isAuthenticated ? <NotificationPage /> : <Navigate to="/login" replace />} />
          <Route path="/discuss" element={isAuthenticated ? <DiscussPage /> : <Navigate to="/login" replace />} />
          <Route path="/contest" element={isAuthenticated ? <ContestPage /> : <Navigate to="/login" replace />} />
          <Route path="/contest/:id" element={isAuthenticated ? <ContestDetailsPage /> : <Navigate to="/login" replace />} />
          <Route path="/hackathon" element={isAuthenticated ? <HackathonPage type="hackathon" /> : <Navigate to="/login" replace />} />
          <Route path="/hackathon/:id" element={isAuthenticated ? <HackathonDetailsPage type="hackathon" /> : <Navigate to="/login" replace />} />
          <Route path="/profile/update" element={isAuthenticated ? <UpdateProfilePage /> : <Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;