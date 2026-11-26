# 🏏 SCOREIFY 2.0 — Full Architecture & Verification Report
**Intelligent Cricket Scoring, Live Match Access, Real-Time Rooms & Tournament Platform**

> **Identity & Motto:** *"CREATE. SCORE. CONNECT."*
> Every match gets a unique identity. Every spectator gets live access. Every score becomes a permanent record.

---

## 1. Upgrade Summary & Preservation of Original Mini-Project

### Original App Inspection (`Scoreify.html` / `Scoreify.md`)
* The original mini-project implemented local cricket scoring with custom team names, over configuration, No-Ball with Free Hit activation, Wides, Byes/Leg-Byes, Dismissals, and ICC Super Over mode with 1-over limits and max 2 wickets.
* **All existing scoring rules and logic have been strictly preserved and upgraded**:
  1. **Accurate Delivery Engine**: Regular runs (`0-6`), legal/illegal balls (`WIDE`, `NO_BALL`), penalty extra runs, and strike rotation on odd runs (`1, 3, 5`) and at the end of each completed over (`6th legal ball`).
  2. **Free Hit Mechanics**: Triggered on any No-Ball (`NB+0` to `NB+6`), carrying over if the next delivery is an illegal ball (Wide/No-Ball), and restricting dismissals to Run Out only.
  3. **Official ICC Super Over Mode**: 1-Over limit, 2-wicket maximum, reverse batting order, repeat Super Overs, and auto-tie detection.
  4. **Multi-Spell Bowling Figures**: Preserves bowlers' cumulative spells across the innings (Overs, Maidens, Runs, Wickets, Economy).
  5. **Undo Action Engine**: Reverts deliveries without data corruption and updates live spectators via WebSocket broadcasts.

---

## 2. Core Upgrades in SCOREIFY 2.0

| Feature | SCOREIFY 1.0 (Mini-Project) | SCOREIFY 2.0 (New Platform) |
| :--- | :--- | :--- |
| **Architecture** | Single-file HTML/Vanilla JS | Full-Stack React + Vite + Tailwind + Node.js Express + Socket.IO + PostgreSQL (Neon) |
| **Match Identity** | Local browser memory | **Unique 6-Character Alphanumeric ID** (e.g. `SC7K2P`) generated automatically & stored permanently |
| **Spectator Access** | None (Single device) | **/join-match**: Zero-login live streaming via 6-character code or QR code scan |
| **Real-Time Engine** | None | Dedicated Socket.IO room per match (`match:CODE`) with sub-second push |
| **Voice Scoring** | None | Built-in Web Speech API voice assistant with confirmation safeguards |
| **Analytics** | None | Over-by-Over worm progression curve, Recharts boundary breakdowns, AI statistical insights |
| **Tournaments** | None | Tournament module with League points tables, automatic Net Run Rate (NRR) |
| **Exports** | Text-only WhatsApp string | **Vector PDF Scorecard Generator** with official branding + downloadable PNG QR codes |
| **Access Roles** | Single scorer | 3-Tier RBAC: Organizer, Scorer, Spectator |

---

## 3. Technology Stack & Database Schema

### Database: PostgreSQL on Neon Serverless
Connected with Prisma ORM using schema `server/prisma/schema.prisma`:
- `User`: JWT authentication & RBAC (`ORGANIZER`, `SCORER`, `SPECTATOR`).
- `Match`: Unique 6-character `matchCode`, format (`T10`, `T20`, `ODI`, `TEST`, `CUSTOM`), status (`CREATED`, `UPCOMING`, `LIVE`, `PAUSED`, `COMPLETED`, `ABANDONED`), current score snapshot cache, super over state, free hit state.
- `Innings`: Innings totals, legal ball counts, extras.
- `BallEvent`: Granular ball-by-ball record with commentary, striker, non-striker, bowler, runs, extras, and badges.
- `BattingScorecard` & `BowlingScorecard`: Real-time upserted score tables.
- `Tournament` & `TournamentTeam`: Standings with games played, won, lost, points, and NRR.
- `SpectatorReaction` & `SpectatorPoll`: Fan interaction records.

---

## 4. Default Seeded Data & Demo Credentials

### Live Matches Ready for Testing:
1. **`SC7K2P`** — **LIVE MATCH**: *Royal Strikers vs City Tigers* (SPL 2026 Match 15, chasing 186, live ball stream, active fan polls and cheering).
2. **`CR8M4X`** — **SUPER OVER THRILLER**: *City Tigers vs Royal Strikers* (Tied at 171, completed Super Over decided by 4 runs).
3. **`T9K2QA`** — **UPCOMING MATCH**: *SPL 2026 Championship Grand Final*.

### Default User Credentials:
* **Organizer / Admin**: `admin@scoreify.com` / `Scoreify@2026`
* **Official Scorer**: `scorer@scoreify.com` / `Scoreify@2026`
*(Both roles also have quick 1-click login buttons on the `/login` page).*

---

## 5. Verification & Test Suite

The automated test suite (`server/test/test-suite.mjs`) verified:
- **16/16 Tests Passed (100% Success)**:
  - 6-Character Match ID generation format, length, uppercase check, and exclusion of confusing characters (`O`, `0`, `I`, `1`).
  - Legal vs illegal delivery calculations (`Wide`, `No Ball`, `Byes`, `Leg Byes`).
  - CRR & RRR calculation.
  - Strike rotation logic (odd runs and over boundaries).
  - Target calculation and Super Over tie triggering.
  - Real-time HTTP API endpoints (`/api/health`, `/api/matches/:matchCode`, `/api/tournaments`, `/api/teams`, `/api/analytics`).
  - Production Vite build (`client/dist`) with Netlify SPA redirect rules.

---

## 6. How to Run Locally

### Start Backend Server:
```bash
cd server
npm start
# Server listens on port 5000 with Socket.IO and Neon DB connected
```

### Start Frontend Client:
```bash
cd client
npm run dev
# Vite runs at http://localhost:5173 with API & WebSocket proxies configured
```
