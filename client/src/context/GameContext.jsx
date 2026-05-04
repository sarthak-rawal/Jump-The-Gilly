import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { calculateOverall } from '../game/xpSystem';

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const [player, setPlayer]           = useState(null);
  const [opponent, setOpponent]       = useState(null);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState(null);
  const [fightResult, setFightResult] = useState(null);
  const [matchRequest, setMatchRequest] = useState(null); // pending/approved request

  // Restore session on mount
  useEffect(() => {
    const savedId = localStorage.getItem('jtg_playerId');
    if (savedId) {
      setLoading(true);
      axios.get(`/api/player/${savedId}`)
        .then(res => setPlayer(res.data))
        .catch(() => localStorage.removeItem('jtg_playerId'))
        .finally(() => setLoading(false));
    }
  }, []);

  const createPlayer = useCallback(async (data) => {
    setLoading(true); setError(null);
    try {
      const res = await axios.post('/api/player', data);
      localStorage.setItem('jtg_playerId', res.data.id);
      setPlayer(res.data);
      return res.data;
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create player');
      return null;
    } finally { setLoading(false); }
  }, []);

  // Player sends a match request — admin must approve it
  const requestMatch = useCallback(async () => {
    if (!player) return null;
    setLoading(true); setError(null);
    try {
      const res = await axios.post('/api/match-request', { playerId: player.id });
      setMatchRequest(res.data);
      return res.data;
    } catch (err) {
      setError('Could not send match request. Is the server running?');
      return null;
    } finally { setLoading(false); }
  }, [player]);

  // Poll for request status (called by MatchWaiting on an interval)
  const pollMatchRequest = useCallback(async () => {
    if (!player) return null;
    try {
      const res = await axios.get(`/api/match-request/player/${player.id}`);
      setMatchRequest(res.data);
      if (res.data.status === 'approved' && res.data.opponent) {
        setOpponent(res.data.opponent);
      }
      return res.data;
    } catch { return null; }
  }, [player]);

  const recordFight = useCallback(async (won, method, rounds) => {
    if (!player || !opponent) return null;
    setLoading(true);
    try {
      const res = await axios.post('/api/fight', { playerId: player.id, opponent, won, method, rounds });
      setPlayer(res.data.player);
      setFightResult({ ...res.data.fight, won, method, opponent });
      return res.data;
    } catch (err) {
      setError('Failed to record fight');
      return null;
    } finally { setLoading(false); }
  }, [player, opponent]);

  const upgradeStat = useCallback(async (statKey) => {
    if (!player) return null;
    const currentXP = player.xpAccumulators?.[statKey] || 0;
    const currentStat = player.stats?.[statKey] || 0;
    if (currentXP < 50 || currentStat >= 100) return null;

    const updatedPlayer = {
      ...player,
      stats: { ...player.stats, [statKey]: currentStat + 1 },
      xpAccumulators: { ...player.xpAccumulators, [statKey]: currentXP - 50 }
    };
    updatedPlayer.overall = calculateOverall(updatedPlayer.stats);

    try {
      const res = await axios.put(`/api/player/${player.id}`, updatedPlayer);
      setPlayer(res.data);
      return res.data;
    } catch (err) {
      setError('Failed to upgrade stat.');
      return null;
    }
  }, [player]);

  const resetFightState = useCallback(() => {
    setOpponent(null);
    setFightResult(null);
    setMatchRequest(null);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('jtg_playerId');
    setPlayer(null); setOpponent(null);
    setFightResult(null); setMatchRequest(null);
  }, []);

  return (
    <GameContext.Provider value={{
      player, setPlayer,
      opponent, setOpponent,
      loading, error, setError,
      fightResult, setFightResult,
      matchRequest, setMatchRequest,
      createPlayer,
      requestMatch,
      pollMatchRequest,
      recordFight,
      upgradeStat,
      resetFightState,
      logout
    }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
