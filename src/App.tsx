import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Timer as TimerIcon, 
  Target, 
  Trophy, 
  Zap, 
  Flame, 
  Settings,
  BrainCircuit,
  Award,
  BookOpen,
  GraduationCap,
  RefreshCw,
  Sparkles,
  Library as LibraryIcon,
  BarChart3,
  Globe,
  AlertTriangle,
  Hourglass,
  CalendarDays,
  Moon,
  Smartphone,
  Monitor,
  MoreHorizontal,
  X,
  ChevronUp,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { handleFirestoreError, OperationType } from './lib/firestore-errors';
import { Rank, StudySession, Goal, UserStats, TimerSettings, RevisionItem, ExamRecord, Holiday, CountdownEvent, TimelineSeason, TimelineObjective, SleepRecord } from './types';
import { 
  format, 
  isToday, 
  isYesterday, 
  isSameWeek, 
  isSameMonth, 
  addDays, 
  subDays,
  startOfDay,
  endOfDay,
  differenceInCalendarDays,
  isSameDay,
  eachDayOfInterval,
  isWithinInterval,
  endOfWeek,
  endOfMonth
} from 'date-fns';
import { 
  doc, 
  onSnapshot, 
  setDoc, 
  collection, 
  addDoc, 
  deleteDoc, 
  updateDoc, 
  query, 
  orderBy,
  writeBatch
} from 'firebase/firestore';
import { db, AppUser } from './firebase';
import { GoogleGenAI, Type } from "@google/genai";

import AIAssistant from './components/AIAssistant';
import Library from './components/Library';
import ZenGarden from './components/ZenGarden';
import Quests from './components/Quests';
import Analytics from './components/Analytics';
import GlobalArena from './components/GlobalArena';
import CalendarStats from './components/CalendarStats';

// Components
import Dashboard from './components/Dashboard';
import Timer from './components/Timer';
import Goals from './components/Goals';
import RankSystem from './components/RankSystem';
import HallOfFame from './components/HallOfFame';
import Motivation from './components/Motivation';
import SettingsModal from './components/SettingsModal';
import Revisions from './components/Revisions';
import Exams from './components/Exams';
import CountdownCalendar from './components/CountdownCalendar';
import ManualLog from './components/ManualLog';

const RANKS: { name: Rank; minPoints: number; color: string }[] = [
  { name: 'Novice', minPoints: 0, color: 'text-slate-400' },
  { name: 'Apprentice', minPoints: 1000, color: 'text-emerald-400' },
  { name: 'Scholar', minPoints: 5000, color: 'text-blue-400' },
  { name: 'Sage', minPoints: 15000, color: 'text-purple-400' },
  { name: 'Archon', minPoints: 50000, color: 'text-amber-400' },
  { name: 'Apex', minPoints: 150000, color: 'text-rose-500' },
];

function CyberBackground() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      <div className="absolute inset-0 cyber-grid opacity-[0.03]" />
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-rose-500/10 blur-[120px] animate-pulse-glow" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-purple-500/10 blur-[120px] animate-pulse-glow delay-1000" />
      
      {/* Data Streams */}
      <div className="absolute inset-0 opacity-[0.02]">
        {[...Array(10)].map((_, i) => (
          <div 
            key={i}
            className="absolute w-px h-full bg-gradient-to-b from-transparent via-white to-transparent animate-scanline"
            style={{ 
              left: `${i * 10}%`, 
              animationDelay: `${i * 0.8}s`,
              animationDuration: `${5 + i}s`
            }}
          />
        ))}
      </div>

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[#0A0A0A]" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0A0A0A]/50 to-[#0A0A0A]" />
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'timer' | 'goals' | 'rank' | 'hof' | 'motivation' | 'revisions' | 'zen_garden' | 'ai_assistant' | 'library' | 'quests' | 'analytics' | 'global_arena' | 'exams' | 'countdown' | 'global_wisdom' | 'calendar_stats'>('dashboard');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [deviceMode, setDeviceMode] = useState<'responsive' | 'phone_frame'>(() => {
    try {
      return (localStorage.getItem('apex_device_mode') as 'responsive' | 'phone_frame') || 'responsive';
    } catch {
      return 'responsive';
    }
  });
  const [isMobileScreen, setIsMobileScreen] = useState(false);
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobileScreen(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleDeviceModeToggle = (mode: 'responsive' | 'phone_frame') => {
    setDeviceMode(mode);
    try {
      localStorage.setItem('apex_device_mode', mode);
    } catch {}
  };
  const [user] = useState<AppUser>(() => {
    let localUid = 'apex_user_default';
    try {
      const saved = localStorage.getItem('apex_local_user_id');
      if (saved) {
        localUid = saved;
      } else {
        localUid = 'apex_user_' + Math.random().toString(36).substring(2, 10);
        localStorage.setItem('apex_local_user_id', localUid);
      }
    } catch {
      // fallback
    }
    return {
      uid: localUid,
      displayName: 'Elite Scholar',
      email: null
    };
  });
  const [isAuthReady] = useState(true);
  
  // State
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [revisions, setRevisions] = useState<RevisionItem[]>([]);
  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [countdownEvents, setCountdownEvents] = useState<CountdownEvent[]>([]);
  const [timelineSeasons, setTimelineSeasons] = useState<TimelineSeason[]>([]);
  const [sleepLogs, setSleepLogs] = useState<SleepRecord[]>(() => {
    try {
      const saved = localStorage.getItem('focusforge_sleep_records');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [timerSettings, setTimerSettings] = useState<TimerSettings>({
    pomodoro: 25,
    deepWork: 50,
    break: 5
  });
  const [stats, setStats] = useState<UserStats>({
    name: 'Elite Scholar',
    totalStudyMinutes: 0,
    streakDays: 0,
    completedSessions: 0,
    lastStudyDate: null,
    rank: 'Novice',
    points: 0
  });

  // Real-time Data Sync
  useEffect(() => {
    if (!user) {
      setSessions([]);
      setGoals([]);
      setRevisions([]);
      return;
    }

    // Sync Stats
    const statsUnsub = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        setStats(docSnap.data() as UserStats);
      } else {
        // Initialize new user stats
        const initialStats: UserStats = {
          name: user.displayName || 'Elite Scholar',
          totalStudyMinutes: 0,
          streakDays: 0,
          completedSessions: 0,
          lastStudyDate: null,
          lastPenaltyDate: Date.now(),
          rank: 'Novice',
          points: 0
        };
        setDoc(doc(db, 'users', user.uid), initialStats).catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`));
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    });

    // Sync Timer Settings
    const settingsUnsub = onSnapshot(doc(db, 'users', user.uid, 'settings', 'timer'), (docSnap) => {
      if (docSnap.exists()) {
        setTimerSettings(docSnap.data() as TimerSettings);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}/settings/timer`);
    });

    // Sync Sessions
    const sessionsQuery = query(collection(db, 'users', user.uid, 'sessions'), orderBy('startTime', 'desc'));
    const sessionsUnsub = onSnapshot(sessionsQuery, (snap) => {
      setSessions(snap.docs.map(d => ({ id: d.id, ...d.data() } as StudySession)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/sessions`);
    });

    // Sync Goals
    const goalsUnsub = onSnapshot(collection(db, 'users', user.uid, 'goals'), (snap) => {
      setGoals(snap.docs.map(d => ({ id: d.id, ...d.data() } as Goal)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/goals`);
    });

    // Sync Revisions
    const revisionsUnsub = onSnapshot(collection(db, 'users', user.uid, 'revisions'), (snap) => {
      setRevisions(snap.docs.map(d => ({ id: d.id, ...d.data() } as RevisionItem)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/revisions`);
    });

    // Sync Exams
    const examsQuery = query(collection(db, 'users', user.uid, 'exams'), orderBy('date', 'desc'));
    const examsUnsub = onSnapshot(examsQuery, (snap) => {
      setExams(snap.docs.map(d => ({ id: d.id, ...d.data() } as ExamRecord)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/exams`);
    });

    // Sync Holidays
    const holidaysQuery = query(collection(db, 'users', user.uid, 'holidays'), orderBy('startDate', 'desc'));
    const holidaysUnsub = onSnapshot(holidaysQuery, (snap) => {
      setHolidays(snap.docs.map(d => ({ id: d.id, ...d.data() } as Holiday)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/holidays`);
    });

    // Sync Countdown Events
    const countdownQuery = query(collection(db, 'users', user.uid, 'countdown'), orderBy('date', 'asc'));
    const countdownUnsub = onSnapshot(countdownQuery, (snap) => {
      setCountdownEvents(snap.docs.map(d => ({ id: d.id, ...d.data() } as CountdownEvent)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/countdown`);
    });

    // Sync Timeline Seasons
    const timelinesQuery = query(collection(db, 'users', user.uid, 'timelines'), orderBy('startDate', 'asc'));
    const timelinesUnsub = onSnapshot(timelinesQuery, (snap) => {
      setTimelineSeasons(snap.docs.map(d => ({ id: d.id, ...d.data() } as TimelineSeason)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/timelines`);
    });

    // Sync Sleep Logs
    const sleepQuery = query(collection(db, 'users', user.uid, 'sleep_logs'), orderBy('date', 'desc'));
    const sleepUnsub = onSnapshot(sleepQuery, (snap) => {
      const logs = snap.docs.map(d => ({ id: d.id, ...d.data() } as SleepRecord));
      setSleepLogs(logs);
      try {
        localStorage.setItem('focusforge_sleep_records', JSON.stringify(logs));
      } catch (e) {
        console.error(e);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/sleep_logs`);
    });

    return () => {
      statsUnsub();
      settingsUnsub();
      sessionsUnsub();
      goalsUnsub();
      revisionsUnsub();
      examsUnsub();
      holidaysUnsub();
      countdownUnsub();
      timelinesUnsub();
      sleepUnsub();
    };
  }, [user]);

  // Penalty Logic
  useEffect(() => {
    if (!user || !isAuthReady || !stats.name) return;

    const checkPenalties = async () => {
      const batch = writeBatch(db);
      let totalPenalty = 0;
      let penaltyApplied = false;

      // 1. Check Missed Study Days
      const lastActionDate = stats.lastStudyDate || stats.lastPenaltyDate || Date.now();
      const startDate = addDays(startOfDay(new Date(lastActionDate)), 1);
      const endDate = subDays(startOfDay(new Date()), 1);
      
      if (startDate <= endDate) {
        const days = eachDayOfInterval({ start: startDate, end: endDate });
        for (const day of days) {
          const isHoliday = holidays.some(h => 
            isWithinInterval(day, { start: startOfDay(h.startDate), end: endOfDay(h.endDate) })
          );
          if (!isHoliday) {
            totalPenalty += 50;
            penaltyApplied = true;
          }
        }
      }

      // 2. Check Missed Goals
      const now = new Date();
      const todayStart = startOfDay(now);

      const missedGoals = goals.filter(g => {
        if (g.completed || g.penaltyApplied) return false;
        
        const goalDate = new Date(g.dueDate);
        if (g.type === 'daily') {
          // Daily goals: Penalize if the day has passed
          return startOfDay(goalDate) < todayStart;
        } else if (g.type === 'weekly') {
          // Weekly goals: Penalize if the week has passed
          return endOfWeek(goalDate, { weekStartsOn: 1 }) < todayStart;
        } else if (g.type === 'monthly') {
          // Monthly goals: Penalize if the month has passed
          return endOfMonth(goalDate) < todayStart;
        }
        return false;
      });

      missedGoals.forEach(g => {
        totalPenalty += 30;
        penaltyApplied = true;
        
        // Mark as penalized so we don't double-charge
        batch.update(doc(db, 'users', user.uid, 'goals', g.id), { 
          penaltyApplied: true,
          // We don't change the dueDate anymore, it stays in the past to mark it as unfinished
        });
      });

      // 3. Check Missed Revisions
      const missedRevisions = revisions.filter(r => !r.completed && !r.penaltyApplied && startOfDay(new Date(r.scheduledDate)) < startOfDay(new Date()));
      missedRevisions.forEach(r => {
        totalPenalty += 20;
        batch.update(doc(db, 'users', user.uid, 'revisions', r.id), { penaltyApplied: true });
        penaltyApplied = true;
      });

      // 4. Daily Quote Auto-Refresh
      const todayDate = startOfDay(new Date()).getTime();
      if (!stats.dailyQuote || stats.dailyQuote.date !== todayDate) {
        try {
          const response = await fetch('/api/daily-quote');
          const quoteData = await response.json();
          
          batch.update(doc(db, 'users', user.uid), {
            dailyQuote: { ...quoteData, date: todayDate }
          });
          penaltyApplied = true; // Use this to trigger batch commit
        } catch (err) {
          console.error("Failed to fetch daily quote:", err);
        }
      }

      if (penaltyApplied) {
        const newPoints = Math.max(0, stats.points - totalPenalty);
        batch.update(doc(db, 'users', user.uid), { 
          points: newPoints,
          lastPenaltyDate: Date.now(),
          lastPenaltyAmount: totalPenalty
        });
        await batch.commit();
      }
    };

    // Run check once per session or periodically
    const timeout = setTimeout(checkPenalties, 5000); // Delay to ensure data is loaded
    return () => clearTimeout(timeout);
  }, [user, isAuthReady, stats.lastStudyDate, stats.lastPenaltyDate, goals, revisions]);

  // Goal Refresh Logic - Removed broken local filter

  // Rank Calculation
  useEffect(() => {
    const currentRank = RANKS.slice().reverse().find(r => stats.points >= r.minPoints);
    if (currentRank && currentRank.name !== stats.rank) {
      setStats(prev => ({ ...prev, rank: currentRank.name }));
    }
  }, [stats.points, stats.rank]);

    // Streak Calculation
    useEffect(() => {
      if (stats.lastStudyDate) {
        const lastDate = new Date(stats.lastStudyDate);
        if (isToday(lastDate)) return;
        
        if (isYesterday(lastDate)) {
          // Streak continues
        } else {
          // Check if all days between lastStudyDate and today were holidays
          const startDate = addDays(startOfDay(lastDate), 1);
          const endDate = subDays(startOfDay(new Date()), 1);
          
          let allHolidays = true;
          if (startDate <= endDate) {
            const days = eachDayOfInterval({ start: startDate, end: endDate });
            for (const day of days) {
              if (!holidays.some(h => isWithinInterval(day, { start: startOfDay(h.startDate), end: endOfDay(h.endDate) }))) {
                allHolidays = false;
                break;
              }
            }
          }

          if (!allHolidays) {
            const newStats = { ...stats, streakDays: 0 };
            setStats(newStats);
            updateDoc(doc(db, 'users', user.uid), { streakDays: 0 });
          }
        }
      }
    }, [stats.lastStudyDate, holidays]);

  const addSession = async (session: Omit<StudySession, 'id'>) => {
    if (!user) return;
    
    await addDoc(collection(db, 'users', user.uid, 'sessions'), session);
    
    // Update stats
    const pointsEarned = (session.duration) + (session.completed ? 10 : 0);
    
    // Check if the gap since last study was all holidays
    const isGapAllHolidays = () => {
      if (!stats.lastStudyDate) return true;
      const lastDate = new Date(stats.lastStudyDate);
      if (isYesterday(lastDate)) return true;
      if (isToday(lastDate)) return true;
      
      const startDate = addDays(startOfDay(lastDate), 1);
      const endDate = subDays(startOfDay(new Date()), 1);
      
      if (startDate > endDate) return true;

      const days = eachDayOfInterval({ start: startDate, end: endDate });
      return days.every(day => 
        holidays.some(h => isWithinInterval(day, { start: startOfDay(h.startDate), end: endOfDay(h.endDate) }))
      );
    };

    const sessionDate = new Date(session.startTime);
    const isSessionToday = isToday(sessionDate);
    const isSessionYesterday = isYesterday(sessionDate);

    const newStats = {
      ...stats,
      totalStudyMinutes: stats.totalStudyMinutes + session.duration,
      completedSessions: stats.completedSessions + (session.completed ? 1 : 0),
      points: stats.points + pointsEarned,
      lastStudyDate: Math.max(stats.lastStudyDate || 0, session.startTime),
      streakDays: (isToday(new Date(stats.lastStudyDate || 0)) || (isSessionToday && !isToday(new Date(stats.lastStudyDate || 0))))
        ? (isToday(new Date(stats.lastStudyDate || 0)) ? stats.streakDays : (isGapAllHolidays() ? stats.streakDays + 1 : 1))
        : stats.streakDays
    };
    await setDoc(doc(db, 'users', user.uid), newStats);
  };

  const handleFreshStart = async () => {
    if (!user) return;
    console.log('Starting Fresh Start protocol...');
    try {
      const batch = writeBatch(db);
      const now = new Date();

      // 1. Move all incomplete goals to their current period's end
      const incompleteGoals = goals.filter(g => !g.completed);
      console.log(`Refreshing ${incompleteGoals.length} incomplete goals...`);
      
      incompleteGoals.forEach(g => {
        let newDueDate = now.getTime();
        if (g.type === 'weekly') {
          newDueDate = endOfWeek(now, { weekStartsOn: 1 }).getTime();
        } else if (g.type === 'monthly') {
          newDueDate = endOfMonth(now).getTime();
        } else {
          newDueDate = startOfDay(now).getTime();
        }

        batch.update(doc(db, 'users', user.uid, 'goals', g.id), {
          dueDate: newDueDate,
          penaltyApplied: false,
          carriedOver: false
        });
      });

      // 1.5. Remove all incomplete revisions (Fresh Start)
      const incompleteRevisions = revisions.filter(r => !r.completed);
      console.log(`Removing ${incompleteRevisions.length} incomplete revisions for a fresh start...`);
      incompleteRevisions.forEach(r => {
        batch.delete(doc(db, 'users', user.uid, 'revisions', r.id));
      });

      // 2. Reset lastStudyDate to yesterday to allow streak to continue/start fresh
      const yesterday = subDays(new Date(), 1).getTime();
      console.log('Resetting system status and excusing penalties...');
      
      batch.update(doc(db, 'users', user.uid), {
        lastStudyDate: yesterday,
        lastPenaltyAmount: null,
        lastPenaltyDate: Date.now()
      });

      await batch.commit();
      console.log('Fresh Start protocol completed successfully.');
      setNotification({ message: 'System Refreshed: Goals moved & Revisions cleared.', type: 'success' });
      setTimeout(() => setNotification(null), 5000);
    } catch (error) {
      console.error('Fresh Start failed:', error);
      setNotification({ message: 'Refresh Failed: Please check your connection.', type: 'error' });
      setTimeout(() => setNotification(null), 5000);
    }
  };

  const addExam = async (exam: Omit<ExamRecord, 'id'>) => {
    if (!user) return;
    await addDoc(collection(db, 'users', user.uid, 'exams'), exam);
    
    // Reward points for taking exams
    const bonus = exam.type === 'top' ? 100 : 50;
    const performanceBonus = Math.floor((exam.score / exam.totalScore) * 50);
    await updateDoc(doc(db, 'users', user.uid), { 
      points: stats.points + bonus + performanceBonus 
    });
  };

  const addHoliday = async (startDate: number, endDate: number, reason?: string) => {
    if (!user) return;
    await addDoc(collection(db, 'users', user.uid, 'holidays'), { startDate, endDate, reason });
  };

  const deleteHoliday = async (id: string) => {
    if (!user) return;
    await deleteDoc(doc(db, 'users', user.uid, 'holidays', id));
  };

  const addCountdownEvent = async (event: Omit<CountdownEvent, 'id'>) => {
    if (!user) return;
    await addDoc(collection(db, 'users', user.uid, 'countdown'), event);
  };

  const deleteCountdownEvent = async (id: string) => {
    if (!user) return;
    await deleteDoc(doc(db, 'users', user.uid, 'countdown', id));
  };

  const updateCountdownEvent = async (id: string, event: Partial<CountdownEvent>) => {
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid, 'countdown', id), event);
  };

  const addTimelineSeason = async (season: Omit<TimelineSeason, 'id'>) => {
    if (!user) return;
    await addDoc(collection(db, 'users', user.uid, 'timelines'), season);
  };

  const updateTimelineSeason = async (id: string, season: Partial<TimelineSeason>) => {
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid, 'timelines', id), season);
  };

  const deleteTimelineSeason = async (id: string) => {
    if (!user) return;
    await deleteDoc(doc(db, 'users', user.uid, 'timelines', id));
  };

  const toggleTimelineObjective = async (timelineId: string, objectiveId: string) => {
    if (!user) return;
    const timeline = timelineSeasons.find(t => t.id === timelineId);
    if (!timeline) return;

    const newObjectives = timeline.objectives.map(obj => 
      obj.id === objectiveId ? { ...obj, completed: !obj.completed } : obj
    );

    await updateDoc(doc(db, 'users', user.uid, 'timelines', timelineId), {
      objectives: newObjectives
    });

    // Reward points for completing objective
    const originalObj = timeline.objectives.find(o => o.id === objectiveId);
    if (originalObj && !originalObj.completed) {
      await updateDoc(doc(db, 'users', user.uid), {
        points: stats.points + 50
      });
    }
  };

  const toggleGoal = async (id: string) => {
    if (!user) return;
    const goal = goals.find(g => g.id === id);
    if (!goal) return;

    const newCompleted = !goal.completed;
    const batch = writeBatch(db);

    // Update Goal
    batch.update(doc(db, 'users', user.uid, 'goals', id), { completed: newCompleted });

    if (newCompleted) {
      // Update Stats
      batch.update(doc(db, 'users', user.uid), { points: stats.points + 20 });
      
      // Add Revisions
      const stages: (0 | 1 | 3 | 7)[] = [0, 1, 3, 7];
      stages.forEach(stage => {
        const revRef = doc(collection(db, 'users', user.uid, 'revisions'));
        batch.set(revRef, {
          goalId: id,
          goalTitle: goal.title,
          scheduledDate: startOfDay(addDays(new Date(), stage)).getTime(),
          completed: false,
          stage
        });
      });
    } else {
      // Remove associated revisions
      revisions.filter(r => r.goalId === id).forEach(r => {
        batch.delete(doc(db, 'users', user.uid, 'revisions', r.id));
      });
    }

    await batch.commit();
  };

  const addGoal = async (title: string, type: 'daily' | 'weekly' | 'monthly') => {
    if (!user) return;
    const now = new Date();
    let dueDate = now.getTime();
    
    if (type === 'weekly') {
      dueDate = endOfWeek(now, { weekStartsOn: 1 }).getTime();
    } else if (type === 'monthly') {
      dueDate = endOfMonth(now).getTime();
    } else {
      dueDate = startOfDay(now).getTime();
    }

    await addDoc(collection(db, 'users', user.uid, 'goals'), {
      title,
      completed: false,
      dueDate,
      createdAt: now.getTime(),
      type
    });
  };

  const deleteGoal = async (id: string) => {
    if (!user) return;
    await deleteDoc(doc(db, 'users', user.uid, 'goals', id));
  };

  const updateGoal = async (id: string, title: string) => {
    if (!user) return;
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', user.uid, 'goals', id), { title });
    revisions.filter(r => r.goalId === id).forEach(r => {
      batch.update(doc(db, 'users', user.uid, 'revisions', r.id), { goalTitle: title });
    });
    await batch.commit();
  };

  const toggleRevision = async (id: string) => {
    if (!user) return;
    const rev = revisions.find(r => r.id === id);
    if (!rev) return;

    const newCompleted = !rev.completed;
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', user.uid, 'revisions', id), { completed: newCompleted });
    if (newCompleted) {
      batch.update(doc(db, 'users', user.uid), { points: stats.points + 10 });
    }
    await batch.commit();
  };

  const handleSaveSleepLog = async (record: Omit<SleepRecord, 'id'>, existingId?: string) => {
    if (!user) {
      const id = existingId || `local_${Date.now()}`;
      const newLogs = existingId 
        ? sleepLogs.map(l => l.id === existingId ? { id, ...record } : l)
        : [{ id, ...record }, ...sleepLogs];
      setSleepLogs(newLogs);
      try {
        localStorage.setItem('focusforge_sleep_records', JSON.stringify(newLogs));
      } catch (e) {
        console.error(e);
      }
      setNotification({ message: 'Sleep record saved locally!', type: 'success' });
      return;
    }

    try {
      if (existingId) {
        await updateDoc(doc(db, 'users', user.uid, 'sleep_logs', existingId), record);
        setNotification({ message: 'Sleep log updated successfully!', type: 'success' });
      } else {
        await addDoc(collection(db, 'users', user.uid, 'sleep_logs'), record);
        setNotification({ message: 'Sleep & wake-up time logged!', type: 'success' });
      }
    } catch (e) {
      handleFirestoreError(e, existingId ? OperationType.UPDATE : OperationType.CREATE, `users/${user.uid}/sleep_logs`);
    }
  };

  const handleDeleteSleepLog = async (id: string) => {
    if (!user) {
      const newLogs = sleepLogs.filter(l => l.id !== id);
      setSleepLogs(newLogs);
      try {
        localStorage.setItem('focusforge_sleep_records', JSON.stringify(newLogs));
      } catch (e) {
        console.error(e);
      }
      setNotification({ message: 'Sleep record removed', type: 'success' });
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'sleep_logs', id));
      setNotification({ message: 'Sleep record removed', type: 'success' });
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `users/${user.uid}/sleep_logs/${id}`);
    }
  };


  const isFramedOnPC = !isMobileScreen && deviceMode === 'phone_frame';

  return (
    <div className={cn(
      "min-h-screen bg-[#0A0A0A] text-slate-200 font-sans selection:bg-rose-500/30 overflow-x-hidden",
      isFramedOnPC ? "flex flex-col items-center justify-start bg-[#070709]" : ""
    )}>
      <CyberBackground />

      {/* Top PC Control Bar when in Phone Frame Simulation */}
      {isFramedOnPC && (
        <header className="w-full bg-[#0E0E12]/95 backdrop-blur-xl border-b border-white/10 px-4 sm:px-6 py-3 flex items-center justify-between z-50 sticky top-0 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-rose-500 rounded-xl flex items-center justify-center text-white shadow-md shadow-rose-500/20">
              <Smartphone size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-white">Phone Shape Simulation Mode</span>
                <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 text-[10px] font-bold border border-rose-500/30">
                  390 × 844 · Mobile Ratio
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium hidden sm:block">Testing mobile compact layout on desktop. Real phones automatically display this full-screen.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleDeviceModeToggle('responsive')}
              className="px-3.5 py-1.5 sm:px-4 sm:py-2 bg-white/10 hover:bg-white/15 text-white font-bold text-xs rounded-xl flex items-center gap-2 transition-all border border-white/10 shadow-sm"
            >
              <Monitor size={14} />
              <span>Switch to PC View</span>
            </button>
          </div>
        </header>
      )}
      
      {/* Sidebar Navigation - only visible on Desktop PC when not in Phone Frame */}
      {!isFramedOnPC && (
        <nav className={cn(
          "hidden md:flex fixed left-0 top-0 h-full bg-[#0F0F0F]/80 backdrop-blur-2xl border-r border-white/5 flex-col z-50 transition-all duration-500 w-64",
          isFocusMode ? "-translate-x-full" : "translate-x-0 shadow-2xl shadow-black"
        )}>
          <div className="p-6 flex items-center gap-3">
            <img 
              src="/assets/aistudio/file_00000000d84c82108d1d6d3ab51d4749_ed9eef82.png" 
              alt="Apex Study Logo" 
              className="w-10 h-10 rounded-xl object-contain shadow-lg shadow-rose-500/25 ring-1 ring-white/10"
            />
            <span className="font-bold text-xl tracking-tighter text-white">APEX<span className="text-rose-500">STUDY</span></span>
          </div>

        <div className="flex-1 px-4 space-y-2 mt-8">
          <NavItem 
            icon={<LayoutDashboard />} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <NavItem 
            icon={<TimerIcon />} 
            label="Focus Timer" 
            active={activeTab === 'timer'} 
            onClick={() => setActiveTab('timer')} 
          />
          <NavItem 
            icon={<Target />} 
            label="Goals" 
            active={activeTab === 'goals'} 
            onClick={() => setActiveTab('goals')} 
          />
          <NavItem 
            icon={<RefreshCw />} 
            label="Revision" 
            active={activeTab === 'revisions'} 
            onClick={() => setActiveTab('revisions')} 
          />
          <NavItem 
            icon={<GraduationCap />} 
            label="Exams" 
            active={activeTab === 'exams'} 
            onClick={() => setActiveTab('exams')} 
          />
          <NavItem 
            icon={<Hourglass />} 
            label="Countdown" 
            active={activeTab === 'countdown'} 
            onClick={() => setActiveTab('countdown')} 
          />
          <NavItem 
            icon={<CalendarDays className="text-rose-500" />} 
            label="Calendar Stats" 
            active={activeTab === 'calendar_stats'} 
            onClick={() => setActiveTab('calendar_stats')} 
            special
          />
          
          {/* Unlocked Features */}
          {stats.points >= 2500 && (
            <NavItem 
              icon={<Sparkles className="text-emerald-500" />} 
              label="Zen Garden" 
              active={activeTab === 'zen_garden'} 
              onClick={() => setActiveTab('zen_garden')} 
              special
            />
          )}
          {stats.points >= 7500 && (
            <NavItem 
              icon={<Zap className="text-amber-500" />} 
              label="Daily Quests" 
              active={activeTab === 'quests'} 
              onClick={() => setActiveTab('quests')} 
              special
            />
          )}
          {stats.points >= 15000 && (
            <NavItem 
              icon={<BrainCircuit className="text-purple-500" />} 
              label="Sage AI" 
              active={activeTab === 'ai_assistant'} 
              onClick={() => setActiveTab('ai_assistant')} 
              special
            />
          )}
          {stats.points >= 25000 && (
            <NavItem 
              icon={<Globe className="text-rose-500" />} 
              label="Global Arena" 
              active={activeTab === 'global_arena'} 
              onClick={() => setActiveTab('global_arena')} 
              special
            />
          )}
          {stats.points >= 50000 && (
            <NavItem 
              icon={<BarChart3 className="text-amber-500" />} 
              label="Analytics" 
              active={activeTab === 'analytics'} 
              onClick={() => setActiveTab('analytics')} 
              special
            />
          )}
          {stats.points >= 150000 && (
            <NavItem 
              icon={<LibraryIcon className="text-rose-500" />} 
              label="Library" 
              active={activeTab === 'library'} 
              onClick={() => setActiveTab('library')} 
              special
            />
          )}

          <NavItem 
            icon={<Award />} 
            label="Rank System" 
            active={activeTab === 'rank'} 
            onClick={() => setActiveTab('rank')} 
          />
          <NavItem 
            icon={<BookOpen />} 
            label="Motivation" 
            active={activeTab === 'motivation'} 
            onClick={() => setActiveTab('motivation')} 
          />
          <div className="pt-4 mt-4 border-t border-white/5">
            <NavItem 
              icon={<Trophy className={cn(activeTab === 'hof' ? "text-amber-400" : "text-slate-400")} />} 
              label="Hall of Fame" 
              active={activeTab === 'hof'} 
              onClick={() => setActiveTab('hof')} 
              special
            />
          </div>
        </div>

        <div className="p-4 border-t border-white/5">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 md:bg-transparent">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-rose-500 to-purple-600 flex items-center justify-center text-white font-bold">
              {stats.rank[0]}
            </div>
            <div className="hidden md:block">
              <p className="text-sm font-bold text-white leading-none">{stats.name}</p>
              <p className="text-xs text-slate-500 mt-1">{stats.rank} • {stats.points.toLocaleString()} pts</p>
            </div>
          </div>
        </div>
      </nav>
      )}

      {/* Main Content Area / Phone Chassis Container */}
      <div className={cn(
        "flex-1 w-full transition-all duration-300",
        isFramedOnPC ? "flex items-center justify-center py-6 sm:py-8 px-4" : ""
      )}>
        {/* Phone Chassis (Active when in Phone Frame Simulation on PC) */}
        <div className={cn(
          "w-full transition-all duration-300",
          isFramedOnPC 
            ? "relative w-[390px] h-[844px] max-h-[92vh] bg-[#0A0A0A] rounded-[50px] border-[10px] border-[#202024] shadow-[0_30px_90px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.12)] ring-1 ring-white/10 overflow-hidden flex flex-col select-none" 
            : ""
        )}>
          {/* Top Notch / Dynamic Island (Only in Phone Frame) */}
          {isFramedOnPC && (
            <div className="h-6 w-full bg-[#0A0A0A] shrink-0 flex items-center justify-center pt-1.5 z-50">
              <div className="w-24 h-4 bg-black rounded-full flex items-center justify-end px-2 border border-white/15">
                <div className="w-2 h-2 rounded-full bg-[#151518] border border-white/20" />
              </div>
            </div>
          )}

          {/* Scrollable Viewport */}
          <div className={cn(
            "flex-1 flex flex-col relative",
            isFramedOnPC ? "overflow-y-auto overflow-x-hidden scrollbar-none" : ""
          )}>
            <main className={cn(
              "min-h-screen transition-all duration-500 relative z-10 flex flex-col flex-1",
              isFocusMode ? "pl-0" : (!isFramedOnPC ? "pl-0 md:pl-64" : "pl-0")
            )}>
              {/* Header */}
              <header className={cn(
                "h-14 md:h-20 border-b border-white/5 flex items-center justify-between px-3.5 sm:px-6 md:px-8 sticky top-0 bg-[#0A0A0A]/85 backdrop-blur-md z-30 transition-all duration-500",
                isFocusMode ? "-translate-y-full" : "translate-y-0"
              )}>
                {/* Left: Mobile Brand OR Desktop Active Tab Info */}
                <div className="flex items-center gap-3">
                  {/* Mobile Brand (visible on mobile screens or in phone frame) */}
                  <div className={cn("flex items-center gap-2", isFramedOnPC ? "flex" : "md:hidden")}>
                    <img 
                      src="/assets/aistudio/file_00000000d84c82108d1d6d3ab51d4749_ed9eef82.png" 
                      alt="Apex Study Logo" 
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-contain shadow-md shadow-rose-500/25 ring-1 ring-white/10"
                    />
                    <span className="font-bold text-sm sm:text-base tracking-tighter text-white">APEX<span className="text-rose-500">STUDY</span></span>
                  </div>

                  {/* Desktop Active Tab Info (hidden in mobile / phone frame) */}
                  <div className={cn("hidden items-center gap-4", !isFramedOnPC && "md:flex")}>
                    <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/10">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">System Online</span>
                    </div>
                    <div>
                      <h1 className="text-lg font-black text-white uppercase italic tracking-tight">{activeTab.replace('_', ' ')}</h1>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{format(new Date(), 'EEEE, MMMM do')}</p>
                    </div>
                  </div>
                </div>
                
                {/* Right: Device Mode Toggle (Desktop), Streak, Settings */}
                <div className="flex items-center gap-2 sm:gap-4 md:gap-6">
                  {/* PC View / Phone Shape Toggle (Only visible on Desktop screen) */}
                  {!isMobileScreen && !isFramedOnPC && (
                    <div className="hidden lg:flex items-center p-1 bg-white/5 rounded-xl border border-white/10 text-xs">
                      <button 
                        type="button"
                        onClick={() => handleDeviceModeToggle('responsive')}
                        className={cn(
                          "flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all text-xs",
                          deviceMode === 'responsive' 
                            ? "bg-rose-500 text-white shadow-md shadow-rose-500/20" 
                            : "text-slate-400 hover:text-white"
                        )}
                        title="Full PC Desktop View"
                      >
                        <Monitor size={14} />
                        <span>PC View</span>
                      </button>
                      <button 
                        type="button"
                        onClick={() => handleDeviceModeToggle('phone_frame')}
                        className={cn(
                          "flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all text-xs",
                          deviceMode === 'phone_frame' 
                            ? "bg-rose-500 text-white shadow-md shadow-rose-500/20" 
                            : "text-slate-400 hover:text-white"
                        )}
                        title="Phone Shape Simulation (Mobile Ratio)"
                      >
                        <Smartphone size={14} />
                        <span>Phone Shape</span>
                      </button>
                    </div>
                  )}

                  {/* Streak Indicator */}
                  <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1 sm:py-2 bg-white/5 rounded-full border border-white/5">
                    <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-500 shrink-0" />
                    <span className="text-xs sm:text-sm font-bold text-white whitespace-nowrap">
                      {stats.streakDays} <span className="hidden sm:inline">Day Streak</span><span className="sm:hidden">d</span>
                    </span>
                  </div>

                  {/* Settings Trigger */}
                  <button 
                    onClick={() => setIsSettingsOpen(true)}
                    className="p-1.5 sm:p-2 hover:bg-white/5 rounded-full transition-colors text-slate-400 hover:text-white"
                    title="Settings"
                  >
                    <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                </div>
              </header>

              <div className={cn(
                "max-w-7xl mx-auto w-full transition-all duration-300",
                isFramedOnPC ? "p-3 pb-24" : "p-3 sm:p-6 md:p-8 pb-24 md:pb-8"
              )}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'dashboard' && (
                <Dashboard 
                  stats={stats} 
                  sessions={sessions} 
                  goals={goals} 
                  revisions={revisions}
                  holidays={holidays}
                  countdownEvents={countdownEvents}
                  onNavigateToRevisions={() => setActiveTab('revisions')}
                  onNavigateToCalendarStats={() => setActiveTab('calendar_stats')}
                  onNavigateToCountdown={() => setActiveTab('countdown')}
                  onClearPenalty={async () => {
                    if (user) {
                      await updateDoc(doc(db, 'users', user.uid), { lastPenaltyAmount: null });
                    }
                  }}
                  onFreshStart={handleFreshStart}
                />
              )}
              {activeTab === 'timer' && (
                <div className="space-y-12">
                  <Timer 
                    addSession={addSession} 
                    settings={timerSettings} 
                    points={stats.points} 
                    isFocusMode={isFocusMode}
                    setIsFocusMode={setIsFocusMode}
                  />
                  <ManualLog addSession={addSession} />
                </div>
              )}
              {activeTab === 'goals' && <Goals goals={goals} holidays={holidays} toggleGoal={toggleGoal} addGoal={addGoal} deleteGoal={deleteGoal} updateGoal={updateGoal} />}
              {activeTab === 'revisions' && <Revisions revisions={revisions} toggleRevision={toggleRevision} />}
              {activeTab === 'rank' && <RankSystem stats={stats} />}
              {activeTab === 'hof' && <HallOfFame sessions={sessions} goals={goals} />}
              {activeTab === 'motivation' && <Motivation dailyQuote={stats.dailyQuote} />}
              {activeTab === 'zen_garden' && <ZenGarden />}
              {activeTab === 'ai_assistant' && <AIAssistant />}
              {activeTab === 'library' && <Library />}
              {activeTab === 'quests' && <Quests points={stats.points} />}
              {activeTab === 'analytics' && (
                <Analytics 
                  points={stats.points} 
                  sessions={sessions} 
                  goals={goals} 
                  revisions={revisions}
                  exams={exams}
                />
              )}
              {activeTab === 'global_arena' && <GlobalArena points={stats.points} />}
              {activeTab === 'exams' && <Exams exams={exams} addExam={addExam} goals={goals} holidays={holidays} />}
              {activeTab === 'countdown' && (
                <CountdownCalendar 
                  events={countdownEvents} 
                  addEvent={addCountdownEvent} 
                  updateEvent={updateCountdownEvent}
                  deleteEvent={deleteCountdownEvent} 
                  timelineSeasons={timelineSeasons}
                  addTimeline={addTimelineSeason}
                  updateTimeline={updateTimelineSeason}
                  deleteTimeline={deleteTimelineSeason}
                  toggleObjective={toggleTimelineObjective}
                  sleepLogs={sleepLogs}
                  onSaveSleepLog={handleSaveSleepLog}
                />
              )}
              {activeTab === 'calendar_stats' && (
                <CalendarStats 
                  sessions={sessions}
                  goals={goals}
                  revisions={revisions}
                  exams={exams}
                  stats={stats}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>

    {/* Bottom Home Indicator (in Phone Frame mode) */}
    {isFramedOnPC && (
      <div className="h-3.5 bg-[#0A0A0A] shrink-0 flex items-center justify-center z-50">
        <div className="w-28 h-1 bg-white/30 rounded-full" />
      </div>
    )}

    {/* Mobile Bottom Navigation Bar */}
    <nav className={cn(
      "z-40 bg-[#0E0E12]/95 backdrop-blur-xl border-t border-white/10 px-2 py-1 flex items-center justify-around",
      isFramedOnPC ? "absolute bottom-3.5 inset-x-0" : "fixed bottom-0 inset-x-0 md:hidden",
      isFocusMode && "hidden"
    )}>
      <MobileNavItem 
        icon={<LayoutDashboard size={19} />} 
        label="Home" 
        active={activeTab === 'dashboard'} 
        onClick={() => setActiveTab('dashboard')} 
      />
      <MobileNavItem 
        icon={<TimerIcon size={19} />} 
        label="Timer" 
        active={activeTab === 'timer'} 
        onClick={() => setActiveTab('timer')} 
      />
      <MobileNavItem 
        icon={<Hourglass size={19} />} 
        label="Calendar" 
        active={activeTab === 'countdown' || activeTab === 'calendar_stats'} 
        onClick={() => setActiveTab('countdown')} 
      />
      <MobileNavItem 
        icon={<GraduationCap size={19} />} 
        label="Exams" 
        active={activeTab === 'exams'} 
        onClick={() => setActiveTab('exams')} 
      />
      <MobileNavItem 
        icon={<MoreHorizontal size={19} />} 
        label="More" 
        active={isMobileMoreOpen || ['goals', 'revisions', 'rank', 'hof', 'motivation', 'zen_garden', 'quests', 'analytics'].includes(activeTab)} 
        onClick={() => setIsMobileMoreOpen(true)} 
        badge={goals.filter(g => !g.completed).length + revisions.filter(r => !r.completed).length}
      />
    </nav>
  </div>
</div>

{/* Mobile More Features Drawer */}
<AnimatePresence>
  {isMobileMoreOpen && (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0"
        onClick={() => setIsMobileMoreOpen(false)}
      />
      
      <motion.div 
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className={cn(
          "relative z-10 w-full max-w-lg bg-[#111115] border-t border-white/10 rounded-t-[32px] p-5 pb-8 shadow-2xl flex flex-col max-h-[85vh]",
          isFramedOnPC && "max-w-[390px] absolute bottom-0 rounded-t-[32px]"
        )}
      >
        <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-4" />
        
        <div className="flex items-center justify-between pb-3 border-b border-white/5 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-rose-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
              {stats.rank[0]}
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{stats.name}</h3>
              <p className="text-[10px] text-slate-400 font-medium">{stats.rank} · {stats.points.toLocaleString()} pts</p>
            </div>
          </div>
          <button 
            type="button"
            onClick={() => setIsMobileMoreOpen(false)}
            className="p-1.5 rounded-full bg-white/5 text-slate-400 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto space-y-2 pr-1 max-h-[60vh]">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-1">Study Tools</p>
          <div className="grid grid-cols-2 gap-2">
            <button 
              type="button"
              onClick={() => { setActiveTab('goals'); setIsMobileMoreOpen(false); }}
              className={cn(
                "p-3 rounded-2xl border text-left flex items-center gap-3 transition-all",
                activeTab === 'goals' ? "bg-rose-500/15 border-rose-500/40 text-rose-400" : "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10"
              )}
            >
              <Target size={18} className="text-rose-400 shrink-0" />
              <div className="truncate">
                <span className="text-xs font-bold block truncate">Goals</span>
                <span className="text-[10px] text-slate-500 block truncate">{goals.filter(g => !g.completed).length} pending</span>
              </div>
            </button>

            <button 
              type="button"
              onClick={() => { setActiveTab('revisions'); setIsMobileMoreOpen(false); }}
              className={cn(
                "p-3 rounded-2xl border text-left flex items-center gap-3 transition-all",
                activeTab === 'revisions' ? "bg-amber-500/15 border-amber-500/40 text-amber-400" : "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10"
              )}
            >
              <RefreshCw size={18} className="text-amber-400 shrink-0" />
              <div className="truncate">
                <span className="text-xs font-bold block truncate">Revision</span>
                <span className="text-[10px] text-slate-500 block truncate">{revisions.filter(r => !r.completed).length} items</span>
              </div>
            </button>

            <button 
              type="button"
              onClick={() => { setActiveTab('calendar_stats'); setIsMobileMoreOpen(false); }}
              className={cn(
                "p-3 rounded-2xl border text-left flex items-center gap-3 transition-all",
                activeTab === 'calendar_stats' ? "bg-rose-500/15 border-rose-500/40 text-rose-400" : "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10"
              )}
            >
              <CalendarDays size={18} className="text-rose-400 shrink-0" />
              <div className="truncate">
                <span className="text-xs font-bold block truncate">Calendar Stats</span>
                <span className="text-[10px] text-slate-500 block truncate">Heatmap & log</span>
              </div>
            </button>

            <button 
              type="button"
              onClick={() => { setActiveTab('analytics'); setIsMobileMoreOpen(false); }}
              className={cn(
                "p-3 rounded-2xl border text-left flex items-center gap-3 transition-all",
                activeTab === 'analytics' ? "bg-blue-500/15 border-blue-500/40 text-blue-400" : "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10"
              )}
            >
              <BarChart3 size={18} className="text-blue-400 shrink-0" />
              <div className="truncate">
                <span className="text-xs font-bold block truncate">Analytics</span>
                <span className="text-[10px] text-slate-500 block truncate">Deep focus</span>
              </div>
            </button>
          </div>

          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-1 pt-2">Progress & Rank</p>
          <div className="grid grid-cols-2 gap-2">
            <button 
              type="button"
              onClick={() => { setActiveTab('rank'); setIsMobileMoreOpen(false); }}
              className={cn(
                "p-3 rounded-2xl border text-left flex items-center gap-3 transition-all",
                activeTab === 'rank' ? "bg-purple-500/15 border-purple-500/40 text-purple-400" : "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10"
              )}
            >
              <Award size={18} className="text-purple-400 shrink-0" />
              <div className="truncate">
                <span className="text-xs font-bold block truncate">Rank System</span>
                <span className="text-[10px] text-slate-500 block truncate">{stats.rank}</span>
              </div>
            </button>

            <button 
              type="button"
              onClick={() => { setActiveTab('hof'); setIsMobileMoreOpen(false); }}
              className={cn(
                "p-3 rounded-2xl border text-left flex items-center gap-3 transition-all",
                activeTab === 'hof' ? "bg-amber-500/15 border-amber-500/40 text-amber-400" : "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10"
              )}
            >
              <Trophy size={18} className="text-amber-400 shrink-0" />
              <div className="truncate">
                <span className="text-xs font-bold block truncate">Hall of Fame</span>
                <span className="text-[10px] text-slate-500 block truncate">Best streaks</span>
              </div>
            </button>

            <button 
              type="button"
              onClick={() => { setActiveTab('motivation'); setIsMobileMoreOpen(false); }}
              className={cn(
                "p-3 rounded-2xl border text-left flex items-center gap-3 transition-all",
                activeTab === 'motivation' ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400" : "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10"
              )}
            >
              <BookOpen size={18} className="text-emerald-400 shrink-0" />
              <div className="truncate">
                <span className="text-xs font-bold block truncate">Motivation</span>
                <span className="text-[10px] text-slate-500 block truncate">Daily wisdom</span>
              </div>
            </button>

            {stats.points >= 2500 && (
              <button 
                type="button"
                onClick={() => { setActiveTab('zen_garden'); setIsMobileMoreOpen(false); }}
                className={cn(
                  "p-3 rounded-2xl border text-left flex items-center gap-3 transition-all",
                  activeTab === 'zen_garden' ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400" : "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10"
                )}
              >
                <Sparkles size={18} className="text-emerald-400 shrink-0" />
                <div className="truncate">
                  <span className="text-xs font-bold block truncate">Zen Garden</span>
                  <span className="text-[10px] text-slate-500 block truncate">Rest mode</span>
                </div>
              </button>
            )}

            {stats.points >= 7500 && (
              <button 
                type="button"
                onClick={() => { setActiveTab('quests'); setIsMobileMoreOpen(false); }}
                className={cn(
                  "p-3 rounded-2xl border text-left flex items-center gap-3 transition-all",
                  activeTab === 'quests' ? "bg-amber-500/15 border-amber-500/40 text-amber-400" : "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10"
                )}
              >
                <Zap size={18} className="text-amber-400 shrink-0" />
                <div className="truncate">
                  <span className="text-xs font-bold block truncate">Daily Quests</span>
                  <span className="text-[10px] text-slate-500 block truncate">Earn points</span>
                </div>
              </button>
            )}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => { setIsSettingsOpen(true); setIsMobileMoreOpen(false); }}
              className="w-full p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 text-slate-300 flex items-center justify-between transition-all"
            >
              <div className="flex items-center gap-3">
                <Settings size={18} className="text-slate-400" />
                <span className="text-xs font-bold">Preferences & Timer Settings</span>
              </div>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Edit</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )}
</AnimatePresence>

      {/* Global Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: 50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 50, x: '-50%' }}
            className={cn(
              "fixed bottom-24 left-1/2 z-[200] px-6 py-3 rounded-2xl shadow-2xl border flex items-center gap-3 min-w-[300px]",
              notification.type === 'success' 
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                : "bg-rose-500/10 border-rose-500/20 text-rose-400"
            )}
          >
            {notification.type === 'success' ? <Sparkles size={18} /> : <AlertTriangle size={18} />}
            <span className="text-sm font-bold uppercase tracking-widest">{notification.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)}
        stats={stats}
        setStats={async (newStats) => {
          if (user) {
            await setDoc(doc(db, 'users', user.uid), newStats);
          }
        }}
        timerSettings={timerSettings}
        setTimerSettings={async (newSettings) => {
          if (user) {
            await setDoc(doc(db, 'users', user.uid, 'settings', 'timer'), newSettings);
          }
        }}
        holidays={holidays}
        addHoliday={addHoliday}
        deleteHoliday={deleteHoliday}
        onFreshStart={handleFreshStart}
      />
    </div>
  );
}

function NavItem({ icon, label, active, onClick, special = false }: { 
  icon: React.ReactNode; 
  label: string; 
  active: boolean; 
  onClick: () => void;
  special?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-4 p-3 rounded-xl transition-all duration-200 group relative",
        active 
          ? (special ? "bg-amber-500/10 text-amber-400" : "bg-rose-500/10 text-rose-500") 
          : "text-slate-400 hover:bg-white/5 hover:text-white"
      )}
    >
      <div className={cn(
        "transition-transform duration-200 group-hover:scale-110",
        active ? "scale-110" : ""
      )}>
        {React.cloneElement(icon as React.ReactElement, { size: 22 })}
      </div>
      <span className="hidden md:block font-medium text-sm">{label}</span>
      {active && (
        <motion.div 
          layoutId="active-nav"
          className={cn(
            "absolute left-0 w-1 h-8 rounded-r-full",
            special ? "bg-amber-400" : "bg-rose-500"
          )} 
        />
      )}
    </button>
  );
}

function MobileNavItem({ 
  icon, 
  label, 
  active, 
  onClick, 
  badge 
}: { 
  icon: React.ReactNode; 
  label: string; 
  active: boolean; 
  onClick: () => void; 
  badge?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all duration-200 relative min-w-[56px] min-h-[44px]",
        active ? "text-rose-500 font-bold" : "text-slate-400 hover:text-slate-200"
      )}
    >
      <div className={cn(
        "relative transition-transform duration-200",
        active ? "scale-110" : ""
      )}>
        {icon}
        {badge !== undefined && badge > 0 && (
          <span className="absolute -top-1.5 -right-2 bg-rose-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border-2 border-[#0A0A0A]">
            {badge > 9 ? '9+' : badge}
          </span>
        )}
      </div>
      <span className={cn(
        "text-[10px] mt-0.5 tracking-tight",
        active ? "text-rose-500 font-black" : "text-slate-400 font-medium"
      )}>
        {label}
      </span>
      {active && (
        <motion.div 
          layoutId="active-mobile-indicator"
          className="w-1 h-1 rounded-full bg-rose-500 mt-0.5"
        />
      )}
    </button>
  );
}
