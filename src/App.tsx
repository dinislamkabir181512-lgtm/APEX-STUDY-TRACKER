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
  Moon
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


  return (
    <div className="min-h-screen bg-[#0A0A0A] text-slate-200 font-sans selection:bg-rose-500/30 overflow-x-hidden">
      <CyberBackground />
      
      {/* Sidebar Navigation */}
      <nav className={cn(
        "fixed left-0 top-0 h-full bg-[#0F0F0F]/80 backdrop-blur-2xl border-r border-white/5 flex flex-col z-50 transition-all duration-500",
        "w-20 md:w-64",
        isFocusMode ? "-translate-x-full" : "translate-x-0 shadow-2xl shadow-black"
      )}>
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-rose-500 rounded-xl flex items-center justify-center shadow-lg shadow-rose-500/20">
            <BrainCircuit className="text-white w-6 h-6" />
          </div>
          <span className="hidden md:block font-bold text-xl tracking-tighter text-white">APEX<span className="text-rose-500">STUDY</span></span>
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

      {/* Main Content */}
      <main className={cn(
        "min-h-screen transition-all duration-500 relative z-10",
        isFocusMode ? "pl-0" : "pl-20 md:pl-64"
      )}>
        <header className={cn(
          "h-20 border-b border-white/5 flex items-center justify-between px-8 sticky top-0 bg-[#0A0A0A]/40 backdrop-blur-md z-40 transition-all duration-500",
          isFocusMode ? "-translate-y-full" : "translate-y-0"
        )}>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/10">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">System Online</span>
            </div>
            <div>
              <h1 className="text-lg font-black text-white uppercase italic tracking-tight">{activeTab.replace('_', ' ')}</h1>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{format(new Date(), 'EEEE, MMMM do')}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-full border border-white/5">
              <Flame className="w-4 h-4 text-orange-500" />
              <span className="text-sm font-bold text-white">{stats.streakDays} Day Streak</span>
            </div>
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 hover:bg-white/5 rounded-full transition-colors"
            >
              <Settings className="w-5 h-5 text-slate-400" />
            </button>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto">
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
