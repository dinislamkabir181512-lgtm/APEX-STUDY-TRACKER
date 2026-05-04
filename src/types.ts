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

export interface CountdownEvent {
  id: string;
  title: string;
  date: number;
  category: 'exam' | 'deadline' | 'milestone' | 'other';
  color: string;
}
