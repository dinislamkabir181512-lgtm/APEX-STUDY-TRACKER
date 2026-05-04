import React, { useState } from 'react';
import { 
  GraduationCap, 
  Trophy, 
  TrendingUp, 
  Calendar, 
  Target, 
  ChevronRight, 
  AlertCircle,
  Sparkles,
  Brain,
  Zap,
  BarChart3,
  Plus,
  History
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { ExamRecord, Goal, Holiday } from '../types';
import { format, isToday, getDay, startOfDay, endOfDay, subDays, isSameDay, setDay, isWithinInterval } from 'date-fns';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip,
  AreaChart,
  Area
} from 'recharts';

interface ExamsProps {
  exams: ExamRecord[];
  addExam: (exam: Omit<ExamRecord, 'id'>) => void;
  goals: Goal[];
  holidays: Holiday[];
}

const EXAM_TIPS = [
  "Active Recall: Test yourself frequently instead of just re-reading notes.",
  "Spaced Repetition: Review concepts at increasing intervals to improve long-term retention.",
  "Feynman Technique: Explain complex topics in simple terms to identify gaps in your knowledge.",
  "Pomodoro Technique: Study in 25-minute bursts with 5-minute breaks to maintain high focus.",
  "Interleaving: Mix different subjects or topics during a single study session.",
  "Sleep is Key: Your brain consolidates memories during sleep. Aim for 7-9 hours.",
  "Hydration & Nutrition: Brain function is highly dependent on proper hydration and glucose levels.",
  "Practice Papers: Simulate exam conditions to build stamina and reduce anxiety."
];

export default function Exams({ exams, addExam, goals, holidays }: ExamsProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [score, setScore] = useState('');
  const [totalScore, setTotalScore] = useState('');
  const [subject, setSubject] = useState('');
  const [notes, setNotes] = useState('');
  const [examDate, setExamDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedType, setSelectedType] = useState<'regular' | 'top'>('regular');

  const today = new Date();
  const dayOfWeek = getDay(today); // 0 = Sunday, 1 = Monday, 3 = Wednesday, 4 = Thursday, 5 = Friday
  const isExamDay = dayOfWeek === 1 || dayOfWeek === 4 || dayOfWeek === 5;
  const examType = dayOfWeek === 5 ? 'top' : 'regular';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!score || !totalScore || !subject) return;

    addExam({
      date: new Date(examDate).getTime(),
      score: parseFloat(score),
      totalScore: parseFloat(totalScore),
      type: isExamDay ? examType : selectedType,
      subject,
      notes: notes || undefined
    });

    setScore('');
    setTotalScore('');
    setSubject('');
    setNotes('');
    setExamDate(format(new Date(), 'yyyy-MM-dd'));
    setShowAddModal(false);
  };

  const sortedExams = [...exams].sort((a, b) => a.date - b.date);
  const chartData = sortedExams.map(e => ({
    date: format(e.date, 'MMM d'),
    percentage: (e.score / e.totalScore) * 100,
    type: e.type
  }));

  const lastExam = sortedExams[sortedExams.length - 1];
  const secondLastExam = sortedExams[sortedExams.length - 2];
  
  const currentPercentage = lastExam ? (lastExam.score / lastExam.totalScore) * 100 : 0;
  const previousPercentage = secondLastExam ? (secondLastExam.score / secondLastExam.totalScore) * 100 : 0;
  const progression = lastExam && secondLastExam ? currentPercentage - previousPercentage : 0;

  // Check if user completed goals for the specific prep days of the current/next exam
  const checkGoalCompletion = () => {
    const day = getDay(today);
    let p1, p2;
    let label = "";
    
    // New Schedule: 
    // Monday Exam -> Prep: Sat, Sun
    // Thursday Exam -> Prep: Tue, Wed
    // Friday Big Exam -> Prep: Sat to Thu
    
    if (day === 6 || day === 0 || day === 1) { // Sat, Sun, Mon
      p1 = setDay(today, 6); // Saturday
      p2 = setDay(today, 0); // Sunday
      label = "Saturday-Sunday Prep";
    } else if (day >= 2 && day <= 4) { // Tue, Wed, Thu
      p1 = setDay(today, 2); // Tuesday
      p2 = setDay(today, 3); // Wednesday
      label = "Tuesday-Wednesday Prep";
    } else { // Fri
      // User said Sat to Thu for Friday. We'll check Wed/Thu as the final critical blocks
      p1 = setDay(today, 3); // Wednesday
      p2 = setDay(today, 4); // Thursday
      label = "Sat-Thu Marathon Prep";
    }

    const prep1 = startOfDay(p1);
    const prep2 = startOfDay(p2);
    
    const prep1Goals = goals.filter(g => isSameDay(new Date(g.dueDate), prep1));
    const prep2Goals = goals.filter(g => isSameDay(new Date(g.dueDate), prep2));
    
    const isPrep1Holiday = holidays.some(h => 
      isWithinInterval(prep1, { start: startOfDay(h.startDate), end: endOfDay(h.endDate) })
    );
    const isPrep2Holiday = holidays.some(h => 
      isWithinInterval(prep2, { start: startOfDay(h.startDate), end: endOfDay(h.endDate) })
    );

    const prep1Completed = isPrep1Holiday || (prep1Goals.length > 0 && prep1Goals.every(g => g.completed));
    const prep2Completed = isPrep2Holiday || (prep2Goals.length > 0 && prep2Goals.every(g => g.completed));
    
    return { 
      yesterdayCompleted: prep2Completed, 
      dayBeforeYesterdayCompleted: prep1Completed,
      yesterdayName: format(prep2, 'EEEE'),
      dayBeforeYesterdayName: format(prep1, 'EEEE'),
      isPrep1Holiday,
      isPrep2Holiday,
      prepLabel: label
    };
  };

  const { 
    yesterdayCompleted, 
    dayBeforeYesterdayCompleted, 
    yesterdayName, 
    dayBeforeYesterdayName,
    isPrep1Holiday,
    isPrep2Holiday,
    prepLabel
  } = checkGoalCompletion();
  const readyForExam = yesterdayCompleted && dayBeforeYesterdayCompleted;

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-4xl font-black text-white tracking-tight uppercase italic flex items-center gap-4">
            <GraduationCap className="text-indigo-500 w-10 h-10" />
            Exam <span className="text-indigo-500">Analytics</span>
          </h2>
          <p className="text-slate-500 font-medium mt-1">Track your progression and optimize your performance</p>
        </div>
        
        <button 
          onClick={() => setShowAddModal(true)}
          className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-2xl shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-3 group"
        >
          <Plus size={20} className="group-hover:rotate-90 transition-transform" />
          {isExamDay ? 'LOG EXAM SCORE' : 'LOG MANUAL EXAM'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Status Card */}
        <div className="lg:col-span-2 bg-[#0F0F0F] border border-white/5 p-8 rounded-[40px] relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-12 opacity-[0.03] pointer-events-none group-hover:opacity-[0.05] transition-opacity">
            <Target size={200} />
          </div>
          
          <div className="relative z-10 space-y-8">
            <div className="flex items-center gap-4">
              <div className={cn(
                "w-12 h-12 rounded-2xl flex items-center justify-center border",
                isExamDay ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-400" : "bg-slate-500/10 border-slate-500/20 text-slate-400"
              )}>
                <Calendar size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black text-white uppercase italic">Current Status</h3>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                  {isExamDay ? `${examType === 'top' ? 'FRIDAY BIG EXAM' : (dayOfWeek === 1 ? 'MONDAY EXAM' : 'THURSDAY EXAM')} DAY` : 'PREPARATION PHASE'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">{prepLabel}</span>
                  <span className="text-sm font-black text-white">{(yesterdayCompleted ? 50 : 0) + (dayBeforeYesterdayCompleted ? 50 : 0)}%</span>
                </div>
                <div className="h-3 bg-white/5 rounded-full overflow-hidden border border-white/5">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(yesterdayCompleted ? 50 : 0) + (dayBeforeYesterdayCompleted ? 50 : 0)}%` }}
                    className="h-full bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.5)]"
                  />
                </div>
                  <div className={cn(
                    "flex-1 p-4 rounded-2xl border flex flex-col items-center gap-2 transition-all",
                    dayBeforeYesterdayCompleted ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-white/5 border-white/5 text-slate-600"
                  )}>
                    <Brain size={20} />
                    <span className="text-[10px] font-black uppercase tracking-widest">{dayBeforeYesterdayName}</span>
                    {isPrep1Holiday && <span className="text-[8px] font-bold uppercase text-emerald-500/60 tracking-tighter">Holiday</span>}
                  </div>
                  <div className={cn(
                    "flex-1 p-4 rounded-2xl border flex flex-col items-center gap-2 transition-all",
                    yesterdayCompleted ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-white/5 border-white/5 text-slate-600"
                  )}>
                    <Zap size={20} />
                    <span className="text-[10px] font-black uppercase tracking-widest">{yesterdayName}</span>
                    {isPrep2Holiday && <span className="text-[8px] font-bold uppercase text-emerald-500/60 tracking-tighter">Holiday</span>}
                  </div>
              </div>

              <div className="bg-white/5 rounded-3xl p-6 border border-white/5 flex flex-col justify-center text-center space-y-2">
                {isExamDay ? (
                  readyForExam ? (
                    <>
                      <Sparkles className="text-indigo-400 w-8 h-8 mx-auto mb-2" />
                      <p className="text-lg font-black text-white uppercase italic">Ready for Battle</p>
                      <p className="text-xs font-medium text-slate-500">You've completed your prep. Log your score when finished.</p>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="text-amber-400 w-8 h-8 mx-auto mb-2" />
                      <p className="text-lg font-black text-white uppercase italic">Incomplete Prep</p>
                      <p className="text-xs font-medium text-slate-500">You missed some goals in the last 2 days. Focus harder next time!</p>
                    </>
                  )
                ) : (
                  <>
                    <History className="text-slate-500 w-8 h-8 mx-auto mb-2" />
                    <p className="text-lg font-black text-white uppercase italic">Next Exam</p>
                    <p className="text-xs font-medium text-slate-500">
                      {dayOfWeek === 2 || dayOfWeek === 3 ? 'Thursday' : 'Monday'}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Progression Card */}
        <div className="bg-[#0F0F0F] border border-white/5 p-8 rounded-[40px] flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <TrendingUp size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black text-white uppercase italic">Progression</h3>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Performance Analysis</p>
              </div>
            </div>

            <div className="space-y-8">
              <div>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Current Average</p>
                <div className="flex items-end gap-3">
                  <span className="text-5xl font-black text-white italic">
                    {exams.length > 0 ? Math.round(exams.reduce((acc, e) => acc + (e.score / e.totalScore), 0) / exams.length * 100) : 0}%
                  </span>
                  {progression !== 0 && (
                    <span className={cn(
                      "text-sm font-black mb-2 flex items-center gap-1",
                      progression > 0 ? "text-emerald-500" : "text-rose-500"
                    )}>
                      {progression > 0 ? '+' : ''}{Math.round(progression)}%
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                  <div className="flex items-center gap-3">
                    <Trophy size={16} className="text-amber-400" />
                    <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Top Score</span>
                  </div>
                  <span className="text-sm font-black text-white">
                    {exams.length > 0 ? Math.max(...exams.map(e => Math.round((e.score / e.totalScore) * 100))) : 0}%
                  </span>
                </div>
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                  <div className="flex items-center gap-3">
                    <BarChart3 size={16} className="text-indigo-400" />
                    <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Exams Taken</span>
                  </div>
                  <span className="text-sm font-black text-white">{exams.length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Chart */}
        <div className="lg:col-span-2 bg-[#0F0F0F] border border-white/5 p-8 rounded-[40px] space-y-6">
          <h3 className="text-lg font-black text-white uppercase italic tracking-tight">Performance Timeline</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F1F1F" vertical={false} />
                <XAxis 
                  dataKey="date" 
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
                  domain={[0, 100]}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0F0F0F', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px' }}
                  itemStyle={{ color: '#6366f1', fontWeight: 800 }}
                />
                <Area 
                  type="monotone" 
                  dataKey="percentage" 
                  stroke="#6366f1" 
                  strokeWidth={4}
                  fillOpacity={1} 
                  fill="url(#colorScore)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tips */}
        <div className="bg-[#0F0F0F] border border-white/5 p-8 rounded-[40px] space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
              <Sparkles size={20} />
            </div>
            <h3 className="text-lg font-black text-white uppercase italic tracking-tight">Mastery Tips</h3>
          </div>
          
          <div className="space-y-4">
            {EXAM_TIPS.slice(0, 5).map((tip, i) => (
              <div key={i} className="flex gap-4 p-4 bg-white/5 rounded-2xl border border-white/5 group hover:bg-white/[0.07] transition-all">
                <div className="mt-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 group-hover:scale-150 transition-transform" />
                </div>
                <p className="text-xs font-medium text-slate-400 leading-relaxed">{tip}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add Exam Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-[#0F0F0F] border border-white/10 rounded-[40px] p-8 shadow-2xl"
            >
              <h3 className="text-2xl font-black text-white uppercase italic mb-6">Log Exam Score</h3>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Subject</label>
                  <input 
                    type="text" 
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Advanced Mathematics"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50 transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Exam Date</label>
                    <input 
                      type="date" 
                      required
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-indigo-500/50 transition-all [color-scheme:dark]"
                    />
                  </div>
                  {!isExamDay && (
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Exam Type</label>
                      <select 
                        value={selectedType}
                        onChange={(e) => setSelectedType(e.target.value as 'regular' | 'top')}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-indigo-500/50 transition-all appearance-none"
                      >
                        <option value="regular" className="bg-[#0F0F0F]">Regular</option>
                        <option value="top" className="bg-[#0F0F0F]">Top Exam</option>
                      </select>
                    </div>
                  )}
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Your Score</label>
                    <input 
                      type="number" 
                      required
                      value={score}
                      onChange={(e) => setScore(e.target.value)}
                      placeholder="85"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Total Score</label>
                    <input 
                      type="number" 
                      required
                      value={totalScore}
                      onChange={(e) => setTotalScore(e.target.value)}
                      placeholder="100"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Notes (Optional)</label>
                  <textarea 
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="What went well? What was difficult?"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50 transition-all h-24 resize-none"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-4 bg-white/5 text-slate-400 font-black rounded-2xl border border-white/5 hover:bg-white/10 transition-all"
                  >
                    CANCEL
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-lg shadow-indigo-500/20 hover:bg-indigo-500 transition-all"
                  >
                    SAVE RECORD
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
