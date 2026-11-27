# 🏏 SCOREIIFY — Intelligent Cricket Scoring & Live Match Platform

> **⚡ Broadcast-Grade Digital Cricket Platform for Scorers, Organizers, Players & Spectators**
>
> Built with **React 18**, **Vite**, **Tailwind CSS**, **Node.js**, **Socket.IO**, **Prisma ORM**, and **Neon Cloud Serverless PostgreSQL**. Hosted live on **Vercel** with continuous deployment.

---

## 🌐 Live Application & Links

* 🚀 **Vercel Production App:** [https://scoreify-cricket.vercel.app/](https://scoreify-cricket.vercel.app/)
* ⚡ **Production Alias:** [https://scoreify-cricket-vnp-naga.vercel.app/](https://scoreify-cricket-vnp-naga.vercel.app/)
* 📦 **GitHub Pages Mirror:** [https://nagavakkalagadda.github.io/Scoreiify/](https://nagavakkalagadda.github.io/Scoreiify/)
* 📁 **Source Repository:** [https://github.com/nagavakkalagadda/Scoreiify](https://github.com/nagavakkalagadda/Scoreiify)

---

## ✨ Key Capabilities & Modern Architecture

### 1. 🚪 Dual Match Gateway (Watch Live or Start Match)
When accessing the platform, users are greeted by an intuitive entry gateway:
* **Watch Live Match**: Enter any 6-character Match ID (e.g. `AMZKQ4`, `NYES7T`) to immediately join a real-time live spectator broadcast.
* **Start Match**: Configure batting/bowling teams and overs (5, 10, 15, 20, 50, or custom) to generate a permanent match ID and start scoring.
* **Recent Database Records**: Modulated match browser connecting directly to Neon Cloud PostgreSQL, displaying genuine live and completed matches (`Royal Challengers vs Kolkata Riders`, `Mumbai vs Chennai`, `India vs Australia`) with status badges (`Live`, `Completed`, `Scorer`).

### 2. 🔒 Host-Only Creator Authorization & Spectator Broadcast
* **Creator Security**: Only the creator who initiated the match has authorization to operate scorer controls and input deliveries (authenticated via secure client token).
* **Live Spectator Broadcast**: Spectators visiting via Match ID, direct link (`/live/:matchCode`), or QR Code receive a read-only live broadcast with real-time score updates, over history, and full scorecards.
* **Scorer Preview Toggle**: Hosts can preview the exact spectator view at any time without relinquishing scoring authority.

### 3. 🎨 Broadcast-Grade Cricket Styling & Tactile Animations (`/unslop`)
* **Stadium LED Emerald Score Display**: Live runs and wickets highlighted in high-visibility stadium green (`#00E599`) with ambient drop-shadow glow (`drop-shadow-[0_0_24px_rgba(0,229,153,0.35)]`).
* **Match Rate Metrics**: Current Run Rate (CRR) in vivid cyan, Required Run Rate (RRR) in warm amber, and Extras counter.
* **Pulsing Striker Halo**: Active batsman is designated by a glowing, pulsing stadium green indicator.
* **Tactile Scoring Keypad**:
  * **Boundary 4**: Vivid sapphire blue with glow and active scale compression (`active:scale-90`).
  * **Boundary 6**: Royal violet flare with glow (`active:scale-90`).
  * **Wicket**: Ruby crimson stadium alert gradient (`active:scale-95`).
  * **Extras (No-Ball, Wide, Byes/Leg-Byes)**: Warm amber accents with active press response.
  * **Standard Runs (0, 1, 2, 3)**: Slate tactile buttons with instant click response.
* **Spectator Action Ribbon**: One-tap Emerald Share, Cyan Match QR, and Sky-Blue Live Refresh.

### 4. 📊 Complete Both-Innings Scorecard Engine
* **Innings Calculation & Over Limits**: Rigorous match math tracking legal deliveries, maidens, partnership runs, and automatic 1st-to-2nd innings transitions upon target chase or over completion.
* **Strict 11-Player / 10-Wicket Rule**: Accurate dismissal prompts with automated "All Out" innings closure.
* **Interactive Full Scorecard Tabs**:
  * **`[ 1st Inn ]`**: Batting details (runs, balls, 4s, 6s, strike rate, dismissal method) and bowling figures (overs, maidens, runs, wickets, economy).
  * **`[ 2nd Inn ]`**: Target chase metrics, remaining balls, and live required run rate.
  * **`[ Both Innings ]`**: Side-by-side comparison of both innings.
* **Over-by-Over History**: Chronological ball-by-ball record with colored badges for dots, boundaries, extras, and wickets.

### 5. ⚡ Official Cricket Rules & Edge Cases
* **No-Ball & Free Hit Engine**: 1 penalty run + bat runs, zero legal balls charged, triggering an official **FREE HIT** on the next legal ball (dismissible only via Run Out).
* **Wide Deliveries**: 1 penalty run + extra runs, no legal ball counted.
* **Byes & Leg-Byes**: Extra runs credited to team total without attributing to batsman or bowler's conceded runs.
* **ICC Super Over Engine**: Dedicated 1-over tie-breaker engine with a 2-wicket cap.
* **Multi-Level Undo**: Fully reverses the latest delivery and state without corrupting over histories or bowler statistics.

### 6. 🗄️ Neon Serverless PostgreSQL Cloud Database
* Direct serverless cloud database connectivity via `@neondatabase/serverless`.
* **Zero Demo Data**: All dummy, mock, and test records (`a vs b`, `TWO vs ONE`, `Team 1 vs Team 2`) have been permanently purged.
* Hardened database validation in `neonDb.js` ensuring that only valid, structured cricket matches are stored and retrieved.

---

## 🛠️ Project Structure

```
SCOREIIFY
├── client/                          # React Frontend (React 18 + Vite + Tailwind CSS)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── ScoreboardHome.jsx   # Main Stadium Scoreboard & Gateway Engine
│   │   │   ├── LiveScoreboardPage.jsx # Dedicated Spectator Scoreboard
│   │   │   ├── CreateMatchPage.jsx  # Advanced Match Creation Engine
│   │   │   ├── JoinMatchPage.jsx    # Quick Match Join Access
│   │   │   └── AnalyticsPage.jsx    # Worm Charts & Run Rate Graphs
│   │   ├── components/
│   │   │   ├── BallBadge.jsx        # Cricket ball delivery badges with color glows
│   │   │   └── QRCodeModal.jsx      # Dynamic QR Code Generator for Match Sharing
│   │   ├── services/
│   │   │   ├── neonDb.js            # Neon PostgreSQL Serverless Integration & Validator
│   │   │   ├── api.js               # REST Client Configuration
│   │   │   └── socket.js            # Socket.IO Real-time Connection
│   │   └── index.css                # Stadium Cricket Theme & Tactile Animations
│   └── vercel.json                  # Vercel SPA Routing Configuration
├── server/                          # Backend API (Node.js + Express + Prisma)
│   ├── prisma/
│   │   └── schema.prisma            # Neon Database Schema (Match, Innings, Scorecards, BallEvents)
│   ├── src/
│   │   ├── controllers/             # Match Management, Team Data, Analytics
│   │   ├── utils/                   # Rules Engine & Commentary Generator
│   │   └── socket/                  # Real-time WebSocket Match Rooms
│   └── test/                        # Automated Rules Test Suite
└── Scoreify.html                    # Legacy Single-File Reference
```

---

## 🚀 Local Development Setup

### Prerequisites
* **Node.js**: v18 or higher
* **npm**: v9 or higher

### 1. Clone the Repository
```bash
git clone https://github.com/nagavakkalagadda/Scoreiify.git
cd Scoreiify
```

### 2. Frontend Development
```bash
cd client
npm install
npm run dev
```
Open [http://localhost:5173/](http://localhost:5173/) to launch the app locally.

### 3. Production Build
```bash
cd client
npm run build
```

### 4. (Optional) Local Backend Server
```bash
cd ../server
npm install
node src/server.js
```

---

## 📜 License
Developed for cricket organizers, clubs, schools, and players worldwide. Released under the **MIT License**.
