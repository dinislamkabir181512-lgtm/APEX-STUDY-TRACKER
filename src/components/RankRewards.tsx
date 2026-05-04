import React from 'react';
import { 
  Music, 
  Palette, 
  BrainCircuit, 
  BarChart3, 
  Library,
  Lock,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  Zap,
  Trophy,
  Cpu,
  Infinity,
  Orbit
} from 'lucide-react';
import { motion } from 'motion/react';
import { Rank } from '../types';
import { cn } from '../lib/utils';

interface Reward {
  rank: Rank;
  minPoints: number;
  title: string;
  description: string;
  icon: React.ReactNode;
  featureId: string;
}

const REWARDS: Reward[] = [
  { 
    rank: 'Apprentice', 
    minPoints: 1000, 
    title: 'Study Soundscapes', 
    description: 'Unlock immersive background audio: Lo-fi, Rain, and White Noise.',
    icon: <Music className="w-6 h-6" />,
    featureId: 'soundscapes'
  },
  { 
    rank: 'Apprentice', 
    minPoints: 2500, 
    title: 'Zen Garden', 
    description: 'A peaceful, interactive visualizer to help you decompress during breaks.',
    icon: <Sparkles className="w-6 h-6" />,
    featureId: 'zen_garden'
  },
  { 
    rank: 'Scholar', 
    minPoints: 5000, 
    title: 'Focus Themes', 
    description: 'Personalize your timer with exclusive visual themes: Cyberpunk, Zen, and Midnight.',
    icon: <Palette className="w-6 h-6" />,
    featureId: 'themes'
  },
  { 
    rank: 'Scholar', 
    minPoints: 7500, 
    title: 'Daily Quests', 
    description: 'Special high-reward challenges that refresh every 24 hours.',
    icon: <Zap className="w-6 h-6" />,
    featureId: 'quests'
  },
  { 
    rank: 'Sage', 
    minPoints: 15000, 
    title: 'AI Study Assistant', 
    description: 'Get instant explanations and summaries from your personal AI tutor.',
    icon: <BrainCircuit className="w-6 h-6" />,
    featureId: 'ai_assistant'
  },
  { 
    rank: 'Sage', 
    minPoints: 25000, 
    title: 'Global Arena', 
    description: 'See how you rank against the world\'s most elite scholars in real-time.',
    icon: <Trophy className="w-6 h-6" />,
    featureId: 'global_arena'
  },
  { 
    rank: 'Sage', 
    minPoints: 35000, 
    title: 'Neural Focus Sync', 
    description: 'Synchronize your focus with a global neural network for collective productivity.',
    icon: <Orbit className="w-6 h-6" />,
    featureId: 'neural_sync'
  },
  { 
    rank: 'Archon', 
    minPoints: 50000, 
    title: 'Advanced Analytics', 
    description: 'Visualize your long-term progress with detailed heatmaps and trend analysis.',
    icon: <BarChart3 className="w-6 h-6" />,
    featureId: 'analytics'
  },
  { 
    rank: 'Archon', 
    minPoints: 75000, 
    title: 'Time Dilation Protocol', 
    description: 'Advanced time-perception algorithms to make your 50-minute sessions feel like 20.',
    icon: <Cpu className="w-6 h-6" />,
    featureId: 'time_dilation'
  },
  { 
    rank: 'Apex', 
    minPoints: 150000, 
    title: 'Library of Alexandria', 
    description: 'An exclusive personal knowledge base to store and link your study notes.',
    icon: <Library className="w-6 h-6" />,
    featureId: 'library'
  },
  { 
    rank: 'Apex', 
    minPoints: 250000, 
    title: 'The Singularity', 
    description: 'The ultimate state of academic transcendence. Unlocks a hidden, infinite-scaling evolution system.',
    icon: <Infinity className="w-6 h-6" />,
    featureId: 'singularity'
  }
];

interface RankRewardsProps {
  currentPoints: number;
  onlyUnlocked?: boolean;
}

export default function RankRewards({ currentPoints, onlyUnlocked = false }: RankRewardsProps) {
  const filteredRewards = onlyUnlocked 
    ? REWARDS.filter(r => currentPoints >= r.minPoints)
    : REWARDS;

  if (onlyUnlocked && filteredRewards.length === 0) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight uppercase italic">
            {onlyUnlocked ? 'Unlocked Features' : 'Rank Rewards'}
          </h2>
          <p className="text-slate-500 font-medium">
            {onlyUnlocked ? 'Your elite arsenal of tools' : 'Unlock elite features as you ascend'}
          </p>
        </div>
      </div>

      <div className="grid gap-4">
        {filteredRewards.map((reward, index) => {
          const isUnlocked = currentPoints >= reward.minPoints;
          const progress = Math.min(100, (currentPoints / reward.minPoints) * 100);
          
          return (
            <motion.div
              key={reward.featureId}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className={cn(
                "relative group p-6 rounded-[32px] border transition-all duration-500 overflow-hidden",
                isUnlocked 
                  ? "bg-white/5 border-white/10 hover:bg-white/[0.07]" 
                  : "bg-black/20 border-white/5 opacity-60"
              )}
            >
              <div className="flex items-start gap-6 relative z-10">
                <div className={cn(
                  "w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-transform duration-500 group-hover:scale-110",
                  isUnlocked 
                    ? "bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-rose-500/20" 
                    : "bg-slate-800 text-slate-500"
                )}>
                  {isUnlocked ? reward.icon : <Lock className="w-6 h-6" />}
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className={cn(
                      "text-lg font-black tracking-tight uppercase italic",
                      isUnlocked ? "text-white" : "text-slate-500"
                    )}>
                      {reward.title}
                    </h3>
                    {isUnlocked && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                  </div>
                  <p className="text-slate-400 text-sm font-medium leading-relaxed max-w-md">
                    {reward.description}
                  </p>
                  
                  {!isUnlocked && (
                    <div className="mt-4 space-y-2">
                      <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-500">
                        <span>Progress to {reward.rank}</span>
                        <span>{Math.floor(progress)}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          className="h-full bg-rose-500/50 rounded-full"
                        />
                      </div>
                      <p className="text-[10px] font-black text-rose-500/70 uppercase tracking-widest">
                        Requires {reward.minPoints.toLocaleString()} Points
                      </p>
                    </div>
                  )}
                </div>

                {isUnlocked && (
                  <div className="flex items-center gap-2 text-rose-500 font-black text-[10px] uppercase tracking-widest group-hover:translate-x-1 transition-transform">
                    Active <ChevronRight size={14} />
                  </div>
                )}
              </div>

              {/* Decorative Background Element */}
              <div className="absolute -bottom-6 -right-6 text-8xl font-black text-white/[0.02] select-none pointer-events-none italic tracking-tighter group-hover:text-white/[0.04] transition-colors">
                {reward.rank.toUpperCase()}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
