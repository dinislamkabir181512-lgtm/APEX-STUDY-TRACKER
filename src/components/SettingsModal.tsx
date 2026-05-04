import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, User, Timer, Target, Save, RotateCcw, Plane, Plus, Trash2, RefreshCw } from 'lucide-react';
import { UserStats, TimerSettings, Holiday } from '../types';
import { cn } from '../lib/utils';
import { format, startOfDay } from 'date-fns';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: UserStats;
  setStats: (stats: UserStats) => Promise<void>;
  timerSettings: TimerSettings;
  setTimerSettings: (settings: TimerSettings) => Promise<void>;
  holidays: Holiday[];
  addHoliday: (startDate: number, endDate: number, reason?: string) => Promise<void>;
  deleteHoliday: (id: string) => Promise<void>;
  onFreshStart: () => Promise<void>;
}

export default function SettingsModal({ 
  isOpen, 
  onClose, 
  stats, 
  setStats, 
  timerSettings, 
  setTimerSettings,
  holidays,
  addHoliday,
  deleteHoliday,
  onFreshStart
}: SettingsModalProps) {
  const [tempName, setTempName] = useState(stats.name);
  const [tempTimer, setTempTimer] = useState(timerSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [showFreshStartConfirm, setShowFreshStartConfirm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  
  const [newHolidayStartDate, setNewHolidayStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [newHolidayEndDate, setNewHolidayEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [newHolidayReason, setNewHolidayReason] = useState('');
  const [holidayError, setHolidayError] = useState<string | null>(null);

  const handleAddHoliday = async () => {
    if (!newHolidayStartDate || !newHolidayEndDate) return;
    const start = startOfDay(new Date(newHolidayStartDate)).getTime();
    const end = startOfDay(new Date(newHolidayEndDate)).getTime();
    
    if (end < start) {
      setHolidayError("End date cannot be before start date");
      setTimeout(() => setHolidayError(null), 3000);
      return;
    }

    await addHoliday(start, end, newHolidayReason || undefined);
    setNewHolidayReason('');
    setHolidayError(null);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await setStats({ ...stats, name: tempName });
      await setTimerSettings(tempTimer);
      onClose();
    } catch (error) {
      console.error('Save failed:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setShowResetConfirm(true);
  };

  const confirmReset = () => {
    localStorage.clear();
    window.location.reload();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-2xl bg-[#0F0F0F] border border-white/10 rounded-[40px] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-8 border-b border-white/5">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-rose-500/10 rounded-2xl flex items-center justify-center">
                  <Target className="text-rose-500 w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-white tracking-tight">SYSTEM SETTINGS</h2>
                  <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">Configure your elite study environment</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-3 hover:bg-white/5 rounded-2xl transition-colors text-slate-500 hover:text-white"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-8 space-y-10 max-h-[70vh] overflow-y-auto custom-scrollbar">
              {/* Section 1: Identity */}
              <section className="space-y-6">
                <div className="flex items-center gap-3 text-white">
                  <User size={20} className="text-rose-500" />
                  <h3 className="font-black uppercase tracking-widest text-sm">Identity Configuration</h3>
                </div>
                <div className="grid gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Scholar Name</label>
                    <input 
                      type="text" 
                      value={tempName}
                      onChange={(e) => setTempName(e.target.value)}
                      className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50 transition-colors font-medium"
                      placeholder="Enter your name..."
                    />
                  </div>
                </div>
              </section>

              {/* Section 2: Focus Parameters */}
              <section className="space-y-6">
                <div className="flex items-center gap-3 text-white">
                  <Timer size={20} className="text-amber-500" />
                  <h3 className="font-black uppercase tracking-widest text-sm">Focus Parameters (Minutes)</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Pomodoro</label>
                    <input 
                      type="number" 
                      value={tempTimer.pomodoro}
                      onChange={(e) => setTempTimer(prev => ({ ...prev, pomodoro: parseInt(e.target.value) || 0 }))}
                      className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-amber-500/50 transition-colors font-mono text-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Deep Work</label>
                    <input 
                      type="number" 
                      value={tempTimer.deepWork}
                      onChange={(e) => setTempTimer(prev => ({ ...prev, deepWork: parseInt(e.target.value) || 0 }))}
                      className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-amber-500/50 transition-colors font-mono text-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Break</label>
                    <input 
                      type="number" 
                      value={tempTimer.break}
                      onChange={(e) => setTempTimer(prev => ({ ...prev, break: parseInt(e.target.value) || 0 }))}
                      className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-amber-500/50 transition-colors font-mono text-xl"
                    />
                  </div>
                </div>
              </section>

              {/* Section 3: Holiday Configuration */}
              <section className="space-y-6">
                <div className="flex items-center gap-3 text-white">
                  <Plane size={20} className="text-emerald-500" />
                  <h3 className="font-black uppercase tracking-widest text-sm">Holiday & Vacation</h3>
                </div>
                
                <div className="bg-white/5 rounded-3xl p-6 border border-white/5 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Start Date</label>
                      <input 
                        type="date" 
                        value={newHolidayStartDate}
                        onChange={(e) => setNewHolidayStartDate(e.target.value)}
                        className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-emerald-500/50 transition-colors [color-scheme:dark]"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">End Date</label>
                      <input 
                        type="date" 
                        value={newHolidayEndDate}
                        onChange={(e) => setNewHolidayEndDate(e.target.value)}
                        className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-emerald-500/50 transition-colors [color-scheme:dark]"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Reason (Optional)</label>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          value={newHolidayReason}
                          onChange={(e) => setNewHolidayReason(e.target.value)}
                          placeholder="Summer Trip..."
                          className="flex-1 bg-white/5 border border-white/5 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-emerald-500/50 transition-colors"
                        />
                        <button 
                          onClick={handleAddHoliday}
                          className="p-4 bg-emerald-500 text-white rounded-2xl hover:scale-105 transition-all shadow-lg shadow-emerald-500/20"
                        >
                          <Plus size={20} />
                        </button>
                      </div>
                      {holidayError && (
                        <p className="text-[10px] font-bold text-rose-500 uppercase tracking-widest mt-2 ml-1 animate-pulse">{holidayError}</p>
                      )}
                    </div>
                  </div>

                  {holidays.length > 0 && (
                    <div className="space-y-3 pt-4 border-t border-white/5">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Scheduled Holidays</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {holidays.map((holiday) => (
                          <div key={holiday.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 group">
                            <div>
                              <p className="text-sm font-bold text-white">
                                {format(new Date(holiday.startDate), 'MMM dd')} - {format(new Date(holiday.endDate), 'MMM dd, yyyy')}
                              </p>
                              {holiday.reason && <p className="text-[10px] text-slate-500 font-medium">{holiday.reason}</p>}
                            </div>
                            <button 
                              onClick={() => deleteHoliday(holiday.id)}
                              className="p-2 text-slate-600 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Section 4: System Operations */}
              <section className="space-y-6">
                <div className="flex items-center gap-3 text-white">
                  <RotateCcw size={20} className="text-slate-500" />
                  <h3 className="font-black uppercase tracking-widest text-sm">System Operations</h3>
                </div>
                
                <div className="space-y-4">
                  <div className="p-6 rounded-3xl bg-indigo-500/5 border border-indigo-500/10 flex items-center justify-between gap-6">
                    <div>
                      <h4 className="text-white font-bold">Fresh Start (Recovery)</h4>
                      <p className="text-xs text-slate-500 mt-1">Refresh missed goals to today and clear all pending revisions.</p>
                    </div>
                    <button 
                      onClick={() => setShowFreshStartConfirm(true)}
                      className="px-6 py-3 bg-indigo-500/10 hover:bg-indigo-50 text-indigo-500 hover:text-black rounded-xl font-bold text-sm transition-all border border-indigo-500/20"
                    >
                      REFRESH
                    </button>
                  </div>

                  <div className="p-6 rounded-3xl bg-rose-500/5 border border-rose-500/10 flex items-center justify-between gap-6">
                    <div>
                      <h4 className="text-white font-bold">Factory Reset</h4>
                      <p className="text-xs text-slate-500 mt-1">Wipe all study sessions, goals, and points forever.</p>
                    </div>
                    <button 
                      onClick={handleReset}
                      className="px-6 py-3 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white rounded-xl font-bold text-sm transition-all border border-rose-500/20"
                    >
                      RESET ALL
                    </button>
                  </div>
                </div>
              </section>
            </div>

            {/* Footer */}
            <div className="p-8 bg-white/[0.02] border-t border-white/5 flex items-center justify-end gap-4">
              <button 
                onClick={onClose}
                className="px-8 py-4 text-slate-400 font-bold hover:text-white transition-colors"
              >
                CANCEL
              </button>
              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="px-10 py-4 bg-rose-500 text-white rounded-2xl font-black shadow-xl shadow-rose-500/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-3 disabled:opacity-50 disabled:scale-100"
              >
                {isSaving ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Save size={20} />
                )}
                {isSaving ? 'SAVING...' : 'SAVE CONFIGURATION'}
              </button>
            </div>
          </motion.div>

          {/* Fresh Start Confirmation Modal */}
          <AnimatePresence>
            {showFreshStartConfirm && (
              <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShowFreshStartConfirm(false)}
                  className="absolute inset-0 bg-black/90 backdrop-blur-md"
                />
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 20 }}
                  className="relative w-full max-w-md glass-morphism rounded-[40px] p-8 border border-white/10 shadow-2xl"
                >
                  <div className="flex flex-col items-center text-center space-y-6">
                    <div className="w-20 h-20 bg-indigo-500/10 rounded-3xl flex items-center justify-center border border-indigo-500/20">
                      <RefreshCw className="text-indigo-500 w-10 h-10 animate-spin-slow" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-white uppercase italic tracking-tight">Initiate Fresh Start?</h3>
                      <p className="text-slate-400 font-medium mt-1">
                        This will refresh all unfinished goals to their current period and CLEAR all incomplete revisions. This action is permanent.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-4 w-full">
                      <button 
                        onClick={() => setShowFreshStartConfirm(false)}
                        className="px-6 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all border border-white/5"
                      >
                        Cancel
                      </button>
                      <button 
                        onClick={() => {
                          onFreshStart();
                          setShowFreshStartConfirm(false);
                          onClose();
                        }}
                        className="px-6 py-4 bg-indigo-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-all shadow-lg shadow-indigo-500/20"
                      >
                        Confirm
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Reset Confirmation Modal */}
          <AnimatePresence>
            {showResetConfirm && (
              <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShowResetConfirm(false)}
                  className="absolute inset-0 bg-black/90 backdrop-blur-md"
                />
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 20 }}
                  className="relative w-full max-w-md glass-morphism rounded-[40px] p-8 border border-white/10 shadow-2xl"
                >
                  <div className="flex flex-col items-center text-center space-y-6">
                    <div className="w-20 h-20 bg-rose-500/10 rounded-3xl flex items-center justify-center border border-rose-500/20">
                      <Trash2 className="text-rose-500 w-10 h-10" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-white uppercase italic tracking-tight">Factory Reset?</h3>
                      <p className="text-slate-400 font-medium mt-1">
                        Are you sure you want to reset all your progress? This cannot be undone.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-4 w-full">
                      <button 
                        onClick={() => setShowResetConfirm(false)}
                        className="px-6 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all border border-white/5"
                      >
                        Cancel
                      </button>
                      <button 
                        onClick={confirmReset}
                        className="px-6 py-4 bg-rose-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-all shadow-lg shadow-rose-500/20"
                      >
                        Reset All
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}
    </AnimatePresence>
  );
}
