# Superteam Agentic Engineering Grant Application
**Applicant:** [@sr17200] | X: [@Sarthak_Rawal17](https://x.com/Sarthak_Rawal17) | GitHub: [https://github.com/sarthak-rawal]
**Project:** Jump the Gilly — On-Chain MMA Card Simulation Game
**Live Demo:** https://x.com/Mercy_Machines*(local — deployed link to be added)*
**Grant Amount:** 200 USDG (fixed)
**Deadline:** May 14,2026 (Asia/Kathmandu)
---


## Step 2: Details
### Project Details #### The Problem
Jump the Gilly is for the Sports and narrative enthusiast who love building their own narrative and sport character and make world where the player benefits more due to it. They'll also engage their character in X for reach and public narrative inputs to form community.  

Blockchain gaming on Solana has struggled with a fundamental tension: games that are genuinely fun to play versus games that are genuinely on-chain. Most "play-to-earn" titles are either shallow click-farms with token incentives bolted on, or complex DeFi products dressed up as games. Neither retains players.

There is no card simulation game on Solana that combines rich fight mechanics, a progression system, and provably fair on-chain outcomes — where every fight result, pack drop, and ranking is transparent and verifiable rather than a black box on a centralized server.

#### The Solution: Jump the Gilly

**Jump the Gilly is a full-stack MMA card simulation game, entirely built using AI (Claude), designed to integrate Solana as the trust and ownership layer.**

Players create a fighter, choose a background (Striker, Grappler, Wrestler, Boxer, or BJJ), select pack drops each round to buff their stats, and fight through a ranked ladder of 40 AI opponents. Every round, the simulation engine calculates strikes, grappling, stamina, and clinch events using deterministic client-side logic — all observable and reproducible.

The grant milestone roadmap adds the Solana layer:
- **Wallet-gated player identity** — Solana wallet replaces username/password; player state tied to on-chain account
- **On-chain fight records** — Fight outcomes written to a Solana program account (PDA), making the ranked ladder verifiable
- **NFT fighter cards** — Pack drops become mintable Metaplex NFTs; rarity is on-chain
- **SPL token rewards** — Win streaks trigger on-chain reward distribution

#### Core Technical Components (Shipped)

| Layer | Technology | What It Does |
|-------|-----------|--------------|
| Fight Simulator | JavaScript (client-side) | Round-by-round MMA simulation: strikes, grappling, stamina, clinch events |
| Pack System | JavaScript | 10 pack types with stat effect modifiers applied pre-fight |
| XP & Progression | JavaScript | XP thresholds, stat growth (+1 per 50 XP), 5-fight win streak bonus |
| Backend API | Express.js + JSON | Player CRUD, matchmaking, fight history, admin endpoints |
| AI Opponent Roster | JSON (40 fighters) | 15 ranked + 25 unranked AI opponents with full stat profiles |
| Frontend | React 18 + Three.js | 3D arena rendering, pack drop flow, animated fight scene |
| Admin Panel | React (auth-gated) | View all players, fights, manage rankings |

---

### Proof of Work
https://x.com/Mercy_Machines

#### What Is Already Shipped (AI-Built with Claude)

**Full-stack game — built end-to-end using Claude as the agentic coding engine.**

**Backend (`server/index.js`)**
- `POST /api/player` — Create player with background, compute starting stats (avg OVR = 70 for all backgrounds)
- `POST /api/matchmaking` — Match player against appropriate ranked/unranked AI opponent
- `POST /api/fight` — Record fight result, update player record
- `GET /api/admin/players` — Admin-only player roster view
- `GET /api/admin/fights` — Admin-only fight log
- `server/data/aiOpponents.json` — 40 AI fighters with full stat profiles

**Game Engines (client-side)**
- `client/src/game/fightSimulator.js` — Core fight loop: round-by-round strike/grapple/stamina simulation
- `client/src/game/packSystem.js` — 10 pack types, stat effect calculation per pack choice
- `client/src/game/xpSystem.js` — XP thresholds, stat progression, win-streak bonuses

**Frontend (14 React components)**
- `PlayerCreation.jsx` — Background selection + stat preview
- `Dashboard.jsx` — Player profile, record, overall rating
- `MatchWaiting.jsx` — Matchmaking flow
- `FightScene.jsx` — Three.js 3D arena + round-by-round pack drop animation
- `PostFight.jsx` — XP gains, stat changes displayed post-fight
- `AdminPanel.jsx` — Auth-gated admin dashboard
- `GameContext.jsx` — Global state, all API calls centralized

**AI Session Transcript**
- Exported: `./claude-session.jsonl` — Full Claude Code session showing AI-assisted construction of the entire codebase from scratch


---

## Step 3: Milestones

### Goals and Milestones

| # | Milestone | Deliverable | Target Date |
|---|-----------|-------------|-------------|
| 1 | **Solana Wallet Integration** | Players authenticate via Phantom/Backpack wallet. Player PDA stores identity and record on-chain. | [DATE + 2 weeks] |
| 2 | **On-Chain Fight Records** | Fight outcomes written to Solana program via Anchor. Ranked ladder becomes verifiable — no server manipulation possible. | [DATE + 4 weeks] |
| 3 | **NFT Fighter Packs** | Pack drops mint Metaplex NFTs. Rarity is provably random using Switchboard VRF. Players own their packs. | [DATE + 6 weeks] |
| 4 | **SPL Token Win Rewards** | Win streak triggers on-chain SPL token distribution. Token economy: earn by playing, spend on premium packs. | [DATE + 8 weeks] |
| 5 | **Public Deployment + Ranking Board** | Deploy to mainnet. On-chain global leaderboard. Full game loop: Create → Pack → Fight → Earn → Rank. | [DATE + 10 weeks] |

### Primary KPI
> **500 unique wallet addresses connected within 30 days of mainnet launch**
> *(Secondary: 2,000 on-chain fight records written in first month)*



---

## Why Jump the Gilly Wins

- **Genuinely fun first** — The fight simulation, pack drop meta, and progression system are designed as a real game, not a token farm with a game skin
- **Fully AI-built** — Every line of code — backend, frontend, game engine, 40 AI opponents — was produced with Claude as the agentic co-engineer. This is agentic engineering in practice, not in theory
- **Clear Solana upgrade path** — Wallet auth → on-chain records → NFT packs → token rewards is a concrete, ordered integration roadmap, not a whitepaper
- **Unique niche** — No MMA card simulation game exists on Solana. Fighting games + card collection is a proven retention mechanic (see: NBA Top Shot, Sorare) applied to MMA

---

## Files to Attach to the Form

| File | Purpose |
|------|---------|
| `claude-session.jsonl` | AI session transcript — proof of agentic development |

---

*Generated via Claude Code (claude-sonnet-4-6) — AI agentic engineering session. Applying for this grant to fund Solana integration of Jump the Gilly and upgrade to Claude Pro for full agentic workflow.*
