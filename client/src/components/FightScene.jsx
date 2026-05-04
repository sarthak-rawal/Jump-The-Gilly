import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { useGame } from '../context/GameContext';
import { simulateFight } from '../game/fightSimulator';
import { generatePackDrop } from '../game/packSystem';
import PackSelector from './PackSelector';

// ─── Three.js Arena Setup (Background Only) ──────────────────────────────

function buildArena(canvas, width, height) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0a18);

  const aspect = width / height;
  const frustumH = 7;
  const camera = new THREE.OrthographicCamera(-frustumH * aspect, frustumH * aspect, frustumH, -frustumH, 0.1, 100);
  camera.position.z = 10;

  // Ring floor
  const floorGeo = new THREE.PlaneGeometry(frustumH * aspect * 2, 2);
  const floorMat = new THREE.MeshBasicMaterial({ color: 0x1a1a3a });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = -3.2;
  scene.add(floor);

  // Ring ropes
  [-1.5, -0.5, 0.5].forEach(y => {
    const geo = new THREE.PlaneGeometry(frustumH * aspect * 2, 0.04);
    const mat = new THREE.MeshBasicMaterial({ color: 0x333366 });
    const rope = new THREE.Mesh(geo, mat);
    rope.position.set(0, y - 1.2, -0.1);
    scene.add(rope);
  });

  // Lights
  const ambient = new THREE.AmbientLight(0x404080, 3);
  scene.add(ambient);
  const spot = new THREE.DirectionalLight(0xffffff, 2);
  spot.position.set(0, 8, 8);
  scene.add(spot);

  // Flash plane (full screen)
  const flashGeo = new THREE.PlaneGeometry(frustumH * aspect * 2, frustumH * 2);
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0, depthWrite: false });
  const flashPlane = new THREE.Mesh(flashGeo, flashMat);
  flashPlane.position.z = 0.5;
  scene.add(flashPlane);

  // Particle system
  const particleCount = 100;
  const pPos = new Float32Array(particleCount * 3);
  const pVel = [];
  for (let i = 0; i < particleCount; i++) {
    pPos[i * 3] = 999; pPos[i * 3 + 1] = 999; pPos[i * 3 + 2] = 0;
    pVel.push({ x: 0, y: 0, life: 0 });
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({ color: 0xffaa00, size: 0.18, transparent: true });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  return { renderer, scene, camera, flashPlane, flashMat, particles, pGeo, pPos, pVel, particleCount };
}

function emitParticles(arena, x, y, color = 0xffaa00) {
  const { pPos, pVel, particleCount, particles } = arena;
  particles.material.color.setHex(color);
  for (let i = 0; i < particleCount; i++) {
    pPos[i * 3]     = x + (Math.random() - 0.5) * 0.5;
    pPos[i * 3 + 1] = y + (Math.random() - 0.5) * 0.5;
    pPos[i * 3 + 2] = 0.3;
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.04 + Math.random() * 0.08;
    pVel[i] = { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed, life: 1.0 };
  }
  arena.pGeo.attributes.position.needsUpdate = true;
}

// ─── FightScene Component ────────────────────────────────────────────────

const PHASE = { PACK_DROP: 'PACK_DROP', ANIMATING: 'ANIMATING', ROUND_END: 'ROUND_END' };

export default function FightScene() {
  const navigate = useNavigate();
  const { player, opponent, setFightResult } = useGame();

  const canvasRef = useRef(null);
  const arenaRef = useRef(null);
  const animFrameRef = useRef(null);
  const timeoutRef = useRef(null);

  const [round, setRound]               = useState(1);
  const [packDrop, setPackDrop]         = useState(1);
  const [phase, setPhase]               = useState(PHASE.PACK_DROP);
  const [dropPacks, setDropPacks]       = useState([]);
  const [chosenPack, setChosenPack]     = useState(null);
  const [roundPackIds, setRoundPackIds] = useState([]);
  const [allPackChoices, setAllPackChoices] = useState([]);

  const [playerHP, setPlayerHP] = useState(100);
  const [opponentHP, setOpponentHP] = useState(100);
  const [eventLog, setEventLog] = useState([]);
  const [currentEvent, setCurrentEvent] = useState('');
  const [fightData, setFightData] = useState(null);

  // Init Three.js
  useEffect(() => {
    if (!canvasRef.current) return;
    const w = canvasRef.current.clientWidth;
    const h = canvasRef.current.clientHeight || 320;

    const arena = buildArena(canvasRef.current, w, h);
    arenaRef.current = arena;

    let lastTime = 0;
    const animLoop = (time) => {
      animFrameRef.current = requestAnimationFrame(animLoop);
      const dt = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;

      // Update particles
      const pos = arena.pPos;
      let updated = false;
      for (let i = 0; i < arena.particleCount; i++) {
        const v = arena.pVel[i];
        if (v.life > 0) {
          pos[i * 3]     += v.x;
          pos[i * 3 + 1] += v.y;
          v.life -= dt * 3;
          if (v.life <= 0) { pos[i * 3] = 999; pos[i * 3 + 1] = 999; }
          updated = true;
        }
      }
      if (updated) arena.pGeo.attributes.position.needsUpdate = true;

      // Flash fade
      if (arena.flashMat.opacity > 0) {
        arena.flashMat.opacity = Math.max(0, arena.flashMat.opacity - dt * 4);
      }

      arena.renderer.render(arena.scene, arena.camera);
    };
    animLoop(0);

    newPackDrop();

    return () => { cancelAnimationFrame(animFrameRef.current); clearTimeout(timeoutRef.current); arena.renderer.dispose(); };
  }, []);

  const newPackDrop = useCallback(() => {
    const packs = generatePackDrop([]);
    setDropPacks(packs);
    setChosenPack(null);
    setPhase(PHASE.PACK_DROP);
  }, []);

  const handleConfirmPack = useCallback(() => {
    if (!chosenPack) return;

    const updatedRoundPacks = [...roundPackIds, chosenPack];

    if (packDrop < 2) {
      setRoundPackIds(updatedRoundPacks);
      setPackDrop(2);
      newPackDrop();
    } else {
      const finalRoundPacks = updatedRoundPacks;
      const updatedAllPacks = [...allPackChoices, finalRoundPacks];
      setAllPackChoices(updatedAllPacks);
      setRoundPackIds([]);
      setPackDrop(1);
      setPhase(PHASE.ANIMATING);

      runRoundSimulation(updatedAllPacks, round);
    }
  }, [chosenPack, packDrop, roundPackIds, allPackChoices, round, newPackDrop]);

  const runRoundSimulation = useCallback((packsChoices, currentRound) => {
    if (!player || !opponent) return;

    const result = simulateFight(player, opponent, packsChoices, false);
    const roundData = result.rounds[currentRound - 1];
    if (!roundData) return;

    setFightData(result);

    const events = roundData.events;
    let idx = 0;

    const animateEvent = () => {
      if (idx >= events.length) {
        const newPHP = Math.round(roundData.endPlayerHP);
        const newOHP = Math.round(roundData.endOpponentHP);
        setPlayerHP(newPHP);
        setOpponentHP(newOHP);

        setPhase(PHASE.ROUND_END);
        return;
      }

      const ev = events[idx];
      setCurrentEvent(ev.text);
      setEventLog(prev => [ev, ...prev].slice(0, 8));

      const arena = arenaRef.current;
      if (arena) {
        if (ev.type === 'player-hit') {
          const elem = document.querySelector('.opponent-card-arena');
          if (elem) elem.classList.add('card-shake');
          setTimeout(() => elem?.classList.remove('card-shake'), 300);
          arena.flashMat.opacity = 0.12;
          arena.flashMat.color.setHex(0xff6600);
          emitParticles(arena, 3.5, 0, 0xff4400);
        } else if (ev.type === 'opponent-hit') {
          const elem = document.querySelector('.player-card-arena');
          if (elem) elem.classList.add('card-shake');
          setTimeout(() => elem?.classList.remove('card-shake'), 300);
          arena.flashMat.opacity = 0.12;
          arena.flashMat.color.setHex(0x4466ff);
          emitParticles(arena, -3.5, 0, 0x4488ff);
        }
      }

      idx++;
      timeoutRef.current = setTimeout(animateEvent, 380);
    };

    timeoutRef.current = setTimeout(animateEvent, 300);
  }, [player, opponent]);

  const handleNextRound = useCallback(() => {
    if (!fightData) return;
    const nextRound = round + 1;
    if (fightData.endRound <= round || nextRound > 3) {
      endFight(fightData);
      return;
    }
    setRound(nextRound);
    setPhase(PHASE.PACK_DROP);
    setEventLog([]);
    setCurrentEvent('');
    newPackDrop();
  }, [round, fightData, newPackDrop]);

  const endFight = useCallback((result) => {
    const won = result.winner === 'player';
    setFightResult({
      won,
      method: result.method,
      endRound: result.endRound,
      rounds: result.rounds,
      opponent
    });
    navigate('/post-fight');
  }, [opponent, setFightResult, navigate]);

  if (!player || !opponent) { navigate('/dashboard'); return null; }

  return (
    <div className="fight-screen">
      <div className="fight-info-bar">
        <div className="fighter-info fighter-info-left">
          <div className="fi-name">{player.nickname ? `"${player.nickname}"` : player.name}</div>
          <div className="fi-sub">{player.background} · OVR {player.overall}</div>
        </div>
        <div className="fight-round-badge">ROUND {round} / 3</div>
        <div className="fighter-info fighter-info-right">
          <div className="fi-name">{opponent.nickname ? `"${opponent.nickname}"` : opponent.name}</div>
          <div className="fi-sub">{opponent.background} · OVR {opponent.overallRating}</div>
        </div>
      </div>

      <div className="hp-bars-overlay">
        <div className="hp-bar-group hp-left">
          <div className="hp-label">{player.name}</div>
          <div className="hp-track">
            <div className="hp-fill hp-fill-player" style={{ width: `${playerHP}%`, background: playerHP > 50 ? '#2ecc71' : playerHP > 25 ? '#f39c12' : '#e74c3c' }} />
          </div>
          <div className="hp-number">{playerHP}</div>
        </div>
        <div className="hp-bar-group hp-right">
          <div className="hp-label">{opponent.name}</div>
          <div className="hp-track">
            <div className="hp-fill hp-fill-opponent" style={{ width: `${opponentHP}%`, background: opponentHP > 50 ? '#2ecc71' : opponentHP > 25 ? '#f39c12' : '#e74c3c' }} />
          </div>
          <div className="hp-number">{opponentHP}</div>
        </div>
      </div>

      <div className="arena-wrapper">
        <canvas ref={canvasRef} className="arena-canvas" />

        {/* Flashy HTML Fighter Cards */}
        <div className="cards-container">
          <div className="player-card-arena">
            <div className="card-header player">{ player.name}</div>
            <div className="card-overall">{player.overall}</div>
            <div className="card-badge">{player.background}</div>
            <div className="card-record">{player.record.wins}W - {player.record.losses}L</div>
          </div>

          <div className="center-vs">VS</div>

          <div className="opponent-card-arena">
            <div className="card-header opponent">{opponent.nickname || opponent.name}</div>
            <div className="card-overall">{opponent.overallRating}</div>
            <div className="card-badge">{opponent.background}</div>
            <div className="card-record">{opponent.rank ? `Rank #${opponent.rank}` : 'Unranked'}</div>
          </div>
        </div>

        {phase === PHASE.ANIMATING && currentEvent && (
          <div className="event-banner">{currentEvent}</div>
        )}
      </div>

      <div className="event-log">
        {eventLog.map((ev, i) => (
          <div key={i} className={`log-line log-${ev.type}`}>{ev.text}</div>
        ))}
      </div>

      {phase === PHASE.ROUND_END && (
        <div className="round-end-overlay">
          <div className="round-end-box">
            <div className="re-title">ROUND {round} COMPLETE</div>
            {fightData && fightData.endRound <= round ? (
              <div className="re-finish">
                {fightData.winner === 'player' ? '🏆 YOU WIN' : '💀 YOU LOSE'} — {fightData.method}
              </div>
            ) : null}
            <button className="btn-primary" onClick={round >= 3 || (fightData && fightData.endRound <= round) ? () => endFight(fightData || { winner: 'opponent', method: 'Decision', endRound: round }) : handleNextRound}>
              {round >= 3 || (fightData && fightData.endRound <= round) ? 'SEE RESULTS' : `ROUND ${round + 1}`}
            </button>
          </div>
        </div>
      )}

      {phase === PHASE.PACK_DROP && dropPacks.length > 0 && (
        <PackSelector dropNumber={packDrop} packs={dropPacks} selectedPack={chosenPack} onSelect={setChosenPack} onConfirm={handleConfirmPack} />
      )}
    </div>
  );
}
