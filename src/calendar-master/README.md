# Master Calendar Module (Apex Study Tracker)

This directory (`src/calendar-master/`) is an independent, 100% self-contained drop-in module for the **Master Calendar System**. It includes:
1. **Physical Tear-Off Desk Calendar (`TearOffCalendar.tsx`)**:
   - Web Audio API paper tearing sound synthesis
   - Interactive mouse/touch drag-to-rip gesture physics
   - Dual Gregorian & Bengali calendar conversion
   - 3D layered sheet depth & tear history archive
   - Dynamic quote and daily focus ritual
2. **Interactive Sleep & Wake Time Schedule Box (`SleepBox.tsx`)**:
   - Bedtime & wake-up time pickers with ±15m buttons
   - 1-tap quick presets (7h, 7.5h, 8h schedules)
   - Real-time 90-minute REM cycle counter & duration tracker
   - Energy rating dots & instant saving
3. **Countdown & Seasonal Timeline Hub (`CountdownCalendar.tsx`)**:
   - Dual view toggle (Tear-Off Mode vs Classic Grid Mode)
   - Target event countdown cards (Exam, Deadline, Milestone, Other)
   - Seasonal progress milestones with checklist objectives
   - Add/Edit modals with color pickers and icon selectors

## Dependencies Required in Your Project

```bash
npm install lucide-react date-fns motion clsx tailwind-merge
```

## Quick Drop-In Usage

```tsx
import React, { useState } from 'react';
import { 
  CountdownCalendar, 
  CountdownEvent, 
  TimelineSeason, 
  SleepRecord 
} from './calendar-master';

export default function MyCalendarApp() {
  const [events, setEvents] = useState<CountdownEvent[]>([
    {
      id: 'event-1',
      title: 'Final Board Exam',
      date: new Date('2026-11-20').getTime(),
      category: 'exam',
      color: '#6366f1'
    }
  ]);

  const [timelines, setTimelines] = useState<TimelineSeason[]>([
    {
      id: 'season-1',
      title: 'Spring Sprint',
      startDate: Date.now(),
      endDate: Date.now() + 30 * 24 * 60 * 60 * 1000,
      color: '#f43f5e',
      icon: 'trophy',
      objectives: [
        { id: 'obj-1', title: 'Complete 50 Problem Sets', completed: false }
      ]
    }
  ]);

  const [sleepLogs, setSleepLogs] = useState<SleepRecord[]>([]);

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white p-6">
      <CountdownCalendar
        events={events}
        addEvent={(evt) => setEvents(prev => [...prev, { ...evt, id: `evt_${Date.now()}` }])}
        updateEvent={(id, upd) => setEvents(prev => prev.map(e => e.id === id ? { ...e, ...upd } : e))}
        deleteEvent={(id) => setEvents(prev => prev.filter(e => e.id !== id))}
        timelineSeasons={timelines}
        addTimeline={(tl) => setTimelines(prev => [...prev, { ...tl, id: `tl_${Date.now()}` }])}
        updateTimeline={(id, upd) => setTimelines(prev => prev.map(t => t.id === id ? { ...t, ...upd } : t))}
        deleteTimeline={(id) => setTimelines(prev => prev.filter(t => t.id !== id))}
        toggleObjective={(tlId, objId) => setTimelines(prev => prev.map(t => {
          if (t.id !== tlId) return t;
          return {
            ...t,
            objectives: t.objectives.map(o => o.id === objId ? { ...o, completed: !o.completed } : o)
          };
        }))}
        sleepLogs={sleepLogs}
        onSaveSleepLog={(record, existingId) => {
          if (existingId) {
            setSleepLogs(prev => prev.map(l => l.id === existingId ? { ...record, id: existingId } : l));
          } else {
            setSleepLogs(prev => [{ ...record, id: `sleep_${Date.now()}` }, ...prev]);
          }
        }}
      />
    </div>
  );
}
```
