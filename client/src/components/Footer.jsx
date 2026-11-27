import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Radio, Trophy, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#07080d] mt-auto py-6 px-4 text-[#7a8296] text-xs">
      <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded bg-[#11141c] border border-white/[0.08] flex items-center justify-center font-mono font-medium text-white text-[10px]">
            S
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-white font-medium text-xs tracking-tight">SCOREIIFY</span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20">
                Live
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium">
          <Link to="/" className="text-[#a3a9b8] hover:text-white transition-colors duration-150">Scorer</Link>
          <Link to="/join-match" className="text-[#a3a9b8] hover:text-white transition-colors duration-150">Join match</Link>
          <Link to="/match-history" className="text-[#a3a9b8] hover:text-white transition-colors duration-150">History</Link>
        </div>

        <p className="text-[11px] text-[#7a8296]">
          © 2026 SCOREIIFY
        </p>
      </div>
    </footer>
  );
}
