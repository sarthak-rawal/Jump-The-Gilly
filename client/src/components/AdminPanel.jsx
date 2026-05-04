import React, { useEffect, useState } from 'react';
import axios from 'axios';

const ADMIN_KEY = 'gilly_admin_2024';

export default function AdminPanel() {
  const [authed, setAuthed]         = useState(false);
  const [keyInput, setKeyInput]     = useState('');
  const [players, setPlayers]       = useState([]);
  const [opponents, setOpponents]   = useState({ ranked: [], unranked: [] });
  const [fights, setFights]         = useState([]);
  const [requests, setRequests]     = useState([]);
  const [tab, setTab]               = useState('requests');
  const [editRank, setEditRank]     = useState({});
  const [editStreak, setEditStreak]   = useState({});
  const [loading, setLoading]       = useState(false);
  const [msg, setMsg]               = useState('');
  const [selectedOpponent, setSelectedOpponent] = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const [p, o, f, r] = await Promise.all([
        axios.get('/api/admin/players'),
        axios.get('/api/admin/opponents'),
        axios.get('/api/admin/fights'),
        axios.get('/api/admin/match-requests')
      ]);
      setPlayers(p.data);
      setOpponents(o.data);
      setFights(f.data);
      setRequests(r.data);
    } catch { setMsg('Server unreachable.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (authed) load(); }, [authed]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (keyInput === ADMIN_KEY) setAuthed(true);
    else setMsg('Wrong key.');
  };

  const handleApproveRequest = async (req, oppId, oppType) => {
    try {
      await axios.put(`/api/admin/match-request/${req.id}/approve`, { opponentId: oppId, opponentType: oppType });
      setMsg(`Match approved! ${req.playerName} vs ${oppId}`);
      await load();
    } catch { setMsg('Approval failed.'); }
  };

  const handleRejectRequest = async (req) => {
    try {
      await axios.put(`/api/admin/match-request/${req.id}/reject`);
      setMsg(`Request rejected.`);
      await load();
    } catch { setMsg('Rejection failed.'); }
  };

  const handleDeleteRequest = async (reqId) => {
    try {
      await axios.delete(`/api/admin/match-request/${reqId}`);
      setMsg('Request deleted.');
      await load();
    } catch { setMsg('Delete failed.'); }
  };

  const handleRankChange = async (playerId, newRank) => {
    try {
      await axios.put(`/api/admin/player/${playerId}/rank`, { rank: parseInt(newRank) });
      setMsg('Rank updated.');
      setPlayers(prev => prev.map(p => p.id === playerId ? { ...p, rank: parseInt(newRank) } : p));
    } catch { setMsg('Update failed.'); }
  };

  const handleStreakChange = async (playerId, newStreak) => {
    try {
      await axios.put(`/api/admin/player/${playerId}/streak`, { winStreak: parseInt(newStreak, 10) });
      setMsg('Win streak updated.');
      setPlayers(prev => prev.map(p => p.id === playerId ? { ...p, winStreak: parseInt(newStreak, 10) } : p));
    } catch { setMsg('Update failed.'); }
  };

  const handleDeletePlayer = async (playerId) => {
    if (!window.confirm('Delete this player permanently?')) return;
    try {
      await axios.delete(`/api/admin/player/${playerId}`);
      setPlayers(prev => prev.filter(p => p.id !== playerId));
      setMsg('Player deleted.');
    } catch { setMsg('Delete failed.'); }
  };

  if (!authed) {
    return (
      <div className="screen admin-login-screen">
        <div className="admin-login-box">
          <h1>ADMIN PANEL</h1>
          <p>Jump the Gilly — Management Console</p>
          <form onSubmit={handleLogin}>
            <input type="password" value={keyInput} onChange={e => setKeyInput(e.target.value)} placeholder="Admin key" autoFocus />
            <button type="submit" className="btn-primary">Enter</button>
          </form>
          {msg && <p className="error-text">{msg}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="screen admin-screen">
      <header className="admin-header">
        <h1>ADMIN PANEL — Jump the Gilly</h1>
        <div className="admin-tabs">
          {['requests', 'players', 'opponents', 'fights'].map(t => (
            <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
              {t.toUpperCase()}
            </button>
          ))}
        </div>
        <button className="btn-ghost btn-sm" onClick={load} disabled={loading}>
          {loading ? 'Loading...' : '↺ Refresh'}
        </button>
      </header>

      {msg && (<div className="admin-msg" onClick={() => setMsg('')}>{msg}</div>)}

      <div className="admin-content">

        {/* ── MATCH REQUESTS TAB ── */}
        {tab === 'requests' && (
          <div>
            <h2>Pending Match Requests ({requests.filter(r => r.status === 'pending').length})</h2>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Player Name</th><th>OVR</th><th>Background</th><th>Record</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {requests.filter(r => r.status === 'pending').map(req => (
                  <tr key={req.id}>
                    <td><strong>{req.playerName}</strong> {req.playerNickname && <span className="dim">"{req.playerNickname}"</span>}</td>
                    <td>{req.playerOverall}</td>
                    <td>{req.playerBackground}</td>
                    <td>{req.playerRecord.wins}W-{req.playerRecord.losses}L</td>
                    <td>
                      <select className="rank-input" defaultValue="" onChange={e => setSelectedOpponent({ ...selectedOpponent, [req.id]: e.target.value })}>
                        <option value="">Choose opponent...</option>
                        {opponents.ranked.map(o => (
                          <option key={o.id} value={`ranked:${o.id}`}>
                            Rank #{o.rank} — {o.nickname || o.name} ({o.overallRating})
                          </option>
                        ))}
                        {opponents.unranked.map(o => (
                          <option key={o.id} value={`unranked:${o.id}`}>
                            {o.nickname || o.name} - {o.background} ({o.overallRating})
                          </option>
                        ))}
                      </select>
                      {selectedOpponent[req.id] && (
                        <button
                          className="btn-sm btn-primary"
                          onClick={() => {
                            const [type, id] = selectedOpponent[req.id].split(':');
                            handleApproveRequest(req, id, type);
                            setSelectedOpponent(prev => ({ ...prev, [req.id]: '' }));
                          }}
                        >
                          Approve
                        </button>
                      )}
                      <button className="btn-sm btn-danger" onClick={() => handleRejectRequest(req)}>Reject</button>
                    </td>
                  </tr>
                ))}
                {requests.filter(r => r.status === 'pending').length === 0 && (
                  <tr><td colSpan="5" className="td-empty">No pending requests.</td></tr>
                )}
              </tbody>
            </table>

            {requests.filter(r => r.status === 'approved').length > 0 && (
              <>
                <h2 style={{ marginTop: '2rem' }}>Approved Matches</h2>
                <table className="admin-table">
                  <thead><tr><th>Player</th><th>Opponent</th><th>Action</th></tr></thead>
                  <tbody>
                    {requests.filter(r => r.status === 'approved').map(req => (
                      <tr key={req.id}>
                        <td>{req.playerName}</td>
                        <td>{req.opponent?.name || '—'}</td>
                        <td><button className="btn-sm btn-ghost" onClick={() => handleDeleteRequest(req.id)}>Clear</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>
        )}

        {/* ── PLAYERS TAB ── */}
        {tab === 'players' && (
          <div>
            <h2>Players ({players.length})</h2>
            <table className="admin-table">
              <thead>
                <tr><th>Name</th><th>Background</th><th>OVR</th><th>Rank</th><th>Record</th><th>Streak</th><th>Set Rank</th><th>Set Streak</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {players.map(p => (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong>{p.nickname && <span className="dim"> "{p.nickname}"</span>}</td>
                    <td>{p.background}</td><td className="td-center">{p.overall}</td>
                    <td className="td-center">{p.isRanked ? `#${p.rank}` : 'Unranked'}</td>
                    <td className="td-center">{p.record.wins}W-{p.record.losses}L</td>
                    <td className="td-center">{p.winStreak}</td>
                    <td>
                      <input type="number" min="1" max="100" className="rank-input" placeholder={p.rank} value={editRank[p.id] !== undefined ? editRank[p.id] : ''} onChange={e => setEditRank(prev => ({ ...prev, [p.id]: e.target.value }))} />
                      <button className="btn-sm btn-ghost" onClick={() => { if (editRank[p.id]) handleRankChange(p.id, editRank[p.id]); }}>Set</button>
                    </td>
                    <td>
                      <input type="number" min="0" max="999" className="rank-input" placeholder={p.winStreak} value={editStreak[p.id] !== undefined ? editStreak[p.id] : ''} onChange={e => setEditStreak(prev => ({ ...prev, [p.id]: e.target.value }))} />
                      <button className="btn-sm btn-ghost" onClick={() => { if (editStreak[p.id] !== undefined && editStreak[p.id] !== '') handleStreakChange(p.id, editStreak[p.id]); }}>Set</button>
                    </td>
                    <td><button className="btn-sm btn-danger" onClick={() => handleDeletePlayer(p.id)}>Delete</button></td>
                  </tr>
                ))}
                {players.length === 0 && (<tr><td colSpan="9" className="td-empty">No players yet.</td></tr>)}
              </tbody>
            </table>
          </div>
        )}

        {/* ── OPPONENTS TAB ── */}
        {tab === 'opponents' && (
          <div>
            <h2>Ranked AI Opponents (15)</h2>
            <table className="admin-table">
              <thead><tr><th>Rank</th><th>Name</th><th>Background</th><th>OVR</th><th>Hands</th><th>Legs</th><th>TD</th><th>TDD</th><th>Sub</th><th>MMA</th></tr></thead>
              <tbody>
                {opponents.ranked.map(op => (
                  <tr key={op.id}><td>#{op.rank}</td><td>{op.name}</td><td>{op.background}</td><td><strong>{op.overallRating}</strong></td><td>{op.stats.hands}</td><td>{op.stats.legs}</td><td>{op.stats.takedown}</td><td>{op.stats.tdDefense}</td><td>{op.stats.submission}</td><td>{op.stats.mma}</td></tr>
                ))}
              </tbody>
            </table>

            <h2 style={{ marginTop: '2rem' }}>Unranked AI Opponents ({opponents.unranked.length})</h2>
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Background</th><th>OVR</th><th>Hands</th><th>Legs</th><th>TD</th><th>TDD</th><th>Sub</th><th>MMA</th></tr></thead>
              <tbody>
                {opponents.unranked.map(op => (
                  <tr key={op.id}><td>{op.name} {op.nickname && <span className="dim">"{op.nickname}"</span>}</td><td>{op.background}</td><td><strong>{op.overallRating}</strong></td><td>{op.stats.hands}</td><td>{op.stats.legs}</td><td>{op.stats.takedown}</td><td>{op.stats.tdDefense}</td><td>{op.stats.submission}</td><td>{op.stats.mma}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── FIGHTS TAB ── */}
        {tab === 'fights' && (
          <div>
            <h2>Fight History ({fights.length})</h2>
            <table className="admin-table">
              <thead><tr><th>Date</th><th>Player</th><th>Opponent</th><th>Result</th><th>Method</th><th>Rounds</th></tr></thead>
              <tbody>
                {fights.slice().reverse().map(f => (
                  <tr key={f.id}><td className="dim">{new Date(f.timestamp).toLocaleString()}</td><td>{f.playerId?.slice(0, 8)}…</td><td>{f.opponentName}</td><td className={f.won ? 'td-win' : 'td-loss'}>{f.won ? 'WIN' : 'LOSS'}</td><td>{f.method}</td><td>R{f.rounds}</td></tr>
                ))}
                {fights.length === 0 && (<tr><td colSpan="6" className="td-empty">No fights recorded.</td></tr>)}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
}
