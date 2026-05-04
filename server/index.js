const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const DATA_DIR = path.join(__dirname, 'data');
const PLAYERS_FILE  = path.join(DATA_DIR, 'players.json');
const FIGHTS_FILE   = path.join(DATA_DIR, 'fights.json');
const REQUESTS_FILE = path.join(DATA_DIR, 'matchRequests.json');

let players       = {};
let fightHistory  = [];
let matchRequests = {};   // id → request object

function loadData() {
  try {
    if (fs.existsSync(PLAYERS_FILE))  players       = JSON.parse(fs.readFileSync(PLAYERS_FILE, 'utf8'));
    if (fs.existsSync(FIGHTS_FILE))   fightHistory  = JSON.parse(fs.readFileSync(FIGHTS_FILE,  'utf8'));
    if (fs.existsSync(REQUESTS_FILE)) matchRequests = JSON.parse(fs.readFileSync(REQUESTS_FILE,'utf8'));
  } catch (e) { console.log('Fresh start:', e.message); }
}

function saveData() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(PLAYERS_FILE,  JSON.stringify(players,       null, 2));
  fs.writeFileSync(FIGHTS_FILE,   JSON.stringify(fightHistory,  null, 2));
  fs.writeFileSync(REQUESTS_FILE, JSON.stringify(matchRequests, null, 2));
}

loadData();
const aiOpponents = require('./data/aiOpponents.json');

// ─── Helpers ─────────────────────────────────────────────────────────────────

const BACKGROUND_STARTING_STATS = {
  MMA:         { hands: 70, legs: 70, takedown: 70, tdDefense: 70, submission: 70, mma: 70 },
  Boxing:      { hands: 90, legs: 75, takedown: 60, tdDefense: 70, submission: 55, mma: 70 },
  Kickboxing:  { hands: 80, legs: 80, takedown: 60, tdDefense: 65, submission: 55, mma: 80 },
  'Muay Thai': { hands: 80, legs: 85, takedown: 55, tdDefense: 65, submission: 50, mma: 85 },
  Wrestling:   { hands: 60, legs: 60, takedown: 85, tdDefense: 85, submission: 65, mma: 65 },
  BJJ:         { hands: 55, legs: 55, takedown: 70, tdDefense: 80, submission: 90, mma: 70 },
  Sambo:       { hands: 70, legs: 65, takedown: 80, tdDefense: 75, submission: 75, mma: 55 }
};

const BACKGROUND_XP_BONUS = {
  MMA:         { hands:10, legs:10, takedown:10, tdDefense:10, submission:10, mma:10 },
  Boxing:      { hands:30, legs: 0, takedown: 0, tdDefense: 0, submission: 0, mma: 0 },
  Kickboxing:  { hands:15, legs:15, takedown: 0, tdDefense: 0, submission: 0, mma: 0 },
  'Muay Thai': { hands:15, legs:15, takedown: 0, tdDefense: 0, submission: 0, mma: 0 },
  Wrestling:   { hands: 0, legs: 0, takedown:15, tdDefense:15, submission: 0, mma: 0 },
  BJJ:         { hands: 0, legs: 0, takedown: 0, tdDefense:15, submission:15, mma: 0 },
  Sambo:       { hands:10, legs:10, takedown:10, tdDefense:10, submission:10, mma:10 }
};

function calculateOverall(stats) {
  const vals = Object.values(stats);
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

function applyXP(player, opponentBackground, won) {
  if (!won) return;
  const bonus = BACKGROUND_XP_BONUS[opponentBackground] || {};
  const keys = ['hands','legs','takedown','tdDefense','submission','mma'];
  keys.forEach(stat => {
    const gain = 50 + (bonus[stat] || 0);
    player.xpAccumulators[stat] = (player.xpAccumulators[stat] || 0) + gain;
    while (player.xpAccumulators[stat] >= 50) {
      player.xpAccumulators[stat] -= 50;
      player.stats[stat] = Math.min(100, player.stats[stat] + 1);
    }
  });
  player.overall = calculateOverall(player.stats);
}

// ─── Player Routes ────────────────────────────────────────────────────────────

app.post('/api/player', (req, res) => {
  const { name, background, height, division, nickname } = req.body;
  if (!name || !background) return res.status(400).json({ error: 'Name and background required' });
  const id    = uuidv4();
  const stats = { ...(BACKGROUND_STARTING_STATS[background] || BACKGROUND_STARTING_STATS.MMA) };
  const player = {
    id, name, nickname: nickname || '', background, height: height || '',
    division: division || 'Main Division',
    rank: 70, stats, overall: calculateOverall(stats),
    record: { wins: 0, losses: 0 },
    isRanked: false, unrankedFightsLeft: 5, winStreak: 0, fightHistory: [],
    xpAccumulators: { hands:0, legs:0, takedown:0, tdDefense:0, submission:0, mma:0 }
  };
  players[id] = player;
  saveData();
  res.json(player);
});

app.get('/api/player/:id', (req, res) => {
  const p = players[req.params.id];
  if (!p) return res.status(404).json({ error: 'Player not found' });
  res.json(p);
});

app.put('/api/player/:id', (req, res) => {
  if (!players[req.params.id]) return res.status(404).json({ error: 'Not found' });
  players[req.params.id] = { ...players[req.params.id], ...req.body };
  saveData();
  res.json(players[req.params.id]);
});

// ─── Match Request Routes (Player → Admin → Fight) ────────────────────────────

// Player requests a match — creates a pending request visible to admin
app.post('/api/match-request', (req, res) => {
  const { playerId } = req.body;
  const player = players[playerId];
  if (!player) return res.status(404).json({ error: 'Player not found' });

  // Cancel any existing pending request from this player
  Object.keys(matchRequests).forEach(rid => {
    if (matchRequests[rid].playerId === playerId && matchRequests[rid].status === 'pending') {
      delete matchRequests[rid];
    }
  });

  const id = uuidv4();
  matchRequests[id] = {
    id,
    playerId,
    playerName: player.name,
    playerNickname: player.nickname || '',
    playerOverall: player.overall,
    playerBackground: player.background,
    playerRecord: player.record,
    isRanked: player.isRanked,
    playerRank: player.rank,
    unrankedFightsLeft: player.unrankedFightsLeft,
    status: 'pending',    // pending | approved | rejected
    opponent: null,
    timestamp: Date.now()
  };
  saveData();
  res.json(matchRequests[id]);
});

// Player polls for their request status
app.get('/api/match-request/player/:playerId', (req, res) => {
  const req_ = Object.values(matchRequests).find(
    r => r.playerId === req.params.playerId
  );
  if (!req_) return res.json({ status: 'none' });
  res.json(req_);
});

// Admin: get all requests
app.get('/api/admin/match-requests', (req, res) => {
  res.json(Object.values(matchRequests).sort((a, b) => b.timestamp - a.timestamp));
});

// Admin: approve a request and assign opponent
app.put('/api/admin/match-request/:id/approve', (req, res) => {
  const r = matchRequests[req.params.id];
  if (!r) return res.status(404).json({ error: 'Request not found' });

  const { opponentId, opponentType } = req.body; // opponentType: 'ranked' | 'unranked'
  const pool = opponentType === 'ranked' ? aiOpponents.ranked : aiOpponents.unranked;
  const opponent = pool.find(o => o.id === opponentId);
  if (!opponent) return res.status(404).json({ error: 'Opponent not found' });

  r.status   = 'approved';
  r.opponent = opponent;
  saveData();
  res.json(r);
});

// Admin: reject / cancel a request
app.put('/api/admin/match-request/:id/reject', (req, res) => {
  const r = matchRequests[req.params.id];
  if (!r) return res.status(404).json({ error: 'Request not found' });
  r.status = 'rejected';
  saveData();
  res.json(r);
});

// Admin: delete a request (clean up)
app.delete('/api/admin/match-request/:id', (req, res) => {
  delete matchRequests[req.params.id];
  saveData();
  res.json({ success: true });
});

// ─── Fight Recording ──────────────────────────────────────────────────────────

app.post('/api/fight', (req, res) => {
  const { playerId, opponent, won, method, rounds } = req.body;
  const player = players[playerId];
  if (!player) return res.status(404).json({ error: 'Player not found' });

  const fight = { id: uuidv4(), timestamp: Date.now(), playerId, opponentId: opponent.id, opponentName: opponent.name, won, method, rounds };
  fightHistory.push(fight);

  if (won) {
    player.record.wins++;
  } else {
    player.record.losses++;
  }

  if (player.unrankedFightsLeft > 0) {
    player.unrankedFightsLeft--;
    if (player.unrankedFightsLeft === 0) player.isRanked = true;
  }

  applyXP(player, opponent.background, won);
  player.fightHistory.push(fight.id);

  // Clean up their match request after fight is recorded
  Object.keys(matchRequests).forEach(rid => {
    if (matchRequests[rid].playerId === playerId) delete matchRequests[rid];
  });

  players[playerId] = player;
  saveData();
  res.json({ fight, player });
});

// ─── Admin Routes ─────────────────────────────────────────────────────────────

app.get('/api/admin/players', (req, res) => res.json(Object.values(players)));
app.get('/api/admin/opponents', (req, res) => res.json(aiOpponents));
app.get('/api/admin/fights', (req, res) => res.json(fightHistory));

app.put('/api/admin/player/:id/rank', (req, res) => {
  const p = players[req.params.id];
  if (!p) return res.status(404).json({ error: 'Not found' });
  p.rank = req.body.rank;
  saveData();
  res.json(p);
});

app.put('/api/admin/player/:id/streak', (req, res) => {
  const p = players[req.params.id];
  if (!p) return res.status(404).json({ error: 'Not found' });
  const streak = parseInt(req.body.winStreak, 10);
  if (Number.isNaN(streak) || streak < 0) {
    return res.status(400).json({ error: 'Invalid win streak' });
  }
  p.winStreak = streak;
  saveData();
  res.json(p);
});

app.delete('/api/admin/player/:id', (req, res) => {
  if (!players[req.params.id]) return res.status(404).json({ error: 'Not found' });
  delete players[req.params.id];
  saveData();
  res.json({ success: true });
});

// ─── Start ────────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Jump the Gilly server → http://localhost:${PORT}`));
