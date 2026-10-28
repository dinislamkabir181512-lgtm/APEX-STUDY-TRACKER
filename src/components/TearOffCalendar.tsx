import React, { useState, useEffect, useMemo } from 'react';
import { 
  Scissors, 
  Sparkles, 
  Target, 
  Clock, 
  Flame, 
  ShieldAlert, 
  CheckCircle2, 
  Circle, 
  Layers, 
  RotateCcw, 
  BookOpen, 
  Volume2, 
  VolumeX, 
  Plus, 
  Archive, 
  PenTool, 
  Award,
  Zap,
  Sun,
  Moon,
  Compass,
  Palette,
  Eye,
  Check,
  Sunrise,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  format, 
  differenceInCalendarDays, 
  startOfDay, 
  getDay, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameDay, 
  getDate, 
  getMonth, 
  getYear 
} from 'date-fns';
import { cn } from '../lib/utils';
import { CountdownEvent, SleepRecord } from '../types';
import SleepBox from './SleepBox';

export interface TornSheetRecord {
  id: string;
  dateStr: string; // 'yyyy-MM-dd'
  tornAt: number;
  eventId: string;
  eventTitle: string;
  daysRemaining: number;
  quoteEn: string;
  quoteBn: string;
  author: string;
  note?: string;
  completedChecklist?: string[];
  urgencyTier: 'crucible' | 'assault' | 'momentum' | 'horizon';
  dayOfYear: number;
}

const TACTICAL_QUOTES = [
  {
    en: "Mastery is not an accident; it is the accumulation of torn days.",
    bn: "শ্রেষ্ঠত্ব কোনো কাকতালীয় বিষয় নয়; এটি একেকটি সফল দিনের সমাহার।",
    author: "FocusForge Creed"
  },
  {
    en: "The pain of discipline weighs ounces; the pain of regret weighs tons.",
    bn: "শৃঙ্খলার কষ্ট সাময়িক, কিন্তু অনুশোচনার বোঝা আজীবনের।",
    author: "Jim Rohn"
  },
  {
    en: "You do not rise to the level of your goals. You fall to the level of your systems.",
    bn: "তুমি তোমার লক্ষ্যের স্তরে পৌঁছাও না, তুমি তোমার অনুশীলনের স্তরে নেমে আসো।",
    author: "James Clear"
  },
  {
    en: "Today's sheet will never return. Spend every single hour like gold.",
    bn: "আজকের দিনটি আর কখনো ফিরে আসবে না। প্রতিটি ঘণ্টা সোনার মতো কাজে লাগাও।",
    author: "Universal Wisdom"
  },
  {
    en: "Small daily disciplines repeated with consistency lead to monumental victories.",
    bn: "প্রতিদিনের ছোট ছোট ধারাবাহিক প্রচেষ্টাই দিনশেষে বিশাল বিজয়ে রূপ নেয়।",
    author: "Robin Sharma"
  },
  {
    en: "Deep work is the superpower of the 21st century. Lock out all noise.",
    bn: "কোলাহলমুক্ত গভীর মনোযোগই আধুনিক যুগের সবচেয়ে বড় পরাশক্তি।",
    author: "Cal Newport"
  },
  {
    en: "When the countdown hits zero, your preparation is all that speaks.",
    bn: "কাউন্টডাউন যখন শূন্যে পৌঁছাবে, তখন কেবল তোমার প্রস্তুতিই কথা বলবে।",
    author: "Warrior Decree"
  }
];

const DAILY_CHECKLIST_ITEMS = [
  { id: 'deep_work', labelEn: 'Deep Focus Morning Block (90+ min)', labelBn: 'সকালের গভীর মনোযোগে পড়া (৯০+ মি.)' },
  { id: 'problem_solving', labelEn: 'Active Question Bank / Problem Drill', labelBn: 'প্রশ্নব্যাংক ও এমসিকিউ সমাধান' },
  { id: 'revision', labelEn: 'Spaced Formula & Concept Recall', labelBn: 'সূত্র ও মূল কনসেপ্ট রিভিশন' },
  { id: 'digital_lockdown', labelEn: 'Zero-Distraction Digital Lockdown', labelBn: 'সোশ্যাল মিডিয়া ও ফোন নিয়ন্ত্রণ' },
];

const URGENCY_TIERS = {
  crucible: {
    id: 'crucible',
    name: 'Crucible Tier',
    nameBn: 'ক্রুসিবল টিয়ার (চূড়ান্ত সতর্কতা)',
    range: '0 – 7 Days',
    color: '#dc2626',
    stampBorder: 'border-red-600 text-red-600',
    badgeBg: 'bg-red-500/10 text-red-600 border-red-500/30',
    descriptionEn: 'Maximum combat intensity. Mock exams, formula speed-runs, and rapid error correction.',
    descriptionBn: 'সর্বোচ্চ মনোযোগ ও চূড়ান্ত প্রস্তুতি। মক টেস্ট, ফর্মুলা ও তীব্র রিভিশনে সময় দিন।'
  },
  assault: {
    id: 'assault',
    name: 'Assault Tier',
    nameBn: 'অ্যাসাল্ট টিয়ার (তীব্র আক্রমণ)',
    range: '8 – 30 Days',
    color: '#d97706',
    stampBorder: 'border-amber-600 text-amber-600',
    badgeBg: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
    descriptionEn: 'High-yield drills. Eradicate weak topics and build relentless problem-solving stamina.',
    descriptionBn: 'দুর্বল টপিক চিহ্নিত করে সমাধান করুন এবং দ্রুত উত্তর দেওয়ার গতি বাড়ান।'
  },
  momentum: {
    id: 'momentum',
    name: 'Momentum Tier',
    nameBn: 'মোমেন্টাম টিয়ার (গতিশীল পর্যায়)',
    range: '31 – 90 Days',
    color: '#059669',
    stampBorder: 'border-emerald-600 text-emerald-600',
    badgeBg: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30',
    descriptionEn: 'Structured progression. Complete core syllabus modules and build unwavering daily pace.',
    descriptionBn: 'সিলেবাস গুছিয়ে শেষ করুন এবং নিয়মিত পড়ার গতি বজায় রাখুন।'
  },
  horizon: {
    id: 'horizon',
    name: 'Horizon Tier',
    nameBn: 'হরাইজন টিয়ার (ভিত্তি নির্মাণ)',
    range: '91+ Days',
    color: '#4f46e5',
    stampBorder: 'border-indigo-600 text-indigo-600',
    badgeBg: 'bg-indigo-500/10 text-indigo-600 border-indigo-500/30',
    descriptionEn: 'Foundational architecture. Master fundamental concepts and establish elite habits.',
    descriptionBn: 'মৌলিক ধারণা শক্ত করুন এবং দীর্ঘমেয়াদী অধ্যয়ন অভ্যাস গড়ে তুলুন।'
  }
};

function getUrgencyTier(days: number): 'crucible' | 'assault' | 'momentum' | 'horizon' {
  if (days <= 7) return 'crucible';
  if (days <= 30) return 'assault';
  if (days <= 90) return 'momentum';
  return 'horizon';
}

// Convert English numbers to Bengali numbers
function toBengaliNumerals(num: number | string): string {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).replace(/[0-9]/g, (w) => bnDigits[+w]);
}

// Simple approximation of Bengali calendar date (Bangla Academy revised calendar)
function getBanglaDate(date: Date): { day: number; monthName: string; year: number } {
  const d = date.getDate();
  const m = date.getMonth(); // 0 = Jan, 8 = Sep
  const y = date.getFullYear();
  
  // Approximate Bengali year (starts mid-April ~ 593/594 years offset)
  const banglaYear = (m > 3 || (m === 3 && d >= 14)) ? y - 593 : y - 594;

  const banglaMonths = [
    'বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন', 
    'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র'
  ];

  // Rough day mapping for standard Gregorian months
  let banglaMonthIndex = 0;
  let banglaDay = 1;

  if (m === 8) { // September
    if (d <= 16) {
      banglaMonthIndex = 4; // Bhadro
      banglaDay = d + 16;
    } else {
      banglaMonthIndex = 5; // Ashwin
      banglaDay = d - 16;
    }
  } else if (m === 0) { // Jan
    banglaMonthIndex = d <= 14 ? 8 : 9; // Poush / Magh
    banglaDay = d <= 14 ? d + 16 : d - 14;
  } else {
    // Default fallback
    banglaMonthIndex = (m + 8) % 12;
    banglaDay = ((d + 14) % 30) + 1;
  }

  return {
    day: banglaDay,
    monthName: banglaMonths[banglaMonthIndex] || 'ভাদ্র',
    year: banglaYear
  };
}

// Realistic Web Audio Paper Tear Sound Synthesizer
function playTearSound() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const duration = 0.42;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Generate physical paper ripping friction & fiber pop crackles
    for (let i = 0; i < bufferSize; i++) {
      const progress = i / bufferSize;
      const crackle = Math.random() < 0.28 ? (Math.random() * 2 - 1) * 2.2 : 0;
      const tearFriction = (Math.random() * 2 - 1) * 0.65;
      const envelope = Math.sin(progress * Math.PI) * Math.pow(1 - progress, 0.7);
      data[i] = (tearFriction + crackle) * envelope;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    // Bandpass filter to simulate crisp sheet tearing
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(650, ctx.currentTime + duration);
    filter.Q.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.7, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start();
  } catch (err) {
    // Audio may be blocked before interaction
  }
}

// Paper Styles
type PaperTheme = 'classic_ivory' | 'warm_parchment' | 'pure_white' | 'midnight_ink';

interface TearOffCalendarProps {
  events: CountdownEvent[];
  onOpenAddEvent?: () => void;
  sleepLogs?: SleepRecord[];
  onSaveSleepLog?: (record: Omit<SleepRecord, 'id'>, existingId?: string) => Promise<void> | void;
}

export default function TearOffCalendar({ 
  events, 
  onOpenAddEvent,
  sleepLogs,
  onSaveSleepLog
}: TearOffCalendarProps) {
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [language, setLanguage] = useState<'en' | 'bn'>('en');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [paperTheme, setPaperTheme] = useState<PaperTheme>('classic_ivory');
  const [isTearing, setIsTearing] = useState(false);
  const [activeTab, setActiveTab] = useState<'pad' | 'vault' | 'tiers'>('pad');
  
  // Daily checklist for the sheet
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    deep_work: false,
    problem_solving: false,
    revision: false,
    digital_lockdown: false
  });

  // User reflection note for today's sheet
  const [dailyNote, setDailyNote] = useState('');

  // Stored torn sheets in localStorage
  const [tornRecords, setTornRecords] = useState<TornSheetRecord[]>(() => {
    try {
      const saved = localStorage.getItem('focusforge_tearoff_sheets');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Save torn records to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('focusforge_tearoff_sheets', JSON.stringify(tornRecords));
    } catch (e) {
      console.error(e);
    }
  }, [tornRecords]);

  // Date constants
  const now = useMemo(() => new Date(), []);
  const today = useMemo(() => startOfDay(now), [now]);
  const todayStr = useMemo(() => format(now, 'yyyy-MM-dd'), [now]);

  // Day of Year calculation
  const startOfYear = useMemo(() => new Date(now.getFullYear(), 0, 1), [now]);
  const dayOfYear = useMemo(() => differenceInCalendarDays(now, startOfYear) + 1, [now, startOfYear]);
  const totalDaysInYear = useMemo(() => {
    const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
    return isLeap(now.getFullYear()) ? 366 : 365;
  }, [now]);
  const daysLeftInYear = totalDaysInYear - dayOfYear;

  // Bengali Date computation
  const banglaDate = useMemo(() => getBanglaDate(now), [now]);

  // Today's Sleep Record
  const todaysSleep = useMemo(() => {
    if (!sleepLogs) return null;
    return sleepLogs.find(l => l.date === todayStr) || null;
  }, [sleepLogs, todayStr]);

  // Sorted upcoming events
  const sortedEvents = useMemo(() => {
    return [...events].sort((a, b) => a.date - b.date);
  }, [events]);

  const upcomingEvents = useMemo(() => {
    return sortedEvents.filter(e => differenceInCalendarDays(new Date(e.date), today) >= 0);
  }, [sortedEvents, today]);

  // Auto-select event
  useEffect(() => {
    if (upcomingEvents.length > 0 && (!selectedEventId || !events.some(e => e.id === selectedEventId))) {
      setSelectedEventId(upcomingEvents[0].id);
    }
  }, [upcomingEvents, selectedEventId, events]);

  const activeEvent = useMemo(() => {
    return events.find(e => e.id === selectedEventId) || upcomingEvents[0] || null;
  }, [events, selectedEventId, upcomingEvents]);

  // Days remaining to active target
  const daysRemaining = useMemo(() => {
    if (!activeEvent) return 30;
    return Math.max(0, differenceInCalendarDays(new Date(activeEvent.date), today));
  }, [activeEvent, today]);

  // Current Urgency Tier
  const currentTierKey = getUrgencyTier(daysRemaining);
  const currentTier = URGENCY_TIERS[currentTierKey];

  // Daily Quote based on day of year
  const dailyQuote = useMemo(() => {
    return TACTICAL_QUOTES[dayOfYear % TACTICAL_QUOTES.length];
  }, [dayOfYear]);

  // Check if today's sheet has been torn already
  const todayTornRecord = useMemo(() => {
    return tornRecords.find(r => r.dateStr === todayStr && r.eventId === (activeEvent?.id || 'default'));
  }, [tornRecords, todayStr, activeEvent]);

  const isTodayTorn = !!todayTornRecord;

  // Mini Month Calendar Grid calculation
  const miniMonthDays = useMemo(() => {
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const startWeekDay = getDay(monthStart); // 0 = Sun
    return { days, startWeekDay };
  }, [now]);

  // Toggle checklist
  const toggleChecklistItem = (id: string) => {
    setChecklist(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Trigger Realistic Paper Tear
  const handleTearSheet = () => {
    if (isTearing || isTodayTorn) return;

    if (soundEnabled) {
      playTearSound();
    }

    setIsTearing(true);

    setTimeout(() => {
      const newRecord: TornSheetRecord = {
        id: `${todayStr}_${activeEvent?.id || 'target'}`,
        dateStr: todayStr,
        tornAt: Date.now(),
        eventId: activeEvent?.id || 'target',
        eventTitle: activeEvent?.title || 'Target Milestone',
        daysRemaining: daysRemaining,
        quoteEn: dailyQuote.en,
        quoteBn: dailyQuote.bn,
        author: dailyQuote.author,
        note: dailyNote.trim() || undefined,
        completedChecklist: Object.keys(checklist).filter(k => checklist[k]),
        urgencyTier: currentTierKey,
        dayOfYear
      };

      setTornRecords(prev => [newRecord, ...prev.filter(r => r.id !== newRecord.id)]);
      setIsTearing(false);
      setDailyNote('');
    }, 750);
  };

  // Restore sheet
  const handleRestoreSheet = () => {
    if (!todayTornRecord) return;
    setTornRecords(prev => prev.filter(r => r.id !== todayTornRecord.id));
  };

  // Save note
  const handleSaveTornNote = (noteText: string) => {
    if (!todayTornRecord) return;
    setTornRecords(prev => prev.map(r => r.id === todayTornRecord.id ? { ...r, note: noteText } : r));
  };

  // Total sheets torn for current event
  const tornCountForEvent = useMemo(() => {
    return tornRecords.filter(r => r.eventId === (activeEvent?.id || 'target')).length;
  }, [tornRecords, activeEvent]);

  // Is today a Sunday? (Traditional red ink in real calendars)
  const isSunday = now.getDay() === 0;

  // Paper Theme Classes
  const paperThemeConfig = useMemo(() => {
    switch (paperTheme) {
      case 'warm_parchment':
        return {
          paperBg: 'bg-[#F4ECE1]',
          paperBorder: 'border-[#D8CABE]',
          textColor: 'text-[#2B2319]',
          subtextColor: 'text-[#695D4F]',
          headerBg: 'bg-[#8F2D14]',
          headerText: 'text-amber-50',
          dividerColor: 'border-[#DCCFC0]',
          dateNumeralColor: isSunday ? 'text-[#B91C1C]' : 'text-[#1F1914]',
          stackEdge: 'bg-[#E8DDCF]',
          miniCalActive: 'bg-[#8F2D14] text-white',
        };
      case 'pure_white':
        return {
          paperBg: 'bg-[#FFFFFF]',
          paperBorder: 'border-[#E2E8F0]',
          textColor: 'text-[#0F172A]',
          subtextColor: 'text-[#64748B]',
          headerBg: 'bg-[#DC2626]',
          headerText: 'text-white',
          dividerColor: 'border-[#E2E8F0]',
          dateNumeralColor: isSunday ? 'text-[#DC2626]' : 'text-[#0F172A]',
          stackEdge: 'bg-[#F1F5F9]',
          miniCalActive: 'bg-[#DC2626] text-white',
        };
      case 'midnight_ink':
        return {
          paperBg: 'bg-[#18181B]',
          paperBorder: 'border-[#27272A]',
          textColor: 'text-[#F4F4F5]',
          subtextColor: 'text-[#A1A1AA]',
          headerBg: 'bg-[#991B1B]',
          headerText: 'text-white',
          dividerColor: 'border-[#27272A]',
          dateNumeralColor: isSunday ? 'text-[#F87171]' : 'text-[#FAFAFA]',
          stackEdge: 'bg-[#27272A]',
          miniCalActive: 'bg-[#DC2626] text-white',
        };
      case 'classic_ivory':
      default:
        return {
          paperBg: 'bg-[#FAF7F0]',
          paperBorder: 'border-[#E5DEC9]',
          textColor: 'text-[#1C1917]',
          subtextColor: 'text-[#78716C]',
          headerBg: 'bg-[#C5221F]',
          headerText: 'text-white',
          dividerColor: 'border-[#E7E0CE]',
          dateNumeralColor: isSunday ? 'text-[#C5221F]' : 'text-[#1C1917]',
          stackEdge: 'bg-[#EFE9DB]',
          miniCalActive: 'bg-[#C5221F] text-white',
        };
    }
  }, [paperTheme, isSunday]);

  return (
    <div className="space-y-8">
      {/* Top Banner & Control Deck */}
      <div className="bg-[#0D0D0E] border border-white/5 rounded-[32px] p-6 md:p-8 relative overflow-hidden shadow-2xl">
        <div 
          className="absolute -right-20 -top-20 w-80 h-80 blur-[100px] opacity-15 rounded-full pointer-events-none"
          style={{ backgroundColor: currentTier.color }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-black uppercase tracking-widest rounded-full flex items-center gap-1.5">
                <Flame size={12} className="text-red-500 animate-pulse" />
                Authentic Daily Tear-Off Calendar
              </span>
              <span className={cn("px-3 py-1 border text-[10px] font-black uppercase tracking-widest rounded-full flex items-center gap-1.5", currentTier.badgeBg)}>
                {currentTier.name} • {daysRemaining} Days To Milestone
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight uppercase italic flex items-center gap-3">
              Real Life <span className="text-red-500">Tear-Off</span> Countdown
            </h2>
            <p className="text-slate-400 text-xs md:text-sm font-medium max-w-xl">
              Authentic printed paper aesthetic with wooden mounting, perforated rip seam, Bengali/Gregorian calendar details, and tangible daily conquered tear physics.
            </p>
          </div>

          {/* Controls: Mode Switcher, Paper Style & Audio */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Tab Pills */}
            <div className="bg-white/5 border border-white/10 p-1 rounded-2xl flex items-center gap-1">
              <button
                onClick={() => setActiveTab('pad')}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2",
                  activeTab === 'pad' ? "bg-red-600 text-white shadow-lg shadow-red-600/30" : "text-slate-400 hover:text-white"
                )}
              >
                <Scissors size={14} />
                Daily Tear Pad
              </button>
              <button
                onClick={() => setActiveTab('vault')}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 relative",
                  activeTab === 'vault' ? "bg-red-600 text-white shadow-lg shadow-red-600/30" : "text-slate-400 hover:text-white"
                )}
              >
                <Archive size={14} />
                Vault ({tornRecords.length})
              </button>
              <button
                onClick={() => setActiveTab('tiers')}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2",
                  activeTab === 'tiers' ? "bg-red-600 text-white shadow-lg shadow-red-600/30" : "text-slate-400 hover:text-white"
                )}
              >
                <Layers size={14} />
                Urgency Tiers
              </button>
            </div>

            {/* Paper Finish Dropdown / Switcher */}
            <div className="flex items-center gap-1 bg-white/5 border border-white/10 p-1 rounded-2xl">
              <span className="text-[10px] font-bold text-slate-500 uppercase px-2">Paper:</span>
              <button
                onClick={() => setPaperTheme('classic_ivory')}
                title="Classic Ivory Paper"
                className={cn(
                  "w-6 h-6 rounded-lg border flex items-center justify-center transition-all",
                  paperTheme === 'classic_ivory' ? "border-amber-400 scale-110 shadow" : "border-transparent opacity-70 hover:opacity-100"
                )}
                style={{ backgroundColor: '#FAF7F0' }}
              >
                {paperTheme === 'classic_ivory' && <Check size={12} className="text-amber-900" />}
              </button>
              <button
                onClick={() => setPaperTheme('warm_parchment')}
                title="Warm Parchment Paper"
                className={cn(
                  "w-6 h-6 rounded-lg border flex items-center justify-center transition-all",
                  paperTheme === 'warm_parchment' ? "border-amber-500 scale-110 shadow" : "border-transparent opacity-70 hover:opacity-100"
                )}
                style={{ backgroundColor: '#F4ECE1' }}
              >
                {paperTheme === 'warm_parchment' && <Check size={12} className="text-amber-950" />}
              </button>
              <button
                onClick={() => setPaperTheme('pure_white')}
                title="Pure White Bond Paper"
                className={cn(
                  "w-6 h-6 rounded-lg border flex items-center justify-center transition-all",
                  paperTheme === 'pure_white' ? "border-red-500 scale-110 shadow" : "border-transparent opacity-70 hover:opacity-100"
                )}
                style={{ backgroundColor: '#FFFFFF' }}
              >
                {paperTheme === 'pure_white' && <Check size={12} className="text-slate-900" />}
              </button>
              <button
                onClick={() => setPaperTheme('midnight_ink')}
                title="Midnight Ink Dark Paper"
                className={cn(
                  "w-6 h-6 rounded-lg border flex items-center justify-center transition-all",
                  paperTheme === 'midnight_ink' ? "border-red-400 scale-110 shadow" : "border-transparent opacity-70 hover:opacity-100"
                )}
                style={{ backgroundColor: '#18181B' }}
              >
                {paperTheme === 'midnight_ink' && <Check size={12} className="text-white" />}
              </button>
            </div>

            {/* Language & Sound Toggles */}
            <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 p-1 rounded-2xl">
              <button
                onClick={() => setLanguage(l => l === 'en' ? 'bn' : 'en')}
                className="px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-300 hover:text-white transition-all bg-white/5"
              >
                {language === 'en' ? 'EN' : 'বাংলা'}
              </button>
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                title={soundEnabled ? 'Mute Tear Sound' : 'Enable Real Tear Audio'}
                className="p-2 rounded-xl text-slate-400 hover:text-white transition-all bg-white/5"
              >
                {soundEnabled ? <Volume2 size={14} className="text-emerald-400" /> : <VolumeX size={14} className="text-slate-500" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* VIEW: TEAR PAD */}
      {activeTab === 'pad' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Target Event Selector & Companion Sidebar */}
          <div className="order-2 lg:order-1 lg:col-span-5 space-y-4 sm:space-y-6">
            {/* Target Milestone Selector */}
            <div className="bg-[#0F0F11] border border-white/5 rounded-[32px] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Active Exam / Deadline</span>
                {onOpenAddEvent && (
                  <button
                    onClick={onOpenAddEvent}
                    className="text-xs font-bold text-red-400 hover:text-red-300 flex items-center gap-1"
                  >
                    <Plus size={14} /> New Goal
                  </button>
                )}
              </div>

              {upcomingEvents.length > 0 ? (
                <div className="space-y-2">
                  {upcomingEvents.map(evt => {
                    const days = differenceInCalendarDays(new Date(evt.date), today);
                    const isSelected = evt.id === activeEvent?.id;
                    const tier = URGENCY_TIERS[getUrgencyTier(days)];

                    return (
                      <button
                        key={evt.id}
                        onClick={() => setSelectedEventId(evt.id)}
                        className={cn(
                          "w-full p-4 rounded-2xl border text-left transition-all flex items-center justify-between group",
                          isSelected 
                            ? "bg-white/10 border-white/20 shadow-lg" 
                            : "bg-white/[0.02] border-white/5 hover:border-white/10 hover:bg-white/5"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-3.5 h-3.5 rounded-full ring-2 ring-white/10 shrink-0" 
                            style={{ backgroundColor: evt.color || tier.color }} 
                          />
                          <div>
                            <h4 className="text-sm font-bold text-white group-hover:text-red-400 transition-colors truncate max-w-[160px]">
                              {evt.title}
                            </h4>
                            <p className="text-[10px] text-slate-500 font-semibold">
                              {format(evt.date, 'MMM d, yyyy')}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-black text-white">{days}</span>
                          <span className="text-[10px] text-slate-500 block uppercase font-bold">days</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-6 border border-dashed border-white/10 rounded-2xl space-y-3">
                  <Target size={28} className="text-slate-600 mx-auto" />
                  <p className="text-xs text-slate-400 font-medium">No target deadlines configured yet.</p>
                  {onOpenAddEvent && (
                    <button
                      onClick={onOpenAddEvent}
                      className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-black rounded-xl transition-all"
                    >
                      Forge Target Milestone
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Daily Sleep & Wake-Up Management in a Little Box */}
            <SleepBox 
              sleepLogs={sleepLogs}
              onSaveSleepLog={onSaveSleepLog}
            />

            {/* Tactical Study Execution Checkpoints */}
            <div className="bg-[#0F0F11] border border-white/5 rounded-[32px] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-500" />
                  <h3 className="text-xs font-black text-slate-300 uppercase tracking-widest">
                    Daily Study Checkpoints
                  </h3>
                </div>
                <span className="text-xs text-emerald-400 font-bold font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  {Object.values(checklist).filter(Boolean).length}/{DAILY_CHECKLIST_ITEMS.length} completed
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {DAILY_CHECKLIST_ITEMS.map(item => {
                  const checked = checklist[item.id] || false;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleChecklistItem(item.id)}
                      className={cn(
                        "p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 text-xs font-bold",
                        checked 
                          ? "bg-emerald-600/10 border-emerald-600/30 text-emerald-400" 
                          : "bg-white/[0.02] border-white/5 text-slate-400 hover:text-white hover:border-white/10"
                      )}
                    >
                      {checked ? <CheckCircle2 size={15} className="text-emerald-400 shrink-0" /> : <Circle size={15} className="text-slate-600 shrink-0" />}
                      <span className="truncate">{language === 'en' ? item.labelEn : item.labelBn}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Real-Life Almanac & Mini Monthly Grid */}
            <div className="bg-[#0F0F11] border border-white/5 rounded-[32px] p-6 space-y-4">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Compass size={16} className="text-amber-500" />
                Physical Calendar Almanac (পঞ্জিকা)
              </h3>

              {/* Mini Month Grid */}
              <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400 pb-1 border-b border-white/5">
                  <span>{format(now, 'MMMM yyyy')}</span>
                  <span className="text-amber-400">{format(now, 'EEEE')}</span>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-mono pt-1">
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((dayName, idx) => (
                    <span key={idx} className={cn("font-bold text-[9px]", idx === 0 ? "text-red-500" : "text-slate-500")}>
                      {dayName}
                    </span>
                  ))}
                  {Array.from({ length: miniMonthDays.startWeekDay }).map((_, i) => (
                    <span key={`empty-${i}`} />
                  ))}
                  {miniMonthDays.days.map((d, i) => {
                    const isCurrentDay = isSameDay(d, now);
                    const isSun = d.getDay() === 0;
                    return (
                      <span 
                        key={i} 
                        className={cn(
                          "w-6 h-6 flex items-center justify-center rounded-full mx-auto text-[10px] font-semibold transition-all",
                          isCurrentDay 
                            ? "bg-red-600 text-white font-black shadow-xs" 
                            : isSun ? "text-red-400 font-bold" : "text-slate-400"
                        )}
                      >
                        {getDate(d)}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5 text-xs">
                  <span className="text-slate-400 flex items-center gap-2 font-medium">
                    <Sun size={14} className="text-amber-400" /> Sunrise / Sunset
                  </span>
                  <span className="font-mono text-white font-bold">05:42 AM • 06:18 PM</span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5 text-xs">
                  <span className="text-slate-400 flex items-center gap-2 font-medium">
                    <Moon size={14} className="text-indigo-400" /> Cultural Date (বাংলা)
                  </span>
                  <span className="text-amber-400 font-bold">
                    {toBengaliNumerals(banglaDate.day)} {banglaDate.monthName}, {toBengaliNumerals(banglaDate.year)} বঙ্গাব্দ
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5 text-xs">
                  <span className="text-slate-400 font-medium">Day of the Year</span>
                  <span className="text-white font-bold font-mono">
                    Day {dayOfYear} of {totalDaysInYear} ({daysLeftInYear} left)
                  </span>
                </div>
              </div>

              {/* Physical Stack Depth Stats */}
              <div className="pt-2 border-t border-white/5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-400 mb-2">
                  <span>Physical Stack Volume</span>
                  <span className="text-white">{tornCountForEvent} torn / {daysRemaining} remaining</span>
                </div>
                <div className="h-2.5 bg-white/5 rounded-full p-0.5 border border-white/5 overflow-hidden">
                  <div 
                    style={{ width: `${Math.min(100, Math.max(10, (daysRemaining / Math.max(1, daysRemaining + tornCountForEvent)) * 100))}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-red-600 via-amber-500 to-emerald-500 transition-all duration-500"
                  />
                </div>
              </div>
            </div>

            {/* Wisdom of the Day Card */}
            <div className="bg-[#0F0F11] border border-white/5 rounded-[32px] p-6 space-y-3">
              <div className="flex items-center gap-2 text-xs font-black text-amber-400 uppercase tracking-widest">
                <Sparkles size={14} />
                Wisdom of the Day (বাণী)
              </div>
              <p className="text-xs sm:text-sm italic font-serif leading-relaxed text-slate-300">
                "{language === 'en' ? dailyQuote.en : dailyQuote.bn}"
              </p>
              <span className="text-[10px] font-bold uppercase tracking-wider block text-right text-slate-500">
                — {dailyQuote.author}
              </span>
            </div>
          </div>

          {/* THE REAL-LIFE PHYSICAL TEAR-OFF CALENDAR MOUNT */}
          <div className="order-1 lg:order-2 lg:col-span-7 flex flex-col items-center justify-start w-full">
            {/* Wooden Backboard (Mahogany / Walnut Texture) */}
            <div className="w-full max-w-sm sm:max-w-md relative p-3 sm:p-6 rounded-3xl sm:rounded-[36px] bg-gradient-to-b from-[#2E180E] via-[#241209] to-[#170B05] border-4 border-[#3D2114] shadow-[0_30px_70px_-15px_rgba(0,0,0,0.95)]">
              {/* Wood Grain Highlights & Bevel */}
              <div className="absolute inset-0 rounded-[32px] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-900/20 via-transparent to-black/40 pointer-events-none" />

              {/* Wall Hanging Loop / Brass Eyelet */}
              <div className="relative z-30 -mt-6 sm:-mt-8 mb-4 flex justify-center">
                <div className="w-10 h-7 rounded-t-full border-4 border-amber-600/80 bg-gradient-to-b from-amber-400/20 to-transparent shadow-inner flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full bg-black/80 border border-amber-500/60 shadow-inner" />
                </div>
              </div>

              {/* BRASS BINDING CLAMP HEADER BAR */}
              <div className="relative z-30 mb-0 shadow-2xl">
                <div className="h-14 sm:h-16 bg-gradient-to-b from-[#D4AF37] via-[#B8860B] to-[#785908] rounded-t-2xl border-t-2 border-x-2 border-amber-300/60 px-5 sm:px-8 flex items-center justify-between shadow-xl">
                  {/* Left Slotted Brass Screw */}
                  <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700 border border-amber-950 shadow-md flex items-center justify-center">
                    <div className="w-3.5 h-0.5 bg-amber-950 rotate-45 shadow-xs" />
                  </div>

                  {/* Clamp Foil Stamping */}
                  <div className="text-center select-none">
                    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.25em] sm:tracking-[0.35em] text-amber-950 drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)] block">
                      TEMPORAL PRESS • 365 DAYS
                    </span>
                    <span className="text-[8px] font-bold tracking-widest text-amber-900/80 uppercase">
                      DAILY TEAR-OFF CALENDAR • {now.getFullYear()}
                    </span>
                  </div>

                  {/* Right Slotted Brass Screw */}
                  <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700 border border-amber-950 shadow-md flex items-center justify-center">
                    <div className="w-3.5 h-0.5 bg-amber-950 -rotate-45 shadow-xs" />
                  </div>
                </div>

                {/* TORN PAPER FRINGE STUB (Jagged paper scraps remaining under clamp) */}
                <div className="h-2.5 sm:h-3 w-full bg-[#EDE6D4] relative overflow-hidden shadow-inner border-b border-dashed border-amber-900/30">
                  {/* Serrated jagged teeth pattern */}
                  <div 
                    className="w-full h-full opacity-60"
                    style={{
                      backgroundImage: `radial-gradient(circle at 50% 100%, transparent 3px, #EDE6D4 4px)`,
                      backgroundSize: '8px 8px'
                    }}
                  />
                  <div className="absolute inset-x-0 bottom-0 border-b-2 border-dashed border-amber-900/20" />
                </div>
              </div>

              {/* 3D PAPER STACK DEPTH (Thick pad edges) */}
              <div className="relative">
                {/* Stack Edge Shadow Layer 3 */}
                <div 
                  className={cn("absolute inset-x-3 -bottom-3 h-10 rounded-b-2xl shadow-2xl translate-y-3 opacity-70", paperThemeConfig.stackEdge)} 
                />
                {/* Stack Edge Shadow Layer 2 */}
                <div 
                  className={cn("absolute inset-x-1.5 -bottom-1.5 h-10 rounded-b-2xl shadow-xl translate-y-1.5 opacity-90", paperThemeConfig.stackEdge)} 
                />

                {/* ACTIVE SHEET HOUSING - LENGTH SIZED UP TO DAYS REMAINING */}
                <div className={cn(
                  "relative z-20 overflow-hidden rounded-b-2xl border-x-2 border-b-2 transition-colors duration-300 shadow-[0_20px_50px_rgba(0,0,0,0.6)]",
                  paperThemeConfig.paperBg,
                  paperThemeConfig.paperBorder
                )}>
                  {/* Perforated Die-Cut Seam */}
                  <div className="h-3.5 w-full bg-black/5 flex items-center justify-center relative overflow-hidden select-none border-b border-dashed border-black/15">
                    <div className="flex gap-2">
                      {Array.from({ length: 28 }).map((_, i) => (
                        <div key={i} className="w-1.5 h-1.5 rounded-full bg-black/15 shrink-0" />
                      ))}
                    </div>
                  </div>

                  {/* ANISOTROPIC REAL TEARING ANIMATION */}
                  <AnimatePresence mode="wait">
                    {!isTearing ? (
                      <motion.div
                        key={isTodayTorn ? 'torn' : 'active'}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ 
                          opacity: 0, 
                          y: 340, 
                          rotateZ: 18, 
                          rotateX: 35, 
                          skewX: 10,
                          scale: 0.88,
                          transformOrigin: "top left",
                          transition: { duration: 0.72, ease: [0.25, 1, 0.5, 1] } 
                        }}
                        className="p-5 sm:p-7 space-y-4 relative"
                      >
                        {/* Stamped Red Rubber Seal if Conquered */}
                        {isTodayTorn && (
                          <motion.div 
                            initial={{ scale: 2, opacity: 0, rotate: -25 }}
                            animate={{ scale: 1, opacity: 1, rotate: -14 }}
                            className="absolute inset-0 flex items-center justify-center z-40 pointer-events-none"
                          >
                            <div className="border-4 sm:border-6 border-red-600/90 text-red-600 font-black text-xl sm:text-3xl px-5 py-3 rounded-2xl uppercase tracking-widest shadow-2xl backdrop-blur-xs bg-red-600/5 rotate-[-14deg]">
                              ✓ CONQUERED & TORN
                              <span className="block text-[10px] font-bold tracking-wider text-center text-red-700/80 mt-0.5">
                                {format(todayTornRecord.tornAt, 'hh:mm a')} • ARCHIVED IN VAULT
                              </span>
                            </div>
                          </motion.div>
                        )}

                        {/* Top Real Calendar Header: Red Band with Month & Year */}
                        <div className={cn(
                          "rounded-xl p-3 sm:p-3.5 text-center shadow-md relative overflow-hidden",
                          paperThemeConfig.headerBg,
                          paperThemeConfig.headerText
                        )}>
                          {/* Top Row: Year & Milestone Rubber Stamp */}
                          <div className="flex items-center justify-between text-[11px] sm:text-xs font-black uppercase tracking-widest border-b border-white/20 pb-1 mb-1">
                            <span className="font-serif tracking-[0.2em]">{now.getFullYear()}</span>
                            <span className="bg-black/20 px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider text-white">
                              {language === 'en' ? `DAY ${dayOfYear} OF ${totalDaysInYear}` : `৩৬৫ দিনের ${toBengaliNumerals(dayOfYear)}তম দিন`}
                            </span>
                            <span className="font-serif tracking-[0.2em]">{toBengaliNumerals(now.getFullYear())}</span>
                          </div>

                          {/* Month Title */}
                          <h3 className="text-xl sm:text-2xl font-black uppercase tracking-[0.2em] sm:tracking-[0.25em] font-serif">
                            {language === 'en' ? format(now, 'MMMM') : ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'][now.getMonth()]}
                          </h3>
                        </div>

                        {/* Day of the Week (Bold Red on Sunday, Charcoal on weekdays) */}
                        <div className="text-center pt-0.5">
                          <h4 className={cn(
                            "text-base sm:text-lg font-black uppercase tracking-[0.3em] font-serif",
                            isSunday ? "text-red-600" : paperThemeConfig.textColor
                          )}>
                            {language === 'en' 
                              ? format(now, 'EEEE') 
                              : ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'][now.getDay()]}
                          </h4>
                          <p className={cn("text-[11px] font-semibold tracking-wider mt-0.5", paperThemeConfig.subtextColor)}>
                            {toBengaliNumerals(banglaDate.day)} {banglaDate.monthName}, {toBengaliNumerals(banglaDate.year)} বঙ্গাব্দ
                          </p>
                        </div>

                        {/* GIGANTIC ICONIC REAL-LIFE CALENDAR NUMERAL */}
                        <div className="text-center py-1 sm:py-2 relative">
                          <div className={cn(
                            "text-8xl sm:text-9xl font-black tracking-tighter leading-none font-serif select-none drop-shadow-sm",
                            paperThemeConfig.dateNumeralColor
                          )}>
                            {format(now, 'd')}
                          </div>

                          {/* Target Countdown Stamp: DAYS REMAINING (Calendar sheet shows up to here) */}
                          <div className="mt-3 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border-2 border-dashed border-red-600/60 bg-red-600/5 text-red-700 shadow-sm max-w-full">
                            <Target size={15} className="text-red-600 animate-pulse shrink-0" />
                            <span className="text-xs sm:text-sm font-black uppercase tracking-wider font-mono truncate">
                              {activeEvent ? `${daysRemaining} DAYS REMAINING TO ${activeEvent.title.toUpperCase()}` : `${daysRemaining} DAYS REMAINING`}
                            </span>
                          </div>
                        </div>

                        {/* Curled Paper Corner (Dog-Ear in bottom right corner!) */}
                        <div 
                          onClick={!isTodayTorn ? handleTearSheet : undefined}
                          title={!isTodayTorn ? "Click corner to tear sheet" : ""}
                          className={cn(
                            "absolute bottom-0 right-0 w-8 h-8 cursor-pointer transition-transform group",
                            !isTodayTorn ? "hover:scale-125" : ""
                          )}
                        >
                          <div className="w-full h-full bg-gradient-to-tl from-black/20 via-black/10 to-transparent border-t border-l border-black/20 rounded-tl-md shadow-inner" />
                        </div>
                      </motion.div>
                    ) : (
                      /* Realistic Tearing Animation in Progress */
                      <motion.div 
                        initial={{ opacity: 0.6, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="p-8 text-center space-y-3 py-20"
                      >
                        <Scissors size={40} className="text-red-600 animate-bounce mx-auto" />
                        <h4 className="text-lg font-black text-slate-900 uppercase italic font-serif">
                          Tearing Off Day Sheet...
                        </h4>
                        <p className="text-xs text-slate-500 max-w-xs mx-auto">
                          Snapping paper fibers and archiving your daily discipline to the Vault.
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* TEARING ACTION / CONQUERED STATUS ON WOODEN MOUNT */}
              <div className="mt-5 relative z-20 space-y-3">
                {!isTodayTorn ? (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={handleTearSheet}
                      disabled={isTearing}
                      className="w-full py-3.5 px-6 rounded-2xl font-black uppercase tracking-widest text-xs sm:text-sm flex items-center justify-center gap-3 transition-all transform hover:scale-[1.01] active:scale-[0.99] shadow-xl text-white bg-gradient-to-r from-red-600 via-red-500 to-amber-600 hover:from-red-500 hover:to-amber-500 shadow-red-600/30 group"
                    >
                      <Scissors size={18} className="group-hover:rotate-45 transition-transform" />
                      {language === 'en' ? "TEAR OFF TODAY'S SHEET" : "আজকের পাতা ছিঁড়ুন"}
                    </button>
                    <p className="text-[10px] text-center text-amber-200/50 font-medium">
                      * Rips off page with real sound & archives it to Vault
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-2xl bg-black/40 border border-amber-500/30 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                          <Award size={16} />
                        </div>
                        <div>
                          <h5 className="text-xs font-bold text-white">
                            {language === 'en' ? "Today's Sheet Conquered" : "আজকের পাতা সম্পন্ন ও ছিঁড়ে রাখা হয়েছে"}
                          </h5>
                          <p className="text-[10px] text-amber-200/60">
                            Archived at {format(todayTornRecord.tornAt, 'hh:mm a')}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleRestoreSheet}
                        className="text-xs font-bold text-amber-200/70 hover:text-red-400 flex items-center gap-1 transition-colors shrink-0"
                      >
                        <RotateCcw size={13} /> Restore
                      </button>
                    </div>

                    {/* Quick Reflection Note Input */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={dailyNote}
                        onChange={e => setDailyNote(e.target.value)}
                        placeholder={todayTornRecord.note || "Add today's victory reflection note..."}
                        className="flex-1 bg-black/50 border border-amber-500/30 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-amber-100/40 focus:outline-none focus:border-amber-400 font-medium"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (dailyNote.trim()) {
                            handleSaveTornNote(dailyNote);
                            setDailyNote('');
                          }
                        }}
                        className="px-3.5 py-2 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-sm shrink-0"
                      >
                        <PenTool size={13} /> Save Note
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW: TORN SHEETS VAULT */}
      {activeTab === 'vault' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-[#0F0F11] border border-white/5 rounded-3xl">
            <div>
              <h3 className="text-xl font-black text-white uppercase italic flex items-center gap-2">
                <Archive size={20} className="text-red-500" />
                Conquered Sheets Vault (ছেঁড়া পাতার খাতা)
              </h3>
              <p className="text-slate-400 text-xs font-medium mt-1">
                Every physical sheet you tear off is stamped and safely archived here as tangible proof of your daily struggle and progress.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-black text-white">
                Total Conquered: <span className="text-red-400">{tornRecords.length} Sheets</span>
              </span>
            </div>
          </div>

          {tornRecords.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tornRecords.map(record => {
                const tier = URGENCY_TIERS[record.urgencyTier || 'assault'];
                return (
                  <motion.div
                    key={record.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-6 rounded-[28px] bg-[#FAF7F0] border-2 border-[#E5DEC9] space-y-4 shadow-xl relative overflow-hidden group text-stone-900"
                  >
                    {/* Torn Top Perforated Serrated Edge */}
                    <div className="border-t-2 border-dashed border-red-900/30 pt-3 flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-widest text-stone-500 font-mono">
                        {record.dateStr}
                      </span>
                      <span className={cn("text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full border", tier.stampBorder, "bg-white shadow-xs")}>
                        {record.daysRemaining}d Left • {tier.name}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-black text-stone-900 group-hover:text-red-700 transition-colors">
                        {record.eventTitle}
                      </h4>
                      <p className="text-[11px] text-stone-600 italic mt-2 line-clamp-2 font-serif">
                        "{record.quoteEn}"
                      </p>
                    </div>

                    {record.note && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-xs text-amber-900">
                        <span className="text-[9px] font-black uppercase tracking-wider text-amber-800 block mb-1">
                          Conquered Reflection:
                        </span>
                        {record.note}
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[10px] text-stone-500 pt-2 border-t border-stone-200">
                      <span>Torn at {format(record.tornAt, 'hh:mm a')}</span>
                      <button
                        onClick={() => setTornRecords(prev => prev.filter(r => r.id !== record.id))}
                        className="text-stone-400 hover:text-red-600 transition-colors font-bold"
                      >
                        Delete
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-24 bg-[#0F0F11] border border-dashed border-white/10 rounded-[32px] space-y-4">
              <Archive size={40} className="text-slate-600 mx-auto" />
              <h4 className="text-lg font-black text-white uppercase italic">Vault Is Empty</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Tear off today's calendar sheet from the Daily Tear Pad to preserve your first conquered day in the history archives!
              </p>
              <button
                onClick={() => setActiveTab('pad')}
                className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-black text-xs rounded-xl uppercase tracking-wider transition-all shadow-lg"
              >
                Go To Tear Pad
              </button>
            </div>
          )}
        </div>
      )}

      {/* VIEW: URGENCY TIERS GUIDE */}
      {activeTab === 'tiers' && (
        <div className="space-y-6">
          <div className="p-6 bg-[#0F0F11] border border-white/5 rounded-3xl">
            <h3 className="text-xl font-black text-white uppercase italic flex items-center gap-2">
              <Layers size={20} className="text-red-500" />
              Countdown Urgency Tiers Architecture
            </h3>
            <p className="text-slate-400 text-xs font-medium mt-1">
              The Tear-Off Calendar automatically adjusts its tactical directives, urgency color auras, and study checklists based on these four strategic countdown tiers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Object.values(URGENCY_TIERS).map(tier => {
              const isCurrent = currentTierKey === tier.id;
              return (
                <div
                  key={tier.id}
                  className={cn(
                    "p-8 rounded-[32px] bg-[#0F0F11] border transition-all space-y-4 relative overflow-hidden",
                    isCurrent ? "border-white/30 shadow-2xl bg-white/[0.02]" : "border-white/5 hover:border-white/10"
                  )}
                >
                  <div 
                    className="absolute top-0 right-0 w-32 h-32 blur-[80px] opacity-15 rounded-full pointer-events-none"
                    style={{ backgroundColor: tier.color }}
                  />

                  <div className="flex items-center justify-between">
                    <span className={cn("px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border", tier.badgeBg)}>
                      {tier.range}
                    </span>
                    {isCurrent && (
                      <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                        Active Tier
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="text-xl font-black text-white tracking-tight">
                      {tier.name}
                    </h4>
                    <p className="text-xs font-bold text-slate-500 mt-0.5">
                      {tier.nameBn}
                    </p>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {language === 'en' ? tier.descriptionEn : tier.descriptionBn}
                  </p>

                  <div className="pt-4 border-t border-white/5 flex items-center gap-2 text-xs font-bold text-slate-400">
                    <Zap size={14} style={{ color: tier.color }} />
                    <span>Focus Strategy: {tier.id === 'crucible' ? 'Rapid mock exams, formula speed-recall, and error analysis' : tier.id === 'assault' ? 'Formula drills, weak spot eradication, and mock tests' : tier.id === 'momentum' ? 'Module completion and steady daily study rhythms' : 'Core conceptual clarity and habit consistency'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
