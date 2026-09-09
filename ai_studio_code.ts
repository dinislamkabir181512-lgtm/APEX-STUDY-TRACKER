export interface CountdownEvent {
  id: string;
  title: string;
  category: string;
  targetDate: string; // ISO format: YYYY-MM-DD or full timestamp
  createdAt?: number;
  color?: string;
  icon?: string;
  isCustom?: boolean;
  notes?: string;
  pinned?: boolean;
}

export interface SleepRecord {
  id: string;
  date: string; // YYYY-MM-DD representing the wake date / night session
  sleepTime: string; // HH:mm (24-hour)
  wakeTime: string; // HH:mm (24-hour)
  sleepTimestamp: number;
  wakeTimestamp: number;
  durationMinutes: number;
  quality?: 'poor' | 'fair' | 'good' | 'optimal';
  energyLevel?: 1 | 2 | 3 | 4 | 5;
  notes?: string;
  createdAt: number;
}