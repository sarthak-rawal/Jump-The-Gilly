import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { GameProvider, useGame } from './context/GameContext';
import PlayerCreation from './components/PlayerCreation';
import HomePage from './components/HomePage';
import Dashboard from './components/Dashboard';
import MatchWaiting from './components/MatchWaiting';
import FightScene from './components/FightScene';
import PostFight from './components/PostFight';
import AdminPanel from './components/AdminPanel';
import './App.css';

function ProtectedRoute({ children }) {
  const { player, loading } = useGame();
  if (loading) return <div className="loading-screen"><div className="spinner" /><p>Loading...</p></div>;
  if (!player) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/"          element={<PlayerCreation />} />
      <Route path="/home"      element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/waiting"   element={<ProtectedRoute><MatchWaiting /></ProtectedRoute>} />
      <Route path="/fight"     element={<ProtectedRoute><FightScene /></ProtectedRoute>} />
      <Route path="/post-fight" element={<ProtectedRoute><PostFight /></ProtectedRoute>} />
      <Route path="/admin"     element={<AdminPanel />} />
      <Route path="*"          element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <GameProvider>
        <AppRoutes />
      </GameProvider>
    </BrowserRouter>
  );
}
