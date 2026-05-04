import React, { useState, useEffect } from 'react';
import { 
  Trophy, 
  Flame, 
  Zap, 
  Crown, 
  Medal, 
  TrendingUp,
  Users,
  Globe,
  Lock,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  limit 
} from 'firebase/firestore';
import { db } from '../firebase';
import { UserStats } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

export default function GlobalArena({ points }: { points: number }) {
  const [leaderboard, setLeaderboard] = useState<UserStats[]>([]);
  const isUnlocked = points >= 25000;

  useEffect(() => {
    if (!isUnlocked) return;

    const q = query(
      collection(db, 'users'),
      orderBy('points', 'desc'),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const users = snapshot.docs.map(doc => doc.data() as UserStats);
      setLeaderboard(users);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    });

    return () => unsubscribe();
  }, [isUnlocked]);

  if (!isUnlocked) {
    return (
      <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)] flex flex-col items-center justify-center text-center space-y-8">
        <div className="w-24 h-24 bg-rose-500/10 rounded-[40px] flex items-center justify-center border border-rose-500/20">
          <Lock className="text-rose-500 w-10 h-10" />
        </div>
        <div>
          <h2 className="text-3xl font-black text-white uppercase italic tracking-widest mb-2">Arena Locked</h2>
          <p className="text-slate-500 font-medium max-w-md mx-auto">
            Ascend to the rank of <span className="text-rose-500 font-bold">Sage</span> (25,000 Points) to enter the global arena and compete with the world's elite.
          </p>
        </div>
        <div className="px-8 py-4 bg-white/5 rounded-2xl border border-white/5 text-xs font-black text-slate-400 uppercase tracking-widest">
          Current Points: {points.toLocaleString()} / 25,000
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black text-white tracking-tight uppercase italic flex items-center gap-4">
            <Globe className="text-rose-500 w-8 h-8" />
            Global Arena
          </h2>
          <p className="text-slate-500 font-medium mt-1">Real-time ranking of the world's most disciplined scholars</p>
        </div>
        <div className="flex items-center gap-3 px-6 py-3 bg-white/5 rounded-2xl border border-white/5">
          <Users className="text-slate-500 w-4 h-4" />
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">1,248 Scholars Online</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Top 3 Podium */}
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6">
          {leaderboard.slice(0, 3).map((user, i) => (
            <motion.div
              key={user.name}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1 }}
              className={cn(
                "relative p-8 rounded-[48px] border overflow-hidden group",
                i === 0 ? "bg-amber-500/10 border-amber-500/20 scale-105 z-10" : 
                i === 1 ? "bg-slate-300/10 border-slate-300/20" : 
                "bg-orange-500/10 border-orange-500/20"
              )}
            >
              <div className="absolute top-6 right-6">
                {i === 0 && <Crown className="text-amber-500 w-10 h-10" />}
                {i === 1 && <Medal className="text-slate-300 w-10 h-10" />}
                {i === 2 && <Medal className="text-orange-500 w-10 h-10" />}
              </div>

              <div className="space-y-6 relative z-10">
                <div className="w-20 h-20 rounded-[32px] bg-gradient-to-br from-rose-500 to-purple-600 flex items-center justify-center text-3xl font-black text-white shadow-2xl group-hover:scale-110 transition-transform">
                  {user.name[0]}
                </div>
                <div>
                  <h3 className="text-2xl font-black text-white uppercase italic tracking-tight">{user.name}</h3>
                  <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mt-1">{user.rank}</p>
                </div>
                <div className="flex items-center justify-between pt-6 border-t border-white/5">
                  <div className="flex items-center gap-2">
                    <Zap className="text-rose-500 w-4 h-4" />
                    <span className="text-xl font-black text-white italic">{user.points.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Flame className="text-orange-500 w-4 h-4" />
                    <span className="text-sm font-black text-white">{user.streakDays}d</span>
                  </div>
                </div>
              </div>

              {/* Decorative Background Element */}
              <div className="absolute -bottom-10 -right-10 text-[10rem] font-black text-white/[0.02] select-none pointer-events-none italic tracking-tighter uppercase">
                #{i + 1}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Remaining Leaderboard */}
        <div className="lg:col-span-3 space-y-4">
          {leaderboard.slice(3).map((user, i) => (
            <motion.div
              key={user.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: (i + 3) * 0.05 }}
              className="flex items-center gap-6 p-6 bg-[#0F0F0F] border border-white/5 rounded-[32px] hover:bg-white/[0.02] transition-all group"
            >
              <div className="w-12 text-2xl font-black text-slate-700 italic group-hover:text-rose-500 transition-colors">
                #{i + 4}
              </div>
              <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-white font-black group-hover:scale-110 transition-transform">
                {user.name[0]}
              </div>
              <div className="flex-1">
                <h4 className="text-lg font-black text-white uppercase italic tracking-tight">{user.name}</h4>
                <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{user.rank}</p>
              </div>
              <div className="flex items-center gap-8">
                <div className="flex items-center gap-2">
                  <Flame className="text-orange-500 w-4 h-4" />
                  <span className="text-sm font-black text-white">{user.streakDays}d</span>
                </div>
                <div className="flex items-center gap-2 min-w-[100px] justify-end">
                  <Zap className="text-rose-500 w-4 h-4" />
                  <span className="text-lg font-black text-white italic">{user.points.toLocaleString()}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="p-8 rounded-[40px] bg-rose-500/5 border border-rose-500/10 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="w-14 h-14 bg-rose-500/10 rounded-2xl flex items-center justify-center text-rose-500">
            <TrendingUp size={28} />
          </div>
          <div>
            <h4 className="text-lg font-black text-white uppercase italic tracking-tight">Arena Season 1</h4>
            <p className="text-slate-500 text-sm font-medium">The top 10 scholars at the end of the month will receive the <span className="text-rose-500 font-bold">Eternal Archon</span> badge.</p>
          </div>
        </div>
        <button className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-2xl text-[10px] font-black text-white uppercase tracking-widest transition-all flex items-center gap-2">
          View Full Rankings <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
