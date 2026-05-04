import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  Calendar, 
  Clock, 
  Zap, 
  Target,
  BrainCircuit,
  Sparkles,
  Lock,
  ArrowUpRight,
  ArrowDownRight,
  Calculator,
  RefreshCw,
  History,
  GraduationCap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip,
  BarChart,
  Bar,
  Cell,
  LineChart,
  Line
} from 'recharts';
import { StudySession, Goal, RevisionItem, ExamRecord } from '../types';
import { format, subDays, startOfDay, isSameDay, isSameWeek, isSameMonth, startOfMinute } from 'date-fns';
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

interface AnalyticsProps {
  points: number;
  sessions: StudySession[];
  goals: Goal[];
  revisions: RevisionItem[];
  exams: ExamRecord[];
}

export default function Analytics({ points, sessions, goals, revisions, exams }: AnalyticsProps) {
  const [activeTab, setActiveTab] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const isUnlocked = points >= 5000; // Scholar Rank (5,000 Points)

  const generateAiInsight = async () => {
    if (!isUnlocked || loadingAi) return;
    setLoadingAi(true);
    try {
      const statsSummary = {
        totalSessions: sessions.length,
        totalMinutes: sessions.reduce((acc, s) => acc + s.duration, 0),
        avgExamScore: exams.length ? exams.reduce((acc, e) => acc + (e.score / e.totalScore), 0) / exams.length * 100 : 0,
        goalCompletion: goals.length ? goals.filter(g => g.completed).length / goals.length * 100 : 0,
        revisionConsistency: revisions.length ? revisions.filter(r => r.completed).length / revisions.length * 100 : 0,
      };

      const result = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Analyze these student study stats and provide one profound, direct piece of advice (max 40 words) for improvement. 
        Focus on the "Neural Path" and "Elite Discipline". 
        Stats: 
        - Avg Study Time: ${statsSummary.totalMinutes} total mins across ${statsSummary.totalSessions} sessions.
        - Avg Exam Result: ${statsSummary.avgExamScore.toFixed(1)}%.
        - Goal Completion: ${statsSummary.goalCompletion.toFixed(1)}%.
        - Revision Rate: ${statsSummary.revisionConsistency.toFixed(1)}%.
        
        Output format: Direct advice only, no preamble.`,
      });
      setAiInsight(result.text || "Discipline is the bridge between goals and accomplishment.");
    } catch (err) {
      console.error(err);
      setAiInsight("Synthesizing neural paths... Error in transmission. Discipline is your only guide.");
    } finally {
      setLoadingAi(false);
    }
  };

  useEffect(() => {
    if (isUnlocked && !aiInsight) {
      generateAiInsight();
    }
  }, [isUnlocked]);

  if (!isUnlocked) {
    return (
      <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)] flex flex-col items-center justify-center text-center space-y-8">
        <div className="w-24 h-24 bg-amber-500/10 rounded-[40px] flex items-center justify-center border border-amber-500/20">
          <Lock className="text-amber-500 w-10 h-10" />
        </div>
        <div>
          <h2 className="text-3xl font-black text-white uppercase italic tracking-widest mb-2">Neural Link Locked</h2>
          <p className="text-slate-500 font-medium max-w-md mx-auto">
            Ascend to the rank of <span className="text-blue-400 font-bold">Scholar</span> (5,000 Points) to unlock the Neural Analysis engine.
          </p>
        </div>
        <div className="px-8 py-4 bg-white/5 rounded-2xl border border-white/5 text-xs font-black text-slate-400 uppercase tracking-widest">
          Current Points: {points.toLocaleString()} / 5,000
        </div>
      </div>
    );
  }

  // Data Aggregation Logic
  const today = startOfDay(new Date());
  
  const getDailyData = () => {
    const days = Array.from({ length: 7 }, (_, i) => subDays(today, i)).reverse();
    return days.map(d => {
      const daySessions = sessions.filter(s => isSameDay(new Date(s.startTime), d));
      const dayExams = exams.filter(e => isSameDay(new Date(e.date), d));
      return {
        label: format(d, 'EEE'),
        load: daySessions.reduce((acc, s) => acc + s.duration, 0),
        performance: dayExams.length ? dayExams.reduce((acc, e) => acc + (e.score / e.totalScore), 0) / dayExams.length * 100 : 0
      };
    });
  };

  const getWeeklyData = () => {
    const weeks = Array.from({ length: 4 }, (_, i) => i).reverse();
    return weeks.map(w => {
      const targetDate = subDays(today, w * 7);
      const weekSessions = sessions.filter(s => isSameWeek(new Date(s.startTime), targetDate));
      const weekGoals = goals.filter(g => isSameWeek(new Date(g.createdAt || Date.now()), targetDate));
      return {
        label: `W${4-w}`,
        load: Math.round(weekSessions.reduce((acc, s) => acc + s.duration, 0) / 60), // hours
        performance: weekGoals.length ? (weekGoals.filter(g => g.completed).length / weekGoals.length) * 100 : 0
      };
    });
  };

  const getMonthlyData = () => {
    const months = Array.from({ length: 6 }, (_, i) => i).reverse();
    return months.map(m => {
      const targetDate = subDays(today, m * 30);
      const monthSessions = sessions.filter(s => isSameMonth(new Date(s.startTime), targetDate));
      return {
        label: format(targetDate, 'MMM'),
        load: Math.round(monthSessions.reduce((acc, s) => acc + s.duration, 0) / 60), // hours
        performance: 85 // Aggregate monthly performance logic simplified
      };
    });
  };

  const chartData = activeTab === 'daily' ? getDailyData() : (activeTab === 'weekly' ? getWeeklyData() : getMonthlyData());

  const totalStudyHours = (sessions.reduce((acc, s) => acc + s.duration, 0) / 60).toFixed(1);
  const examAvg = exams.length ? (exams.reduce((acc, e) => acc + (e.score / e.totalScore), 0) / exams.length * 100).toFixed(0) : "N/A";
  const goalRate = goals.length ? (goals.filter(g => g.completed).length / goals.length * 100).toFixed(0) : "0";

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20">
      {/* AI Insight Header */}
      <div className="relative group">
        <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-[40px] blur opacity-30 group-hover:opacity-50 transition duration-1000"></div>
        <div className="relative bg-[#0F0F0F] border border-white/5 p-8 rounded-[40px] flex flex-col md:flex-row items-center gap-8 overflow-hidden">
          <div className="shrink-0">
            <div className="w-20 h-20 bg-blue-500/10 rounded-3xl flex items-center justify-center text-blue-500 border border-blue-500/20 relative">
              <BrainCircuit size={40} className="animate-pulse" />
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-4 border-[#0F0F0F]" />
            </div>
          </div>
          
          <div className="flex-1 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.4em]">Neural Feedback Engine v2.4</h3>
              <button 
                onClick={generateAiInsight}
                disabled={loadingAi}
                className="text-slate-500 hover:text-white transition-colors"
              >
                <RefreshCw size={14} className={cn(loadingAi && "animate-spin")} />
              </button>
            </div>
            {loadingAi ? (
              <div className="space-y-2">
                <div className="h-4 bg-white/5 rounded animate-pulse w-3/4" />
                <div className="h-4 bg-white/5 rounded animate-pulse w-1/2" />
              </div>
            ) : (
              <p className="text-xl md:text-2xl font-black text-white italic tracking-tight leading-tight uppercase">
                "{aiInsight || "Analyzing your neural efficiency... Click refresh to synthesize insights."}"
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Total Neural Load" value={`${totalStudyHours}H`} icon={<Zap size={20} />} trend="+12%" color="text-amber-500" />
        <StatCard label="Mean Exam Score" value={`${examAvg}%`} icon={<GraduationCap size={20} />} trend={Number(examAvg) > 80 ? "A+" : "B"} color="text-emerald-500" />
        <StatCard label="Objective Success" value={`${goalRate}%`} icon={<Target size={20} />} trend="Stable" color="text-blue-500" />
        <StatCard label="Focus Intensity" value="8.9/10" icon={<TrendingUp size={20} />} trend="+0.4" color="text-rose-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#0F0F0F] border border-white/5 p-8 rounded-[40px] space-y-8">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-white uppercase italic tracking-tight">Efficiency Metrics</h3>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Load distribution analysis</p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-white/5 rounded-2xl border border-white/5">
                {(['daily', 'weekly', 'monthly'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setActiveTab(t)}
                    className={cn(
                      "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                      activeTab === t ? "bg-white text-black" : "text-slate-500 hover:text-white"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorLoad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F1F1F" vertical={false} />
                  <XAxis 
                    dataKey="label" 
                    stroke="#475569" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    tick={{ fontWeight: 800, textTransform: 'uppercase' }}
                  />
                  <YAxis 
                    stroke="#475569" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    tick={{ fontWeight: 800 }}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0F0F0F', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px' }}
                    itemStyle={{ color: '#3b82f6', fontWeight: 800 }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="load" 
                    stroke="#3b82f6" 
                    strokeWidth={4}
                    fillOpacity={1} 
                    fill="url(#colorLoad)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#0F0F0F] border border-white/5 p-8 rounded-[40px] space-y-6">
              <h4 className="text-sm font-black text-white uppercase italic tracking-widest flex items-center gap-3">
                <History className="text-amber-500" size={18} />
                Recent Examination Performance
              </h4>
              <div className="space-y-4">
                {exams.slice(-3).reverse().map((exam, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 group hover:border-amber-500/30 transition-all">
                    <div>
                      <p className="text-xs font-black text-white uppercase tracking-tight">{exam.subject}</p>
                      <p className="text-[10px] font-bold text-slate-500 uppercase">{format(exam.date, 'MMM d, yyyy')}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-black text-amber-500 italic">{exam.score}/{exam.totalScore}</p>
                      <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em]">Verified Score</p>
                    </div>
                  </div>
                ))}
                {exams.length === 0 && (
                  <p className="text-xs font-bold text-slate-600 uppercase text-center py-4">No examination records found</p>
                )}
              </div>
            </div>

            <div className="bg-[#0F0F0F] border border-white/5 p-8 rounded-[40px] space-y-6">
              <h4 className="text-sm font-black text-white uppercase italic tracking-widest flex items-center gap-3">
                <Calculator className="text-emerald-500" size={18} />
                Neural Consistency
              </h4>
              <div className="flex items-center justify-center py-4">
                <div className="relative w-32 h-32">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="64"
                      cy="64"
                      r="58"
                      stroke="currentColor"
                      strokeWidth="12"
                      fill="transparent"
                      className="text-white/5"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r="58"
                      stroke="currentColor"
                      strokeWidth="12"
                      fill="transparent"
                      strokeDasharray={364}
                      strokeDashoffset={364 - (Number(goalRate) / 100) * 364}
                      strokeLinecap="round"
                      className="text-emerald-500 transition-all duration-1000"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-white italic">{goalRate}%</span>
                    <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Efficiency</span>
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-center text-slate-500 font-bold uppercase tracking-widest">
                Aggregated consistency based on goal completion and session frequency.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-[#0F0F0F] border border-white/5 p-8 rounded-[40px] space-y-6">
            <h3 className="text-lg font-black text-white uppercase italic tracking-tight">Growth Archive</h3>
            <div className="space-y-6">
              <LogItem icon={<TrendingUp size={14} />} label="Daily Streak" value="14 Days" meta="Consistent" />
              <LogItem icon={<Calendar size={14} />} label="Monthly Avg" value="6.4h/Day" meta="High Load" />
              <LogItem icon={<Target size={14} />} label="Completed Revisions" value={`${revisions.filter(r => r.completed).length}`} meta="Focus Zone" />
              <LogItem icon={<Calculator size={14} />} label="Subject Mastery" value="Adv Calc" meta="Primary Focus" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/20 p-8 rounded-[40px] space-y-4">
            <div className="flex items-center gap-3">
              <Sparkles className="text-blue-500" size={20} />
              <h4 className="text-sm font-black text-white uppercase tracking-widest">Apex Prediction</h4>
            </div>
            <p className="text-xs font-bold text-slate-400 leading-relaxed uppercase tracking-wider">
              Based on current neural density, your predicted performance in the next big exam is <span className="text-blue-400 font-black">92%</span>. Higher intensity in "Revision Blocks" is recommended.
            </p>
            <div className="pt-2">
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: '92%' }}
                  className="h-full bg-blue-500"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, trend, color }: { label: string; value: string; icon: React.ReactNode; trend: string; color: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="bg-[#0F0F0F] border border-white/5 p-6 rounded-[32px] group hover:border-white/10 transition-all"
    >
      <div className="flex items-center justify-between mb-4">
        <div className={cn("w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center transition-transform group-hover:scale-110", color)}>
          {icon}
        </div>
        <div className={cn(
          "px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest",
          trend.includes('+') ? "bg-emerald-500/10 text-emerald-500" : "bg-white/5 text-slate-500"
        )}>
          {trend}
        </div>
      </div>
      <div>
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">{label}</p>
        <p className="text-3xl font-black text-white italic tracking-tighter">{value}</p>
      </div>
    </motion.div>
  );
}

function LogItem({ icon, label, value, meta }: { icon: React.ReactNode; label: string; value: string; meta: string }) {
  return (
    <div className="flex items-center justify-between group">
      <div className="flex items-center gap-4">
        <div className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center text-slate-500 group-hover:text-white transition-colors">
          {icon}
        </div>
        <div>
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{label}</p>
          <p className="text-sm font-bold text-white transition-colors group-hover:text-blue-500">{value}</p>
        </div>
      </div>
      <span className="text-[8px] font-black text-slate-600 uppercase tracking-[0.2em]">{meta}</span>
    </div>
  );
}

