import React, { useState, useEffect, useMemo } from 'react';
import { 
  Moon, 
  Sunrise, 
  Clock, 
  Check, 
  Zap, 
  Plus, 
  Minus,
  Sparkles,
  BedDouble,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { SleepRecord } from '../types';

interface SleepBoxProps {
  sleepLogs?: SleepRecord[];
  onSaveSleepLog?: (record: Omit<SleepRecord, 'id'>, existingId?: string) => Promise<void> | void;
  compact?: boolean;
}

// Calculate total minutes between bedtime and wake time
export function calcDurationMinutes(sleepStr: string, wakeStr: string): number {
  if (!sleepStr || !wakeStr) return 450;
  const [sH, sM] = sleepStr.split(':').map(Number);
  const [wH, wM] = wakeStr.split(':').map(Number);
  const sleepTotal = sH * 60 + sM;
  const wakeTotal = wH * 60 + wM;

  if (wakeTotal >= sleepTotal) {
    return wakeTotal - sleepTotal;
  } else {
    return (24 * 60 - sleepTotal) + wakeTotal;
  }
}

export function formatTime12h(time24: string): string {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  let h = parseInt(hStr, 10);
  const m = mStr || '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  h = h ? h : 12;
  return `${h}:${m} ${ampm}`;
}

export function adjustTimeByMinutes(time24: string, deltaMinutes: number): string {
  const [hStr, mStr] = time24.split(':');
  let total = parseInt(hStr, 10) * 60 + parseInt(mStr, 10) + deltaMinutes;
  if (total < 0) total += 24 * 60;
  total = total % (24 * 60);
  const newH = Math.floor(total / 60);
  const newM = total % 60;
  return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
}

export default function SleepBox({ sleepLogs = [], onSaveSleepLog, compact = false }: SleepBoxProps) {
  const todayStr = useMemo(() => format(new Date(), 'yyyy-MM-dd'), []);
  
  // Find today's existing log or defaults
  const todaysRecord = useMemo(() => {
    return sleepLogs.find(l => l.date === todayStr);
  }, [sleepLogs, todayStr]);

  const [sleepTime, setSleepTime] = useState<string>(todaysRecord?.sleepTime || '23:30');
  const [wakeTime, setWakeTime] = useState<string>(todaysRecord?.wakeTime || '06:30');
  const [energyLevel, setEnergyLevel] = useState<1 | 2 | 3 | 4 | 5>(todaysRecord?.energyLevel || 4);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [showPresets, setShowPresets] = useState(false);

  // Sync state if records change
  useEffect(() => {
    if (todaysRecord) {
      setSleepTime(todaysRecord.sleepTime);
      setWakeTime(todaysRecord.wakeTime);
      setEnergyLevel(todaysRecord.energyLevel || 4);
    }
  }, [todaysRecord]);

  const durationMinutes = useMemo(() => {
    return calcDurationMinutes(sleepTime, wakeTime);
  }, [sleepTime, wakeTime]);

  const durationHours = Math.floor(durationMinutes / 60);
  const durationRemainingMins = durationMinutes % 60;
  const remCycles = (durationMinutes / 90).toFixed(1);

  // Evaluation status
  const restStatus = useMemo(() => {
    if (durationMinutes >= 420 && durationMinutes <= 540) {
      return { label: 'Optimal Rest', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' };
    } else if (durationMinutes >= 360) {
      return { label: 'Moderate', color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' };
    } else if (durationMinutes > 540) {
      return { label: 'Extended', color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20' };
    } else {
      return { label: 'Sleep Deficit', color: 'text-rose-400 bg-rose-500/10 border-rose-500/20' };
    }
  }, [durationMinutes]);

  const handleSave = async () => {
    if (!onSaveSleepLog) return;
    const payload: Omit<SleepRecord, 'id'> = {
      date: todayStr,
      sleepTime,
      wakeTime,
      sleepTimestamp: new Date(`${todayStr}T${sleepTime}:00`).getTime() || Date.now(),
      wakeTimestamp: new Date(`${todayStr}T${wakeTime}:00`).getTime() || Date.now(),
      durationMinutes,
      energyLevel,
      quality: durationMinutes >= 420 ? 'optimal' : durationMinutes >= 360 ? 'good' : 'poor',
      createdAt: Date.now()
    };

    await onSaveSleepLog(payload, todaysRecord?.id);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className={cn(
      "bg-[#0F0F11] border border-white/5 rounded-[28px] p-5 space-y-4 relative overflow-hidden transition-all",
      compact ? "p-4 space-y-3" : ""
    )}>
      {/* Subtle background glow */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Moon size={15} />
          </div>
          <div>
            <h3 className="text-xs font-black text-white uppercase tracking-wider">
              Sleep & Wake Time
            </h3>
            <span className="text-[10px] text-slate-500 font-mono block">
              {todaysRecord ? 'Updated for today' : 'Daily schedule box'}
            </span>
          </div>
        </div>

        {/* Status Pill */}
        <span className={cn(
          "text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border",
          restStatus.color
        )}>
          {restStatus.label}
        </span>
      </div>

      {/* Inputs Grid: Bedtime & Wake-up */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Bedtime Box */}
        <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <BedDouble size={12} className="text-indigo-400" /> Sleep
            </span>
            <span className="text-xs font-mono font-bold text-indigo-400">
              {formatTime12h(sleepTime)}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSleepTime(t => adjustTimeByMinutes(t, -15))}
              className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
              title="-15 mins"
            >
              <Minus size={11} />
            </button>
            <input
              type="time"
              value={sleepTime}
              onChange={e => setSleepTime(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-lg px-2 py-1 text-xs text-white font-mono text-center focus:outline-none focus:border-indigo-500"
            />
            <button
              type="button"
              onClick={() => setSleepTime(t => adjustTimeByMinutes(t, 15))}
              className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
              title="+15 mins"
            >
              <Plus size={11} />
            </button>
          </div>
        </div>

        {/* Wake-up Box */}
        <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Sunrise size={12} className="text-amber-400" /> Wake Up
            </span>
            <span className="text-xs font-mono font-bold text-amber-300">
              {formatTime12h(wakeTime)}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setWakeTime(t => adjustTimeByMinutes(t, -15))}
              className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
              title="-15 mins"
            >
              <Minus size={11} />
            </button>
            <input
              type="time"
              value={wakeTime}
              onChange={e => setWakeTime(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-lg px-2 py-1 text-xs text-white font-mono text-center focus:outline-none focus:border-amber-500"
            />
            <button
              type="button"
              onClick={() => setWakeTime(t => adjustTimeByMinutes(t, 15))}
              className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
              title="+15 mins"
            >
              <Plus size={11} />
            </button>
          </div>
        </div>
      </div>

      {/* Live Duration Calculation Meter */}
      <div className="p-3 rounded-2xl bg-indigo-500/5 border border-indigo-500/15 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock size={15} className="text-indigo-400 shrink-0" />
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm font-black font-mono text-white">
                {durationHours}h {durationRemainingMins > 0 ? `${durationRemainingMins}m` : ''}
              </span>
              <span className="text-[10px] text-slate-400 font-medium">sleep duration</span>
            </div>
            <span className="text-[10px] font-mono text-indigo-400/80 block">
              {remCycles} full 90m cycles
            </span>
          </div>
        </div>

        {/* Morning Alertness Rating */}
        <div className="flex flex-col items-end gap-1">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Energy</span>
          <div className="flex items-center gap-1">
            {([1, 2, 3, 4, 5] as const).map(lvl => (
              <button
                key={lvl}
                type="button"
                onClick={() => setEnergyLevel(lvl)}
                className={cn(
                  "w-2.5 h-2.5 rounded-full transition-transform active:scale-125",
                  lvl <= energyLevel ? "bg-amber-400" : "bg-white/10"
                )}
                title={`Level ${lvl}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Quick Presets Toggle */}
      <div>
        <button
          type="button"
          onClick={() => setShowPresets(!showPresets)}
          className="text-[10px] font-bold text-slate-400 hover:text-slate-300 flex items-center gap-1 transition-colors"
        >
          {showPresets ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          <span>Quick 1-Tap Presets</span>
        </button>

        {showPresets && (
          <div className="pt-2 grid grid-cols-3 gap-1.5 animate-in fade-in duration-200">
            {[
              { s: '23:00', w: '06:00', label: '11PM – 6AM (7h)' },
              { s: '23:30', w: '06:30', label: '11:30PM – 6:30AM' },
              { s: '00:00', w: '07:00', label: '12AM – 7AM (7h)' },
              { s: '22:30', w: '05:30', label: '10:30PM – 5:30AM' },
              { s: '23:00', w: '06:30', label: '11PM – 6:30AM (7.5h)' },
              { s: '00:30', w: '07:30', label: '12:30AM – 7:30AM' }
            ].map(preset => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setSleepTime(preset.s);
                  setWakeTime(preset.w);
                }}
                className={cn(
                  "p-1.5 rounded-xl border text-[9px] font-mono font-bold truncate transition-colors text-center",
                  sleepTime === preset.s && wakeTime === preset.w
                    ? "bg-indigo-600/30 border-indigo-500 text-indigo-300"
                    : "bg-white/[0.02] border-white/5 text-slate-400 hover:text-white"
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Save Button */}
      {onSaveSleepLog && (
        <button
          type="button"
          onClick={handleSave}
          className={cn(
            "w-full py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-98",
            savedSuccess
              ? "bg-emerald-600 text-white shadow-emerald-600/20"
              : "bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white shadow-indigo-600/20"
          )}
        >
          {savedSuccess ? (
            <>
              <Check size={14} /> Saved for Today
            </>
          ) : (
            <>
              <Zap size={13} /> {todaysRecord ? 'Update Sleep Time' : 'Save Sleep Time'}
            </>
          )}
        </button>
      )}
    </div>
  );
}
