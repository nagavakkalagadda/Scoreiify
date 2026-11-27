import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Radio, Trophy, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-[#1e293b] bg-[#090d16] mt-auto py-8 px-4 text-gray-400 text-xs">
      <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#00D68F] to-[#38bdf8] flex items-center justify-center font-black text-black text-xs">
            SI
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-white font-extrabold text-sm tracking-tight">SCOREIIFY</span>
              <span className="flex items-center gap-1 text-[9px] uppercase font-black bg-red-600 text-white px-1.5 py-0.2 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                LIVE
              </span>
            </div>
            <p className="text-[11px] text-gray-500">Digital Cricket Scorer • ICC Super Over Edition</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold">
          <Link to="/" className="text-gray-300 hover:text-[#00D68F] transition-colors">Scorer</Link>
          <Link to="/join-match" className="text-gray-300 hover:text-[#00D68F] transition-colors">Join Live Match</Link>
          <Link to="/match-history" className="text-gray-300 hover:text-[#00D68F] transition-colors">History</Link>
        </div>

        <p className="text-[11px] text-gray-500 flex items-center gap-1">
          © 2026 SCOREIIFY. Clean & Real-Time.
        </p>
      </div>
    </footer>
  );
}
