import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  Hourglass, 
  Calendar as CalendarIcon, 
  Plus, 
  Trash2, 
  AlertCircle, 
  Sparkles, 
  Target, 
  Zap,
  ChevronRight,
  Clock,
  Edit2,
  Flag,
  Layers,
  Milestone,
  CheckCircle2,
  Circle,
  Trophy,
  X,
  PlusCircle,
  Scissors,
  Flame
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { CountdownEvent, TimelineSeason, TimelineObjective, SleepRecord } from '../types';
import { format, differenceInDays, isAfter, startOfDay, differenceInCalendarDays } from 'date-fns';
import TearOffCalendar from './TearOffCalendar';

interface CountdownCalendarProps {
  events: CountdownEvent[];
  addEvent: (event: Omit<CountdownEvent, 'id'>) => void;
  updateEvent: (id: string, event: Partial<CountdownEvent>) => void;
  deleteEvent: (id: string) => void;
  
  timelineSeasons: TimelineSeason[];
  addTimeline: (timeline: Omit<TimelineSeason, 'id'>) => void;
  updateTimeline: (id: string, timeline: Partial<TimelineSeason>) => void;
  deleteTimeline: (id: string) => void;
  toggleObjective: (timelineId: string, objectiveId: string) => void;
  sleepLogs?: SleepRecord[];
  onSaveSleepLog?: (record: Omit<SleepRecord, 'id'>, existingId?: string) => Promise<void> | void;
}

const CATEGORY_STYLES = {
  exam: {
    icon: <Target size={18} />,
    color: 'indigo',
    label: 'Exam'
  },
  deadline: {
    icon: <AlertCircle size={18} />,
    color: 'rose',
    label: 'Deadline'
  },
  milestone: {
    icon: <Sparkles size={18} />,
    color: 'amber',
    label: 'Milestone'
  },
  other: {
    icon: <Zap size={18} />,
    color: 'emerald',
    label: 'Other'
  }
};

const COLOR_OPTIONS = [
  '#6366f1', // Indigo
  '#f43f5e', // Rose
  '#f59e0b', // Amber
  '#10b981', // Emerald
  '#8b5cf6', // Violet
  '#06b6d4', // Cyan
];

const TIMELINE_ICONS = [
  { id: 'flag', icon: <Flag size={20} /> },
  { id: 'layers', icon: <Layers size={20} /> },
  { id: 'milestone', icon: <Milestone size={20} /> },
  { id: 'sparkle', icon: <Sparkles size={20} /> },
  { id: 'trophy', icon: <Trophy size={20} /> },
  { id: 'target', icon: <Target size={20} /> },
];

export default function CountdownCalendar({ 
  events, 
  addEvent, 
  updateEvent, 
  deleteEvent,
  timelineSeasons,
  addTimeline,
  updateTimeline,
  deleteTimeline,
  toggleObjective,
  sleepLogs,
  onSaveSleepLog
}: CountdownCalendarProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CountdownEvent | null>(null);
  const [systemMode, setSystemMode] = useState<'tear_off' | 'classic'>('tear_off');
  
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [category, setCategory] = useState<'exam' | 'deadline' | 'milestone' | 'other'>('exam');
  const [selectedColor, setSelectedColor] = useState(COLOR_OPTIONS[0]);

  // Timeline State
  const [showTimelineModal, setShowTimelineModal] = useState(false);
  const [editingTimeline, setEditingTimeline] = useState<TimelineSeason | null>(null);
  const [selectedIcon, setSelectedIcon] = useState('flag');
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(addDays(new Date(), 30), 'yyyy-MM-dd'));
  const [objectives, setObjectives] = useState<Omit<TimelineObjective, 'id'>[]>([]);
  const [newObjectiveTitle, setNewObjectiveTitle] = useState('');

  const handleOpenAdd = () => {
    setEditingEvent(null);
    setTitle('');
    setDate(format(new Date(), 'yyyy-MM-dd'));
    setCategory('exam');
    setSelectedColor(COLOR_OPTIONS[0]);
    setShowAddModal(true);
  };

  const handleOpenEdit = (event: CountdownEvent) => {
    setEditingEvent(event);
    setTitle(event.title);
    setDate(format(new Date(event.date), 'yyyy-MM-dd'));
    setCategory(event.category);
    setSelectedColor(event.color);
    setShowAddModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !date) return;

    if (editingEvent) {
      updateEvent(editingEvent.id, {
        title,
        date: new Date(date).getTime(),
        category,
        color: selectedColor
      });
    } else {
      addEvent({
        title,
        date: new Date(date).getTime(),
        category,
        color: selectedColor
      });
    }

    setTitle('');
    setDate(format(new Date(), 'yyyy-MM-dd'));
    setShowAddModal(false);
    setEditingEvent(null);
  };

  // Timeline Handlers
  const handleOpenTimelineAdd = () => {
    setEditingTimeline(null);
    setTitle('');
    setStartDate(format(new Date(), 'yyyy-MM-dd'));
    setEndDate(format(addDays(new Date(), 30), 'yyyy-MM-dd'));
    setSelectedColor(COLOR_OPTIONS[0]);
    setSelectedIcon('flag');
    setObjectives([]);
    setShowTimelineModal(true);
  };

  const handleOpenTimelineEdit = (timeline: TimelineSeason) => {
    setEditingTimeline(timeline);
    setTitle(timeline.title);
    setStartDate(format(new Date(timeline.startDate), 'yyyy-MM-dd'));
    setEndDate(format(new Date(timeline.endDate), 'yyyy-MM-dd'));
    setSelectedColor(timeline.color);
    setSelectedIcon(timeline.icon);
    setObjectives(timeline.objectives);
    setShowTimelineModal(true);
  };

  const handleAddObjective = () => {
    if (!newObjectiveTitle) return;
    setObjectives([...objectives, { title: newObjectiveTitle, completed: false }]);
    setNewObjectiveTitle('');
  };

  const handleRemoveObjective = (idx: number) => {
    setObjectives(objectives.filter((_, i) => i !== idx));
  };

  const handleTimelineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !startDate || !endDate) return;

    const timelineData = {
      title,
      startDate: new Date(startDate).getTime(),
      endDate: new Date(endDate).getTime(),
      color: selectedColor,
      icon: selectedIcon,
      objectives: objectives.map((obj, i) => ('id' in obj ? obj : { ...obj, id: Math.random().toString(36).substr(2, 9) })) as TimelineObjective[]
    };

    if (editingTimeline) {
      updateTimeline(editingTimeline.id, timelineData);
    } else {
      addTimeline(timelineData);
    }

    setShowTimelineModal(false);
  };

  function addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  const today = startOfDay(new Date());
  const sortedEvents = [...events].sort((a, b) => a.date - b.date);
  
  const upcomingEvents = sortedEvents.filter(e => isAfter(startOfDay(new Date(e.date)), today) || differenceInDays(startOfDay(new Date(e.date)), today) === 0);
  const pastEvents = sortedEvents.filter(e => differenceInDays(startOfDay(new Date(e.date)), today) < 0).reverse();

  return (
    <div className="max-w-6xl mx-auto space-y-6 sm:space-y-12 pb-12 sm:pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
        <div className="space-y-1">
          <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight uppercase italic flex items-center gap-2.5 sm:gap-4">
            <Hourglass className="text-rose-500 w-7 h-7 sm:w-10 sm:h-10 animate-pulse shrink-0" />
            Countdown <span className="text-rose-500">Forge</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">Keep your eyes on the horizon. Every second counts.</p>
        </div>
        
        <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <button 
            onClick={handleOpenTimelineAdd}
            className="px-3 py-2.5 sm:px-6 sm:py-4 bg-white/5 border border-white/10 text-white font-black text-xs sm:text-sm rounded-xl sm:rounded-2xl hover:bg-white/10 transition-all flex items-center justify-center gap-2 sm:gap-3 group"
          >
            <Layers size={16} className="group-hover:rotate-12 transition-transform shrink-0" />
            <span>NEW SEASON</span>
          </button>
          <button 
            onClick={handleOpenAdd}
            className="px-3 py-2.5 sm:px-8 sm:py-4 bg-rose-600 hover:bg-rose-500 text-white font-black text-xs sm:text-sm rounded-xl sm:rounded-2xl shadow-lg shadow-rose-500/20 transition-all flex items-center justify-center gap-2 sm:gap-3 group"
          >
            <Plus size={16} className="group-hover:rotate-90 transition-transform shrink-0" />
            <span>ADD EVENT</span>
          </button>
        </div>
      </div>

      {/* System Mode Switcher */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-4 p-1.5 sm:p-2 bg-[#0F0F11] border border-white/5 rounded-2xl sm:rounded-3xl">
        <div className="grid grid-cols-2 sm:flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setSystemMode('tear_off')}
            className={cn(
              "px-3 py-2.5 sm:px-6 sm:py-3.5 rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 sm:gap-2.5",
              systemMode === 'tear_off'
                ? "bg-gradient-to-r from-rose-600 to-amber-600 text-white shadow-lg shadow-rose-600/30"
                : "text-slate-400 hover:text-white bg-white/5"
            )}
          >
            <Scissors size={14} className="shrink-0" />
            <span className="truncate">Tear-Off</span>
            <span className="hidden sm:inline text-[9px] bg-white/20 text-white px-2 py-0.5 rounded-full font-bold ml-1">
              NEW
            </span>
          </button>
          
          <button
            type="button"
            onClick={() => setSystemMode('classic')}
            className={cn(
              "px-3 py-2.5 sm:px-6 sm:py-3.5 rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 sm:gap-2.5",
              systemMode === 'classic'
                ? "bg-white/15 text-white shadow-lg"
                : "text-slate-400 hover:text-white bg-white/5"
            )}
          >
            <Layers size={14} className="shrink-0" />
            <span className="truncate">Classic Grid ({events.length + timelineSeasons.length})</span>
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-2 pr-4 text-xs font-bold text-slate-500">
          <Clock size={14} className="text-rose-500" />
          <span>Interactive Daily Tear-Sheet Countdown</span>
        </div>
      </div>

      {/* RENDER ACTIVE MODE */}
      {systemMode === 'tear_off' ? (
        <TearOffCalendar 
          events={events} 
          onOpenAddEvent={handleOpenAdd} 
          sleepLogs={sleepLogs}
          onSaveSleepLog={onSaveSleepLog}
        />
      ) : (
        <div className="space-y-12">
          {/* Season Timelines */}
          {timelineSeasons.length > 0 && (
            <section className="space-y-6">
              <div className="flex items-center gap-4 px-2">
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.4em]">Active Seasons</h3>
                <div className="h-px bg-white/5 flex-1" />
              </div>

              <div className="grid grid-cols-1 gap-6">
            <AnimatePresence mode="popLayout">
              {timelineSeasons.map((season) => {
                const totalDays = differenceInCalendarDays(new Date(season.endDate), new Date(season.startDate));
                const daysPassed = differenceInCalendarDays(today, new Date(season.startDate));
                const progressPercent = Math.min(100, Math.max(0, (daysPassed / totalDays) * 100));
                
                const completedObjectives = season.objectives.filter(o => o.completed).length;
                const totalObjectives = season.objectives.length;
                const objectiveProgress = totalObjectives > 0 ? (completedObjectives / totalObjectives) * 100 : 0;
                
                const timelineIcon = TIMELINE_ICONS.find(i => i.id === season.icon)?.icon || <Flag size={20} />;

                return (
                  <motion.div
                    key={season.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="relative bg-[#0F0F0F] border border-white/5 rounded-[40px] p-8 md:p-12 overflow-hidden hover:border-white/10 transition-all group"
                  >
                    {/* Background Neon */}
                    <div 
                      className="absolute top-0 right-0 w-96 h-96 blur-[120px] opacity-[0.03] group-hover:opacity-[0.07] transition-opacity"
                      style={{ backgroundColor: season.color }}
                    />

                    <div className="relative z-10 flex flex-col md:flex-row gap-12">
                      {/* Left: Info & Progress */}
                      <div className="flex-1 space-y-8">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-6">
                            <div 
                              className="w-16 h-16 rounded-3xl flex items-center justify-center border-2"
                              style={{ 
                                backgroundColor: `${season.color}10`,
                                borderColor: `${season.color}30`,
                                color: season.color
                              }}
                            >
                              {timelineIcon}
                            </div>
                            <div>
                              <h3 className="text-3xl font-black text-white italic tracking-tight">{season.title}</h3>
                              <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mt-1">
                                {format(season.startDate, 'MMM d')} — {format(season.endDate, 'MMM d, yyyy')}
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                            <button onClick={() => handleOpenTimelineEdit(season)} className="p-3 bg-white/5 border border-white/10 text-slate-400 hover:text-white rounded-2xl transition-all">
                              <Edit2 size={18} />
                            </button>
                            <button onClick={() => deleteTimeline(season.id)} className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 hover:bg-rose-500 hover:text-white rounded-2xl transition-all">
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </div>

                        {/* Main Progress Bar */}
                        <div className="space-y-4">
                          <div className="flex items-end justify-between">
                            <div className="space-y-1">
                              <span className="text-4xl font-black text-white">{Math.floor(progressPercent)}%</span>
                              <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Temporal Advancement</p>
                            </div>
                            <div className="text-right">
                              <span className="text-sm font-black text-slate-400">{Math.max(0, differenceInCalendarDays(new Date(season.endDate), today))} Days Remaining</span>
                            </div>
                          </div>
                          <div className="h-4 bg-white/5 rounded-full p-1 border border-white/5 overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${progressPercent}%` }}
                              className="h-full rounded-full shadow-[0_0_15px_rgba(255,255,255,0.1)] relative"
                              style={{ backgroundColor: season.color }}
                            >
                              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                            </motion.div>
                          </div>
                        </div>
                      </div>

                      {/* Right: Objectives / Syllabus */}
                      <div className="w-full md:w-[400px] bg-white/[0.02] border border-white/5 rounded-[32px] p-8 space-y-6">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest italic">Syllabus Completion</h4>
                          <span className="text-[10px] font-black text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-lg">
                            {completedObjectives}/{totalObjectives}
                          </span>
                        </div>

                        <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                          {season.objectives.map((obj) => (
                            <button
                              key={obj.id}
                              onClick={() => toggleObjective(season.id, obj.id)}
                              className={cn(
                                "w-full flex items-start gap-4 p-4 rounded-2xl border transition-all duration-300 text-left group/obj",
                                obj.completed 
                                  ? "bg-emerald-500/5 border-emerald-500/20 opacity-60" 
                                  : "bg-white/5 border-white/5 hover:border-white/20"
                              )}
                            >
                              <div className={cn(
                                "mt-1 transition-colors",
                                obj.completed ? "text-emerald-500" : "text-slate-600 group-hover/obj:text-white"
                              )}>
                                {obj.completed ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                              </div>
                              <span className={cn(
                                "text-sm font-bold transition-all",
                                obj.completed ? "line-through text-slate-500" : "text-white"
                              )}>
                                {obj.title}
                              </span>
                            </button>
                          ))}
                          {season.objectives.length === 0 && (
                            <div className="text-center py-6">
                              <p className="text-xs text-slate-600 italic">No objectives assigned to this phase.</p>
                            </div>
                          )}
                        </div>

                        {/* objective progress bar */}
                        <div className="pt-4 border-t border-white/5">
                          <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${objectiveProgress}%` }}
                              className="h-full bg-emerald-500"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </section>
      )}

      {/* Upcoming Events */}
      <section className="space-y-6">
        <div className="flex items-center gap-4 px-2">
          <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.4em]">Singular Deadlines</h3>
          <div className="h-px bg-white/5 flex-1" />
        </div>
        
        {upcomingEvents.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingEvents.map((event, idx) => {
              const daysLeft = differenceInDays(startOfDay(new Date(event.date)), today);
              const style = CATEGORY_STYLES[event.category];
              
              return (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="group relative bg-[#0F0F0F] border border-white/5 rounded-[40px] p-8 overflow-hidden hover:border-white/10 transition-all"
                >
                  <div 
                    className="absolute top-0 right-0 w-32 h-32 blur-[80px] opacity-10 group-hover:opacity-20 transition-opacity rounded-full -translate-y-1/2 translate-x-1/2"
                    style={{ backgroundColor: event.color }}
                  />

                  <div className="relative z-10 space-y-6">
                    <div className="flex items-center justify-between">
                      <div 
                        className="p-3 rounded-2xl border"
                        style={{ 
                          backgroundColor: `${event.color}10`,
                          borderColor: `${event.color}20`,
                          color: event.color
                        }}
                      >
                        {style.icon}
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                        <button 
                          onClick={() => handleOpenEdit(event)}
                          className="p-2 text-slate-600 hover:text-blue-400 transition-colors"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={() => deleteEvent(event.id)}
                          className="p-2 text-slate-600 hover:text-rose-500 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-2xl font-black text-white tracking-tight leading-tight group-hover:text-rose-500 transition-colors line-clamp-2 min-h-[4rem]">
                        {event.title}
                      </h3>
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest mt-2">
                        <CalendarIcon size={12} />
                        {format(event.date, 'MMMM do, yyyy')}
                      </div>
                    </div>

                    <div className="pt-6 border-t border-white/5">
                      <div className="flex items-end gap-2">
                        <span className="text-6xl font-black text-white italic leading-none">
                          {daysLeft}
                        </span>
                        <span className="text-sm font-black text-slate-500 uppercase tracking-widest mb-1">
                          Days Left
                        </span>
                      </div>
                      
                      <div className="mt-4 h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(100, (30 - daysLeft) / 30 * 100)}%` }}
                          className="h-full"
                          style={{ backgroundColor: event.color }}
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : !timelineSeasons.length && (
          <div className="text-center py-32 bg-white/5 rounded-[40px] border border-dashed border-white/10">
            <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
              <Clock className="text-slate-700 w-10 h-10" />
            </div>
            <h3 className="text-xl font-bold text-white uppercase italic">Zero Deadlines Ahead</h3>
            <p className="text-slate-500 mt-2 max-w-xs mx-auto">The horizon is clear. Use this time to sharpen your skills or add a new milestone.</p>
          </div>
        )}
      </section>

      {/* Past Events Section */}
      {pastEvents.length > 0 && (
        <div className="space-y-6 pt-12">
          <div className="flex items-center gap-4">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.4em]">Historical Milestones</h3>
            <div className="h-px bg-white/5 flex-1" />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pastEvents.map((event) => (
              <div 
                key={event.id}
                className="flex items-center justify-between p-6 bg-white/[0.02] border border-white/5 rounded-3xl group opacity-50 grayscale hover:grayscale-0 hover:opacity-100 transition-all"
              >
                <div className="flex items-center gap-4">
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `${event.color}10`, color: event.color }}
                  >
                    {CATEGORY_STYLES[event.category].icon}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{event.title}</h4>
                    <p className="text-[10px] text-slate-500 font-medium">{format(event.date, 'MMM d, yyyy')}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                  <button 
                    onClick={() => handleOpenEdit(event)}
                    className="p-2 text-slate-600 hover:text-blue-400 transition-colors"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button 
                    onClick={() => deleteEvent(event.id)}
                    className="p-2 text-slate-600 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
        </div>
      )}

      {/* Add/Edit Deadline Modal */}
      {showAddModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <AnimatePresence>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowAddModal(false)} className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
          </AnimatePresence>
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }} 
            animate={{ opacity: 1, scale: 1, y: 0 }} 
            exit={{ opacity: 0, scale: 0.9, y: 20 }} 
            className="relative w-full max-w-md bg-[#0F0F0F] border border-white/10 rounded-[32px] md:rounded-[40px] p-6 md:p-8 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar"
          >
            <h3 className="text-xl md:text-2xl font-black text-white uppercase italic mb-6">
              {editingEvent ? 'Recalibrate Deadline' : 'Forge New Deadline'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Event Title</label>
                <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. MCAT Selection Phase" className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white placeholder:text-slate-600 focus:outline-none focus:border-rose-500/50 transition-all" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Target Date</label>
                  <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50 transition-all [color-scheme:dark]" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Category</label>
                  <div className="relative">
                    <select value={category} onChange={(e) => setCategory(e.target.value as any)} className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50 transition-all appearance-none">
                      <option value="exam">Exam</option>
                      <option value="deadline">Deadline</option>
                      <option value="milestone">Milestone</option>
                      <option value="other">Other</option>
                    </select>
                    <ChevronRight className="absolute right-4 top-4 text-slate-500 rotate-90 pointer-events-none" size={16} />
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Signature Color</label>
                <div className="flex items-center flex-wrap gap-3">
                  {COLOR_OPTIONS.map((color) => (
                    <button key={color} type="button" onClick={() => setSelectedColor(color)} className={cn("w-10 h-10 rounded-xl transition-all border-2", selectedColor === color ? "border-white scale-110 shadow-lg" : "border-transparent opacity-50 hover:opacity-100")} style={{ backgroundColor: color, boxShadow: selectedColor === color ? `0 0 15px ${color}50` : '' }} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col md:flex-row gap-4 pt-4">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-4 bg-white/5 text-slate-400 font-black rounded-2xl border border-white/5 hover:bg-white/10 transition-all">CANCEL</button>
                <button type="submit" className="flex-1 py-4 bg-rose-600 text-white font-black rounded-2xl shadow-lg shadow-rose-500/20 hover:bg-rose-500 transition-all">{editingEvent ? 'UPDATE' : 'FORGE'}</button>
              </div>
            </form>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Season Modal */}
      {showTimelineModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <AnimatePresence>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowTimelineModal(false)} className="absolute inset-0 bg-black/90 backdrop-blur-md" />
          </AnimatePresence>
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }} 
            animate={{ opacity: 1, scale: 1, y: 0 }} 
            exit={{ opacity: 0, scale: 0.9, y: 20 }} 
            className="relative w-full max-w-2xl bg-[#0F0F0F] border border-white/10 rounded-[32px] md:rounded-[40px] p-6 md:p-10 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar"
          >
            <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: selectedColor }} />
            
            <h3 className="text-xl md:text-3xl font-black text-white uppercase italic mb-8 flex items-center gap-4">
              {editingTimeline ? 'RECONFIGURE SEASON' : 'FORGE NEW PHASE'}
            </h3>
            
            <form onSubmit={handleTimelineSubmit} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Phase Title</label>
                    <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Master Theory Phase" className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white placeholder:text-slate-600 focus:outline-none focus:border-rose-500/50 transition-all font-bold" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Start Point</label>
                      <input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50 transition-all [color-scheme:dark]" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">End Point</label>
                      <input type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50 transition-all [color-scheme:dark]" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Phase Sigil (Icon)</label>
                    <div className="flex flex-wrap gap-2 md:gap-3">
                      {TIMELINE_ICONS.map((item) => (
                        <button key={item.id} type="button" onClick={() => setSelectedIcon(item.id)} className={cn("w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center border-2 transition-all", selectedIcon === item.id ? "bg-white/10 border-white text-white" : "bg-white/5 border-transparent text-slate-600 hover:text-white")} > {item.icon} </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Aura Color</label>
                    <div className="flex items-center flex-wrap gap-2 md:gap-3">
                      {COLOR_OPTIONS.map((color) => (
                        <button key={color} type="button" onClick={() => setSelectedColor(color)} className={cn("w-8 h-8 rounded-lg border-2", selectedColor === color ? "border-white scale-110" : "border-transparent opacity-40 hover:opacity-100")} style={{ backgroundColor: color }} />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex flex-col h-full">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-2">Syllabus / Objectives</label>
                    <div className="flex-1 bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
                      <div className="flex gap-2">
                        <input type="text" value={newObjectiveTitle} onChange={(e) => setNewObjectiveTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddObjective())} placeholder="Add new goal..." className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none" />
                        <button type="button" onClick={handleAddObjective} className="p-2 bg-rose-600 text-white rounded-xl"> <PlusCircle size={20} /> </button>
                      </div>
                      <div className="space-y-2 max-h-[150px] md:max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                        {objectives.map((obj, i) => (
                          <div key={i} className="flex items-center justify-between gap-3 p-3 bg-white/5 border border-white/5 rounded-xl group/item">
                            <span className="text-xs font-bold text-white truncate max-w-[150px]">{obj.title}</span>
                            <button type="button" onClick={() => handleRemoveObjective(i)} className="text-slate-600 hover:text-rose-500"> <X size={14} /> </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-4 pt-6 border-t border-white/5">
                <button type="button" onClick={() => setShowTimelineModal(false)} className="flex-1 py-4 md:py-5 bg-white/5 text-slate-400 font-black rounded-2xl hover:bg-white/10 transition-all uppercase tracking-widest text-sm md:text-base"> ABORT </button>
                <button type="submit" className="flex-1 py-4 md:py-5 bg-rose-600 text-white font-black rounded-2xl shadow-xl shadow-rose-500/20 hover:bg-rose-500 transition-all uppercase tracking-widest text-sm md:text-base" > {editingTimeline ? 'REFORGE SEASON' : 'INITIATE SEASON'} </button>
              </div>
            </form>
          </motion.div>
        </div>,
        document.body
      )}
    </div>
  );
}

