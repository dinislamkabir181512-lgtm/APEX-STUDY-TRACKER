import React, { useState, useEffect } from 'react';
import { UserStats, StudySession, Goal, Holiday, CountdownEvent } from '../types';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { 
  Clock, 
  CheckCircle2, 
  TrendingUp, 
  Calendar, 
  Download,
  PartyPopper,
  Crown,
  Medal,
  Trophy,
  RefreshCw,
  ChevronRight,
  AlertTriangle,
  X,
  Brain,
  Zap,
  Cpu,
  Info,
  Activity,
  Sparkles,
  Plane,
  Flame,
  Hourglass as HourglassIcon
} from 'lucide-react';
import { format, subDays, startOfDay, endOfDay, isSameDay, getDate, getMonth, getDay, isToday, isSameWeek, isSameMonth, isWithinInterval, isAfter, differenceInDays } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { RecordBanner } from './HallOfFame';
import RankRewards from './RankRewards';
import { calculateSOTW, calculateSOTM, calculateSOTY } from '../lib/records';
import { RevisionItem } from '../types';
import { cn } from '../lib/utils';

interface DashboardProps {
  stats: UserStats;
  sessions: StudySession[];
  goals: Goal[];
  revisions: RevisionItem[];
  holidays: Holiday[];
  countdownEvents: CountdownEvent[];
  onNavigateToRevisions: () => void;
  onNavigateToCalendarStats?: () => void;
  onNavigateToCountdown?: () => void;
  onClearPenalty: () => void;
  onFreshStart: () => void;
}

export default function Dashboard({ stats, sessions, goals, revisions, holidays, countdownEvents, onNavigateToRevisions, onNavigateToCalendarStats, onNavigateToCountdown, onClearPenalty, onFreshStart }: DashboardProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showFreshStartConfirm, setShowFreshStartConfirm] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const today = new Date();
  const isHolidayToday = holidays.some(h => 
    isWithinInterval(today, { start: startOfDay(h.startDate), end: endOfDay(h.endDate) })
  );
  const holidayReason = holidays.find(h => 
    isWithinInterval(today, { start: startOfDay(h.startDate), end: endOfDay(h.endDate) })
  )?.reason;

  const todayRevisions = revisions.filter(r => isToday(new Date(r.scheduledDate)) && !r.completed);
  const overdueRevisions = revisions.filter(r => startOfDay(new Date(r.scheduledDate)) < startOfDay(today) && !r.completed);
  const pendingRevisions = [...overdueRevisions, ...todayRevisions];

  const nextEvent = countdownEvents
    .filter(e => isAfter(startOfDay(new Date(e.date)), today) || differenceInDays(startOfDay(new Date(e.date)), today) === 0)
    .sort((a, b) => a.date - b.date)[0];
  const daysToNextEvent = nextEvent ? differenceInDays(startOfDay(new Date(nextEvent.date)), today) : null;

  // Celebration Logic
  const isMonday = getDay(today) === 1;
  const isFirstDayOfMonth = getDate(today) === 1;
  const isFirstDayOfYear = isFirstDayOfMonth && getMonth(today) === 0;

  const yesterday = subDays(today, 1);
  const lastWeekRecord = isMonday ? calculateSOTW(sessions, goals, yesterday) : null;
  const lastMonthRecord = isFirstDayOfMonth ? calculateSOTM(sessions, goals, yesterday) : null;
  const lastYearRecord = isFirstDayOfYear ? calculateSOTY(sessions, goals, yesterday) : null;

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  // Prepare chart data for last 7 days
  const chartData = Array.from({ length: 7 }).map((_, i) => {
    const date = subDays(new Date(), 6 - i);
    const daySessions = sessions.filter(s => isSameDay(new Date(s.startTime), date));
    const minutes = daySessions.reduce((acc, s) => acc + s.duration, 0);
    return {
      name: format(date, 'EEE'),
      minutes,
    };
  });

  const todaySessions = sessions.filter(s => isSameDay(new Date(s.startTime), new Date()));
  const todayMinutes = todaySessions.reduce((acc, s) => acc + s.duration, 0);
  
  // Dynamic Energy System
  // Base energy is 100%. Drains 1% every 6 minutes of study.
  const energyLevel = Math.max(5, 100 - Math.floor(todayMinutes / 6));
  const isLowEnergy = energyLevel < 30;

  // Peak Performance Calculation
  const hourlyFocus = Array.from({ length: 24 }).map((_, hour) => {
    const hourSessions = sessions.filter(s => {
      const sDate = new Date(s.startTime);
      return sDate.getHours() === hour;
    });
    return {
      hour,
      minutes: hourSessions.reduce((acc, s) => acc + s.duration, 0)
    };
  });

  const format12h = (hour: number) => {
    const h = hour % 12 || 12;
    const ampm = hour < 12 ? 'AM' : 'PM';
    return `${h}:00 ${ampm}`;
  };

  const peakHour = [...hourlyFocus].sort((a, b) => b.minutes - a.minutes)[0];
  const peakTimeLabel = peakHour.minutes > 0 
    ? `${format12h(peakHour.hour)} - ${format12h(peakHour.hour + 1)}`
    : "Analyzing Data...";

  // Scientific Peak Data (General consensus: 10-14 and 16-22)
  const isScientificPeak = (hour: number) => (hour >= 10 && hour <= 14) || (hour >= 16 && hour <= 22);

  const activeGoals = goals.filter(g => {
    const now = new Date();
    const goalDate = new Date(g.dueDate);
    if (g.type === 'daily') return isToday(goalDate) || !g.completed;
    if (g.type === 'weekly') return isSameWeek(goalDate, now, { weekStartsOn: 1 }) || !g.completed;
    if (g.type === 'monthly') return isSameMonth(goalDate, now) || !g.completed;
    return true;
  });

  const carriedOverGoals = activeGoals.filter(g => g.carriedOver && !g.completed);

  const completedGoals = activeGoals.filter(g => g.completed).length;
  const totalGoals = activeGoals.length;
  const goalProgress = totalGoals > 0 ? (completedGoals / totalGoals) * 100 : 0;

  return (
    <div className="space-y-8 pb-12">
      {/* System Status Header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 glass-morphism rounded-[40px] p-8 relative overflow-hidden group">
          <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
            <div className="relative">
              <div className="w-32 h-32 rounded-full border-4 border-rose-500/20 flex items-center justify-center relative z-10 bg-black/40">
                <Brain className="text-rose-500 w-12 h-12 animate-pulse" />
              </div>
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 border-2 border-dashed border-rose-500/40 rounded-full scale-110"
              />
            </div>
            <div className="text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
                <span className="px-3 py-0.5 bg-rose-500/10 text-rose-500 rounded-full text-[10px] font-black uppercase tracking-widest border border-rose-500/20">Neural Link Active</span>
                <span className="px-3 py-0.5 bg-emerald-500/10 text-emerald-500 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-500/20">Sync 98.4%</span>
              </div>
              <h2 className="text-4xl font-black text-white tracking-tighter italic uppercase">Welcome back, <span className="text-rose-500">{stats.name}</span></h2>
              <p className="text-slate-400 font-medium mt-2 max-w-md">Your cognitive performance is peaking. Today is an optimal window for deep architectural study.</p>
            </div>
          </div>
          <div className="absolute -bottom-10 -right-10 text-[160px] font-black text-white/[0.02] select-none pointer-events-none italic tracking-tighter group-hover:text-white/[0.04] transition-colors">
            APEX
          </div>
        </div>

        <div className="glass-morphism rounded-[40px] p-8 flex flex-col justify-center items-center text-center relative overflow-hidden group">
          <div className={cn(
            "w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border transition-all group-hover:scale-110",
            isLowEnergy ? "bg-rose-500/10 border-rose-500/20" : "bg-amber-500/10 border-amber-500/20"
          )}>
            <Zap className={cn("w-8 h-8", isLowEnergy ? "text-rose-500 animate-pulse" : "text-amber-500")} />
          </div>
          <div className="flex items-center justify-center md:justify-start gap-2 mb-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Cognitive Energy</p>
            <div className="group relative">
              <Info size={12} className="text-slate-600 cursor-help" />
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-3 bg-black border border-white/10 rounded-xl text-[10px] font-medium text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-2xl">
                Energy drains by 1% for every 6 minutes of study. It resets every 24 hours to ensure optimal recovery.
              </div>
            </div>
          </div>
          <h3 className={cn("text-4xl font-black italic", isLowEnergy ? "text-rose-500" : "text-white")}>
            {energyLevel}<span className="text-xl opacity-50">%</span>
          </h3>
          <div className="w-full h-1.5 bg-white/5 rounded-full mt-4 overflow-hidden border border-white/5">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${energyLevel}%` }}
              className={cn(
                "h-full rounded-full shadow-[0_0_10px_rgba(245,158,11,0.5)]",
                isLowEnergy ? "bg-rose-500" : "bg-amber-500"
              )}
            />
          </div>
          <p className="text-[10px] font-bold text-slate-400 mt-2 uppercase tracking-widest">
            {isLowEnergy ? "System Overload: Rest Recommended" : "Optimal Focus Window"}
          </p>
        </div>

        {nextEvent && (
          <div 
            onClick={onNavigateToCountdown}
            className="glass-morphism rounded-[40px] p-8 flex flex-col justify-center relative overflow-hidden group cursor-pointer hover:border-white/20 transition-all"
          >
            <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.06] transition-opacity pointer-events-none">
              <HourglassIcon size={120} style={{ color: nextEvent.color }} />
            </div>
            
            <div className="relative z-10 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center border"
                    style={{ backgroundColor: `${nextEvent.color}10`, borderColor: `${nextEvent.color}20`, color: nextEvent.color }}
                  >
                    <HourglassIcon size={20} />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Upcoming Milestone</p>
                    <h4 className="text-white font-bold tracking-tight truncate max-w-[150px]">{nextEvent.title}</h4>
                  </div>
                </div>
                <span className="text-[9px] bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider group-hover:bg-rose-500 group-hover:text-white transition-all">
                  Tear Pad
                </span>
              </div>

              <div className="pt-2">
                <div className="flex items-end gap-2">
                  <span className="text-5xl font-black text-white italic leading-none">{daysToNextEvent}</span>
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Days Left</span>
                </div>
                <div className="w-full h-1 bg-white/5 rounded-full mt-4 overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(10, 100 - (daysToNextEvent || 0) * 3)}%` }}
                    className="h-full"
                    style={{ backgroundColor: nextEvent.color, boxShadow: `0 0 10px ${nextEvent.color}40` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      {/* Penalty & Carry-Over Notifications */}
      <div className="space-y-4">
        {isHolidayToday && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative p-6 rounded-[32px] bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between gap-6 overflow-hidden"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <Plane className="text-white w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white tracking-tight uppercase italic">Holiday Protocol Active</h3>
                <p className="text-slate-400 font-medium text-sm">
                  {holidayReason ? `Enjoy your ${holidayReason}!` : "Today is marked as a holiday. Penalties and streaks are paused."}
                </p>
              </div>
            </div>
            <div className="absolute -bottom-6 -right-6 text-8xl font-black text-emerald-500/[0.03] select-none pointer-events-none italic tracking-tighter">
              HOLIDAY
            </div>
          </motion.div>
        )}

        {stats.lastPenaltyAmount && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative p-6 rounded-[32px] bg-rose-500/10 border border-rose-500/20 flex items-center justify-between gap-6 overflow-hidden"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-rose-500 rounded-2xl flex items-center justify-center shadow-lg shadow-rose-500/20">
                <AlertTriangle className="text-white w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white tracking-tight uppercase italic">Neural Degradation Detected</h3>
                <p className="text-slate-400 font-medium text-sm">System penalty of <span className="text-rose-500 font-bold">{stats.lastPenaltyAmount} points</span> applied for missed objectives.</p>
              </div>
            </div>
            <button 
              onClick={onClearPenalty}
              className="p-2 hover:bg-white/5 rounded-full transition-colors text-slate-500 hover:text-white"
            >
              <X size={20} />
            </button>
            <div className="absolute -bottom-6 -right-6 text-8xl font-black text-rose-500/[0.03] select-none pointer-events-none italic tracking-tighter">
              PENALTY
            </div>
          </motion.div>
        )}

        {carriedOverGoals.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative p-6 rounded-[32px] bg-amber-500/10 border border-amber-500/20 flex items-center justify-between gap-6 overflow-hidden"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/20">
                <RefreshCw className="text-white w-6 h-6 animate-spin-slow" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white tracking-tight uppercase italic">Objectives Carried Over</h3>
                <p className="text-slate-400 font-medium text-sm">
                  You have <span className="text-amber-500 font-bold">{carriedOverGoals.length} unfinished goals</span>.
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {carriedOverGoals.map(g => (
                    <span key={g.id} className="px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full text-[10px] font-black text-amber-500 uppercase tracking-widest">
                      {g.title}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <button 
              onClick={() => setShowFreshStartConfirm(true)}
              className="px-6 py-3 bg-amber-500 text-black rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-all shadow-lg shadow-amber-500/20 whitespace-nowrap z-10"
            >
              Fresh Start
            </button>
            <div className="absolute -bottom-6 -right-6 text-8xl font-black text-amber-500/[0.03] select-none pointer-events-none italic tracking-tighter">
              CARRY
            </div>
          </motion.div>
        )}

        {onNavigateToCalendarStats && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={onNavigateToCalendarStats}
            className="cursor-pointer group relative p-6 rounded-[32px] bg-gradient-to-r from-rose-500/10 via-amber-500/5 to-transparent border border-rose-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 overflow-hidden hover:border-rose-500/40 transition-all shadow-xl"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-rose-500/20 border border-rose-500/30 rounded-2xl flex items-center justify-center shadow-lg shadow-rose-500/10 group-hover:scale-110 transition-transform">
                <Flame className="text-rose-500 w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white tracking-tight uppercase italic flex items-center gap-2">
                  Passion & Efficiency Calendar
                  <span className="text-[10px] bg-rose-500/20 text-rose-400 px-2 py-0.5 rounded-full border border-rose-500/30 not-italic font-bold">
                    Day • Week • Month • Year
                  </span>
                </h3>
                <p className="text-slate-400 font-medium text-xs">
                  Analyze your daily time utilization, bio-rhythms, and 365-day passion heatmaps.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs font-black text-rose-400 group-hover:text-rose-300 uppercase tracking-wider whitespace-nowrap">
              Open Calendar Stats <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </div>
            <div className="absolute -bottom-6 -right-6 text-8xl font-black text-rose-500/[0.03] select-none pointer-events-none italic tracking-tighter">
              PASSION
            </div>
          </motion.div>
        )}
      </div>

      {/* Rank Rewards Section - Only Unlocked */}
      <RankRewards currentPoints={stats.points} onlyUnlocked={true} />

      {/* Revision Reminder */}
      {pendingRevisions.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={onNavigateToRevisions}
          className="cursor-pointer group relative p-8 rounded-[40px] bg-gradient-to-br from-blue-500/10 via-blue-500/5 to-transparent border border-blue-500/20 overflow-hidden"
        >
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center shadow-xl shadow-blue-500/20 group-hover:scale-110 transition-transform">
                <RefreshCw className="text-white w-8 h-8 animate-spin-slow" />
              </div>
              <div>
                <h3 className="text-2xl font-black text-white tracking-tight">REVISION PROTOCOL ACTIVE</h3>
                <p className="text-slate-400 font-medium mt-1">You have <span className="text-blue-400 font-bold">{pendingRevisions.length}</span> items scheduled for revision today.</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-blue-400 font-black uppercase tracking-widest text-xs group-hover:translate-x-2 transition-transform">
              Start Revision
              <ChevronRight size={16} />
            </div>
          </div>
          <div className="absolute -bottom-10 -right-10 text-[120px] font-black text-blue-500/[0.03] select-none pointer-events-none italic tracking-tighter">
            REVISE
          </div>
        </motion.div>
      )}

      {/* Celebration Banners */}
      {(lastWeekRecord || lastMonthRecord || lastYearRecord) && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-6"
        >
          <div className="flex items-center gap-3 px-6 py-3 bg-rose-500/10 border border-rose-500/20 rounded-2xl w-fit">
            <PartyPopper className="text-rose-500 animate-bounce" />
            <h2 className="text-xl font-black text-white tracking-tight">CELEBRATION DAY: YOUR RECORDS ARE IN!</h2>
          </div>

          {lastWeekRecord && lastWeekRecord.score > 0 && (
            <RecordBanner 
              type="SOTW"
              title="Last Week's Peak"
              subtitle="Your best performance from the week just ended"
              period={format(lastWeekRecord.date, 'EEEE, MMM do')}
              stats={lastWeekRecord.stats}
              icon={<Crown className="text-amber-400" />}
              gradient="from-amber-500/20 via-amber-500/5 to-transparent"
              borderColor="border-amber-500/30"
              accentColor="text-amber-400"
              score={lastWeekRecord.score}
              isCelebration
            />
          )}

          {lastMonthRecord && lastMonthRecord.score > 0 && (
            <RecordBanner 
              type="SOTM"
              title="Monthly Champion"
              subtitle="The best week of the month you just conquered"
              period={`Week of ${format(lastMonthRecord.start, 'MMM do')}`}
              stats={lastMonthRecord.stats}
              icon={<Medal className="text-rose-500" />}
              gradient="from-rose-500/20 via-rose-500/5 to-transparent"
              borderColor="border-rose-500/30"
              accentColor="text-rose-500"
              score={lastMonthRecord.score}
              isCelebration
            />
          )}

          {lastYearRecord && lastYearRecord.score > 0 && (
            <RecordBanner 
              type="SOTY"
              title="Yearly Legend"
              subtitle="The month that defined your year"
              period={format(lastYearRecord.date, 'MMMM yyyy')}
              stats={lastYearRecord.stats}
              icon={<Trophy className="text-purple-500" />}
              gradient="from-purple-500/20 via-purple-500/5 to-transparent"
              borderColor="border-purple-500/30"
              accentColor="text-purple-500"
              score={lastYearRecord.score}
              isCelebration
            />
          )}
        </motion.div>
      )}

      {/* PWA Install Banner */}
      {deferredPrompt && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-rose-500/20 to-purple-600/20 border border-rose-500/30 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-rose-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-rose-500/20">
              <Download size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Install Apex Study Tracker</h3>
              <p className="text-sm text-slate-400">Add to your home screen for a full-screen, offline experience.</p>
            </div>
          </div>
          <button 
            onClick={handleInstall}
            className="px-8 py-3 bg-rose-500 text-white font-bold rounded-xl hover:bg-rose-600 transition-all shadow-lg shadow-rose-500/20"
          >
            Install Now
          </button>
        </motion.div>
      )}

      {/* Neural Timeline */}
      <div className="glass-morphism rounded-3xl sm:rounded-[40px] p-4 sm:p-6 md:p-8 relative overflow-hidden border border-white/5">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center border border-rose-500/20">
              <Activity className="text-rose-500 w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white uppercase italic tracking-tight">Neural Timeline</h3>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Daily Chronological Focus Distribution</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-rose-500" />
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Deep</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-amber-500" />
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Pomo</span>
            </div>
          </div>
        </div>

        <div className="relative h-24 w-full bg-white/5 rounded-2xl border border-white/5 overflow-hidden group">
          {/* Timeline Grid */}
          <div className="absolute inset-0 flex">
            {Array.from({ length: 24 }).map((_, h) => (
              <div key={h} className="flex-1 border-r border-white/[0.03] relative group/hour">
                <span className="absolute bottom-1 left-1 text-[7px] font-black text-slate-700 uppercase group-hover/hour:text-slate-400 transition-colors">
                  {h % 12 || 12}{h < 12 ? 'a' : 'p'}
                </span>
              </div>
            ))}
          </div>
          
          {/* Session Blocks */}
          <div className="absolute inset-0 py-4">
            {todaySessions.map((s) => {
              const date = new Date(s.startTime);
              const startMinutes = date.getHours() * 60 + date.getMinutes();
              const left = (startMinutes / (24 * 60)) * 100;
              const width = (s.duration / (24 * 60)) * 100;
              
              return (
                <motion.div
                  key={s.id}
                  initial={{ opacity: 0, scaleX: 0 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  className={cn(
                    "absolute h-10 rounded-lg border shadow-lg flex items-center justify-center overflow-hidden group/session cursor-help z-10",
                    s.type === 'deep-work' ? 'bg-rose-500/20 border-rose-500/40 text-rose-400 shadow-rose-500/10' : 
                    s.type === 'pomodoro' ? 'bg-amber-500/20 border-amber-500/40 text-amber-400 shadow-amber-500/10' : 
                    s.type === 'endless' ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-400 shadow-indigo-500/10' : 'bg-blue-500/20 border-blue-500/40 text-blue-400'
                  )}
                  style={{ 
                    left: `${left}%`, 
                    width: `${Math.max(width, 0.8)}%`,
                    minWidth: '8px'
                  }}
                >
                  <div className="absolute inset-0 bg-white/5 opacity-0 group-hover/session:opacity-100 transition-opacity" />
                  
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 bg-black/90 backdrop-blur-md border border-white/10 px-3 py-2 rounded-xl text-[9px] font-black text-white whitespace-nowrap opacity-0 group-hover/session:opacity-100 transition-all scale-90 group-hover/session:scale-100 pointer-events-none z-50 shadow-2xl">
                    <div className="flex items-center gap-2 mb-1">
                      <div className={cn("w-1.5 h-1.5 rounded-full", 
                        s.type === 'deep-work' ? 'bg-rose-500' : 
                        s.type === 'pomodoro' ? 'bg-amber-500' : 'bg-indigo-500'
                      )} />
                      <span className="uppercase italic tracking-tighter">{s.subject}</span>
                    </div>
                    <div className="text-slate-400 flex items-center gap-2">
                      <span>{format(s.startTime, 'h:mm a')}</span>
                      <span className="opacity-30">•</span>
                      <span>{s.duration}m Focus</span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Current Time Indicator */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute top-0 bottom-0 w-px bg-white/40 z-20 shadow-[0_0_10px_rgba(255,255,255,0.5)]"
            style={{ 
              left: `${((currentTime.getHours() * 60 + currentTime.getMinutes()) / (24 * 60)) * 100}%` 
            }}
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-white" />
          </motion.div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        <StatCard 
          icon={<Clock className="text-blue-400" />} 
          label="Total Study Time" 
          value={`${Math.floor(stats.totalStudyMinutes / 60)}h ${stats.totalStudyMinutes % 60}m`}
          trend="+12% from last week"
        />
        <StatCard 
          icon={<CheckCircle2 className="text-emerald-400" />} 
          label="Sessions Completed" 
          value={stats.completedSessions.toString()}
          trend={`${todaySessions.length} today`}
        />
        <StatCard 
          icon={<TrendingUp className="text-rose-400" />} 
          label="Current Rank" 
          value={stats.rank}
          trend={`${stats.points.toLocaleString()} points`}
        />
        <StatCard 
          icon={<Calendar className="text-purple-400" />} 
          label="Goal Completion" 
          value={`${Math.round(goalProgress)}%`}
          trend={`${completedGoals}/${totalGoals} goals`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-8">
        {/* Activity Chart */}
        <div className="lg:col-span-2 bg-[#0F0F0F] border border-white/5 rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-lg font-bold text-white">Study Activity</h3>
              <p className="text-sm text-slate-500">Minutes studied over the last 7 days</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-lg border border-white/5">
              <div className="w-2 h-2 rounded-full bg-rose-500" />
              <span className="text-xs font-medium text-slate-300">Focus Minutes</span>
            </div>
          </div>
          
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorMinutes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1A1A1A', 
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    fontSize: '12px'
                  }}
                  itemStyle={{ color: '#f43f5e' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="minutes" 
                  stroke="#f43f5e" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorMinutes)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Sessions */}
        <div className="glass-morphism rounded-[40px] p-8">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-black text-white uppercase italic tracking-tight">Recent Sessions</h3>
            <div className="w-8 h-8 bg-white/5 rounded-lg flex items-center justify-center border border-white/10">
              <Clock size={16} className="text-slate-500" />
            </div>
          </div>
          <div className="space-y-4">
            {sessions.slice(0, 5).map((session) => (
              <div key={session.id} className="flex items-center gap-4 p-4 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/[0.07] transition-colors group">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110",
                  session.type === 'deep-work' ? 'bg-rose-500/20 text-rose-500' : 
                  session.type === 'pomodoro' ? 'bg-amber-500/20 text-amber-500' : 
                  session.type === 'endless' ? 'bg-indigo-500/20 text-indigo-500' : 'bg-blue-500/20 text-blue-500'
                )}>
                  <Clock size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-black text-white truncate uppercase italic">{session.subject}</p>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{session.duration}m • {format(session.startTime, 'MMM d, h:mm a')}</p>
                </div>
              </div>
            ))}
            {sessions.length === 0 && (
              <div className="text-center py-12">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">No sessions recorded yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Scientific Performance Module */}
      <div className="glass-morphism rounded-[40px] p-10 relative overflow-hidden border border-white/5 bg-gradient-to-br from-indigo-500/5 via-transparent to-emerald-500/5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-12">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 shadow-lg shadow-indigo-500/10">
              <Sparkles className="text-indigo-400 w-7 h-7" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter">Neural Optimization</h3>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">Circadian Rhythm Alignment Analysis</p>
            </div>
          </div>
          
          <div className="flex items-center gap-8 bg-white/5 px-6 py-3 rounded-2xl border border-white/10">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
              <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Personal Peak</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-indigo-500/40" />
              <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Scientific Baseline</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2">
            <div className="flex items-end gap-2 h-64 mb-6 relative">
              {/* Grid Lines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
                {[0, 1, 2, 3].map(i => (
                  <div key={i} className="w-full h-px bg-white/10" />
                ))}
              </div>
              
              {hourlyFocus.map((h, i) => (
                <div key={i} className="flex-1 flex flex-col justify-end gap-1.5 h-full group relative z-10">
                  {/* Tooltip */}
                  <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-indigo-600 px-3 py-1.5 rounded-xl text-[10px] font-black text-white opacity-0 group-hover:opacity-100 transition-all scale-90 group-hover:scale-100 whitespace-nowrap z-30 shadow-xl border border-white/10">
                    {format12h(h.hour)} • {h.minutes}m Focus
                  </div>
                  
                  {/* Scientific Baseline */}
                  <div 
                    className={cn(
                      "w-full rounded-t-lg transition-all duration-1000 delay-100",
                      isScientificPeak(h.hour) ? "bg-indigo-500/20" : "bg-white/5"
                    )}
                    style={{ height: isScientificPeak(h.hour) ? '45%' : '10%' }}
                  />
                  {/* Personal Data */}
                  <motion.div 
                    initial={{ height: 0 }}
                    animate={{ height: `${Math.max(5, (h.minutes / (peakHour.minutes || 1)) * 100)}%` }}
                    className={cn(
                      "w-full rounded-t-lg transition-all duration-500",
                      h.hour === peakHour.hour && h.minutes > 0 ? "bg-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.4)]" : "bg-white/10"
                    )}
                    style={{ 
                      opacity: h.hour === peakHour.hour ? 1 : 0.4
                    }}
                  />
                  <span className={cn(
                    "text-[9px] font-black text-center mt-3 transition-colors",
                    h.hour === peakHour.hour ? "text-emerald-400" : "text-slate-600"
                  )}>{h.hour % 12 || 12}{h.hour < 12 ? 'a' : 'p'}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="glass-morphism rounded-[32px] p-8 border border-white/10 relative overflow-hidden group">
              <div className="relative z-10">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Neural Peak Window</p>
                <h4 className="text-4xl font-black text-white italic uppercase tracking-tighter mb-6">{peakTimeLabel}</h4>
                
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Focus Intensity</p>
                    <p className="text-3xl font-black text-emerald-500 italic">{Math.min(100, Math.floor((peakHour.minutes / 60) * 100))}%</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Link Status</p>
                    <p className="text-xs font-black text-white uppercase tracking-widest mt-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full w-fit">Optimized</p>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-4 -right-4 text-6xl font-black text-white/[0.02] italic tracking-tighter group-hover:text-white/[0.05] transition-colors">
                PEAK
              </div>
            </div>

            <div className="bg-indigo-500/5 rounded-[32px] p-8 border border-indigo-500/10 relative group">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-indigo-500/20 rounded-xl">
                  <Info size={18} className="text-indigo-400" />
                </div>
                <span className="text-xs font-black text-indigo-400 uppercase tracking-widest italic">Science Insight</span>
              </div>
              <p className="text-sm font-medium text-slate-400 leading-relaxed italic">
                "Neural plasticity is heightened during specific circadian windows. Your data indicates a <span className="text-white font-bold">{peakHour.hour === 10 || peakHour.hour === 11 || peakHour.hour === 17 || peakHour.hour === 18 ? 'perfect synchronization' : 'unique cognitive signature'}</span> compared to the standard 10 AM - 2 PM and 4 PM - 10 PM baselines."
              </p>
              <div className="mt-6 flex items-center gap-2 text-[10px] font-black text-indigo-500 uppercase tracking-widest">
                <span>Protocol: Chrono-Sync</span>
                <div className="w-1 h-1 rounded-full bg-indigo-500 animate-pulse" />
              </div>
            </div>
          </div>
        </div>

        <div className="absolute top-0 right-0 p-12 opacity-[0.03] pointer-events-none">
          <Activity size={200} />
        </div>
      </div>

      {/* Fresh Start Confirmation Modal */}
      <AnimatePresence>
        {showFreshStartConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowFreshStartConfirm(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md glass-morphism rounded-[40px] p-8 border border-white/10 shadow-2xl"
            >
              <div className="flex flex-col items-center text-center space-y-6">
                <div className="w-20 h-20 bg-amber-500/10 rounded-3xl flex items-center justify-center border border-amber-500/20">
                  <RefreshCw className="text-amber-500 w-10 h-10 animate-spin-slow" />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-white uppercase italic tracking-tight">Initiate Fresh Start?</h3>
                  <p className="text-slate-400 font-medium mt-2">
                    This will refresh all unfinished goals to their current period and CLEAR all incomplete revisions. This action is permanent.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4 w-full">
                  <button 
                    onClick={() => setShowFreshStartConfirm(false)}
                    className="px-6 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all border border-white/5"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => {
                      onFreshStart();
                      setShowFreshStartConfirm(false);
                    }}
                    className="px-6 py-4 bg-amber-500 text-black rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-all shadow-lg shadow-amber-500/20"
                  >
                    Confirm
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({ icon, label, value, trend }: { icon: React.ReactNode; label: string; value: string; trend: string }) {
  return (
    <div className="glass-morphism rounded-2xl sm:rounded-[32px] p-3.5 sm:p-6 hover:border-white/20 transition-all group relative overflow-hidden">
      <div className="w-8 h-8 sm:w-12 sm:h-12 bg-white/5 rounded-xl sm:rounded-2xl flex items-center justify-center mb-2.5 sm:mb-4 group-hover:scale-110 transition-transform border border-white/5">
        {React.cloneElement(icon as React.ReactElement, { size: 18, className: (icon as React.ReactElement).props.className })}
      </div>
      <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-500 truncate">{label}</p>
      <h4 className="text-base sm:text-2xl font-black text-white mt-1 italic uppercase tracking-tight truncate">{value}</h4>
      <p className="text-[8px] sm:text-[10px] font-black text-emerald-400 mt-1 sm:mt-2 uppercase tracking-widest flex items-center gap-1 truncate">
        <TrendingUp size={11} className="shrink-0" />
        <span className="truncate">{trend}</span>
      </p>
      <div className="absolute top-0 right-0 p-3 sm:p-4 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="w-1 h-1 rounded-full bg-white/20" />
      </div>
    </div>
  );
}
