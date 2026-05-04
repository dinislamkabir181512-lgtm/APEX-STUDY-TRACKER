import React from 'react';
import { StudySession, Goal } from '../types';
import { 
  Trophy, 
  Calendar, 
  Clock, 
  Target, 
  Zap, 
  TrendingUp, 
  Medal, 
  Crown, 
  Star,
  Activity
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { 
  calculateSOTW, 
  calculateSOTM, 
  calculateSOTY 
} from '../lib/records';
import { 
  format, 
  startOfWeek, 
  endOfWeek, 
  startOfMonth, 
  endOfMonth, 
  startOfYear, 
  endOfYear
} from 'date-fns';

interface HallOfFameProps {
  sessions: StudySession[];
  goals: Goal[];
}

export default function HallOfFame({ sessions, goals }: HallOfFameProps) {
  // 1. SOTW: Best Day of the Current Week
  const bestDay = calculateSOTW(sessions, goals);

  // 2. SOTM: Best Week of the Current Month
  const bestWeek = calculateSOTM(sessions, goals);

  // 3. SOTY: Best Month of the Current Year
  const bestMonth = calculateSOTY(sessions, goals);

  return (
    <div className="max-w-5xl mx-auto space-y-12 pb-20">
      <div className="text-center space-y-4">
        <h2 className="text-5xl font-black tracking-tighter text-white">APEX <span className="text-rose-500">RECORDS</span></h2>
        <p className="text-slate-500 max-w-xl mx-auto">Your journey to the top, immortalized. These are your absolute peak performances across time.</p>
      </div>

      <div className="space-y-8">
        {/* SOTW Banner */}
        <RecordBanner 
          type="SOTW"
          title="Study of the Week"
          subtitle="Peak Daily Performance"
          period={format(bestDay.date, 'EEEE, MMM do')}
          stats={bestDay.stats}
          icon={<Crown className="text-amber-400" />}
          gradient="from-amber-500/20 via-amber-500/5 to-transparent"
          borderColor="border-amber-500/30"
          accentColor="text-amber-400"
          score={bestDay.score}
        />

        {/* SOTM Banner */}
        <RecordBanner 
          type="SOTM"
          title="Study of the Month"
          subtitle="Peak Weekly Performance"
          period={`Week of ${format(bestWeek.start, 'MMM do')}`}
          stats={bestWeek.stats}
          icon={<Medal className="text-rose-500" />}
          gradient="from-rose-500/20 via-rose-500/5 to-transparent"
          borderColor="border-rose-500/30"
          accentColor="text-rose-500"
          score={bestWeek.score}
        />

        {/* SOTY Banner */}
        <RecordBanner 
          type="SOTY"
          title="Study of the Year"
          subtitle="Peak Monthly Performance"
          period={format(bestMonth.date, 'MMMM yyyy')}
          stats={bestMonth.stats}
          icon={<Trophy className="text-purple-500" />}
          gradient="from-purple-500/20 via-purple-500/5 to-transparent"
          borderColor="border-purple-500/30"
          accentColor="text-purple-500"
          score={bestMonth.score}
        />
      </div>
    </div>
  );
}

export interface RecordBannerProps {
  type: string;
  title: string;
  subtitle: string;
  period: string;
  stats: { hours: string; completedGoals: number; totalGoals: number };
  icon: React.ReactNode;
  gradient: string;
  borderColor: string;
  accentColor: string;
  score: number;
  isCelebration?: boolean;
}

export function RecordBanner({ type, title, subtitle, period, stats, icon, gradient, borderColor, accentColor, score, isCelebration = false }: RecordBannerProps) {
  const isEmpty = score <= 0;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 30, scale: isCelebration ? 0.9 : 1 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true }}
      whileHover={{ y: -5, scale: 1.01 }}
      className={cn(
        "relative rounded-[48px] p-1 bg-[#0F0F0F] overflow-hidden transition-all duration-700 group shadow-2xl",
        isEmpty ? "opacity-50 grayscale-[0.5]" : "shadow-black/50",
        isCelebration && "ring-4 ring-rose-500/20"
      )}
    >
      {/* Animated Border Gradient */}
      {!isEmpty && (
        <div className={cn(
          "absolute -inset-[100%] animate-[spin_8s_linear_infinite] opacity-0 group-hover:opacity-100 transition-opacity duration-700",
          "bg-[conic-gradient(from_0deg,transparent_0deg,transparent_120deg,var(--tw-gradient-from)_180deg,transparent_240deg,transparent_360deg)]"
        )} 
        style={{ '--tw-gradient-from': accentColor.includes('amber') ? '#f59e0b' : accentColor.includes('rose') ? '#f43f5e' : '#a855f7' } as any}
        />
      )}

      <div className="relative rounded-[44px] bg-[#0F0F0F] p-8 lg:p-12 overflow-hidden">
        {/* Background Textures & Glows */}
        <div className={cn("absolute inset-0 bg-gradient-to-br opacity-20 group-hover:opacity-30 transition-opacity duration-700", gradient)} />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03] pointer-events-none" />
        
        {/* Floating Decorative Blobs */}
        {!isEmpty && (
          <>
            <div className={cn("absolute -top-24 -right-24 w-64 h-64 blur-[100px] rounded-full opacity-20 animate-pulse", accentColor.replace('text-', 'bg-'))} />
            <div className={cn("absolute -bottom-24 -left-24 w-64 h-64 blur-[100px] rounded-full opacity-10", accentColor.replace('text-', 'bg-'))} />
          </>
        )}

        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-12">
          <div className="flex items-center gap-10 text-center lg:text-left flex-col lg:flex-row">
            {/* Icon Container with Glassmorphism */}
            <div className="relative group/icon">
              <motion.div 
                animate={!isEmpty ? { 
                  rotate: [0, -5, 5, 0],
                  scale: [1, 1.05, 1]
                } : {}}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className={cn(
                  "w-32 h-32 rounded-[32px] flex items-center justify-center relative z-10",
                  "bg-white/5 backdrop-blur-xl border border-white/10 shadow-2xl transition-all duration-700",
                  "group-hover:rotate-6 group-hover:scale-110",
                  isEmpty && "opacity-30"
                )}
              >
                {React.cloneElement(icon as React.ReactElement, { size: 64, className: cn("drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]", accentColor) })}
              </motion.div>
              {/* Icon Glow Ring */}
              {!isEmpty && (
                <div className={cn(
                  "absolute inset-0 rounded-[32px] blur-2xl opacity-0 group-hover:opacity-40 transition-opacity duration-700",
                  accentColor.replace('text-', 'bg-')
                )} />
              )}
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-center lg:justify-start gap-4">
                <motion.span 
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  className={cn(
                    "px-4 py-1 rounded-full text-[12px] font-black uppercase tracking-[0.2em] shadow-lg",
                    "bg-white/10 backdrop-blur-md border border-white/10",
                    accentColor
                  )}
                >
                  {type}
                </motion.span>
                <span className="text-xs font-black text-slate-500 uppercase tracking-[0.3em]">{subtitle}</span>
              </div>
              
              <div className="relative group/title overflow-hidden">
                <h3 
                  className={cn(
                    "text-5xl lg:text-7xl font-black tracking-tighter leading-none relative transition-all duration-700",
                    isEmpty ? "text-white/20" : "text-white",
                    !isEmpty && "animate-[text-flicker_5s_infinite] drop-shadow-[0_0_20px_var(--glow-color)]",
                    !isEmpty && "bg-clip-text text-transparent bg-gradient-to-r from-white via-white/80 to-white bg-[length:200%_auto] animate-[shimmer_3s_linear_infinite]"
                  )}
                  style={{ 
                    '--glow-color': accentColor.includes('amber') ? 'rgba(245,158,11,0.5)' : 
                                   accentColor.includes('rose') ? 'rgba(244,63,94,0.5)' : 
                                   'rgba(168,85,247,0.5)' 
                  } as any}
                >
                  {isEmpty ? "UNCLAIMED" : title}
                </h3>
                {!isEmpty && (
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 translate-x-[-200%] animate-[shimmer-sweep_4s_ease-in-out_infinite] pointer-events-none mix-blend-overlay" />
                )}
              </div>
              
              <div className="flex items-center justify-center lg:justify-start gap-3">
                <Activity size={18} className={cn("opacity-50", accentColor)} />
                <p className="text-xl font-bold text-slate-400 tracking-tight">
                  {isEmpty ? "Establish your legacy" : period}
                </p>
              </div>
            </div>
          </div>

          {!isEmpty && (
            <div className="grid grid-cols-2 lg:flex items-center gap-6 w-full lg:w-auto">
              <StatBox icon={<Clock size={20} />} label="Focus" value={`${stats.hours}h`} color={accentColor} delay={0.1} />
              <StatBox icon={<Target size={20} />} label="Goals" value={`${stats.completedGoals}/${stats.totalGoals}`} color={accentColor} delay={0.2} />
              <StatBox icon={<Zap size={20} />} label="Score" value={Math.floor(score).toString()} color={accentColor} delay={0.3} isPrimary />
            </div>
          )}
        </div>

        {/* Large Background Type */}
        <div className="absolute -bottom-10 -right-10 text-[180px] font-black text-white/[0.02] select-none pointer-events-none italic tracking-tighter">
          {type}
        </div>
      </div>
    </motion.div>
  );
}

function StatBox({ icon, label, value, color, delay, isPrimary = false }: { icon: React.ReactNode; label: string; value: string; color: string; delay: number; isPrimary?: boolean }) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      whileInView={{ opacity: 1, scale: 1 }}
      transition={{ delay }}
      className={cn(
        "relative flex-1 lg:flex-none min-w-[140px] p-6 rounded-[32px] text-center transition-all duration-500",
        isPrimary 
          ? "bg-white/10 border-white/20 shadow-xl scale-110 z-20" 
          : "bg-white/5 border-white/5 hover:bg-white/10"
      )}
    >
      <div className={cn("flex items-center justify-center gap-2 mb-2", color)}>
        {icon}
        <span className="text-[10px] font-black uppercase tracking-[0.2em]">{label}</span>
      </div>
      <p className="text-3xl font-black text-white tracking-tighter">{value}</p>
      
      {isPrimary && (
        <div className={cn("absolute inset-0 rounded-[32px] blur-xl -z-10 opacity-20", color.replace('text-', 'bg-'))} />
      )}
    </motion.div>
  );
}
