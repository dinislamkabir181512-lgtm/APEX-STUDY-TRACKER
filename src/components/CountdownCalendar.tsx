import React, { useState } from 'react';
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
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { CountdownEvent } from '../types';
import { format, differenceInDays, isAfter, startOfDay } from 'date-fns';

interface CountdownCalendarProps {
  events: CountdownEvent[];
  addEvent: (event: Omit<CountdownEvent, 'id'>) => void;
  deleteEvent: (id: string) => void;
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

export default function CountdownCalendar({ events, addEvent, deleteEvent }: CountdownCalendarProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [category, setCategory] = useState<'exam' | 'deadline' | 'milestone' | 'other'>('exam');
  const [selectedColor, setSelectedColor] = useState(COLOR_OPTIONS[0]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !date) return;

    addEvent({
      title,
      date: new Date(date).getTime(),
      category,
      color: selectedColor
    });

    setTitle('');
    setDate(format(new Date(), 'yyyy-MM-dd'));
    setShowAddModal(false);
  };

  const today = startOfDay(new Date());
  const sortedEvents = [...events].sort((a, b) => a.date - b.date);
  
  const upcomingEvents = sortedEvents.filter(e => isAfter(startOfDay(new Date(e.date)), today) || differenceInDays(startOfDay(new Date(e.date)), today) === 0);
  const pastEvents = sortedEvents.filter(e => differenceInDays(startOfDay(new Date(e.date)), today) < 0).reverse();

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-4xl font-black text-white tracking-tight uppercase italic flex items-center gap-4">
            <Hourglass className="text-rose-500 w-10 h-10 animate-pulse" />
            Countdown <span className="text-rose-500">Forge</span>
          </h2>
          <p className="text-slate-500 font-medium">Keep your eyes on the horizon. Every second counts.</p>
        </div>
        
        <button 
          onClick={() => setShowAddModal(true)}
          className="px-8 py-4 bg-rose-600 hover:bg-rose-500 text-white font-black rounded-2xl shadow-lg shadow-rose-500/20 transition-all flex items-center gap-3 group"
        >
          <Plus size={20} className="group-hover:rotate-90 transition-transform" />
          ADD EVENT
        </button>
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
                {/* Background Accent */}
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
                    <button 
                      onClick={() => deleteEvent(event.id)}
                      className="p-2 text-slate-600 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div>
                    <h3 className="text-2xl font-black text-white tracking-tight leading-tight group-hover:text-rose-500 transition-colors">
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
                    
                    {/* Progress Bar (Visual intent) */}
                    <div className="mt-4 h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, (30 - daysLeft) / 30 * 100)}%` }} // Just for look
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
      ) : (
        <div className="text-center py-32 bg-white/5 rounded-[40px] border border-dashed border-white/10">
          <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
            <Clock className="text-slate-700 w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-white uppercase italic">Zero Deadlines Ahead</h3>
          <p className="text-slate-500 mt-2 max-w-xs mx-auto">The horizon is clear. Use this time to sharpen your skills or add a new milestone.</p>
        </div>
      )}

      {/* Past Events Section */}
      {pastEvents.length > 0 && (
        <div className="space-y-6 pt-12">
          <div className="flex items-center gap-4">
            <h3 className="text-xl font-black text-white uppercase italic tracking-widest opacity-50">Historical Milestones</h3>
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
                <button 
                  onClick={() => deleteEvent(event.id)}
                  className="p-2 text-slate-600 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-[#0F0F0F] border border-white/10 rounded-[40px] p-8 shadow-2xl"
            >
              <h3 className="text-2xl font-black text-white uppercase italic mb-6">Forge New Deadline</h3>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Event Title</label>
                  <input 
                    type="text" 
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. MCAT Selection Phase"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white placeholder:text-slate-600 focus:outline-none focus:border-rose-500/50 transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Target Date</label>
                    <input 
                      type="date" 
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50 transition-all [color-scheme:dark]"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Category</label>
                    <div className="relative">
                      <select 
                        value={category}
                        onChange={(e) => setCategory(e.target.value as any)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50 transition-all appearance-none"
                      >
                        <option value="exam" className="bg-[#0F0F0F]">Exam</option>
                        <option value="deadline" className="bg-[#0F0F0F]">Deadline</option>
                        <option value="milestone" className="bg-[#0F0F0F]">Milestone</option>
                        <option value="other" className="bg-[#0F0F0F]">Other</option>
                      </select>
                      <ChevronRight className="absolute right-4 top-4 text-slate-500 rotate-90 pointer-events-none" size={16} />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Signature Color</label>
                  <div className="flex items-center gap-3">
                    {COLOR_OPTIONS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        className={cn(
                          "w-10 h-10 rounded-xl transition-all border-2",
                          selectedColor === color ? "border-white scale-110 shadow-lg" : "border-transparent opacity-50 hover:opacity-100"
                        )}
                        style={{ backgroundColor: color, boxShadow: selectedColor === color ? `0 0 15px ${color}50` : '' }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-4 bg-white/5 text-slate-400 font-black rounded-2xl border border-white/5 hover:bg-white/10 transition-all"
                  >
                    CANCEL
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-4 bg-rose-600 text-white font-black rounded-2xl shadow-lg shadow-rose-500/20 hover:bg-rose-500 transition-all"
                  >
                    FORGE EVENT
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
