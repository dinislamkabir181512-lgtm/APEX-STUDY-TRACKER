export type Rank = 'Novice' | 'Apprentice' | 'Scholar' | 'Sage' | 'Archon' | 'Apex';

export interface StudySession {
  id: string;
  startTime: number;
  duration: number; // in minutes
  type: 'pomodoro' | 'deep-work' | 'focus' | 'endless';
  subject: string;
  completed: boolean;
}

export interface Goal {
  id: string;
  title: string;
  completed: boolean;
  dueDate: number;
  createdAt: number;
  type: 'daily' | 'weekly' | 'monthly';
  penaltyApplied?: boolean;
  carriedOver?: boolean;
}

export interface UserStats {
  name: string;
  totalStudyMinutes: number;
  streakDays: number;
  completedSessions: number;
  lastStudyDate: number | null;
  lastPenaltyDate?: number | null;
  lastPenaltyAmount?: number | null;
  rank: Rank;
  points: number;
  dailyQuote?: {
    en: string;
    bn: string;
    source: string;
    type: string;
    date: number;
  };
}

export interface TimerSettings {
  pomodoro: number;
  deepWork: number;
  break: number;
}

export interface RevisionItem {
  id: string;
  goalId: string;
  goalTitle: string;
  scheduledDate: number;
  completed: boolean;
  stage: 0 | 1 | 3 | 7; // Days after completion
  penaltyApplied?: boolean;
}

export interface ExamRecord {
  id: string;
  date: number;
  score: number;
  totalScore: number;
  type: 'regular' | 'top'; // Regular (Wed, Fri) or Top (Sun)
  subject: string;
  notes?: string;
}

export interface Holiday {
  id: string;
  startDate: number;
  endDate: number;
  reason?: string;
}

export interface TimelineObjective {
  id: string;
  title: string;
  completed: boolean;
}

export interface TimelineSeason {
  id: string;
  title: string;
  startDate: number;
  endDate: number;
  color: string;
  icon: string;
  objectives: TimelineObjective[];
}

export interface CountdownEvent {
  id: string;
  title: string;
  date: number;
  category: 'exam' | 'deadline' | 'milestone' | 'other';
  color: string;
}

export interface SleepRecord {
  id: string;
  date: string; // YYYY-MM-DD representing the wake date / night session
  sleepTime: string; // HH:mm format, e.g. "23:30"
  wakeTime: string; // HH:mm format, e.g. "06:30"
  sleepTimestamp: number;
  wakeTimestamp: number;
  durationMinutes: number; // total minutes slept
  quality?: 'poor' | 'fair' | 'good' | 'optimal';
  energyLevel?: 1 | 2 | 3 | 4 | 5; // morning alertness (1 = exhausted, 5 = peak focus)
  notes?: string;
  tags?: string[];
  createdAt: number;
}

