import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { BarChart2, ArrowLeft, Sparkles, TrendingUp, Award } from 'lucide-react';

export default function AnalyticsPage() {
  const { matchCode } = useParams();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const res = await api.get(`/analytics/matches/${matchCode.toUpperCase()}`);
        setAnalytics(res.data);
      } catch (err) {
        console.error('Analytics load error:', err);
      } finally {
        setLoading(false);
      }
    }
    if (matchCode) fetchAnalytics();
  }, [matchCode]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#00D68F] border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-gray-400">Crunching Statistical Analytics for {matchCode}...</p>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="max-w-md mx-auto my-16 glass-panel rounded-2xl p-6 text-center text-white">
        <p className="text-sm font-bold">Analytics not available for this match.</p>
        <Link to={`/live/${matchCode}`} className="text-xs text-[#00D68F] underline mt-2 block">
          Return to Scoreboard
        </Link>
      </div>
    );
  }

  // Merge over progression for comparison chart
  const maxOversLength = Math.max(
    analytics.progressionInnings1?.length || 0,
    analytics.progressionInnings2?.length || 0
  );

  const comparisonChartData = [];
  for (let i = 1; i <= Math.max(maxOversLength, 5); i++) {
    const inn1 = analytics.progressionInnings1?.find(p => p.over === i);
    const inn2 = analytics.progressionInnings2?.find(p => p.over === i);
    comparisonChartData.push({
      over: `Ov ${i}`,
      Innings1: inn1?.cumulativeRuns || null,
      Innings2: inn2?.cumulativeRuns || null
    });
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <Link
            to={`/live/${matchCode}`}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-white/10"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-black text-sm text-[#00D68F]">{matchCode}</span>
              <span className="text-[10px] font-black uppercase text-gray-400 bg-white/5 px-2 py-0.5 rounded">
                Analytics Engine
              </span>
            </div>
            <h1 className="text-xl font-black text-white mt-0.5">{analytics.title}</h1>
          </div>
        </div>
      </div>

      {/* AI & Statistical Insights Banner */}
      <div className="glass-panel rounded-2xl p-5 border border-white/10 bg-gradient-to-r from-emerald-950/30 to-blue-950/30">
        <div className="flex items-center gap-2 text-[#00D68F] text-xs font-black uppercase tracking-wider mb-2">
          <Sparkles size={16} />
          <span>AI & Statistical Match Insights</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {analytics.insights?.map((ins, idx) => (
            <div key={idx} className="bg-black/40 p-3 rounded-xl border border-white/5 text-gray-300">
              {ins}
            </div>
          ))}
        </div>
      </div>

      {/* Over-by-Over Worm Curve Chart */}
      <div className="glass-panel rounded-3xl p-6 border border-white/10 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black uppercase text-white tracking-wider">
              Match Worm Curve (Cumulative Run Progression)
            </h3>
            <p className="text-xs text-gray-400">Comparing 1st Innings and 2nd Innings scoring trajectory over by over</p>
          </div>
          <TrendingUp size={20} className="text-[#00D68F]" />
        </div>

        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={comparisonChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#232c34" />
              <XAxis dataKey="over" stroke="#8A99A8" fontSize={11} />
              <YAxis stroke="#8A99A8" fontSize={11} />
              <Tooltip
                contentStyle={{ backgroundColor: '#171E24', borderColor: '#232c34', borderRadius: '12px', fontSize: '12px' }}
                itemStyle={{ color: '#F5F7FA' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Line type="monotone" dataKey="Innings1" stroke="#38BDF8" strokeWidth={3} dot={{ r: 4 }} name="1st Innings" />
              <Line type="monotone" dataKey="Innings2" stroke="#00D68F" strokeWidth={3} dot={{ r: 4 }} name="2nd Innings" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Grid: Batting Boundaries & Bowling Economy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Batters Boundaries Bar */}
        <div className="glass-panel rounded-3xl p-6 border border-white/10 space-y-4">
          <h3 className="text-sm font-black uppercase text-white tracking-wider">
            Batting Boundary Contribution (4s & 6s)
          </h3>
          <div className="h-60 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.topBatters || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#232c34" />
                <XAxis dataKey="name" stroke="#8A99A8" fontSize={10} />
                <YAxis stroke="#8A99A8" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#171E24', borderColor: '#232c34', borderRadius: '12px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="fours" fill="#3B82F6" name="Fours (4s)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="sixes" fill="#8B5CF6" name="Sixes (6s)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bowling Economy Comparison */}
        <div className="glass-panel rounded-3xl p-6 border border-white/10 space-y-4">
          <h3 className="text-sm font-black uppercase text-white tracking-wider">
            Bowling Figures & Economy Comparison
          </h3>
          <div className="h-60 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.bowlingComparison || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#232c34" />
                <XAxis dataKey="name" stroke="#8A99A8" fontSize={10} />
                <YAxis stroke="#8A99A8" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#171E24', borderColor: '#232c34', borderRadius: '12px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="economy" fill="#00D68F" name="Economy Rate" radius={[4, 4, 0, 0]} />
                <Bar dataKey="wickets" fill="#EF4444" name="Wickets Taken" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
