# 🏏 SCOREIFY 2.0 — Intelligent Cricket Scoring & Live Match Platform

> **⚡ Full-Stack Digital Cricket Platform for Scorers, Organizers, Players & Spectators**
>
> Built with **React**, **Vite**, **Tailwind CSS**, **Node.js**, **Socket.IO**, **Prisma ORM**, and **Neon Cloud PostgreSQL**. Hosted live on **Vercel** with continuous deployment.

---

## 🌐 Live Application URLs

* 🚀 **Vercel Live Production App:** [https://scoreify-cricket.vercel.app/](https://scoreify-cricket.vercel.app/)
* ⚡ **Production Alias:** [https://scoreify-cricket-vnp-naga.vercel.app/](https://scoreify-cricket-vnp-naga.vercel.app/)
* 📦 **GitHub Pages Mirror:** [https://nagavakkalagadda.github.io/Scoreiify/](https://nagavakkalagadda.github.io/Scoreiify/)
* 📁 **Source Repository:** [https://github.com/nagavakkalagadda/Scoreiify](https://github.com/nagavakkalagadda/Scoreiify)

---

## ✨ Key Capabilities & Upgrades

### 1. 🔑 Unique 6-Character Scoreify Match ID
* Every match is assigned a permanent, unique 6-character alphanumeric Match ID (e.g., `X2UZ3X`, `SC7K2P`) generated without ambiguous characters (`0, O, 1, I`).
* Match IDs are displayed prominently on the live header badge and encoded directly into URL search parameters (`?m=X2UZ3X`).
* Real-time QR Code modal with downloadable/shareable QR codes and instant WhatsApp scorecard clipboard export.

### 2. 🏟️ Clean Stadium Card Scoreboard (Zero Demo Data)
* Focused, high-contrast stadium scoreboard interface engineered for outdoor visibility.
* All dummy and pre-seeded mock records removed — fresh matches initialize cleanly at `0 / 0` ready for real action.
* Top navigation bar and bottom footer headers removed for an unobstructed, focused scorer experience.

### 3. 📋 Comprehensive Both-Innings Scorecard
* Dedicated **Full Scorecard** drawer featuring one-tap toggle tabs:
  * **`[ 1st Inn ]`**: Full batting scorecard (runs, balls, 4s, 6s, strike rate, dismissal status) and bowling figures (overs, maidens, runs conceded, wickets, economy).
  * **`[ 2nd Inn ]`**: 2nd innings scorecard with target chase metrics or upcoming team lineup preview.
  * **`[ Both Innings ]`**: Stacked simultaneous view of both innings side by side.
* **Past Matches Archive**: Quick drawer to browse and inspect scorecards of past recorded matches.

### 4. ⚡ Official Cricket Rules & Ball-by-Ball Engine
* **Runs & Boundaries**: `0, 1, 2, 3, 4, 6` with automatic strike rotation on odd runs.
* **No-Ball & Free Hit**: 1 penalty run + bat runs (`NB+0` to `NB+6`), 0 legal balls charged, and triggers **⚡ FREE HIT** on the subsequent delivery (Run Out only).
* **Wides & Extras**: Wides (`WD` to `WD+4`), Byes (`B1–B4`), and Leg-Byes (`LB1–LB4`) calculated to official MCC/ICC specifications.
* **Wicket & Dismissal Logic**: Bowled, Caught, LBW, Run Out (striker/non-striker selection), Stumped, Hit Wicket, Retired Out, and Retired Hurt.
* **🔥 ICC Super Over Mode**: 1-over tie-breaker engine with a 2-wicket cap and reverse batting order.
* **Reliable Undo System**: Fully reverses the latest delivery and state without corrupting over histories.

---

## 🛠️ Tech Stack Architecture

```
SCOREIFY 2.0
├── client/                     # Frontend Application (React 18 + Vite + Tailwind CSS)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── ScoreboardHome.jsx   # Clean Stadium Scoreboard & Both-Innings Card
│   │   │   ├── CreateMatchPage.jsx  # Advanced Match Creation Engine
│   │   │   ├── JoinMatchPage.jsx    # Spectator Zero-Login Access (/join-match)
│   │   │   ├── LiveScoreboardPage.jsx # Dedicated Spectator Scoreboard
│   │   │   └── AnalyticsPage.jsx    # Worm Charts & Run Rate Graphs
│   │   ├── components/
│   │   │   ├── QRCodeModal.jsx      # Dynamic QR Code Generator
│   │   │   └── BallBadge.jsx        # Ball delivery visual badges
│   │   └── services/
│   │       ├── api.js               # Axios Client Configuration
│   │       └── socket.js            # Socket.IO Real-time Connection
│   └── vercel.json             # Vercel SPA Routing Configuration
├── server/                     # Backend API & Real-time Server (Node.js + Express)
│   ├── prisma/
│   │   └── schema.prisma       # Database Schema (Neon PostgreSQL)
│   ├── src/
│   │   ├── controllers/        # Matches, Tournaments, Teams, Analytics, Exports
│   │   ├── utils/              # Cricket Rules Engine, 6-Char ID & Commentary Generators
│   │   └── socket/             # Socket.IO Match Room Handlers
│   └── test/                   # Automated Test Suite (16/16 Passed)
└── Scoreify.html               # Legacy Offline Single-File Reference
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

### 2. Install & Start Frontend
```bash
cd client
npm install
npm run dev
```
Open [http://localhost:5173/](http://localhost:5173/) in your browser.

### 3. (Optional) Run Backend & Database Sync
```bash
cd ../server
npm install
node src/server.js
```
The server will start on port `5000` with WebSocket connections on `ws://localhost:5000`.

---

## 📜 License
Developed for cricket tournaments, clubs, and sports organizers. Open source under the MIT License.
