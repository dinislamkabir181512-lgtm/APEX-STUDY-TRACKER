import { 
  startOfWeek, 
  endOfWeek, 
  startOfMonth, 
  endOfMonth, 
  startOfYear, 
  endOfYear,
  eachDayOfInterval,
  eachWeekOfInterval,
  eachMonthOfInterval,
  isSameDay,
  isSameWeek,
  isSameMonth,
  subDays,
  subMonths,
  subYears
} from 'date-fns';
import { StudySession, Goal } from '../types';

export const getScore = (periodSessions: StudySession[], periodGoals: Goal[]) => {
  const minutes = periodSessions.reduce((acc, s) => acc + s.duration, 0);
  const completedGoals = periodGoals.filter(g => g.completed).length;
  return minutes + (completedGoals * 60);
};

export const getStats = (periodSessions: StudySession[], periodGoals: Goal[]) => {
  const minutes = periodSessions.reduce((acc, s) => acc + s.duration, 0);
  const completedGoals = periodGoals.filter(g => g.completed).length;
  const totalGoals = periodGoals.length;
  return { hours: (minutes / 60).toFixed(1), completedGoals, totalGoals };
};

export const calculateSOTW = (sessions: StudySession[], goals: Goal[], referenceDate: Date = new Date()) => {
  const weekStart = startOfWeek(referenceDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(referenceDate, { weekStartsOn: 1 });
  const daysInWeek = eachDayOfInterval({ start: weekStart, end: weekEnd });
  
  let bestDay = { date: referenceDate, score: -1, stats: { hours: '0', completedGoals: 0, totalGoals: 0 } };
  
  daysInWeek.forEach(day => {
    const daySessions = sessions.filter(s => isSameDay(new Date(s.startTime), day));
    const dayGoals = goals.filter(g => isSameDay(new Date(g.dueDate), day));
    const score = getScore(daySessions, dayGoals);
    if (score > bestDay.score) {
      bestDay = { date: day, score, stats: getStats(daySessions, dayGoals) };
    }
  });
  return bestDay;
};

export const calculateSOTM = (sessions: StudySession[], goals: Goal[], referenceDate: Date = new Date()) => {
  const monthStart = startOfMonth(referenceDate);
  const monthEnd = endOfMonth(referenceDate);
  const weeksInMonth = eachWeekOfInterval({ start: monthStart, end: monthEnd }, { weekStartsOn: 1 });
  
  let bestWeek = { start: referenceDate, end: referenceDate, score: -1, stats: { hours: '0', completedGoals: 0, totalGoals: 0 } };
  
  weeksInMonth.forEach(weekStart => {
    const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
    const weekSessions = sessions.filter(s => isSameWeek(new Date(s.startTime), weekStart, { weekStartsOn: 1 }));
    const weekGoals = goals.filter(g => isSameWeek(new Date(g.dueDate), weekStart, { weekStartsOn: 1 }));
    const score = getScore(weekSessions, weekGoals);
    if (score > bestWeek.score) {
      bestWeek = { start: weekStart, end: weekEnd, score, stats: getStats(weekSessions, weekGoals) };
    }
  });
  return bestWeek;
};

export const calculateSOTY = (sessions: StudySession[], goals: Goal[], referenceDate: Date = new Date()) => {
  const yearStart = startOfYear(referenceDate);
  const yearEnd = endOfYear(referenceDate);
  const monthsInYear = eachMonthOfInterval({ start: yearStart, end: yearEnd });
  
  let bestMonth = { date: referenceDate, score: -1, stats: { hours: '0', completedGoals: 0, totalGoals: 0 } };
  
  monthsInYear.forEach(month => {
    const monthSessions = sessions.filter(s => isSameMonth(new Date(s.startTime), month));
    const monthGoals = goals.filter(g => isSameMonth(new Date(g.dueDate), month));
    const score = getScore(monthSessions, monthGoals);
    if (score > bestMonth.score) {
      bestMonth = { date: month, score, stats: getStats(monthSessions, monthGoals) };
    }
  });
  return bestMonth;
};
