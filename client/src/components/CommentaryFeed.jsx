import React from 'react';
import BallBadge from './BallBadge';
import { MessageSquare } from 'lucide-react';

export default function CommentaryFeed({ events }) {
  if (!events || events.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-6 text-center text-gray-400 border border-white/10">
        <MessageSquare size={24} className="mx-auto mb-2 text-gray-500" />
        <p className="text-xs font-semibold">Ball-by-ball commentary will appear as deliveries are bowled.</p>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl p-4 border border-white/10">
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-white/10">
        <h3 className="text-xs font-black uppercase tracking-wider text-white">
          Ball-by-Ball Commentary
        </h3>
        <span className="text-[10px] text-gray-400">Live verified events</span>
      </div>

      <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
        {events.map((evt) => (
          <div
            key={evt.id}
            className="flex items-start gap-3 p-2.5 rounded-xl bg-black/25 border border-white/5 hover:border-white/10 transition-colors"
          >
            {/* Over.ball indicator */}
            <div className="flex flex-col items-center">
              <span className="text-[11px] font-mono font-bold text-gray-400">
                {evt.overNumber}.{evt.ballNumber}
              </span>
              <div className="mt-1">
                <BallBadge badge={evt.ballBadge} isFreeHit={evt.isFreeHit} size="sm" />
              </div>
            </div>

            {/* Commentary text */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-bold text-white truncate">
                  {evt.bowlerName} to {evt.strikerName}
                </span>
                <span className="text-[10px] text-gray-500 whitespace-nowrap">
                  {new Date(evt.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-xs text-gray-300 leading-relaxed">
                {evt.eventDescription || `${evt.runsBat} runs scored.`}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
