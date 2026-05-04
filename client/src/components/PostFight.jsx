import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import { STAT_LABELS, STAT_KEYS, applyXPLocally } from '../game/xpSystem';

function StatChangeRow({ label, value, increase, xpGained }) {
  return (
    <div className="stat-change-row">
      <span className="sc-label">{label}</span>
      <span className="sc-value">{value}</span>
      {increase > 0 && <span className="sc-increase">+{increase}</span>}
      <div className="sc-xp-bar">
        <div className="sc-xp-fill" style={{
          width: `${Math.min(100, (xpGained / 50) * 100)}%`,
          animation: `xpFill 1.2s ease forwards`,
          animationDelay: '0.3s'
        }} />
        <span className="sc-xp-label">+{xpGained} XP</span>
      </div>
    </div>
  );
}

export default function PostFight() {
  const navigate = useNavigate();
  const { player, opponent, fightResult, recordFight, resetFightState, loading, error } = useGame();
  const [recorded, setRecorded] = useState(false);
  const [xpData, setXpData] = useState(null);
  const [winStreakBonus, setWinStreakBonus] = useState(false);
  const [saveError, setSaveError] = useState(null);

  const result = fightResult;

  // Record fight to server on mount
  useEffect(() => {
    if (!result) {
      navigate('/dashboard');
      return;
    }

    if ((!player || !opponent) && loading) {
      return;
    }

    if (!player || !opponent) {
      navigate('/dashboard');
      return;
    }

    if (!recorded) {
      setRecorded(true);
      recordFight(result.won, result.method, result.rounds)
        .then(res => {
          if (res && res.player) {
            const xp = applyXPLocally(
              res.player.stats,
              res.player.xpAccumulators || {},
              opponent.background,
              result.won
            );
            setXpData(xp);
            setWinStreakBonus(Boolean(res.fight?.winStreakBonus));
            setSaveError(null);
          }
        })
        .catch(err => {
          setSaveError('Failed to save fight. ' + (err.response?.data?.error || ''));
        });
    }
  }, [result, player, opponent, recorded, recordFight, navigate, loading]);

  if (!result) {
    navigate('/dashboard');
    return null;
  }

  const handleContinue = () => {
    resetFightState();
    navigate('/dashboard');
  };

  return (
    <div className="screen postfight-screen">
      <div className="postfight-container">

        {/* ─── RESULT BANNER ─── */}
        <div className={`result-banner ${result.won ? 'win' : 'loss'}`}>
          <div className="result-word">
            {result.won ? '🏆 VICTORY' : '💀 DEFEAT'}
          </div>
          <div className="result-method">
            {result.method} • Round {result.endRound}
          </div>
          <div className="result-matchup">
            vs. {opponent?.nickname ? `"${opponent.nickname}" ${opponent.name}` : opponent?.name}
          </div>
          <div className="result-rank-info">
            {opponent.rank ? `#${opponent.rank} Ranked Fighter` : 'Unranked Fighter'} • {opponent.background}
          </div>
        </div>

        {/* ─── XP GAINS (WIN ONLY) ─── */}
        {result.won && xpData ? (
          <div className="xp-panel">
            <h2 className="panel-title">Experience Gained</h2>
            <p className="xp-subtext">
              Training against a <strong>{opponent.background}</strong> opponent
            </p>

            <div className="stat-changes">
              {STAT_KEYS.map(k => (
                <StatChangeRow
                  key={k}
                  label={STAT_LABELS[k]}
                  value={xpData.newStats[k] || 0}
                  increase={xpData.statIncreases[k] || 0}
                  xpGained={xpData.xpGained[k] || 0}
                />
              ))}
            </div>

            <div className="overall-change">
              <span className="oc-label">Overall Rating</span>
              <span className="oc-values">
                <span className="old-overall">{player.overall}</span>
                <span className="arrow">→</span>
                <span className="new-overall">
                  {xpData.newOverall}
                  {xpData.newOverall > player.overall && (
                    <span className="gain-amount">+{xpData.newOverall - player.overall}</span>
                  )}
                </span>
              </span>
            </div>

            {winStreakBonus && (
              <div className="streak-bonus-alert">
                <div className="streak-icon">🔥🔥🔥</div>
                <div className="streak-text">5-FIGHT WIN STREAK!</div>
                <div className="streak-bonus">All Stats +10 • Overall +10</div>
              </div>
            )}
          </div>
        ) : result.won ? (
          <div className="xp-panel loading-xp">
            <div className="spinner-mini" />
            <p>Recording your victory...</p>
          </div>
        ) : null}

        {/* ─── LOSS MESSAGE ─── */}
        {!result.won && (
          <div className="loss-panel">
            <h3>Fight Lost</h3>
            <p>Win your next fight to begin climbing the rankings.</p>
            <p className="dim">Your win streak has been reset.</p>
          </div>
        )}

        {/* ─── ERROR MESSAGE ─── */}
        {saveError && (
          <div className="error-panel">
            <p className="error-text">⚠️ {saveError}</p>
          </div>
        )}

        {/* ─── BUTTON ─── */}
        <button
          className="btn-primary btn-large"
          onClick={handleContinue}
          disabled={loading}
        >
          {loading ? 'Saving Fight...' : '↲ BACK TO LOCKER ROOM'}
        </button>
      </div>
    </div>
  );
}
