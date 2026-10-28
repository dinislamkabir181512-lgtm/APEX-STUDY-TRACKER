export interface CountdownEvent {
  id: string;
  title: string;
  date: number; // Unix timestamp in ms
  category: 'exam' | 'deadline' | 'milestone' | 'other';
  color: string;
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

export interface SleepRecord {
  id: string;
  date: string; // YYYY-MM-DD
  sleepTime: string; // HH:mm format, e.g. "23:30"
  wakeTime: string; // HH:mm format, e.g. "06:30"
  sleepTimestamp: number;
  wakeTimestamp: number;
  durationMinutes: number;
  quality?: 'poor' | 'fair' | 'good' | 'optimal';
  energyLevel?: 1 | 2 | 3 | 4 | 5;
  notes?: string;
  tags?: string[];
  createdAt: number;
}
