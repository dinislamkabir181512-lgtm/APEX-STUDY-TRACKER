import React, { useState } from 'react';
import { RevisionItem } from '../types';
import { 
  CheckCircle2, 
  Circle, 
  Calendar, 
  Clock, 
  RefreshCw, 
  ChevronRight,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { format, isToday, isBefore, startOfDay } from 'date-fns';

interface RevisionsProps {
  revisions: RevisionItem[];
  toggleRevision: (id: string) => void;
}

export default function Revisions({ revisions, toggleRevision }: RevisionsProps) {
  const [view, setView] = useState<'today' | 'upcoming'>('today');
  
  const today = startOfDay(new Date());
  
  const todayRevisions = revisions.filter(r => isToday(new Date(r.scheduledDate)));
  const upcomingRevisions = revisions.filter(r => !isToday(new Date(r.scheduledDate)) && !isBefore(new Date(r.scheduledDate), today));
  const overdueRevisions = revisions.filter(r => isBefore(new Date(r.scheduledDate), today) && !r.completed);

  const activeRevisions = view === 'today' ? [...overdueRevisions, ...todayRevisions] : upcomingRevisions;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-4xl font-black text-white tracking-tighter uppercase">Revision <span className="text-rose-500">Protocol</span></h2>
          <p className="text-slate-500 font-medium">Spaced repetition for maximum retention (0, 1, 3, 7 days)</p>
        </div>

        <div className="flex p-1 bg-white/5 rounded-2xl border border-white/5">
          <button 
            onClick={() => setView('today')}
            className={cn(
              "px-6 py-2 rounded-xl text-sm font-bold transition-all",
              view === 'today' ? "bg-rose-500 text-white shadow-lg shadow-rose-500/20" : "text-slate-500 hover:text-white"
            )}
          >
            Today's Tasks
          </button>
          <button 
            onClick={() => setView('upcoming')}
            className={cn(
              "px-6 py-2 rounded-xl text-sm font-bold transition-all",
              view === 'upcoming' ? "bg-rose-500 text-white shadow-lg shadow-rose-500/20" : "text-slate-500 hover:text-white"
            )}
          >
            Upcoming
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          label="Today's Load" 
          value={todayRevisions.length.toString()} 
          icon={<Clock className="text-rose-500" />} 
          subtext={`${todayRevisions.filter(r => r.completed).length} completed`}
        />
        <StatCard 
          label="Overdue" 
          value={overdueRevisions.length.toString()} 
          icon={<AlertCircle className={overdueRevisions.length > 0 ? "text-amber-500" : "text-slate-500"} />} 
          subtext="Unfinished past tasks"
        />
        <StatCard 
          label="Total Pipeline" 
          value={revisions.filter(r => !r.completed).length.toString()} 
          icon={<RefreshCw className="text-blue-500" />} 
          subtext="Active revision items"
        />
      </div>

      {/* Revision List */}
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {activeRevisions.length > 0 ? (
            activeRevisions.sort((a, b) => a.scheduledDate - b.scheduledDate).map((rev) => (
              <motion.div
                key={rev.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={cn(
                  "group relative p-6 rounded-[32px] border transition-all duration-500 overflow-hidden",
                  rev.completed 
                    ? "bg-emerald-500/5 border-emerald-500/20 opacity-60" 
                    : isBefore(new Date(rev.scheduledDate), today)
                      ? "bg-amber-500/5 border-amber-500/20"
                      : "bg-[#0F0F0F] border-white/5 hover:border-white/10"
                )}
              >
                <div className="relative z-10 flex items-center justify-between gap-6">
                  <div className="flex items-center gap-6">
                    <button 
                      onClick={() => toggleRevision(rev.id)}
                      className={cn(
                        "w-12 h-12 rounded-2xl border-2 flex items-center justify-center transition-all duration-500",
                        rev.completed 
                          ? "bg-emerald-500 border-emerald-500 text-white rotate-0" 
                          : "border-white/10 hover:border-rose-500 hover:rotate-12"
                      )}
                    >
                      {rev.completed ? <CheckCircle2 size={24} /> : <Circle size={24} className="text-slate-600" />}
                    </button>

                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <span className={cn(
                          "px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-widest",
                          rev.stage === 0 ? "bg-rose-500/20 text-rose-500" :
                          rev.stage === 1 ? "bg-amber-500/20 text-amber-400" :
                          rev.stage === 3 ? "bg-blue-500/20 text-blue-400" : "bg-purple-500/20 text-purple-400"
                        )}>
                          Stage {rev.stage}
                        </span>
                        {isBefore(new Date(rev.scheduledDate), today) && !rev.completed && (
                          <span className="text-[10px] font-black text-amber-500 uppercase tracking-widest animate-pulse">Overdue</span>
                        )}
                      </div>
                      <h3 className={cn(
                        "text-xl font-bold text-white tracking-tight",
                        rev.completed && "line-through text-slate-500"
                      )}>
                        {rev.goalTitle}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                        <Calendar size={12} />
                        {format(rev.scheduledDate, 'EEEE, MMMM do')}
                      </div>
                    </div>
                  </div>

                  <div className="hidden md:flex items-center gap-2 text-slate-600 group-hover:text-rose-500 transition-colors">
                    <span className="text-xs font-black uppercase tracking-widest">Mark as Revised</span>
                    <ChevronRight size={16} />
                  </div>
                </div>

                {/* Background Glow */}
                <div className={cn(
                  "absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-5 transition-opacity duration-700",
                  rev.stage === 0 ? "from-rose-500" :
                  rev.stage === 1 ? "from-amber-500" :
                  rev.stage === 3 ? "from-blue-500" : "from-purple-500"
                )} />
              </motion.div>
            ))
          ) : (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-32 bg-white/5 rounded-[40px] border border-dashed border-white/10"
            >
              <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
                <RefreshCw className="text-slate-700 w-10 h-10" />
              </div>
              <h3 className="text-xl font-bold text-white">No active revisions</h3>
              <p className="text-slate-500 mt-2 max-w-xs mx-auto">Complete your study goals to trigger the automated spaced repetition protocol.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, subtext }: { label: string; value: string; icon: React.ReactNode; subtext: string }) {
  return (
    <div className="bg-[#0F0F0F] border border-white/5 p-6 rounded-[32px] space-y-4 hover:border-white/10 transition-all group">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black text-slate-500 uppercase tracking-widest">{label}</span>
        <div className="p-2 bg-white/5 rounded-xl group-hover:scale-110 transition-transform">
          {icon}
        </div>
      </div>
      <div>
        <p className="text-4xl font-black text-white tracking-tighter">{value}</p>
        <p className="text-xs text-slate-600 mt-1 font-medium">{subtext}</p>
      </div>
    </div>
  );
}
