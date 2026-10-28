import React, { useState } from 'react';
import { Goal, Holiday } from '../types';
import { Plus, CheckCircle2, Circle, Trash2, Target, Calendar, Zap, Edit2, Check, Plane, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { format, isToday, isSameWeek, isSameMonth, isSameDay, isWithinInterval, startOfDay, endOfDay, endOfWeek, endOfMonth } from 'date-fns';

interface GoalsProps {
  goals: Goal[];
  holidays: Holiday[];
  toggleGoal: (id: string) => void;
  addGoal: (title: string, type: 'daily' | 'weekly' | 'monthly') => void;
  deleteGoal: (id: string) => void;
  updateGoal: (id: string, title: string) => void;
}

interface GoalItemProps {
  key?: string;
  goal: Goal;
  toggleGoal: (id: string) => void;
  deleteGoal: (id: string) => void;
  startEditing: (goal: Goal) => void;
  editingId: string | null;
  editValue: string;
  setEditValue: (v: string) => void;
  saveEdit: (id: string) => void;
  isArchived?: boolean;
}

function GoalItem({ 
  goal, 
  toggleGoal, 
  deleteGoal, 
  startEditing, 
  editingId, 
  editValue, 
  setEditValue, 
  saveEdit,
  isArchived = false
}: GoalItemProps) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className={cn(
        "group flex items-center gap-4 p-5 rounded-2xl border transition-all duration-300",
        goal.completed 
          ? "bg-emerald-500/5 border-emerald-500/20 opacity-60" 
          : isArchived 
            ? "bg-rose-500/5 border-rose-500/20 hover:border-rose-500/40"
            : "bg-[#0F0F0F] border-white/5 hover:border-white/10"
      )}
    >
      <button 
        onClick={() => toggleGoal(goal.id)}
        disabled={isArchived && !goal.completed}
        className={cn(
          "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
          goal.completed 
            ? "bg-emerald-500 border-emerald-500 text-white" 
            : isArchived 
              ? "border-rose-500/50 text-rose-500"
              : "border-slate-600 hover:border-rose-500"
        )}
      >
        {goal.completed ? <CheckCircle2 size={14} /> : isArchived && <AlertTriangle size={12} />}
      </button>
      
      <div className="flex-1 min-w-0">
        {editingId === goal.id ? (
          <div className="flex items-center gap-2">
            <input 
              type="text" 
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && saveEdit(goal.id)}
              autoFocus
              className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-1 text-white focus:outline-none focus:border-rose-500/50 font-medium"
            />
            <button 
              onClick={() => saveEdit(goal.id)}
              className="p-1 text-emerald-500 hover:bg-emerald-500/10 rounded-md"
            >
              <Check size={16} />
            </button>
          </div>
        ) : (
          <>
            <p className={cn(
              "font-bold transition-all uppercase tracking-tight",
              goal.completed ? "line-through text-slate-500" : isArchived ? "text-rose-200" : "text-white"
            )}>
              {goal.title}
            </p>
            <p className={cn(
              "text-[10px] font-black uppercase tracking-widest mt-1",
              isArchived ? "text-rose-500/60" : "text-slate-600"
            )}>
              {isArchived ? "Missed Objective • Penalty Applied" : `Due ${format(goal.dueDate, 'MMM d, h:mm a')}`}
            </p>
          </>
        )}
      </div>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
        {!isArchived && (
          <button 
            onClick={() => startEditing(goal)}
            className="p-2 text-slate-600 hover:text-blue-400 transition-all"
          >
            <Edit2 size={18} />
          </button>
        )}
        <button 
          onClick={() => deleteGoal(goal.id)}
          className="p-2 text-slate-600 hover:text-rose-500 transition-all"
        >
          <Trash2 size={18} />
        </button>
      </div>
    </motion.div>
  );
}

export default function Goals({ 
  goals, 
  holidays, 
  toggleGoal, 
  addGoal, 
  deleteGoal, 
  updateGoal 
}: GoalsProps) {
  const [newGoal, setNewGoal] = useState('');
  const [activeFilter, setActiveFilter] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const now = new Date();

  const activeGoals = goals.filter(g => {
    if (g.type !== activeFilter) return false;
    const goalDate = new Date(g.dueDate);
    
    if (g.type === 'daily') return isToday(goalDate);
    if (g.type === 'weekly') return isSameWeek(goalDate, now, { weekStartsOn: 1 });
    if (g.type === 'monthly') return isSameMonth(goalDate, now);
    return false;
  });

  const archiveGoals = goals.filter(g => {
    if (g.type !== activeFilter || g.completed) return false;
    const goalDate = new Date(g.dueDate);
    
    if (g.type === 'daily') return !isToday(goalDate) && startOfDay(goalDate) < startOfDay(now);
    if (g.type === 'weekly') return !isSameWeek(goalDate, now, { weekStartsOn: 1 }) && endOfWeek(goalDate, { weekStartsOn: 1 }) < startOfDay(now);
    if (g.type === 'monthly') return !isSameMonth(goalDate, now) && endOfMonth(goalDate) < startOfDay(now);
    return false;
  });

  const completedCount = activeGoals.filter(g => g.completed).length;
  const totalCount = activeGoals.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newGoal.trim()) {
      addGoal(newGoal.trim(), activeFilter);
      setNewGoal('');
    }
  };

  const startEditing = (goal: Goal) => {
    setEditingId(goal.id);
    setEditValue(goal.title);
  };

  const saveEdit = (id: string) => {
    if (editValue.trim()) {
      updateGoal(id, editValue.trim());
      setEditingId(null);
    }
  };

  const isHolidayToday = holidays.some(h => 
    isWithinInterval(new Date(), { start: startOfDay(h.startDate), end: endOfDay(h.endDate) })
  );
  const holidayReason = holidays.find(h => 
    isWithinInterval(new Date(), { start: startOfDay(h.startDate), end: endOfDay(h.endDate) })
  )?.reason;

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {isHolidayToday && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-4"
        >
          <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Plane className="text-white w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white uppercase italic tracking-tight">Holiday Mode Active</h3>
            <p className="text-slate-400 text-sm font-medium">
              {holidayReason ? `Enjoy your ${holidayReason}!` : "Today is a holiday. Goals are optional and streaks are safe."}
            </p>
          </div>
        </motion.div>
      )}

      {/* Header & Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-bold text-white">Study Goals</h2>
          <p className="text-sm text-slate-500">Plan your path to academic excellence</p>
        </div>
        
        <div className="flex p-1 bg-white/5 rounded-2xl border border-white/5">
          <FilterBtn 
            icon={<Calendar size={16} />} 
            label="Daily" 
            active={activeFilter === 'daily'} 
            onClick={() => setActiveFilter('daily')} 
          />
          <FilterBtn 
            icon={<Target size={16} />} 
            label="Weekly" 
            active={activeFilter === 'weekly'} 
            onClick={() => setActiveFilter('weekly')} 
          />
          <FilterBtn 
            icon={<Zap size={16} />} 
            label="Monthly" 
            active={activeFilter === 'monthly'} 
            onClick={() => setActiveFilter('monthly')} 
            special
          />
        </div>
      </div>

      {/* Progress Card */}
      <div className="bg-[#0F0F0F] border border-white/5 rounded-3xl p-8 relative overflow-hidden group">
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 uppercase tracking-widest">Current Progress</p>
            <h3 className="text-4xl font-bold text-white mt-2">{Math.round(progress)}%</h3>
            <p className="text-sm text-emerald-400 mt-2 font-medium">{completedCount} of {totalCount} goals completed</p>
          </div>
          <div className="w-24 h-24 rounded-full border-8 border-white/5 flex items-center justify-center relative">
            <svg className="w-full h-full -rotate-90 absolute inset-0">
              <circle
                cx="50%"
                cy="50%"
                r="40%"
                className="stroke-emerald-500/20 fill-none"
                strokeWidth="8"
              />
              <motion.circle
                cx="50%"
                cy="50%"
                r="40%"
                className="stroke-emerald-500 fill-none"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray="251%"
                initial={{ strokeDashoffset: "251%" }}
                animate={{ strokeDashoffset: `${251 - (251 * progress / 100)}%` }}
                transition={{ duration: 1 }}
              />
            </svg>
            <CheckCircle2 className="text-emerald-500 w-8 h-8" />
          </div>
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 blur-3xl rounded-full -translate-y-1/2 translate-x-1/2 group-hover:bg-emerald-500/10 transition-colors" />
      </div>

      {/* Add Goal Input */}
      <form onSubmit={handleSubmit} className="relative group">
        <input 
          type="text" 
          placeholder={`Add a new ${activeFilter} goal...`}
          value={newGoal}
          onChange={(e) => setNewGoal(e.target.value)}
          className="w-full bg-[#0F0F0F] border border-white/5 rounded-2xl px-6 py-5 text-white placeholder:text-slate-600 focus:outline-none focus:border-rose-500/50 transition-all pr-16 font-medium shadow-xl"
        />
        <button 
          type="submit"
          disabled={!newGoal.trim()}
          className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-rose-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-rose-500/20 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:scale-100 transition-all"
        >
          <Plus size={24} />
        </button>
      </form>

      {/* Goals List */}
      <div className="space-y-8">
        {/* Active Goals */}
        <div className="space-y-4">
          <div className="flex items-center gap-4 px-2">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.3em]">Current Objectives</h3>
            <div className="flex-1 h-px bg-white/5" />
          </div>
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {activeGoals.map((goal) => (
                <GoalItem 
                  key={goal.id} 
                  goal={goal} 
                  toggleGoal={toggleGoal} 
                  deleteGoal={deleteGoal} 
                  startEditing={startEditing} 
                  editingId={editingId} 
                  editValue={editValue} 
                  setEditValue={setEditValue} 
                  saveEdit={saveEdit} 
                />
              ))}
            </AnimatePresence>
            {activeGoals.length === 0 && (
              <div className="text-center py-12 bg-white/5 rounded-3xl border border-dashed border-white/10">
                <p className="text-slate-500 font-medium text-sm italic">No {activeFilter} missions active.</p>
              </div>
            )}
          </div>
        </div>

        {/* Archive Goals (Unfinished) */}
        {archiveGoals.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 px-2">
              <h3 className="text-xs font-black text-rose-500/60 uppercase tracking-[0.3em]">Unfinished Archive</h3>
              <div className="flex-1 h-px bg-rose-500/10" />
            </div>
            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {archiveGoals.map((goal) => (
                  <GoalItem 
                    key={goal.id} 
                    goal={goal} 
                    toggleGoal={toggleGoal} 
                    deleteGoal={deleteGoal} 
                    startEditing={startEditing} 
                    editingId={editingId} 
                    editValue={editValue} 
                    setEditValue={setEditValue} 
                    saveEdit={saveEdit} 
                    isArchived
                  />
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function FilterBtn({ icon, label, active, onClick, special = false }: { 
  icon: React.ReactNode; 
  label: string; 
  active: boolean; 
  onClick: () => void;
  special?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-6 py-2 rounded-xl text-sm font-bold transition-all duration-200",
        active 
          ? (special ? "bg-amber-500/20 text-amber-400" : "bg-white/10 text-white shadow-lg") 
          : "text-slate-500 hover:text-slate-300"
      )}
    >
      {icon}
      {label}
    </button>
  );
}
