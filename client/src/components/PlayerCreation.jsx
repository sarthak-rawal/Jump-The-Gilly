import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import { BACKGROUNDS, BACKGROUND_STARTING_STATS, calculateOverall, STAT_LABELS } from '../game/xpSystem';

const DIVISIONS = ['Main Division'];
const HEIGHTS = [
  "5'6\"", "5'7\"", "5'8\"", "5'9\"", "5'10\"", "5'11\"",
  "6'0\"", "6'1\"", "6'2\"", "6'3\"", "6'4\"", "6'5\""
];

function StatBar({ label, value }) {
  const color = value >= 80 ? '#2ecc71' : value >= 65 ? '#f39c12' : '#e74c3c';
  return (
    <div className="stat-bar-row">
      <span className="stat-label">{label}</span>
      <div className="stat-bar-track">
        <div className="stat-bar-fill" style={{ width: `${value}%`, background: color }} />
      </div>
      <span className="stat-value">{value}</span>
    </div>
  );
}

export default function PlayerCreation() {
  const navigate = useNavigate();
  const { player, createPlayer, loading, error } = useGame();

  useEffect(() => {
    if (player) {
      navigate('/home');
    }
  }, [player, navigate]);

  const [form, setForm] = useState({
    name: '',
    nickname: '',
    background: 'MMA',
    height: "5'10\"",
    division: 'Main Division'
  });

  const stats = BACKGROUND_STARTING_STATS[form.background] || BACKGROUND_STARTING_STATS.MMA;
  const overall = calculateOverall(stats);

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const player = await createPlayer(form);
    if (player) navigate('/home');
  };

  return (
    <div className="screen creation-screen">
      <div className="creation-container">
        <div className="creation-header">
          <h1 className="game-title">JUMP THE GILLY</h1>
          <p className="subtitle">Build your fighter. Climb the ranks.</p>
        </div>

        <div className="creation-layout">
          {/* Form Panel */}
          <form className="creation-form" onSubmit={handleSubmit}>
            <h2 className="panel-title">Create Your Fighter</h2>

            <div className="form-group">
              <label>Fighter Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={e => handleChange('name', e.target.value)}
                placeholder="Enter your name"
                maxLength={24}
                required
              />
            </div>

            <div className="form-group">
              <label>Nickname (optional)</label>
              <input
                type="text"
                value={form.nickname}
                onChange={e => handleChange('nickname', e.target.value)}
                placeholder='"The Machine", "Iron", etc.'
                maxLength={20}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Height</label>
                <select value={form.height} onChange={e => handleChange('height', e.target.value)}>
                  {HEIGHTS.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Division</label>
                <select value={form.division} onChange={e => handleChange('division', e.target.value)}>
                  {DIVISIONS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Martial Arts Background</label>
              <div className="background-grid">
                {BACKGROUNDS.map(bg => (
                  <button
                    key={bg}
                    type="button"
                    className={`bg-btn ${form.background === bg ? 'selected' : ''}`}
                    onClick={() => handleChange('background', bg)}
                  >
                    {bg}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="error-text">{error}</p>}

            <button
              type="submit"
              className="btn-primary btn-large"
              disabled={loading || !form.name.trim()}
            >
              {loading ? 'Creating...' : 'ENTER THE OCTAGON'}
            </button>
          </form>

          {/* Stats Preview Panel */}
          <div className="stats-preview">
            <h2 className="panel-title">Starting Stats</h2>

            <div className="overall-badge">
              <span className="overall-label">OVERALL</span>
              <span className="overall-number">{overall}</span>
            </div>

            <div className="background-badge">{form.background}</div>

            <div className="stats-list">
              <div className="stats-category-label">STRIKING</div>
              <StatBar label={STAT_LABELS.hands} value={stats.hands} />
              <StatBar label={STAT_LABELS.legs} value={stats.legs} />

              <div className="stats-category-label">GRAPPLING</div>
              <StatBar label={STAT_LABELS.takedown} value={stats.takedown} />
              <StatBar label={STAT_LABELS.tdDefense} value={stats.tdDefense} />
              <StatBar label={STAT_LABELS.submission} value={stats.submission} />

              <div className="stats-category-label">MMA</div>
              <StatBar label={STAT_LABELS.mma} value={stats.mma} />
            </div>

            <p className="stats-note">
              Your background shapes your starting strengths.<br />
              Every fight grows your skills.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
