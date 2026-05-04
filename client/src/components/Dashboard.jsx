import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import { STAT_LABELS, STAT_CATEGORIES, getXPBarData } from '../game/xpSystem';

function StatRow({ label, value, xpPercent }) {
  const color = value >= 85 ? '#2ecc71' : value >= 70 ? '#f39c12' : '#e74c3c';
  return (
    <div className="stat-row">
      <span className="stat-label">{label}</span>
      <div className="stat-bar-track">
        <div className="stat-bar-fill" style={{ width: `${value}%`, background: color }} />
      </div>
      <span className="stat-value">{value}</span>
      <div className="xp-bar-track">
        <div className="xp-bar-fill" style={{ width: `${xpPercent}%` }} />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { player, requestMatch, logout, loading, error } = useGame();
  const [requesting, setRequesting] = useState(false);

  if (!player) { navigate('/'); return null; }

  const xpBars = getXPBarData(player.xpAccumulators || {});

  const handleRequestFight = async () => {
    setRequesting(true);
    const req = await requestMatch();
    setRequesting(false);
    if (req) navigate('/waiting');
  };

  const winStreakLeft = 5 - (player.winStreak % 5);

  return (
    <div className="screen dashboard-screen">
      <header className="dashboard-header">
        <div className="header-logo">JUMP THE GILLY</div>
        <div className="header-right">
          <span className="header-rank">Rank #{player.rank}</span>
          <button className="btn-ghost btn-sm" onClick={logout}>Log Out</button>
        </div>
      </header>

      <div className="dashboard-layout">
        <aside className="fighter-card-panel">
          <div className="fighter-card">
            <div className="fc-overall">{player.overall}</div>
            <div className="fc-name">{player.name}</div>
            {player.nickname && <div className="fc-nickname">"{player.nickname}"</div>}
            <div className="fc-meta">
              <span>{player.background}</span> <span>·</span> <span>{player.height || '—'}</span>
            </div>
            <div className="record-badge">
              <span className="record-wins">{player.record.wins}W</span>
              <span className="record-sep">-</span>
              <span className="record-losses">{player.record.losses}L</span>
            </div>
            <div className="fc-division">{player.division}</div>
            {player.isRanked ? (
              <div className="rank-badge ranked">RANKED #{player.rank}</div>
            ) : (
              <div className="rank-badge unranked">
                UNRANKED — {player.unrankedFightsLeft} fight{player.unrankedFightsLeft !== 1 ? 's' : ''} left
              </div>
            )}
            {player.winStreak > 0 && (
              <div className="streak-badge">
                🔥 {player.winStreak} Win Streak
                {player.winStreak % 5 !== 0 && <span className="streak-sub"> ({winStreakLeft} to bonus)</span>}
              </div>
            )}
          </div>

          <button
            className="btn-primary btn-fight"
            onClick={handleRequestFight}
            disabled={loading || requesting}
          >
            {requesting ? 'Sending Request...' : '⚔ REQUEST A FIGHT'}
          </button>

          {error && <p className="error-text">{error}</p>}
        </aside>

        <main className="stats-panel">
          <h2 className="panel-title">Fighter Stats <span className="overall-inline"> — OVR {player.overall}</span></h2>

          {Object.entries(STAT_CATEGORIES).map(([cat, keys]) => (
            <div key={cat} className="stats-category">
              <div className="stats-category-label">{cat.toUpperCase()}</div>
              {keys.map(k => (
                <StatRow
                  key={k}
                  label={STAT_LABELS[k]}
                  value={player.stats[k]}
                  xpPercent={xpBars[k]?.percent || 0}
                />
              ))}
            </div>
          ))}

          <div className="xp-legend">
            <span className="xp-dot" /> XP bar — fill to 50 XP to increase stat
          </div>
        </main>

        <aside className="history-panel">
          <h2 className="panel-title">Fight History</h2>
          {player.fightHistory && player.fightHistory.length > 0 ? (
            <div className="history-list">
              <p className="history-empty">Fight records loading...</p>
            </div>
          ) : (
            <div className="history-empty-state">
              <p>No fights yet.</p>
              <p className="dim">Request a match to enter the arena.</p>
            </div>
          )}

          <div className="unranked-progress">
            <h3>Unranked Progress</h3>
            <div className="progress-dots">
              {[1, 2, 3, 4, 5].map(i => {
                const done = i > player.unrankedFightsLeft;
                return (
                  <div key={i} className={`progress-dot ${done ? 'done' : ''}`}>
                    {done ? '✓' : i}
                  </div>
                );
              })}
            </div>
            {player.isRanked && <p className="ranked-text">You are ranked! Keep climbing.</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
