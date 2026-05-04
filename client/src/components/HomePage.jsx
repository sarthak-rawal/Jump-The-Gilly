import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import { STAT_KEYS, STAT_LABELS, STAT_CATEGORIES, getXPBarData } from '../game/xpSystem';

function StatRow({ label, value, xpPercent, ready, onUpgrade, disabled }) {
  const color = value >= 85 ? '#2ecc71' : value >= 70 ? '#f39c12' : '#e74c3c';
  return (
    <div className="stat-row">
      <div className="stat-row-left">
        <span className="stat-label">{label}</span>
        <span className="stat-value">{value}</span>
      </div>
      <div className="stat-bar-track">
        <div className="stat-bar-fill" style={{ width: `${value}%`, background: color }} />
      </div>
      <div className="xp-bar-track">
        <div className="xp-bar-fill" style={{ width: `${xpPercent}%` }} />
      </div>
      <button
        className={`btn-sm ${ready ? 'btn-primary' : 'btn-disabled'}`}
        onClick={onUpgrade}
        disabled={!ready || disabled}
      >
        {ready ? 'Upgrade' : 'Need XP'}
      </button>
    </div>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const { player, requestMatch, logout, loading, error, upgradeStat } = useGame();
  const [upgrading, setUpgrading] = useState(null);

  if (!player) {
    navigate('/');
    return null;
  }

  const xpBars = getXPBarData(player.xpAccumulators || {});

  const handleRequestFight = async () => {
    const req = await requestMatch();
    if (req) navigate('/waiting');
  };

  const handleUpgrade = async (statKey) => {
    if (!player) return;
    setUpgrading(statKey);
    await upgradeStat(statKey);
    setUpgrading(null);
  };

  return (
    <div className="screen home-screen">
      <header className="dashboard-header">
        <div className="header-logo">JUMP THE GILLY</div>
        <div className="header-right">
          <span className="header-rank">Rank #{player.rank}</span>
          <button className="btn-ghost btn-sm" onClick={logout}>Log Out</button>
        </div>
      </header>

      <div className="home-layout">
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
            {player.winStreak > 0 && (
              <div className="streak-badge">🔥 {player.winStreak} Win Streak</div>
            )}
          </div>

          <button className="btn-primary btn-fight" onClick={handleRequestFight} disabled={loading}>
            {loading ? 'Sending Request...' : '⚔ REQUEST A FIGHT'}
          </button>
          <button className="btn-secondary btn-fight" onClick={() => navigate('/dashboard')}>
            GO TO LOCKER ROOM
          </button>
          {error && <p className="error-text">{error}</p>}
        </aside>

        <main className="stats-panel">
          <h2 className="panel-title">Home Base — Stats & XP</h2>
          <p className="panel-subtitle">
            Your profile is ready. Upgrade any stat that has 50 XP or more.
          </p>

          {Object.entries(STAT_CATEGORIES).map(([category, keys]) => (
            <div key={category} className="stats-category">
              <div className="stats-category-label">{category.toUpperCase()}</div>
              {keys.map(statKey => {
                const ready = (player.xpAccumulators?.[statKey] || 0) >= 50 && player.stats[statKey] < 100;
                return (
                  <StatRow
                    key={statKey}
                    label={STAT_LABELS[statKey]}
                    value={player.stats[statKey]}
                    xpPercent={xpBars[statKey]?.percent || 0}
                    ready={ready}
                    disabled={upgrading && upgrading !== statKey}
                    onUpgrade={() => handleUpgrade(statKey)}
                  />
                );
              })}
            </div>
          ))}

          <div className="xp-legend">
            <span className="xp-dot" /> XP bar — fill to 50 XP to upgrade stat
          </div>
        </main>
      </div>
    </div>
  );
}
