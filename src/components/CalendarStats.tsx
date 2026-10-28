import React, { useState, useMemo } from 'react';
import { 
  Calendar as CalendarIcon, 
  Flame, 
  Zap, 
  Clock, 
  Target, 
  TrendingUp, 
  Award, 
  Sparkles, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  BarChart3, 
  Activity, 
  Compass, 
  Layers, 
  Sun, 
  Moon, 
  Sunrise, 
  Sunset,
  Info,
  CalendarDays,
  ShieldCheck,
  Trophy,
  ArrowRight
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Cell, 
  PieChart as RechartsPie, 
  Pie 
} from 'recharts';
import { 
  format, 
  startOfDay, 
  endOfDay, 
  startOfWeek, 
  endOfWeek, 
  startOfMonth, 
  endOfMonth, 
  startOfYear, 
  endOfYear, 
  eachDayOfInterval, 
  isSameDay, 
  isSameMonth, 
  isToday, 
  addDays, 
  subDays, 
  addWeeks, 
  subWeeks, 
  addMonths, 
  subMonths, 
  addYears, 
  subYears, 
  getDay, 
  getDate, 
  getMonth, 
  getYear, 
  getDaysInMonth 
} from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { StudySession, Goal, ExamRecord, RevisionItem, UserStats } from '../types';

interface CalendarStatsProps {
  sessions: StudySession[];
  goals: Goal[];
  revisions: RevisionItem[];
  exams: ExamRecord[];
  stats: UserStats;
}

type PeriodMode = 'day' | 'week' | 'month' | 'year';

interface PassionTier {
  level: number;
  nameEn: string;
  nameBn: string;
  color: string;
  bgColor: string;
  borderColor: string;
  glowColor: string;
  icon: string;
  minMinutes: number;
  minEfficiency: number;
  descriptionEn: string;
  descriptionBn: string;
}

const PASSION_TIERS: PassionTier[] = [
  {
    level: 5,
    nameEn: 'Apex Transcendence',
    nameBn: 'শীর্ষ পরম নিষ্ঠা',
    color: 'text-rose-400',
    bgColor: 'bg-rose-500/20',
    borderColor: 'border-rose-500/50',
    glowColor: 'shadow-[0_0_25px_rgba(244,63,94,0.4)]',
    icon: '🌋',
    minMinutes: 480, // 8+ hours
    minEfficiency: 85,
    descriptionEn: 'Divine, unbroken focus with maximum deep-work density and elite syllabus mastery.',
    descriptionBn: 'সর্বোচ্চ গভীর মনোযোগ, উচ্চ একাগ্রতা এবং অসাধারণ অধ্যয়ন কার্যকারিতা।'
  },
  {
    level: 4,
    nameEn: 'Overdrive Blaze',
    nameBn: 'তীব্র তেজস্বিতা',
    color: 'text-orange-400',
    bgColor: 'bg-orange-500/20',
    borderColor: 'border-orange-500/50',
    glowColor: 'shadow-[0_0_20px_rgba(249,115,22,0.35)]',
    icon: '🔥',
    minMinutes: 360, // 6+ hours
    minEfficiency: 70,
    descriptionEn: 'High-octane academic drive. Consistently outpacing competitive benchmarks.',
    descriptionBn: 'উচ্চ ক্ষমতাসম্পন্ন পড়াশোনার গতি ও গভীর একাগ্রতা।'
  },
  {
    level: 3,
    nameEn: 'Sustained Momentum',
    nameBn: 'উচ্চ গতিশীলতা',
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/20',
    borderColor: 'border-amber-500/40',
    glowColor: 'shadow-[0_0_15px_rgba(245,158,11,0.25)]',
    icon: '⚡',
    minMinutes: 240, // 4+ hours
    minEfficiency: 50,
    descriptionEn: 'Solid discipline, regular study rhythm, and consistent goal execution.',
    descriptionBn: 'দৃঢ় শৃঙ্খলা, নিয়মিত পড়াশোনা এবং লক্ষ্য অর্জনের ধারাবাহিকতা।'
  },
  {
    level: 2,
    nameEn: 'Active Spark',
    nameBn: 'সক্রিয় উদ্যম',
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/15',
    borderColor: 'border-emerald-500/30',
    glowColor: 'shadow-[0_0_10px_rgba(16,185,129,0.2)]',
    icon: '✨',
    minMinutes: 120, // 2+ hours
    minEfficiency: 30,
    descriptionEn: 'Healthy learning foundation with clear progress.',
    descriptionBn: 'সুস্থ অধ্যয়ন ভিত্তি এবং লক্ষণীয় অগ্রগতি।'
  },
  {
    level: 1,
    nameEn: 'Awakening Ignition',
    nameBn: 'প্রাথমিক সূচনা',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/15',
    borderColor: 'border-blue-500/30',
    glowColor: 'shadow-[0_0_8px_rgba(59,130,246,0.15)]',
    icon: '🌱',
    minMinutes: 1, // > 0 min
    minEfficiency: 1,
    descriptionEn: 'Initial momentum logged. Build up consistency block by block.',
    descriptionBn: 'পড়াশোনার সূচনা। ধীরে ধীরে সময় ও মনোযোগ বৃদ্ধি করুন।'
  },
  {
    level: 0,
    nameEn: 'Rest & Recovery',
    nameBn: 'বিশ্রাম ও পুনরুদ্ধার',
    color: 'text-slate-500',
    bgColor: 'bg-white/[0.02]',
    borderColor: 'border-white/5',
    glowColor: '',
    icon: '💤',
    minMinutes: 0,
    minEfficiency: 0,
    descriptionEn: 'No sessions recorded. Scheduled restorative period or recharge day.',
    descriptionBn: 'কোনো সেশন রেকর্ড করা হয়নি। মানসিক পুনরুজ্জীবনের সময়।'
  }
];

const translations = {
  en: {
    title: 'Passion & Study Efficiency Calendar',
    subtitle: 'Granular multi-dimensional time utilization matrix, passion heatmaps, and efficiency quotient',
    day: 'Day',
    week: 'Week',
    month: 'Month',
    year: 'Year',
    today: 'Today',
    timeUtilized: 'Time Utilized',
    wakingHours: 'Waking Hours Available (16h/day)',
    studyEfficiency: 'Study Day Efficiency',
    passionTier: 'Passion Level',
    productivityScore: 'Productivity Quotient',
    deepWorkRatio: 'Deep Focus Density',
    totalStudy: 'Total Study Time',
    sessionsCount: 'Sessions Completed',
    goalsCrushed: 'Goals Completed',
    dayViewTitle: '24-Hour Day Chrono Timeline',
    dayViewSub: 'Session-by-session distribution throughout the waking hours',
    hourlyIntensity: 'Hourly Study Intensity',
    weekViewTitle: 'Weekly Passion & Efficiency Matrix',
    weekViewSub: '7-day comparative utilization and intensity breakdown',
    monthViewTitle: 'Monthly Calendar & Passion Heatmap',
    monthViewSub: 'Interactive calendar with day-level efficiency indicators and audit view',
    yearViewTitle: '365-Day Annual Passion Matrix',
    yearViewSub: 'Comprehensive full-year consistency & intensity heatmap',
    timeUtilizationAnalysis: 'Time Utilization Analysis',
    howMuchUsed: 'How Much You Used Your Time',
    wakingTimeInvested: 'of waking hours dedicated to mastery',
    deepWork: 'Deep Work',
    pomodoro: 'Pomodoro',
    focusSessions: 'Focus Sessions',
    restUnused: 'Rest / Buffer',
    timeOfDayHeatmap: 'Time-of-Day Bio-Rhythm Heatmap',
    earlyMorning: 'Early Morning (05:00 - 09:00)',
    morning: 'Morning (09:00 - 13:00)',
    afternoon: 'Afternoon (13:00 - 17:00)',
    evening: 'Evening (17:00 - 21:00)',
    night: 'Night Owl (21:00 - 05:00)',
    subjectBreakdown: 'Subject Passion Allocation',
    selectedDayDetails: 'Detailed Audit for',
    clickDayToInspect: 'Click any day cell on the calendar to inspect its full chronological logs & metrics.',
    noSessionsDay: 'No study sessions recorded on this day.',
    mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun',
    peakDay: 'Peak Passion Day',
    avgDaily: 'Average Daily Study',
    activeDays: 'Active Study Days',
    yearStreak: 'Consistency Rate',
    coachVerdict: 'Sage AI Efficiency Verdict',
  },
  bn: {
    title: 'প্যাশন ও অধ্যয়ন দক্ষতা ক্যালেন্ডার',
    subtitle: 'বহুমাত্রিক সময় ব্যবহার ম্যাট্রিক্স, প্যাশন হিটম্যাপ এবং উৎপাদনশীলতা বিশ্লেষণ',
    day: 'দৈনিক',
    week: 'সাপ্তাহিক',
    month: 'মাসিক',
    year: 'বার্ষিক',
    today: 'আজ',
    timeUtilized: 'ব্যবহৃত সময়',
    wakingHours: 'জাগ্রত কর্মক্ষম সময় (১৬ ঘণ্টা/দিন)',
    studyEfficiency: 'অধ্যয়ন দিনের কার্যকারিতা',
    passionTier: 'প্যাশন স্তর',
    productivityScore: 'উৎপাদনশীলতা সূচক (PQ)',
    deepWorkRatio: 'গভীর মনোযোগ অনুপাত',
    totalStudy: 'মোট অধ্যয়ন সময়',
    sessionsCount: 'সম্পন্ন সেশন',
    goalsCrushed: 'অর্জিত লক্ষ্য',
    dayViewTitle: '২৪ ঘণ্টার সময়রেখা ও সেশন বিশ্লেষণ',
    dayViewSub: 'দিনের বিভিন্ন প্রহরে পড়াশোনার সুনির্দিষ্ট বণ্টন',
    hourlyIntensity: 'প্রতি ঘণ্টার অধ্যয়ন তীব্রতা',
    weekViewTitle: 'সাপ্তাহিক প্যাশন ও দক্ষতা ম্যাট্রিক্স',
    weekViewSub: '৭ দিনের তুলনামূলক সময় ব্যবহার ও তীব্রতা',
    monthViewTitle: 'মাসিক ক্যালেন্ডার ও প্যাশন হিটম্যাপ',
    monthViewSub: 'দৈনিক দক্ষতা সূচক এবং বিস্তারিত বিশ্লেষণ সংবলিত ক্যালেন্ডার',
    yearViewTitle: '৩৬৫ দিনের বার্ষিক প্যাশন ম্যাট্রিক্স',
    yearViewSub: 'সম্পূর্ণ বছরের ধারাবাহিকতা ও তীব্রতার হিটম্যাপ',
    timeUtilizationAnalysis: 'সময় ব্যবহার ও উৎপাদনশীলতা বিশ্লেষণ',
    howMuchUsed: 'আপনি আপনার সময়ের কতটুকু ব্যবহার করেছেন',
    wakingTimeInvested: 'জাগ্রত সময়ের জ্ঞানার্জনে নিয়োজিত অংশ',
    deepWork: 'ডিপ ওয়ার্ক (গভীর মনোযোগ)',
    pomodoro: 'পোমোডোরো',
    focusSessions: 'ফোকাস সেশন',
    restUnused: 'বিশ্রাম / অন্যান্য সময়',
    timeOfDayHeatmap: 'দৈনিক বায়ো-রিদম ও সেরা পড়ার সময়',
    earlyMorning: 'ভোর (০৫:০০ - ০৯:০০)',
    morning: 'সকাল (০৯:০০ - ১৩:০০)',
    afternoon: 'দুপুর (১৩:০০ - ১৭:০০)',
    evening: 'সন্ধ্যা (১৭:০০ - ২১:০০)',
    night: 'রাত (২১:০০ - ০৫:০০)',
    subjectBreakdown: 'বিষয়ভিত্তিক অধ্যয়ন বণ্টন',
    selectedDayDetails: 'নির্বাচিত দিনের বিস্তারিত অডিট:',
    clickDayToInspect: 'যে কোনো দিনের বিস্তারিত দেখতে ক্যালেন্ডারের ঘরে ক্লিক করুন।',
    noSessionsDay: 'এই দিনে কোনো পড়ার সেশন রেকর্ড করা হয়নি।',
    mon: 'সোম', tue: 'মঙ্গল', wed: 'বুধ', thu: 'বৃহঃ', fri: 'শুক্র', sat: 'শনি', sun: 'রবি',
    peakDay: 'সর্বোচ্চ প্যাশনের দিন',
    avgDaily: 'দৈনিক গড় অধ্যয়ন',
    activeDays: 'সক্রিয় অধ্যয়ন দিন',
    yearStreak: 'ধারাবাহিকতার হার',
    coachVerdict: 'Sage AI দক্ষতা পরামর্শ',
  }
};

export default function CalendarStats({
  sessions,
  goals,
  revisions,
  exams,
  stats
}: CalendarStatsProps) {
  const [period, setPeriod] = useState<PeriodMode>('month');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [inspectedDay, setInspectedDay] = useState<Date>(new Date());
  const [lang, setLang] = useState<'en' | 'bn'>('en');

  const t = translations[lang];

  // Helper to calculate passion tier from minutes & efficiency
  const getPassionTier = (minutes: number, efficiency: number): PassionTier => {
    if (minutes === 0) return PASSION_TIERS[5]; // Tier 0: Rest
    if (minutes >= 480 && efficiency >= 75) return PASSION_TIERS[0]; // Tier 5
    if (minutes >= 360 && efficiency >= 60) return PASSION_TIERS[1]; // Tier 4
    if (minutes >= 240 && efficiency >= 45) return PASSION_TIERS[2]; // Tier 3
    if (minutes >= 120 && efficiency >= 25) return PASSION_TIERS[3]; // Tier 2
    if (minutes > 0) return PASSION_TIERS[4]; // Tier 1
    return PASSION_TIERS[5];
  };

  // Helper to calculate a day's stats
  const getDayStats = (date: Date) => {
    const dayStart = startOfDay(date).getTime();
    const dayEnd = endOfDay(date).getTime();

    const daySessions = sessions.filter(s => s.startTime >= dayStart && s.startTime <= dayEnd);
    const totalMinutes = daySessions.reduce((acc, s) => acc + (s.duration || 0), 0);
    const deepWorkMinutes = daySessions.filter(s => s.type === 'deep-work').reduce((acc, s) => acc + s.duration, 0);
    const pomodoroMinutes = daySessions.filter(s => s.type === 'pomodoro').reduce((acc, s) => acc + s.duration, 0);
    const focusMinutes = daySessions.filter(s => s.type === 'focus' || s.type === 'endless').reduce((acc, s) => acc + s.duration, 0);

    // Waking hours available per day = 16 hours = 960 minutes
    const wakingMinutes = 960;
    const utilizationRate = Math.min(100, Math.round((totalMinutes / wakingMinutes) * 100));

    // Goals for this day
    const dayGoals = goals.filter(g => isSameDay(new Date(g.dueDate || g.createdAt), date));
    const completedGoals = dayGoals.filter(g => g.completed).length;
    const goalEfficiency = dayGoals.length > 0 ? (completedGoals / dayGoals.length) * 100 : (totalMinutes > 0 ? 80 : 0);

    // Deep work density ratio (0-100)
    const deepWorkRatio = totalMinutes > 0 ? Math.round((deepWorkMinutes / totalMinutes) * 100) : 0;

    // Efficiency quotient formula: Weighted blend of time utilization (50%), deep work ratio (30%), and goal accomplishment (20%)
    let efficiencyQuotient = 0;
    if (totalMinutes > 0) {
      const utilScore = Math.min(100, (totalMinutes / 480) * 100); // 8h = 100% volume
      efficiencyQuotient = Math.min(100, Math.round(utilScore * 0.5 + deepWorkRatio * 0.3 + goalEfficiency * 0.2));
    }

    const tier = getPassionTier(totalMinutes, efficiencyQuotient);

    return {
      date,
      sessions: daySessions,
      totalMinutes,
      totalHours: Number((totalMinutes / 60).toFixed(1)),
      deepWorkMinutes,
      pomodoroMinutes,
      focusMinutes,
      utilizationRate,
      deepWorkRatio,
      efficiencyQuotient,
      tier,
      dayGoals,
      completedGoals
    };
  };

  // Compute stats for current active period (Day / Week / Month / Year)
  const currentPeriodData = useMemo(() => {
    let startDate: Date;
    let endDate: Date;
    let wakingMinutes: number;

    if (period === 'day') {
      startDate = startOfDay(selectedDate);
      endDate = endOfDay(selectedDate);
      wakingMinutes = 960; // 16h
    } else if (period === 'week') {
      startDate = startOfWeek(selectedDate, { weekStartsOn: 1 });
      endDate = endOfWeek(selectedDate, { weekStartsOn: 1 });
      wakingMinutes = 960 * 7; // 6,720 min (112 hrs)
    } else if (period === 'month') {
      startDate = startOfMonth(selectedDate);
      endDate = endOfMonth(selectedDate);
      const daysInMonth = getDaysInMonth(selectedDate);
      wakingMinutes = 960 * daysInMonth;
    } else {
      startDate = startOfYear(selectedDate);
      endDate = endOfYear(selectedDate);
      wakingMinutes = 960 * 365; // 350,400 min
    }

    const periodSessions = sessions.filter(s => s.startTime >= startDate.getTime() && s.startTime <= endDate.getTime());
    const totalMinutes = periodSessions.reduce((acc, s) => acc + (s.duration || 0), 0);
    const deepWorkMinutes = periodSessions.filter(s => s.type === 'deep-work').reduce((acc, s) => acc + s.duration, 0);
    const pomodoroMinutes = periodSessions.filter(s => s.type === 'pomodoro').reduce((acc, s) => acc + s.duration, 0);
    const focusMinutes = periodSessions.filter(s => s.type === 'focus' || s.type === 'endless').reduce((acc, s) => acc + s.duration, 0);

    const utilizationRate = Math.min(100, Math.round((totalMinutes / wakingMinutes) * 100));
    const deepWorkRatio = totalMinutes > 0 ? Math.round((deepWorkMinutes / totalMinutes) * 100) : 0;

    // Period Goals
    const periodGoals = goals.filter(g => {
      const gDate = g.dueDate || g.createdAt;
      return gDate >= startDate.getTime() && gDate <= endDate.getTime();
    });
    const completedGoals = periodGoals.filter(g => g.completed).length;

    // Calculate daily average
    const daysInterval = eachDayOfInterval({ start: startDate, end: endDate });
    const dayStatsList = daysInterval.map(d => getDayStats(d));
    const activeDaysCount = dayStatsList.filter(d => d.totalMinutes > 0).length;

    // Average daily minutes on active days
    const avgDailyMinutes = activeDaysCount > 0 ? Math.round(totalMinutes / activeDaysCount) : 0;

    // Overall period efficiency
    const benchmarkTarget = period === 'day' ? 480 : (period === 'week' ? 480 * 6 : (period === 'month' ? 480 * 25 : 480 * 280));
    const volumeScore = Math.min(100, (totalMinutes / benchmarkTarget) * 100);
    const goalScore = periodGoals.length > 0 ? (completedGoals / periodGoals.length) * 100 : (totalMinutes > 0 ? 80 : 0);
    const efficiencyQuotient = totalMinutes > 0 
      ? Math.min(100, Math.round(volumeScore * 0.5 + deepWorkRatio * 0.3 + goalScore * 0.2)) 
      : 0;

    const overallTier = getPassionTier(
      period === 'day' ? totalMinutes : Math.round(totalMinutes / Math.max(1, daysInterval.length)),
      efficiencyQuotient
    );

    // Subject breakdown
    const subjectMap: Record<string, number> = {};
    periodSessions.forEach(s => {
      const subj = s.subject || 'General Mastery';
      subjectMap[subj] = (subjectMap[subj] || 0) + s.duration;
    });
    const subjectList = Object.entries(subjectMap)
      .map(([name, minutes]) => ({
        name,
        minutes,
        hours: Number((minutes / 60).toFixed(1)),
        percentage: totalMinutes > 0 ? Math.round((minutes / totalMinutes) * 100) : 0
      }))
      .sort((a, b) => b.minutes - a.minutes);

    // Time of Day Distribution (Bio-Rhythm)
    const timeOfDaySlots = {
      earlyMorning: 0, // 05:00 - 09:00
      morning: 0,      // 09:00 - 13:00
      afternoon: 0,    // 13:00 - 17:00
      evening: 0,      // 17:00 - 21:00
      night: 0         // 21:00 - 05:00
    };

    periodSessions.forEach(s => {
      const hour = new Date(s.startTime).getHours();
      if (hour >= 5 && hour < 9) timeOfDaySlots.earlyMorning += s.duration;
      else if (hour >= 9 && hour < 13) timeOfDaySlots.morning += s.duration;
      else if (hour >= 13 && hour < 17) timeOfDaySlots.afternoon += s.duration;
      else if (hour >= 17 && hour < 21) timeOfDaySlots.evening += s.duration;
      else timeOfDaySlots.night += s.duration;
    });

    return {
      startDate,
      endDate,
      totalMinutes,
      totalHours: Number((totalMinutes / 60).toFixed(1)),
      deepWorkMinutes,
      deepWorkHours: Number((deepWorkMinutes / 60).toFixed(1)),
      pomodoroMinutes,
      pomodoroHours: Number((pomodoroMinutes / 60).toFixed(1)),
      focusMinutes,
      focusHours: Number((focusMinutes / 60).toFixed(1)),
      wakingMinutes,
      wakingHours: Number((wakingMinutes / 60).toFixed(0)),
      utilizationRate,
      deepWorkRatio,
      efficiencyQuotient,
      overallTier,
      sessionsCount: periodSessions.length,
      periodGoals,
      completedGoals,
      activeDaysCount,
      totalDays: daysInterval.length,
      avgDailyMinutes,
      avgDailyHours: Number((avgDailyMinutes / 60).toFixed(1)),
      dayStatsList,
      subjectList,
      timeOfDaySlots
    };
  }, [sessions, goals, selectedDate, period]);

  // Navigation handlers
  const handlePrev = () => {
    if (period === 'day') setSelectedDate(prev => subDays(prev, 1));
    else if (period === 'week') setSelectedDate(prev => subWeeks(prev, 1));
    else if (period === 'month') setSelectedDate(prev => subMonths(prev, 1));
    else setSelectedDate(prev => subYears(prev, 1));
  };

  const handleNext = () => {
    if (period === 'day') setSelectedDate(prev => addDays(prev, 1));
    else if (period === 'week') setSelectedDate(prev => addWeeks(prev, 1));
    else if (period === 'month') setSelectedDate(prev => addMonths(prev, 1));
    else setSelectedDate(prev => addYears(prev, 1));
  };

  const handleToday = () => {
    setSelectedDate(new Date());
    setInspectedDay(new Date());
  };

  const inspectedDayStats = useMemo(() => getDayStats(inspectedDay), [inspectedDay, sessions, goals]);

  // Hourly intensity data for 24 hours of selected day (for Day view)
  const dayHourlyData = useMemo(() => {
    const hourly = Array.from({ length: 24 }, (_, i) => ({
      hour: `${i.toString().padStart(2, '0')}:00`,
      minutes: 0,
      deepWork: 0,
      pomodoro: 0,
      focus: 0
    }));

    const dayStart = startOfDay(selectedDate).getTime();
    const dayEnd = endOfDay(selectedDate).getTime();
    const daySessions = sessions.filter(s => s.startTime >= dayStart && s.startTime <= dayEnd);

    daySessions.forEach(s => {
      const h = new Date(s.startTime).getHours();
      hourly[h].minutes += s.duration;
      if (s.type === 'deep-work') hourly[h].deepWork += s.duration;
      else if (s.type === 'pomodoro') hourly[h].pomodoro += s.duration;
      else hourly[h].focus += s.duration;
    });

    return hourly;
  }, [selectedDate, sessions]);

  // Pie data for Time Utilization breakdown
  const utilizationPieData = [
    { name: lang === 'bn' ? 'ডিপ ওয়ার্ক' : 'Deep Work', value: currentPeriodData.deepWorkMinutes, color: '#f43f5e' },
    { name: lang === 'bn' ? 'পোমোডোরো' : 'Pomodoro', value: currentPeriodData.pomodoroMinutes, color: '#f59e0b' },
    { name: lang === 'bn' ? 'ফোকাস সেশন' : 'Focus Session', value: currentPeriodData.focusMinutes, color: '#8b5cf6' },
    { 
      name: lang === 'bn' ? 'বিশ্রাম / অন্যান্য' : 'Rest / Unused Waking Hours', 
      value: Math.max(0, currentPeriodData.wakingMinutes - currentPeriodData.totalMinutes), 
      color: '#262626' 
    }
  ];

  // Bio-rhythm bar chart data
  const bioRhythmData = [
    { name: lang === 'bn' ? 'ভোর (০৫-০৯)' : 'Early Morning', minutes: currentPeriodData.timeOfDaySlots.earlyMorning, color: '#06b6d4' },
    { name: lang === 'bn' ? 'সকাল (০৯-১৩)' : 'Morning', minutes: currentPeriodData.timeOfDaySlots.morning, color: '#10b981' },
    { name: lang === 'bn' ? 'দুপুর (১৩-১৭)' : 'Afternoon', minutes: currentPeriodData.timeOfDaySlots.afternoon, color: '#f59e0b' },
    { name: lang === 'bn' ? 'সন্ধ্যা (১৭-২১)' : 'Evening', minutes: currentPeriodData.timeOfDaySlots.evening, color: '#ec4899' },
    { name: lang === 'bn' ? 'রাত (২১-০৫)' : 'Night Owl', minutes: currentPeriodData.timeOfDaySlots.night, color: '#8b5cf6' }
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-16">
      
      {/* Top Header Card */}
      <div className="bg-[#0F0F0F] rounded-[32px] border border-white/5 p-6 md:p-8 shadow-2xl relative overflow-hidden">
        {/* Glow Accent */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-rose-500/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-purple-500/10 rounded-full blur-[90px] pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-500 shadow-lg shadow-rose-500/10">
                <Flame className="w-7 h-7 animate-pulse" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight uppercase italic flex items-center gap-3">
                  {t.title}
                </h1>
                <p className="text-xs md:text-sm text-slate-400 font-medium tracking-wide">
                  {t.subtitle}
                </p>
              </div>
            </div>
          </div>

          {/* Controls: Language + Period Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Language Switcher */}
            <div className="flex items-center bg-[#151515] p-1 rounded-2xl border border-white/5 shadow-inner">
              <button
                onClick={() => setLang('en')}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all",
                  lang === 'en'
                    ? "bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-md"
                    : "text-slate-500 hover:text-slate-300 border border-transparent"
                )}
              >
                🇬🇧 EN
              </button>
              <button
                onClick={() => setLang('bn')}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all",
                  lang === 'bn'
                    ? "bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-md"
                    : "text-slate-500 hover:text-slate-300 border border-transparent"
                )}
              >
                🇧🇩 বাংলা
              </button>
            </div>

            {/* Period Switcher: Day, Week, Month, Year */}
            <div className="flex items-center bg-[#151515] p-1.5 rounded-2xl border border-white/5 shadow-inner">
              {(['day', 'week', 'month', 'year'] as PeriodMode[]).map(mode => (
                <button
                  key={mode}
                  onClick={() => setPeriod(mode)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all",
                    period === mode
                      ? "bg-rose-500 text-white shadow-lg shadow-rose-500/25"
                      : "text-slate-400 hover:text-white"
                  )}
                >
                  {t[mode]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Date Navigator Bar */}
        <div className="mt-6 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/5 transition-all active:scale-95"
              title="Previous"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={handleToday}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-black text-slate-300 border border-white/5 transition-all uppercase tracking-wider"
            >
              {t.today}
            </button>
            <button
              onClick={handleNext}
              className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/5 transition-all active:scale-95"
              title="Next"
            >
              <ChevronRight size={18} />
            </button>

            <span className="text-sm md:text-base font-black text-white ml-2 tracking-wide">
              {period === 'day' && format(selectedDate, 'EEEE, MMMM dd, yyyy')}
              {period === 'week' && `Week ${format(currentPeriodData.startDate, 'MMM d')} – ${format(currentPeriodData.endDate, 'MMM d, yyyy')}`}
              {period === 'month' && format(selectedDate, 'MMMM yyyy')}
              {period === 'year' && format(selectedDate, 'yyyy')}
            </span>
          </div>

          {/* Active Period Overall Passion Badge */}
          <div className={cn(
            "flex items-center gap-2.5 px-4 py-2 rounded-2xl border text-xs font-black tracking-wider uppercase shadow-lg transition-all",
            currentPeriodData.overallTier.bgColor,
            currentPeriodData.overallTier.borderColor,
            currentPeriodData.overallTier.color,
            currentPeriodData.overallTier.glowColor
          )}>
            <span className="text-base">{currentPeriodData.overallTier.icon}</span>
            <span>
              {lang === 'bn' ? currentPeriodData.overallTier.nameBn : currentPeriodData.overallTier.nameEn}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-black/40 border border-white/10">
              Tier {currentPeriodData.overallTier.level}/5
            </span>
          </div>
        </div>
      </div>

      {/* Main KPI Row: 4 Master Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Metric 1: Time Utilized % */}
        <div className="bg-[#0F0F0F] rounded-3xl border border-white/5 p-6 shadow-xl relative overflow-hidden group hover:border-rose-500/30 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
              <Clock className="text-rose-500 w-4 h-4" />
              {t.timeUtilized}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-400 font-bold">
              {currentPeriodData.wakingHours}h {lang === 'bn' ? 'জাগ্রত' : 'Awake'}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-white tracking-tight">
              {currentPeriodData.utilizationRate}%
            </span>
            <span className="text-xs text-slate-400 font-medium">
              ({currentPeriodData.totalHours}h / {currentPeriodData.wakingHours}h)
            </span>
          </div>
          {/* Progress Bar */}
          <div className="w-full bg-white/5 rounded-full h-2 mt-4 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-rose-500 to-amber-500 h-full rounded-full transition-all duration-1000"
              style={{ width: `${currentPeriodData.utilizationRate}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            {lang === 'bn' ? '১৬ ঘণ্টা/দিন জাগ্রত কর্মক্ষম ভিত্তি অনুযায়ী' : 'Calculated against 16 productive waking hours/day'}
          </p>
        </div>

        {/* Metric 2: Study Day / Period Efficiency */}
        <div className="bg-[#0F0F0F] rounded-3xl border border-white/5 p-6 shadow-xl relative overflow-hidden group hover:border-amber-500/30 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
              <Zap className="text-amber-500 w-4 h-4" />
              {t.studyEfficiency}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 font-bold">
              PQ Index
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-white tracking-tight">
              {currentPeriodData.efficiencyQuotient}%
            </span>
            <span className="text-xs font-bold text-amber-400">
              {currentPeriodData.efficiencyQuotient >= 85 ? 'Grade S+' : (currentPeriodData.efficiencyQuotient >= 70 ? 'Grade A' : (currentPeriodData.efficiencyQuotient >= 50 ? 'Grade B' : 'Grade C'))}
            </span>
          </div>
          {/* Progress Bar */}
          <div className="w-full bg-white/5 rounded-full h-2 mt-4 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-amber-500 to-emerald-400 h-full rounded-full transition-all duration-1000"
              style={{ width: `${currentPeriodData.efficiencyQuotient}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            {lang === 'bn' ? 'ভলিউম, ডিপ ফোকাস ও টার্গেটের যৌথ স্কোর' : 'Weighted blend of volume, focus & task completion'}
          </p>
        </div>

        {/* Metric 3: Deep Work Ratio */}
        <div className="bg-[#0F0F0F] rounded-3xl border border-white/5 p-6 shadow-xl relative overflow-hidden group hover:border-purple-500/30 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
              <Activity className="text-purple-500 w-4 h-4" />
              {t.deepWorkRatio}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-400 font-bold">
              {currentPeriodData.deepWorkHours}h
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-white tracking-tight">
              {currentPeriodData.deepWorkRatio}%
            </span>
            <span className="text-xs text-slate-400 font-medium">
              {lang === 'bn' ? 'গভীর একাগ্রতা' : 'unbroken flow'}
            </span>
          </div>
          {/* Progress Bar */}
          <div className="w-full bg-white/5 rounded-full h-2 mt-4 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-purple-500 to-indigo-500 h-full rounded-full transition-all duration-1000"
              style={{ width: `${currentPeriodData.deepWorkRatio}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            {lang === 'bn' ? '৫০ মিনিটের নিরবচ্ছিন্ন ডিপ-ওয়ার্কের অনুপাত' : 'Ratio of 50m+ high-density focus blocks'}
          </p>
        </div>

        {/* Metric 4: Goal & Active Days Consistency */}
        <div className="bg-[#0F0F0F] rounded-3xl border border-white/5 p-6 shadow-xl relative overflow-hidden group hover:border-emerald-500/30 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
              <Target className="text-emerald-500 w-4 h-4" />
              {t.goalsCrushed}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 font-bold">
              {currentPeriodData.activeDaysCount}/{currentPeriodData.totalDays} {lang === 'bn' ? 'দিন সক্রিয়' : 'Days Active'}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-white tracking-tight">
              {currentPeriodData.completedGoals}
            </span>
            <span className="text-xs text-slate-400 font-medium">
              / {currentPeriodData.periodGoals.length} {lang === 'bn' ? 'লক্ষ্য অর্জিত' : 'tasks'}
            </span>
          </div>
          {/* Progress Bar */}
          <div className="w-full bg-white/5 rounded-full h-2 mt-4 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-1000"
              style={{ width: `${currentPeriodData.periodGoals.length > 0 ? (currentPeriodData.completedGoals / currentPeriodData.periodGoals.length) * 100 : 100}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            {lang === 'bn' ? `সেশন সম্পন্ন: ${currentPeriodData.sessionsCount}টি` : `Total ${currentPeriodData.sessionsCount} sessions completed in period`}
          </p>
        </div>

      </div>

      {/* PERIOD-SPECIFIC VIEWS */}

      {/* 1. DAY VIEW */}
      {period === 'day' && (
        <div className="space-y-8">
          <div className="bg-[#0F0F0F] rounded-[32px] border border-white/5 p-6 md:p-8 shadow-2xl space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-5">
              <div>
                <h3 className="text-lg font-black text-white uppercase italic flex items-center gap-2.5">
                  <Clock className="text-rose-500 w-5 h-5" />
                  {t.dayViewTitle}
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  {t.dayViewSub} ({format(selectedDate, 'EEEE, MMM dd, yyyy')})
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-400">
                  {lang === 'bn' ? 'মোট অধ্যয়ন:' : 'Total Logged:'} <strong className="text-white">{currentPeriodData.totalHours}h</strong>
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {lang === 'bn' ? 'দিন ব্যবহারের হার:' : 'Day Utilized:'} <strong className="text-rose-400">{currentPeriodData.utilizationRate}%</strong>
                </span>
              </div>
            </div>

            {/* 24-Hour Timeline Bar Visualizer */}
            <div className="space-y-3">
              <span className="text-xs font-black uppercase tracking-widest text-slate-400 block">
                {lang === 'bn' ? '২৪ ঘণ্টার অ্যাক্টিভ টাইমলাইন' : '24-Hour Active Timeline Distribution'}
              </span>
              <div className="grid grid-cols-24 gap-1 bg-[#141414] p-3 rounded-2xl border border-white/5">
                {dayHourlyData.map((h, idx) => {
                  const hasStudy = h.minutes > 0;
                  const isDeep = h.deepWork > 0;
                  return (
                    <div key={idx} className="flex flex-col items-center gap-1.5 group relative">
                      <div 
                        className={cn(
                          "w-full h-16 rounded-lg transition-all flex items-end p-0.5",
                          hasStudy 
                            ? (isDeep ? "bg-rose-500/20 border border-rose-500/40" : "bg-purple-500/20 border border-purple-500/40")
                            : "bg-white/[0.02] border border-white/[0.02]"
                        )}
                      >
                        {hasStudy && (
                          <div 
                            className={cn("w-full rounded-md", isDeep ? "bg-rose-500" : "bg-purple-500")}
                            style={{ height: `${Math.min(100, (h.minutes / 60) * 100)}%` }}
                          />
                        )}
                      </div>
                      <span className="text-[8px] font-bold text-slate-500 hidden sm:block">
                        {idx % 3 === 0 ? idx : ''}
                      </span>
                      
                      {/* Tooltip */}
                      {hasStudy && (
                        <div className="absolute bottom-full mb-2 hidden group-hover:block z-30 bg-[#1c1c1c] border border-white/10 rounded-xl p-2 text-center text-[10px] whitespace-nowrap shadow-xl">
                          <p className="font-bold text-white">{h.hour}</p>
                          <p className="text-rose-400">{h.minutes} mins studied</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Hourly Intensity Chart */}
            <div className="space-y-3 pt-4">
              <span className="text-xs font-black uppercase tracking-widest text-slate-400 block">
                {t.hourlyIntensity} (Minutes / Hour)
              </span>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dayHourlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dayIntensityGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" vertical={false} />
                    <XAxis dataKey="hour" stroke="#64748b" fontSize={10} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#141414', borderColor: '#ffffff15', borderRadius: '12px', fontSize: '12px' }}
                      formatter={(val: any) => [`${val} mins`, 'Study Volume']}
                    />
                    <Area type="monotone" dataKey="minutes" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#dayIntensityGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Day's Session List */}
            <div className="space-y-3 pt-4 border-t border-white/5">
              <span className="text-xs font-black uppercase tracking-widest text-slate-400 block">
                {lang === 'bn' ? `আজকের সেশন তালিকা (${currentPeriodData.sessionsCount}টি)` : `Today's Logged Sessions (${currentPeriodData.sessionsCount})`}
              </span>
              {currentPeriodData.dayStatsList[0]?.sessions.length === 0 ? (
                <p className="text-xs text-slate-500 italic py-4">{t.noSessionsDay}</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {currentPeriodData.dayStatsList[0]?.sessions.map(s => (
                    <div key={s.id} className="bg-[#141414] rounded-2xl border border-white/5 p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-2 h-10 rounded-full",
                          s.type === 'deep-work' ? "bg-rose-500" : (s.type === 'pomodoro' ? "bg-amber-500" : "bg-purple-500")
                        )} />
                        <div>
                          <p className="text-sm font-black text-white">{s.subject || 'General Study'}</p>
                          <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                            {format(new Date(s.startTime), 'hh:mm a')} • {s.type.replace('-', ' ')}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-black text-rose-400">{s.duration} min</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* 2. WEEK VIEW */}
      {period === 'week' && (
        <div className="space-y-8">
          <div className="bg-[#0F0F0F] rounded-[32px] border border-white/5 p-6 md:p-8 shadow-2xl space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-5">
              <div>
                <h3 className="text-lg font-black text-white uppercase italic flex items-center gap-2.5">
                  <BarChart3 className="text-amber-500 w-5 h-5" />
                  {t.weekViewTitle}
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  {t.weekViewSub}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-400">
                  {lang === 'bn' ? 'সাপ্তাহিক গড়:' : 'Weekly Avg:'} <strong className="text-amber-400">{currentPeriodData.avgDailyHours}h/day</strong>
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {lang === 'bn' ? 'মোট সময়:' : 'Total Time:'} <strong className="text-white">{currentPeriodData.totalHours}h</strong>
                </span>
              </div>
            </div>

            {/* 7-Day Matrix Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3.5">
              {currentPeriodData.dayStatsList.map((dayStat, idx) => {
                const dayName = format(dayStat.date, 'EEE');
                const isSelected = isSameDay(dayStat.date, inspectedDay);
                const isCurrentToday = isToday(dayStat.date);

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setInspectedDay(dayStat.date)}
                    className={cn(
                      "rounded-2xl p-4 border text-left transition-all relative overflow-hidden flex flex-col justify-between h-44",
                      isSelected 
                        ? "bg-rose-500/10 border-rose-500 shadow-xl ring-2 ring-rose-500/30"
                        : "bg-[#141414] border-white/5 hover:border-white/20",
                      isCurrentToday && !isSelected && "border-amber-500/40"
                    )}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                          {dayName}
                        </span>
                        <span className="text-sm font-black text-white">
                          {format(dayStat.date, 'd')}
                        </span>
                      </div>

                      {/* Passion Tier Indicator */}
                      <div className="mt-3 flex items-center gap-1.5">
                        <span className="text-lg">{dayStat.tier.icon}</span>
                        <span className="text-[10px] font-black uppercase text-slate-300 truncate">
                          {lang === 'bn' ? dayStat.tier.nameBn.split(' ')[0] : dayStat.tier.nameEn.split(' ')[0]}
                        </span>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-lg font-black text-white">
                          {dayStat.totalHours}h
                        </span>
                        <span className="text-[10px] font-bold text-rose-400">
                          {dayStat.utilizationRate}%
                        </span>
                      </div>
                      <div className="w-full bg-white/5 rounded-full h-1.5 mt-1.5 overflow-hidden">
                        <div 
                          className="bg-rose-500 h-full rounded-full"
                          style={{ width: `${dayStat.utilizationRate}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Weekly Daily Comparison Bar Chart */}
            <div className="space-y-3 pt-4">
              <span className="text-xs font-black uppercase tracking-widest text-slate-400 block">
                {lang === 'bn' ? 'সাপ্তাহিক দৈনিক অধ্যয়ন তুলনা (ঘণ্টা)' : 'Daily Study Hours Comparison'}
              </span>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={currentPeriodData.dayStatsList.map(d => ({
                      day: format(d.date, 'EEE (dd)'),
                      hours: d.totalHours,
                      deepWork: Number((d.deepWorkMinutes / 60).toFixed(1)),
                      efficiency: d.efficiencyQuotient
                    }))} 
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" vertical={false} />
                    <XAxis dataKey="day" stroke="#64748b" fontSize={11} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#141414', borderColor: '#ffffff15', borderRadius: '12px', fontSize: '12px' }}
                      formatter={(val: any, name: any) => [`${val}h`, name === 'hours' ? 'Total Hours' : 'Deep Work']}
                    />
                    <Bar dataKey="hours" fill="#f43f5e" radius={[6, 6, 0, 0]}>
                      {currentPeriodData.dayStatsList.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.totalHours >= 6 ? '#f43f5e' : (entry.totalHours >= 4 ? '#f59e0b' : '#8b5cf6')} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 3. MONTH VIEW (CALENDAR & PASSION HEATMAP) */}
      {period === 'month' && (
        <div className="space-y-8">
          <div className="bg-[#0F0F0F] rounded-[32px] border border-white/5 p-6 md:p-8 shadow-2xl space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-5">
              <div>
                <h3 className="text-lg font-black text-white uppercase italic flex items-center gap-2.5">
                  <CalendarDays className="text-rose-500 w-5 h-5" />
                  {t.monthViewTitle}
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  {t.monthViewSub} ({format(selectedDate, 'MMMM yyyy')})
                </p>
              </div>

              {/* Passion Tier Legend */}
              <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold text-slate-400">
                {PASSION_TIERS.slice(0, 5).map(tier => (
                  <span key={tier.level} className="flex items-center gap-1 bg-white/[0.02] border border-white/5 px-2 py-1 rounded-lg">
                    <span>{tier.icon}</span>
                    <span className={tier.color}>T{tier.level}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* 7-Column Calendar Grid */}
            <div className="space-y-2">
              {/* Day Headers */}
              <div className="grid grid-cols-7 gap-2 text-center">
                {['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map(dayKey => (
                  <div key={dayKey} className="text-[10px] font-black uppercase tracking-widest text-slate-500 py-2">
                    {t[dayKey as keyof typeof t]}
                  </div>
                ))}
              </div>

              {/* Day Cells Grid */}
              <div className="grid grid-cols-7 gap-2">
                {/* Leading padding empty cells */}
                {Array.from({ length: (getDay(startOfMonth(selectedDate)) + 6) % 7 }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-24 md:h-28 rounded-2xl bg-white/[0.01] border border-white/[0.02] opacity-20 pointer-events-none" />
                ))}

                {/* Actual Days of the Month */}
                {currentPeriodData.dayStatsList.map((dayStat, idx) => {
                  const isSelected = isSameDay(dayStat.date, inspectedDay);
                  const isCurrentToday = isToday(dayStat.date);
                  const hasStudy = dayStat.totalMinutes > 0;

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setInspectedDay(dayStat.date)}
                      className={cn(
                        "h-24 md:h-28 rounded-2xl p-2.5 md:p-3 border text-left transition-all flex flex-col justify-between relative overflow-hidden group",
                        isSelected 
                          ? "bg-rose-500/15 border-rose-500 shadow-xl ring-2 ring-rose-500/30" 
                          : (hasStudy ? "bg-[#141414] hover:bg-[#181818]" : "bg-white/[0.01] hover:bg-white/[0.03]"),
                        hasStudy ? dayStat.tier.borderColor : "border-white/5",
                        isCurrentToday && !isSelected && "ring-1 ring-amber-500/50"
                      )}
                    >
                      {/* Top Header inside cell */}
                      <div className="flex items-center justify-between w-full">
                        <span className={cn(
                          "text-xs md:text-sm font-black",
                          isCurrentToday ? "text-amber-400" : (hasStudy ? "text-white" : "text-slate-500")
                        )}>
                          {format(dayStat.date, 'd')}
                        </span>

                        {hasStudy && (
                          <span className="text-xs">{dayStat.tier.icon}</span>
                        )}
                      </div>

                      {/* Middle: Total Hours & Utilization */}
                      {hasStudy ? (
                        <div className="space-y-1">
                          <span className="text-xs md:text-sm font-black text-white block">
                            {dayStat.totalHours}h
                          </span>
                          <span className={cn("text-[9px] md:text-[10px] font-bold block", dayStat.tier.color)}>
                            {dayStat.utilizationRate}% {lang === 'bn' ? 'ব্যবহৃত' : 'used'}
                          </span>
                        </div>
                      ) : (
                        <div className="text-[10px] text-slate-600 italic">
                          {isCurrentToday ? (lang === 'bn' ? 'আজ' : 'Today') : (lang === 'bn' ? 'বিশ্রাম' : 'Rest')}
                        </div>
                      )}

                      {/* Bottom: Dot indicators for Sessions & Goals */}
                      <div className="flex items-center gap-1">
                        {dayStat.sessions.length > 0 && (
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" title={`${dayStat.sessions.length} sessions`} />
                        )}
                        {dayStat.completedGoals > 0 && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" title={`${dayStat.completedGoals} goals crushed`} />
                        )}
                        {dayStat.deepWorkMinutes > 0 && (
                          <span className="w-1.5 h-1.5 rounded-full bg-purple-500" title="Deep work recorded" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Inspected Day Detail Drawer / Card */}
            <div className="mt-8 pt-6 border-t border-white/5 bg-[#141414] rounded-3xl p-6 border border-white/5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{inspectedDayStats.tier.icon}</span>
                  <div>
                    <h4 className="text-base font-black text-white uppercase italic">
                      {t.selectedDayDetails} {format(inspectedDay, 'EEEE, MMMM dd, yyyy')}
                    </h4>
                    <p className="text-xs text-slate-400 font-medium">
                      {lang === 'bn' ? inspectedDayStats.tier.descriptionBn : inspectedDayStats.tier.descriptionEn}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-xs text-slate-400 font-medium block">{t.totalStudy}</span>
                    <span className="text-lg font-black text-white">{inspectedDayStats.totalHours} hrs ({inspectedDayStats.totalMinutes}m)</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 font-medium block">{t.studyEfficiency}</span>
                    <span className="text-lg font-black text-rose-400">{inspectedDayStats.efficiencyQuotient}%</span>
                  </div>
                </div>
              </div>

              {/* Inspected Day Sessions */}
              <div className="mt-4">
                <span className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-3">
                  {lang === 'bn' ? 'এই দিনের সেশনসমূহ' : 'Chronological Study Logs for this Day'}
                </span>

                {inspectedDayStats.sessions.length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-2">{t.noSessionsDay}</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {inspectedDayStats.sessions.map(s => (
                      <div key={s.id} className="bg-[#181818] p-3.5 rounded-2xl border border-white/5 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-black text-white">{s.subject || 'General Mastery'}</p>
                          <p className="text-[10px] text-slate-400 font-medium">
                            {format(new Date(s.startTime), 'hh:mm a')} • {s.type}
                          </p>
                        </div>
                        <span className="text-xs font-black text-rose-400">{s.duration}m</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 4. YEAR VIEW (365-DAY PASSION MATRIX) */}
      {period === 'year' && (
        <div className="space-y-8">
          <div className="bg-[#0F0F0F] rounded-[32px] border border-white/5 p-6 md:p-8 shadow-2xl space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-5">
              <div>
                <h3 className="text-lg font-black text-white uppercase italic flex items-center gap-2.5">
                  <Flame className="text-rose-500 w-5 h-5" />
                  {t.yearViewTitle}
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  {t.yearViewSub} ({format(selectedDate, 'yyyy')})
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs font-bold text-slate-400">
                <span>{lang === 'bn' ? 'সক্রিয় দিন:' : 'Active Days:'} <strong className="text-emerald-400">{currentPeriodData.activeDaysCount}/365</strong></span>
                <span>{lang === 'bn' ? 'বছরের মোট অধ্যয়ন:' : 'Annual Total:'} <strong className="text-white">{currentPeriodData.totalHours}h</strong></span>
              </div>
            </div>

            {/* 365-Day Heatmap Grid */}
            <div className="space-y-3">
              <span className="text-xs font-black uppercase tracking-widest text-slate-400 block">
                {lang === 'bn' ? '৩৬৫ দিনের বার্ষিক অধ্যয়ন তীব্রতা হিটম্যাপ' : '365-Day Daily Intensity Contribution Grid'}
              </span>

              <div className="overflow-x-auto pb-2 custom-scrollbar">
                <div className="flex gap-1.5 min-w-[750px]">
                  {/* Generate 52/53 week columns */}
                  {Array.from({ length: Math.ceil(currentPeriodData.dayStatsList.length / 7) }).map((_, weekIdx) => {
                    const weekDays = currentPeriodData.dayStatsList.slice(weekIdx * 7, weekIdx * 7 + 7);
                    return (
                      <div key={weekIdx} className="flex flex-col gap-1.5">
                        {weekDays.map((dayStat, dIdx) => {
                          const hasStudy = dayStat.totalMinutes > 0;
                          return (
                            <div
                              key={dIdx}
                              onClick={() => setInspectedDay(dayStat.date)}
                              title={`${format(dayStat.date, 'MMM dd, yyyy')}: ${dayStat.totalHours}h (${dayStat.tier.nameEn})`}
                              className={cn(
                                "w-3.5 h-3.5 rounded-sm transition-all cursor-pointer hover:scale-125",
                                dayStat.tier.level === 5 ? "bg-rose-500 shadow-sm shadow-rose-500/50" :
                                (dayStat.tier.level === 4 ? "bg-orange-500 shadow-sm shadow-orange-500/40" :
                                (dayStat.tier.level === 3 ? "bg-amber-500" :
                                (dayStat.tier.level === 2 ? "bg-emerald-500" :
                                (dayStat.tier.level === 1 ? "bg-blue-500" : "bg-white/[0.04]"))))
                              )}
                            />
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Heatmap Legend */}
              <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold pt-2">
                <span>Jan 1</span>
                <div className="flex items-center gap-1.5">
                  <span>{lang === 'bn' ? 'কম' : 'Less'}</span>
                  <div className="w-3 h-3 rounded-sm bg-white/[0.04]" />
                  <div className="w-3 h-3 rounded-sm bg-blue-500" />
                  <div className="w-3 h-3 rounded-sm bg-emerald-500" />
                  <div className="w-3 h-3 rounded-sm bg-amber-500" />
                  <div className="w-3 h-3 rounded-sm bg-orange-500" />
                  <div className="w-3 h-3 rounded-sm bg-rose-500" />
                  <span>{lang === 'bn' ? 'বেশি' : 'More'}</span>
                </div>
                <span>Dec 31</span>
              </div>
            </div>

            {/* Monthly Aggregate Velocity Chart */}
            <div className="space-y-3 pt-4 border-t border-white/5">
              <span className="text-xs font-black uppercase tracking-widest text-slate-400 block">
                {lang === 'bn' ? 'মাসভিত্তিক অধ্যয়ন ঘণ্টার অগ্রগতি (জানুয়ারি - ডিসেম্বর)' : 'Monthly Study Hours Velocity (Jan – Dec)'}
              </span>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={Array.from({ length: 12 }, (_, mIdx) => {
                      const mDate = new Date(selectedDate.getFullYear(), mIdx, 1);
                      const mStart = startOfMonth(mDate).getTime();
                      const mEnd = endOfMonth(mDate).getTime();
                      const mSessions = sessions.filter(s => s.startTime >= mStart && s.startTime <= mEnd);
                      const mMinutes = mSessions.reduce((acc, s) => acc + s.duration, 0);
                      return {
                        month: format(mDate, 'MMM'),
                        hours: Number((mMinutes / 60).toFixed(1))
                      };
                    })}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" vertical={false} />
                    <XAxis dataKey="month" stroke="#64748b" fontSize={11} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#141414', borderColor: '#ffffff15', borderRadius: '12px', fontSize: '12px' }}
                      formatter={(val: any) => [`${val} hrs`, 'Total Volume']}
                    />
                    <Bar dataKey="hours" fill="#f43f5e" radius={[6, 6, 0, 0]}>
                      {Array.from({ length: 12 }).map((_, index) => (
                        <Cell key={`cell-m-${index}`} fill="#f43f5e" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* LOWER SECTION: TIME UTILIZATION PIE & BIO-RHYTHM HEATMAP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Col: Time Utilization Deep Breakdown */}
        <div className="lg:col-span-6 bg-[#0F0F0F] rounded-[32px] border border-white/5 p-6 md:p-8 shadow-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <div>
              <h3 className="text-lg font-black text-white uppercase italic flex items-center gap-2">
                <Clock className="text-rose-500 w-5 h-5" />
                {t.howMuchUsed}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                {currentPeriodData.utilizationRate}% {t.wakingTimeInvested}
              </p>
            </div>
            <span className="text-xs font-black text-rose-400 bg-rose-500/10 px-3 py-1 rounded-xl border border-rose-500/20">
              {currentPeriodData.totalHours}h / {currentPeriodData.wakingHours}h
            </span>
          </div>

          {/* Breakdown Pie / Donut & Legend */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
            <div className="sm:col-span-6 h-52 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPie>
                  <Pie
                    data={utilizationPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {utilizationPieData.map((entry, index) => (
                      <Cell key={`cell-pie-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#141414', borderColor: '#ffffff15', borderRadius: '12px', fontSize: '12px' }}
                    formatter={(val: any) => [`${Math.round(val / 60)} hrs (${val} mins)`, 'Time']}
                  />
                </RechartsPie>
              </ResponsiveContainer>
            </div>

            <div className="sm:col-span-6 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-300 font-semibold">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  {t.deepWork}
                </span>
                <span className="font-bold text-white">{currentPeriodData.deepWorkHours}h</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-300 font-semibold">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  {t.pomodoro}
                </span>
                <span className="font-bold text-white">{currentPeriodData.pomodoroHours}h</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-300 font-semibold">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                  {t.focusSessions}
                </span>
                <span className="font-bold text-white">{currentPeriodData.focusHours}h</span>
              </div>
              <div className="flex items-center justify-between text-xs border-t border-white/5 pt-2">
                <span className="flex items-center gap-2 text-slate-500 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-neutral-800" />
                  {t.restUnused}
                </span>
                <span className="font-bold text-slate-400">
                  {Math.max(0, Number((currentPeriodData.wakingHours as any - currentPeriodData.totalHours).toFixed(1)))}h
                </span>
              </div>
            </div>
          </div>

          {/* Sage Coach Verdict */}
          <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-rose-400">
                {t.coachVerdict}
              </span>
              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                {currentPeriodData.utilizationRate >= 50
                  ? (lang === 'bn' ? 'অসাধারণ অধ্যয়ন তীব্রতা! আপনি আপনার জাগ্রত সময়ের অর্ধেকেরও বেশি জ্ঞানার্জনে ব্যয় করছেন। এই গতি ধরে রাখুন।' : 'Elite study density! You are dedicating over half your productive waking hours directly to academic mastery. Maintain this momentum.')
                  : (lang === 'bn' ? 'আপনার দৈনিক সময় ব্যবহারে আরও উন্নতির সুযোগ রয়েছে। প্রতিদিন ১-২ ঘণ্টা ডিপ-ওয়ার্ক বাড়িয়ে আপনার প্যাশন লেভেল বৃদ্ধি করুন।' : 'There is solid headroom in your daily time utilization. Add 1-2 additional deep work blocks to elevate your passion index to Tier 4+.')
                }
              </p>
            </div>
          </div>

        </div>

        {/* Right Col: Bio-Rhythm Heatmap & Subject Allocation */}
        <div className="lg:col-span-6 bg-[#0F0F0F] rounded-[32px] border border-white/5 p-6 md:p-8 shadow-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <div>
              <h3 className="text-lg font-black text-white uppercase italic flex items-center gap-2">
                <Sunrise className="text-amber-400 w-5 h-5" />
                {t.timeOfDayHeatmap}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                {lang === 'bn' ? 'দিনের কোন সময়ে আপনি সবচেয়ে বেশি পড়াশোনা করেন' : 'When you focus most during the 24-hour cycle'}
              </p>
            </div>
          </div>

          {/* Bio-Rhythm Bar Chart */}
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bioRhythmData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141414', borderColor: '#ffffff15', borderRadius: '12px', fontSize: '12px' }}
                  formatter={(val: any) => [`${Math.round(val / 60)} hrs (${val} mins)`, 'Study Volume']}
                />
                <Bar dataKey="minutes" fill="#f59e0b" radius={[6, 6, 0, 0]}>
                  {bioRhythmData.map((entry, index) => (
                    <Cell key={`cell-bio-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Subject Passion Allocation */}
          <div className="space-y-3 pt-2 border-t border-white/5">
            <span className="text-xs font-black uppercase tracking-widest text-slate-400 block">
              {t.subjectBreakdown}
            </span>

            {currentPeriodData.subjectList.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-2">{lang === 'bn' ? 'কোনো বিষয়ভিত্তিক সেশন পাওয়া যায়নি।' : 'No subject sessions recorded in period.'}</p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                {currentPeriodData.subjectList.map((subj, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white">{subj.name}</span>
                      <span className="font-bold text-slate-400">{subj.hours}h ({subj.percentage}%)</span>
                    </div>
                    <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-rose-500 h-full rounded-full"
                        style={{ width: `${subj.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
