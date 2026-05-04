import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import { STAT_LABELS } from '../game/xpSystem';

export default function MatchWaiting() {
  const navigate = useNavigate();
  const { player, matchRequest, opponent, pollMatchRequest, setOpponent, loading, error } = useGame();
  const [polling, setPolling] = useState(true);

  if (!player) { navigate('/'); return null; }

  // Poll for match approval every 3 seconds
  useEffect(() => {
    if (!polling) return;
    const poll = async () => {
      const req = await pollMatchRequest();
      if (req && req.status === 'approved' && req.opponent) {
        setOpponent(req.opponent);
        setPolling(false);
      }
    };
    poll();
    const interval = setInterval(poll, 3000);
    return () => clearInterval(interval);
  }, [polling, pollMatchRequest, setOpponent]);

  const handleStartFight = () => {
    if (opponent) navigate('/fight');
  };

  const handleCancel = () => {
    navigate('/dashboard');
  };

  return (
    <div className="screen match-waiting-screen">
      <header className="dashboard-header">
        <div className="header-logo">JUMP THE GILLY</div>
        <div className="header-right">
          <button className="btn-ghost btn-sm" onClick={handleCancel}>Back</button>
        </div>
      </header>

      <div className="waiting-container">
        {!opponent ? (
          // Waiting for admin approval
          <div className="waiting-box">
            <div className="waiting-spinner">
              <div className="spinner-ring" />
            </div>
            <h2>MATCH REQUEST SENT</h2>
            <p className="waiting-text">The promotion is reviewing your fight request...</p>
            <p className="waiting-subtext">Admin will assign your opponent shortly.</p>
            {error && <p className="error-text">{error}</p>}
          </div>
        ) : (
          // Opponent assigned, ready to fight
          <div className="match-confirmation">
            <h2>YOUR OPPONENT IS READY</h2>
            <p className="confirmation-text">The admin has assigned you an opponent.</p>

            <div className="matchup-cards-waiting">
              {/* Player Card */}
              <div className="player-info-card">
                <div className="pic-badge">{player.name}</div>
                <div className="pic-overall">{player.overall}</div>
                <div className="pic-background">{player.background}</div>
                <div className="pic-record">{player.record.wins}W - {player.record.losses}L</div>
                <div className="pic-rank">{player.isRanked ? `Rank #${player.rank}` : 'Unranked'}</div>
              </div>

              <div className="vs-text">VS</div>

              {/* Opponent Card */}
              <div className="opponent-info-card">
                <div className="pic-badge">{opponent.nickname || opponent.name}</div>
                <div className="pic-overall">{opponent.overallRating}</div>
                <div className="pic-background">{opponent.background}</div>
                <div className="pic-record">
                  {opponent.rank ? `Rank #${opponent.rank}` : 'Unranked'} Fighter
                </div>
              </div>
            </div>

            <div className="opponent-stats">
              <h3>Opponent Stats</h3>
              <div className="stat-grid">
                {['hands', 'legs', 'takedown', 'tdDefense', 'submission', 'mma'].map(stat => (
                  <div key={stat} className="stat-info">
                    <span className="si-label">{STAT_LABELS[stat]}</span>
                    <span className="si-value">{opponent.stats[stat]}</span>
                  </div>
                ))}
              </div>
            </div>

            <button className="btn-primary btn-large" onClick={handleStartFight}>
              ⚔ START THE FIGHT
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
