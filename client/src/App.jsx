import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// Pages
import ScoreboardHome from './pages/ScoreboardHome';
import JoinMatchPage from './pages/JoinMatchPage';
import LiveScoreboardPage from './pages/LiveScoreboardPage';
import MatchHistoryPage from './pages/MatchHistoryPage';
import TournamentsPage from './pages/TournamentsPage';
import TeamsPage from './pages/TeamsPage';
import PlayersPage from './pages/PlayersPage';
import AnalyticsPage from './pages/AnalyticsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-[#0b1120] text-[#f8fafc]">
          <main>
            <Routes>
              {/* Core Clean Scoreboard Experience (No top bar, no bottom bar) */}
              <Route path="/" element={<ScoreboardHome />} />
              <Route path="/join-match" element={<JoinMatchPage />} />
              <Route path="/live/:matchCode" element={<LiveScoreboardPage />} />
              <Route path="/match-history" element={<MatchHistoryPage />} />

              {/* Tournament & Squads */}
              <Route path="/tournaments" element={<TournamentsPage />} />
              <Route path="/teams" element={<TeamsPage />} />
              <Route path="/players" element={<PlayersPage />} />
              <Route path="/analytics/:matchCode" element={<AnalyticsPage />} />

              {/* Authentication */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
