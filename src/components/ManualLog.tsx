import React, { useState } from 'react';
import { 
  History, 
  Clock, 
  Calendar, 
  BookOpen, 
  Plus, 
  CheckCircle2,
  X,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { StudySession } from '../types';
import { format, startOfDay, endOfDay, isAfter, isBefore } from 'date-fns';

interface ManualLogProps {
  addSession: (session: Omit<StudySession, 'id'>) => void;
}

export default function ManualLog({ addSession }: ManualLogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [subject, setSubject] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleManualAdd = () => {
    setError(null);
    
    if (!subject.trim()) {
      setError('Please enter a subject');
      return;
    }

    const start = new Date(`${date}T${startTime}`);
    const end = new Date(`${date}T${endTime}`);

    if (isAfter(start, end)) {
      setError('Start time cannot be after end time');
      return;
    }

    if (isAfter(end, new Date())) {
      setError('Cannot log study time in the future');
      return;
    }

    const durationMinutes = Math.floor((end.getTime() - start.getTime()) / (1000 * 60));

    if (durationMinutes <= 0) {
      setError('Duration must be at least 1 minute');
      return;
    }

    addSession({
      startTime: start.getTime(),
      duration: durationMinutes,
      type: 'focus', // Default type for manual logs
      subject: subject.trim(),
      completed: true
    });

    setSuccess(true);
    setTimeout(() => {
      setSuccess(false);
      setIsOpen(false);
      setSubject('');
    }, 2000);
  };

  return (
    <div className="max-w-2xl mx-auto">
      <button 
        onClick={() => setIsOpen(true)}
        className="w-full p-8 rounded-[40px] bg-white/5 border border-white/5 hover:bg-white/10 transition-all group flex items-center justify-between"
      >
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-500 group-hover:scale-110 transition-transform">
            <History size={32} />
          </div>
          <div className="text-left">
            <h3 className="text-xl font-black text-white uppercase italic tracking-tight">Manual Entry</h3>
            <p className="text-slate-500 text-sm font-medium">Forgot to start the timer? Log your study time manually.</p>
          </div>
        </div>
        <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-slate-500 group-hover:text-white transition-colors">
          <Plus size={24} />
        </div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-[#0F0F0F] border border-white/10 rounded-[48px] p-10 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-indigo-500 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                    <History className="text-white w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-white tracking-tight uppercase italic">Manual Log</h2>
                    <p className="text-xs text-slate-500 font-medium tracking-wide">Record your offline discipline</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-3 hover:bg-white/5 rounded-2xl text-slate-500 hover:text-white transition-all"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">Subject</label>
                  <div className="relative">
                    <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={18} />
                    <input 
                      type="text" 
                      placeholder="e.g., Advanced Mathematics"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full bg-black/40 border border-white/5 rounded-2xl pl-12 pr-6 py-4 text-white placeholder:text-slate-700 focus:outline-none focus:border-indigo-500/50 transition-all font-bold italic"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={18} />
                    <input 
                      type="date" 
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full bg-black/40 border border-white/5 rounded-2xl pl-12 pr-6 py-4 text-white focus:outline-none focus:border-indigo-500/50 transition-all font-bold [color-scheme:dark]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">Start Time</label>
                    <div className="relative">
                      <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={18} />
                      <input 
                        type="time" 
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full bg-black/40 border border-white/5 rounded-2xl pl-12 pr-6 py-4 text-white focus:outline-none focus:border-indigo-500/50 transition-all font-bold [color-scheme:dark]"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">End Time</label>
                    <div className="relative">
                      <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={18} />
                      <input 
                        type="time" 
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full bg-black/40 border border-white/5 rounded-2xl pl-12 pr-6 py-4 text-white focus:outline-none focus:border-indigo-500/50 transition-all font-bold [color-scheme:dark]"
                      />
                    </div>
                  </div>
                </div>

                {/* Duration Preview */}
                {startTime && endTime && (
                  <div className="flex justify-center">
                    <div className="px-4 py-2 rounded-full bg-white/5 border border-white/5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Duration: {Math.floor((new Date(`${date}T${endTime}`).getTime() - new Date(`${date}T${startTime}`).getTime()) / (1000 * 60))} minutes
                    </div>
                  </div>
                )}

                {error && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="flex items-center gap-2 text-rose-500 text-xs font-bold bg-rose-500/5 p-4 rounded-2xl border border-rose-500/10"
                  >
                    <AlertCircle size={16} />
                    {error}
                  </motion.div>
                )}

                <button 
                  onClick={handleManualAdd}
                  disabled={success}
                  className={cn(
                    "w-full py-5 rounded-2xl font-black uppercase tracking-[0.3em] text-sm flex items-center justify-center gap-4 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl mt-4",
                    success 
                      ? "bg-emerald-500 text-white shadow-emerald-500/20" 
                      : "bg-indigo-500 text-white shadow-indigo-500/20"
                  )}
                >
                  {success ? (
                    <>
                      <CheckCircle2 size={20} />
                      ENTRY RECORDED
                    </>
                  ) : (
                    <>
                      <Plus size={20} />
                      LOG SESSION
                    </>
                  )}
                </button>
              </div>

              {/* Decorative Background Element */}
              <div className="absolute -bottom-10 -right-10 text-[12rem] font-black text-white/[0.01] select-none pointer-events-none italic tracking-tighter uppercase">
                LOG
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
