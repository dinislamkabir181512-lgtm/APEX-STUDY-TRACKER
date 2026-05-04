import React from 'react';
import { UserStats, Rank } from '../types';
import { Trophy, Shield, Star, Crown, Zap, Flame, Award, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import RankRewards from './RankRewards';

interface RankSystemProps {
  stats: UserStats;
}

const RANKS: { 
  name: Rank; 
  minPoints: number; 
  color: string; 
  icon: React.ReactNode; 
  description: string;
  perks: string[];
}[] = [
  { 
    name: 'Novice', 
    minPoints: 0, 
    color: 'text-slate-400', 
    icon: <Star size={24} />, 
    description: 'The beginning of your journey. Laying the foundation.',
    perks: ['Basic tracking', 'Daily goals']
  },
  { 
    name: 'Apprentice', 
    minPoints: 1000, 
    color: 'text-emerald-400', 
    icon: <Shield size={24} />, 
    description: 'Gaining discipline. Consistency is becoming a habit.',
    perks: ['Weekly goals unlocked', 'Streak bonuses']
  },
  { 
    name: 'Scholar', 
    minPoints: 5000, 
    color: 'text-blue-400', 
    icon: <Award size={24} />, 
    description: 'Deep understanding. Your study sessions are highly effective.',
    perks: ['Advanced analytics', 'Custom timer modes']
  },
  { 
    name: 'Sage', 
    minPoints: 15000, 
    color: 'text-purple-400', 
    icon: <Zap size={24} />, 
    description: 'Mastery of focus. You can study for hours without distraction.',
    perks: ['SOTW Mode unlocked', 'Double points sessions']
  },
  { 
    name: 'Archon', 
    minPoints: 50000, 
    color: 'text-amber-400', 
    icon: <Trophy size={24} />, 
    description: 'Elite performance. You are among the top 1% of students.',
    perks: ['Priority support', 'Exclusive badges', 'Time Dilation Protocol']
  },
  { 
    name: 'Apex', 
    minPoints: 150000, 
    color: 'text-rose-500', 
    icon: <Crown size={24} />, 
    description: 'The ultimate topper. Unrivaled knowledge and discipline.',
    perks: ['Legendary status', 'Global leaderboard access', 'The Singularity']
  },
];

export default function RankSystem({ stats }: RankSystemProps) {
  const currentRankIndex = RANKS.findIndex(r => r.name === stats.rank);
  const nextRank = RANKS[currentRankIndex + 1];
  const progress = nextRank 
    ? ((stats.points - RANKS[currentRankIndex].minPoints) / (nextRank.minPoints - RANKS[currentRankIndex].minPoints)) * 100 
    : 100;

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      {/* Current Rank Header */}
      <div className="relative glass-morphism rounded-[60px] p-12 overflow-hidden group">
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-12">
          <div className="relative">
            <div className={cn(
              "w-56 h-56 rounded-full flex items-center justify-center shadow-2xl relative z-10 bg-black/40 border-4 border-white/5",
              RANKS[currentRankIndex].color
            )}>
              {React.cloneElement(RANKS[currentRankIndex].icon as React.ReactElement, { size: 96 })}
            </div>
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 -m-6 border-2 border-dashed border-rose-500/20 rounded-full"
            />
            <motion.div 
              animate={{ rotate: -360 }}
              transition={{ duration: 45, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 -m-10 border border-dotted border-purple-500/10 rounded-full"
            />
          </div>

          <div className="flex-1 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-3 mb-4">
              <span className="px-4 py-1 bg-rose-500/10 text-rose-500 rounded-full text-[10px] font-black uppercase tracking-widest border border-rose-500/20">Current Rank</span>
              <div className="flex items-center gap-1 text-amber-400 px-3 py-1 bg-amber-500/10 rounded-full border border-amber-500/20">
                <Flame size={14} />
                <span className="text-[10px] font-black uppercase tracking-widest">{stats.streakDays} Day Streak</span>
              </div>
            </div>
            <h2 className={cn("text-7xl font-black tracking-tighter mb-4 italic uppercase", RANKS[currentRankIndex].color)}>
              {stats.rank}
            </h2>
            <p className="text-slate-400 text-lg max-w-md leading-relaxed font-medium">
              {RANKS[currentRankIndex].description}
            </p>
            
            <div className="mt-10 space-y-4">
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest">
                <span className="text-slate-500">Neural Evolution to {nextRank?.name || 'Max Rank'}</span>
                <span className="text-white">{Math.round(progress)}%</span>
              </div>
              <div className="h-2 bg-white/5 rounded-full overflow-hidden border border-white/5 p-0.5">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 2, ease: "circOut" }}
                  className="h-full bg-gradient-to-r from-rose-500 via-purple-600 to-blue-500 rounded-full shadow-[0_0_15px_rgba(244,63,94,0.5)]"
                />
              </div>
              {nextRank && (
                <p className="text-[10px] font-black text-rose-500/70 text-right uppercase tracking-widest">
                  {(nextRank.minPoints - stats.points).toLocaleString()} points remaining for next evolution
                </p>
              )}
            </div>
          </div>
        </div>
        
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-rose-500/[0.03] blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-500/[0.03] blur-[120px] rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full cyber-grid opacity-[0.02]" />
      </div>

      {/* Rank Progression List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {RANKS.map((rank, idx) => {
          const isCurrent = rank.name === stats.rank;
          const isUnlocked = stats.points >= rank.minPoints;
          
          return (
            <div 
              key={rank.name}
              className={cn(
                "p-8 rounded-[40px] border transition-all duration-500 relative overflow-hidden group",
                isCurrent ? "glass-morphism border-rose-500/30 scale-[1.02] shadow-2xl shadow-rose-500/10" : 
                isUnlocked ? "bg-white/[0.02] border-white/5 hover:bg-white/[0.04]" : "bg-black/40 border-white/5 opacity-40 grayscale"
              )}
            >
              <div className="flex items-start justify-between relative z-10">
                <div className={cn(
                  "w-16 h-16 rounded-2xl flex items-center justify-center mb-6 transition-transform group-hover:scale-110 duration-500",
                  isUnlocked ? "bg-white/5" : "bg-black/20",
                  rank.color
                )}>
                  {rank.icon}
                </div>
                {isUnlocked && !isCurrent && <div className="px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-lg text-[10px] font-black uppercase tracking-widest border border-emerald-500/20">Unlocked</div>}
                {isCurrent && <div className="px-3 py-1 bg-rose-500 text-white rounded-lg text-[10px] font-black uppercase tracking-widest shadow-lg shadow-rose-500/20">Active</div>}
              </div>
              
              <h3 className={cn("text-3xl font-black mb-2 italic uppercase tracking-tighter", rank.color)}>{rank.name}</h3>
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-6">{rank.minPoints.toLocaleString()} Points Threshold</p>
              
              <div className="space-y-3">
                {rank.perks.map(perk => (
                  <div key={perk} className="flex items-center gap-3 text-xs text-slate-400 font-medium">
                    <div className="w-1 h-1 rounded-full bg-rose-500" />
                    {perk}
                  </div>
                ))}
              </div>

              {!isUnlocked && (
                <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] flex items-center justify-center">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                      <Shield size={24} className="text-slate-600" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Encrypted</span>
                  </div>
                </div>
              )}
              
              <div className="absolute -bottom-6 -right-6 text-8xl font-black text-white/[0.01] select-none pointer-events-none italic tracking-tighter group-hover:text-white/[0.03] transition-colors">
                {rank.name.toUpperCase()}
              </div>
            </div>
          );
        })}
      </div>

      {/* Full Rewards Path */}
      <div className="pt-12 border-t border-white/5">
        <RankRewards currentPoints={stats.points} />
      </div>
    </div>
  );
}
