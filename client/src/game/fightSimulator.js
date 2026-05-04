// Fight Simulation Engine
import { applyPackModifiers } from './packSystem';

const BASE_HP = 100;
const EXCHANGES_PER_ROUND = 28;

// Main entry point: simulate a complete fight
// packsPerRound: array of arrays of packIds, one inner array per round
export function simulateFight(player, opponent, packsPerRound, isChampionship = false) {
  const numRounds = isChampionship ? 5 : 3;
  let playerHP = BASE_HP;
  let opponentHP = BASE_HP;
  const rounds = [];
  let winner = null;
  let method = 'Decision';
  let endRound = numRounds;

  for (let r = 0; r < numRounds; r++) {
    const packs = packsPerRound[r] || [];
    const modifiers = applyPackModifiers(packs);

    const roundResult = simulateRound(
      player, opponent, playerHP, opponentHP, modifiers, r + 1
    );

    playerHP = roundResult.endPlayerHP;
    opponentHP = roundResult.endOpponentHP;
    rounds.push(roundResult);

    // Check KO
    if (playerHP <= 0) {
      winner = 'opponent'; method = 'KO'; endRound = r + 1; break;
    }
    if (opponentHP <= 0) {
      winner = 'player'; method = 'KO'; endRound = r + 1; break;
    }

    // TKO check
    if (playerHP < 18 && Math.random() < 0.55) {
      winner = 'opponent'; method = 'TKO'; endRound = r + 1; break;
    }
    if (opponentHP < 18 && Math.random() < 0.55) {
      winner = 'player'; method = 'TKO'; endRound = r + 1; break;
    }

    // Submission finish from round
    if (roundResult.submissionFinish) {
      winner = roundResult.submissionFinish;
      method = 'Submission';
      endRound = r + 1;
      break;
    }
  }

  if (!winner) {
    winner = determineDecision(rounds);
    method = 'Decision';
  }

  return {
    winner,
    method,
    endRound,
    rounds,
    finalHP: { player: Math.max(0, playerHP), opponent: Math.max(0, opponentHP) }
  };
}

// Simulate a single round, returns round data + event log
function simulateRound(player, opponent, startPlayerHP, startOpponentHP, modifiers, roundNum) {
  let playerHP = startPlayerHP;
  let opponentHP = startOpponentHP;
  const events = [];
  let playerScore = 0;
  let opponentScore = 0;
  let position = 'standing';
  let submissionFinish = null;

  for (let i = 0; i < EXCHANGES_PER_ROUND; i++) {
    if (playerHP <= 0 || opponentHP <= 0) break;
    if (submissionFinish) break;

    const ex = simulateExchange(player, opponent, position, modifiers);

    playerHP  -= ex.playerDamage;
    opponentHP -= ex.opponentDamage;
    playerScore  += ex.opponentDamage;
    opponentScore += ex.playerDamage;
    position = ex.newPosition;

    if (ex.event) events.push({ text: ex.event, type: ex.eventType || 'neutral' });

    if (ex.submissionFinish) {
      submissionFinish = ex.submissionFinish;
      break;
    }
  }

  return {
    roundNum,
    startPlayerHP,
    startOpponentHP,
    endPlayerHP:  Math.max(0, playerHP),
    endOpponentHP: Math.max(0, opponentHP),
    playerScore,
    opponentScore,
    winner: playerScore > opponentScore ? 'player' : 'opponent',
    events,
    submissionFinish
  };
}

function simulateExchange(player, opponent, position, mod) {
  const r = Math.random();
  let playerDamage = 0;
  let opponentDamage = 0;
  let event = '';
  let eventType = 'neutral';
  let newPosition = position;
  let submissionFinish = null;

  const pStats = player.stats;
  const oStats = opponent.stats;

  if (position === 'standing') {
    if (r < 0.52) {
      // ── Strike exchange ──────────────────────────────────────
      const pHitBase = (pStats.hands * 0.55 + pStats.legs * 0.45) / 100;
      const oHitBase = (oStats.hands * 0.55 + oStats.legs * 0.45) / 100;

      const pHit = Math.random() < pHitBase * mod.strikeAccuracy;
      const oDodge = Math.random() < mod.dodgeBonus;
      const oHit = !oDodge && Math.random() < oHitBase * (1 - mod.dodgeBonus * 0.5);

      if (pHit) {
        const base = mod.comboAttack
          ? Math.floor(8 + Math.random() * 12)
          : Math.floor(5 + Math.random() * 9);
        opponentDamage = Math.floor(base * mod.strikeDamage);
        event = mod.comboAttack
          ? 'Player lands a 1-2 combo into a leg kick!'
          : (Math.random() < 0.55
              ? 'Player lands a sharp punch'
              : 'Player connects with a kick');
        eventType = 'player-hit';
      }
      if (oHit) {
        const base = Math.floor(5 + Math.random() * 9);
        playerDamage = Math.floor(base * (mod.counterDamage > 1 && oDodge ? mod.counterDamage : 1));
        if (event) {
          event += ', opponent fires back';
        } else {
          event = 'Opponent lands a strike';
          eventType = 'opponent-hit';
        }
        if (mod.counterDamage > 1 && !pHit) {
          event = 'Player dodges and counters hard!';
          opponentDamage = Math.floor((5 + Math.random() * 10) * mod.counterDamage);
          playerDamage = 0;
          eventType = 'player-hit';
        }
      }
      if (!event) { event = 'Both fighters exchange'; eventType = 'neutral'; }

    } else if (r < 0.70) {
      // ── Player takedown attempt ──────────────────────────────
      const tdChance = (pStats.takedown / 100) * mod.takedownBonus;
      const defChance = (oStats.tdDefense / 100) * (1 / mod.takedownDefense);
      const success = Math.random() < tdChance / (tdChance + defChance);

      if (success) {
        opponentDamage = Math.floor(3 + Math.random() * 4);
        newPosition = 'ground-player-top';
        event = 'Player shoots and completes the takedown!';
        eventType = 'player-hit';
      } else {
        playerDamage = Math.floor(2 + Math.random() * 3);
        event = 'Takedown attempt stuffed — opponent lands elbows';
        eventType = 'opponent-hit';
      }

    } else if (r < 0.82) {
      // ── Opponent takedown attempt ─────────────────────────────
      const tdChance = oStats.takedown / 100;
      const defChance = (pStats.tdDefense / 100) * mod.takedownDefense;
      const success = Math.random() < tdChance / (tdChance + defChance);

      if (success) {
        playerDamage = Math.floor(3 + Math.random() * 4);
        newPosition = 'ground-opponent-top';
        event = 'Opponent takes player down hard!';
        eventType = 'opponent-hit';
      } else {
        event = "Player sprawls and stuffs the takedown";
        eventType = 'player-hit';
      }

    } else if (r < 0.92) {
      // ── Clinch entry ─────────────────────────────────────────
      newPosition = 'clinch';
      event = 'Fighters lock up in the clinch';
      eventType = 'neutral';

    } else {
      event = 'Fighters circle, feeling each other out';
      eventType = 'neutral';
    }

  } else if (position === 'clinch') {
    if (r < 0.30) {
      opponentDamage = Math.floor((4 + Math.random() * 8) * mod.clinchDamage);
      event = 'Player delivers punishing clinch strikes!';
      eventType = 'player-hit';

    } else if (r < 0.52) {
      playerDamage = Math.floor(4 + Math.random() * 8);
      event = 'Opponent grinds with clinch work';
      eventType = 'opponent-hit';

    } else if (r < 0.68) {
      // Escape attempt by player
      if (mod.clinchRelease || Math.random() < 0.55) {
        newPosition = 'standing';
        event = mod.clinchRelease
          ? 'Player cleanly separates — no damage taken'
          : 'Player breaks free and resets';
        eventType = 'player-hit';
      } else {
        playerDamage = Math.floor(3 + Math.random() * 5);
        event = "Player can't get out — takes dirty shots";
        eventType = 'opponent-hit';
      }

    } else if (r < 0.80) {
      if (Math.random() < 0.45) {
        newPosition = 'standing';
        event = 'Opponent pushes off and resets';
        eventType = 'neutral';
      } else {
        opponentDamage = Math.floor(2 + Math.random() * 4);
        event = 'Player turns the clinch, lands a knee';
        eventType = 'player-hit';
      }

    } else {
      // Takedown from clinch
      const tdChance = (pStats.takedown / 100) * mod.takedownBonus * 0.8;
      if (Math.random() < tdChance) {
        newPosition = 'ground-player-top';
        opponentDamage = 4;
        event = 'Player trips the opponent from the clinch!';
        eventType = 'player-hit';
      } else {
        event = 'Fighters grind in the clinch';
        eventType = 'neutral';
      }
    }

  } else if (position === 'ground-player-top') {
    if (r < 0.38) {
      opponentDamage = Math.floor((5 + Math.random() * 10) * mod.strikeDamage);
      event = 'Player unloads ground and pound from top!';
      eventType = 'player-hit';

    } else if (r < 0.52) {
      // Player submission attempt
      const subChance = (pStats.submission / 100) * mod.submissionBonus * 0.55;
      const escapeChance = (oStats.submission / 100) * mod.submissionEscape * 0.8;

      if (Math.random() < subChance && Math.random() > escapeChance) {
        submissionFinish = 'player';
        event = 'Player locks in the choke — TAP!';
        eventType = 'player-hit';
      } else {
        event = 'Submission attempt! Opponent scrambles free';
        eventType = 'neutral';
      }

    } else if (r < 0.72) {
      // Opponent scrambles up
      const getUpChance = oStats.tdDefense / 200;
      if (Math.random() < getUpChance) {
        newPosition = 'standing';
        event = 'Opponent works back to their feet';
        eventType = 'neutral';
      } else {
        opponentDamage = Math.floor(3 + Math.random() * 5);
        event = 'Player maintains top control, postures up';
        eventType = 'player-hit';
      }

    } else {
      opponentDamage = Math.floor(2 + Math.random() * 4);
      event = 'Player grinds from top position';
      eventType = 'player-hit';
    }

  } else if (position === 'ground-opponent-top') {
    if (r < 0.38) {
      playerDamage = Math.floor(5 + Math.random() * 10);
      event = 'Opponent fires down ground and pound!';
      eventType = 'opponent-hit';

    } else if (r < 0.52) {
      // Opponent submission attempt
      const subChance = (oStats.submission / 100) * 0.55;
      const escapeChance = (pStats.submission / 100) * mod.submissionEscape * 0.8;

      if (Math.random() < subChance && Math.random() > escapeChance) {
        submissionFinish = 'opponent';
        event = 'Opponent sinks in the armbar — TAP!';
        eventType = 'opponent-hit';
      } else {
        event = 'Opponent goes for the sub — player fights it off!';
        eventType = 'neutral';
      }

    } else if (r < 0.72) {
      // Player scrambles up
      const getUpChance = (pStats.tdDefense / 200) * mod.takedownDefense;
      if (Math.random() < getUpChance) {
        newPosition = 'standing';
        event = 'Player scrambles back to the feet!';
        eventType = 'player-hit';
      } else {
        playerDamage = Math.floor(3 + Math.random() * 5);
        event = 'Player trapped on bottom, taking punishment';
        eventType = 'opponent-hit';
      }

    } else {
      playerDamage = Math.floor(2 + Math.random() * 4);
      event = 'Opponent smothers from top, grinding it out';
      eventType = 'opponent-hit';
    }
  }

  return {
    playerDamage: Math.max(0, Math.round(playerDamage)),
    opponentDamage: Math.max(0, Math.round(opponentDamage)),
    event,
    eventType,
    newPosition,
    submissionFinish
  };
}

function determineDecision(rounds) {
  let playerWins = 0;
  let opponentWins = 0;
  rounds.forEach(r => {
    if (r.winner === 'player') playerWins++;
    else opponentWins++;
  });
  return playerWins >= opponentWins ? 'player' : 'opponent';
}

// Calculate what XP the player would earn from this fight
export function calculateXPGain(opponentBackground, won) {
  if (!won) return null;

  const BASE = 50;
  const BONUSES = {
    MMA:        { hands: 10, legs: 10, takedown: 10, tdDefense: 10, submission: 10, mma: 10 },
    Boxing:     { hands: 30, legs: 0,  takedown: 0,  tdDefense: 0,  submission: 0,  mma: 0  },
    Kickboxing: { hands: 15, legs: 15, takedown: 0,  tdDefense: 0,  submission: 0,  mma: 0  },
    'Muay Thai':{ hands: 15, legs: 15, takedown: 0,  tdDefense: 0,  submission: 0,  mma: 0  },
    Wrestling:  { hands: 0,  legs: 0,  takedown: 15, tdDefense: 15, submission: 0,  mma: 0  },
    BJJ:        { hands: 0,  legs: 0,  takedown: 0,  tdDefense: 15, submission: 15, mma: 0  },
    Sambo:      { hands: 10, legs: 10, takedown: 10, tdDefense: 10, submission: 10, mma: 10 }
  };

  const bonus = BONUSES[opponentBackground] || {};
  const statKeys = ['hands', 'legs', 'takedown', 'tdDefense', 'submission', 'mma'];
  return statKeys.reduce((acc, k) => ({ ...acc, [k]: BASE + (bonus[k] || 0) }), {});
}
