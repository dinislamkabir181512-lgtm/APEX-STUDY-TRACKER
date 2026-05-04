import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Coffee, 
  Brain, 
  Zap, 
  CheckCircle2, 
  Monitor, 
  AlertTriangle,
  Music,
  Volume2,
  VolumeX,
  Palette,
  Sparkles,
  Infinity
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { StudySession, TimerSettings } from '../types';

interface TimerProps {
  addSession: (session: Omit<StudySession, 'id'>) => void;
  settings: TimerSettings;
  points: number;
  isFocusMode: boolean;
  setIsFocusMode: (val: boolean) => void;
}

type TimerMode = 'pomodoro' | 'deep-work' | 'break' | 'endless';
type Theme = 'classic' | 'cyberpunk' | 'zen' | 'midnight';

const SOUNDSCAPES = [
  { id: 'lofi', name: 'Lo-fi Beats', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' }, // Placeholder
  { id: 'rain', name: 'Rainfall', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 'white-noise', name: 'White Noise', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

const THEMES: Record<Theme, { name: string; bg: string; border: string; accent: string; text: string }> = {
  classic: { name: 'Classic', bg: 'bg-[#0A0A0A]', border: 'border-white/5', accent: 'rose-500', text: 'text-white' },
  cyberpunk: { name: 'Cyberpunk', bg: 'bg-slate-950', border: 'border-cyan-500/20', accent: 'cyan-400', text: 'text-cyan-50' },
  zen: { name: 'Zen', bg: 'bg-stone-950', border: 'border-emerald-500/20', accent: 'emerald-400', text: 'text-emerald-50' },
  midnight: { name: 'Midnight', bg: 'bg-indigo-950', border: 'border-indigo-500/20', accent: 'indigo-400', text: 'text-indigo-50' },
};

export default function Timer({ addSession, settings, points, isFocusMode, setIsFocusMode }: TimerProps) {
  const MODES = {
    'pomodoro': { label: 'Pomodoro', duration: settings.pomodoro * 60, color: 'text-rose-500', bg: 'bg-rose-500/10', hex: '#f43f5e' },
    'deep-work': { label: 'Deep Work', duration: settings.deepWork * 60, color: 'text-amber-500', bg: 'bg-amber-500/10', hex: '#f59e0b' },
    'break': { label: 'Short Break', duration: settings.break * 60, color: 'text-emerald-500', bg: 'bg-emerald-500/10', hex: '#10b981' },
    'endless': { label: 'Endless Study', duration: 0, color: 'text-indigo-500', bg: 'bg-indigo-500/10', hex: '#6366f1' },
  };

  const [mode, setMode] = useState<TimerMode>('pomodoro');
  const [timeLeft, setTimeLeft] = useState(MODES[mode].duration);
  const [isActive, setIsActive] = useState(false);
  const [subject, setSubject] = useState('');
  const [showCompletion, setShowCompletion] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [isPiPActive, setIsPiPActive] = useState(false);
  const [isPiPSupported, setIsPiPSupported] = useState(true);
  const [currentTheme, setCurrentTheme] = useState<Theme>('classic');
  const [activeSound, setActiveSound] = useState<string | null>(null);
  const [volume, setVolume] = useState(0.5);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const isSoundUnlocked = points >= 1000;
  const isFocusModeUnlocked = points >= 3000;
  const isThemesUnlocked = points >= 5000;

  // Audio handling
  useEffect(() => {
    if (audioRef.current) {
      if (activeSound) {
        audioRef.current.src = SOUNDSCAPES.find(s => s.id === activeSound)?.url || '';
        audioRef.current.volume = volume;
        audioRef.current.play().catch(e => console.warn('Audio play failed:', e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [activeSound]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // Update time when settings change
  useEffect(() => {
    if (!isActive) {
      setTimeLeft(MODES[mode].duration);
    }
  }, [settings, mode]);

  // PiP Canvas Update
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      ctx.fillStyle = '#0A0A0A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Draw Time
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 80px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatTime(timeLeft), canvas.width / 2, canvas.height / 2 - 20);
      
      // Draw Mode
      ctx.fillStyle = MODES[mode].hex;
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(MODES[mode].label.toUpperCase(), canvas.width / 2, canvas.height / 2 + 50);

      // Draw Progress Bar
      const progress = mode === 'endless' ? 1 : (timeLeft / MODES[mode].duration);
      ctx.strokeStyle = '#1F1F1F';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(50, canvas.height - 40);
      ctx.lineTo(canvas.width - 50, canvas.height - 40);
      ctx.stroke();

      ctx.strokeStyle = MODES[mode].hex;
      ctx.beginPath();
      ctx.moveTo(50, canvas.height - 40);
      ctx.lineTo(50 + (canvas.width - 100) * progress, canvas.height - 40);
      ctx.stroke();
    };

    draw();
  }, [timeLeft, mode]);

  const togglePiP = async () => {
    // Check if PiP is supported
    if (!('pictureInPictureEnabled' in document) || !document.pictureInPictureEnabled) {
      setNotification({ message: 'Picture-in-Picture is not supported in this browser.', type: 'error' });
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    try {
      if (document.pictureInPictureElement) {
        try {
          await document.exitPictureInPicture();
        } catch (exitError) {
          console.warn('Failed to exit PiP:', exitError);
        }
        setIsPiPActive(false);
      } else if (videoRef.current) {
        const canvas = canvasRef.current;
        if (canvas && canvas.captureStream) {
          const stream = canvas.captureStream();
          
          if (videoRef.current.srcObject !== stream) {
            videoRef.current.srcObject = stream;
          }

          try {
            await videoRef.current.play();
          } catch (playError: any) {
            if (playError.name !== 'AbortError') {
              setNotification({ message: 'Failed to start video stream for PiP.', type: 'error' });
              setTimeout(() => setNotification(null), 3000);
              return;
            }
          }

          if (videoRef.current.readyState < 1) {
            await new Promise((resolve) => {
              videoRef.current?.addEventListener('loadedmetadata', resolve, { once: true });
              setTimeout(resolve, 1000);
            });
          }

          if (videoRef.current.requestPictureInPicture) {
            await videoRef.current.requestPictureInPicture();
            setIsPiPActive(true);
            setNotification({ message: 'PiP Mode Active', type: 'success' });
            setTimeout(() => setNotification(null), 2000);
          } else {
            setNotification({ message: 'PiP is not available on this element.', type: 'error' });
            setTimeout(() => setNotification(null), 3000);
          }
        } else {
          setNotification({ message: 'Canvas streaming is not supported.', type: 'error' });
          setTimeout(() => setNotification(null), 3000);
        }
      }
    } catch (error: any) {
      if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') {
        setNotification({ message: `PiP Error: ${error.message || 'Unknown error'}`, type: 'error' });
        setTimeout(() => setNotification(null), 4000);
      }
    }
  };

  useEffect(() => {
    const handlePiPExit = () => setIsPiPActive(false);
    const video = videoRef.current;
    video?.addEventListener('leavepictureinpicture', handlePiPExit);
    return () => video?.removeEventListener('leavepictureinpicture', handlePiPExit);
  }, []);

  useEffect(() => {
    if (isActive) {
      if (mode === 'endless') {
        timerRef.current = setInterval(() => {
          setTimeLeft(prev => prev + 1);
        }, 1000);
      } else if (timeLeft > 0) {
        timerRef.current = setInterval(() => {
          setTimeLeft(prev => prev - 1);
        }, 1000);
      } else if (timeLeft === 0) {
        handleComplete();
      }
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isActive, timeLeft, mode]);

  const handleComplete = (elapsedOverride?: number) => {
    setIsActive(false);
    const duration = elapsedOverride !== undefined ? elapsedOverride : MODES[mode].duration;
    
    if (mode !== 'break') {
      addSession({
        startTime: Date.now() - (duration * 1000),
        duration: Math.floor(duration / 60),
        type: mode,
        subject: subject || 'General Study',
        completed: true
      });
      setShowCompletion(true);
      setTimeout(() => setShowCompletion(false), 3000);
    }
    resetTimer();
  };

  const toggleTimer = () => setIsActive(!isActive);
  
  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(MODES[mode].duration);
  };

  const changeMode = (newMode: TimerMode) => {
    setMode(newMode);
    setIsActive(false);
    setTimeLeft(MODES[newMode].duration);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progress = mode === 'endless' ? 100 : (timeLeft / MODES[mode].duration) * 100;

  return (
    <div className={cn(
      "max-w-2xl mx-auto space-y-8 p-12 rounded-[60px] border transition-all duration-700 relative overflow-hidden",
      currentTheme === 'classic' ? "glass-morphism" : THEMES[currentTheme].bg,
      THEMES[currentTheme].border
    )}>
      <audio ref={audioRef} loop />
      
      {/* Background Glow */}
      <div className={cn(
        "absolute -top-24 -left-24 w-64 h-64 blur-[100px] opacity-20 pointer-events-none",
        mode === 'pomodoro' ? "bg-rose-500" : 
        mode === 'deep-work' ? "bg-amber-500" : 
        mode === 'endless' ? "bg-indigo-500" : "bg-emerald-500"
      )} />
      
      {/* Mode Selector */}
      <div className="flex p-1 bg-white/5 rounded-2xl border border-white/5">
        {(Object.keys(MODES) as TimerMode[]).map((m) => (
          <button
            key={m}
            onClick={() => changeMode(m)}
            className={cn(
              "flex-1 py-3 rounded-xl text-sm font-bold transition-all duration-200",
              mode === m ? "bg-white/10 text-white shadow-lg" : "text-slate-500 hover:text-slate-300"
            )}
          >
            {MODES[m].label}
          </button>
        ))}
      </div>

      {/* Timer Display */}
      <div className="relative aspect-square flex items-center justify-center">
        <svg className="w-full h-full -rotate-90">
          <circle
            cx="50%"
            cy="50%"
            r="45%"
            className="stroke-white/5 fill-none"
            strokeWidth="8"
          />
          <motion.circle
            cx="50%"
            cy="50%"
            r="45%"
            className={cn("fill-none transition-colors duration-500", 
              mode === 'pomodoro' ? "stroke-rose-500 neon-glow-rose" : 
              mode === 'deep-work' ? "stroke-amber-500 neon-glow-amber" : 
              mode === 'endless' ? "stroke-indigo-500" : "stroke-emerald-500"
            )}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray="283%"
            initial={{ strokeDashoffset: "0%" }}
            animate={{ strokeDashoffset: `${100 - progress}%` }}
            transition={{ duration: 1, ease: "linear" }}
          />
          
          {/* Outer Glow Ring */}
          <circle
            cx="50%"
            cy="50%"
            r="48%"
            className="stroke-white/[0.02] fill-none"
            strokeWidth="1"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="mb-2"
            >
              {mode === 'pomodoro' && <Brain className="text-rose-500 w-8 h-8" />}
              {mode === 'deep-work' && <Zap className="text-amber-500 w-8 h-8" />}
              {mode === 'endless' && <Infinity className="text-indigo-500 w-8 h-8" />}
              {mode === 'break' && <Coffee className="text-emerald-500 w-8 h-8" />}
            </motion.div>
          </AnimatePresence>
          
          <h2 className="text-8xl font-bold tracking-tighter text-white font-mono">
            {formatTime(timeLeft)}
          </h2>
          
          <p className={cn("text-sm font-bold uppercase tracking-widest mt-4", MODES[mode].color)}>
            {MODES[mode].label}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="space-y-6">
        <div className="flex items-center justify-center gap-6">
          {isSoundUnlocked && (
            <div className="relative group">
              <button 
                className={cn(
                  "p-4 rounded-2xl border transition-all",
                  activeSound ? "bg-rose-500/20 border-rose-500/50 text-rose-500" : "bg-white/5 border-white/5 text-slate-400 hover:text-white hover:bg-white/10"
                )}
                title="Study Soundscapes"
              >
                <Music size={24} />
              </button>
              
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-4 opacity-0 group-hover:opacity-100 transition-all pointer-events-none group-hover:pointer-events-auto bg-[#0F0F0F] border border-white/10 p-4 rounded-3xl shadow-2xl min-w-[200px] z-50">
                <div className="space-y-3">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Soundscapes</p>
                  <button 
                    onClick={() => setActiveSound(null)}
                    className={cn("w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors", !activeSound ? "bg-rose-500 text-white" : "text-slate-400 hover:bg-white/5")}
                  >
                    None
                  </button>
                  {SOUNDSCAPES.map(s => (
                    <button 
                      key={s.id}
                      onClick={() => setActiveSound(s.id)}
                      className={cn("w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors", activeSound === s.id ? "bg-rose-500 text-white" : "text-slate-400 hover:bg-white/5")}
                    >
                      {s.name}
                    </button>
                  ))}
                  <div className="pt-2 border-t border-white/5 flex items-center gap-3">
                    {volume === 0 ? <VolumeX size={14} className="text-slate-500" /> : <Volume2 size={14} className="text-slate-500" />}
                    <input 
                      type="range" 
                      min="0" 
                      max="1" 
                      step="0.01" 
                      value={volume} 
                      onChange={(e) => setVolume(parseFloat(e.target.value))}
                      className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-rose-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {isThemesUnlocked && (
            <div className="relative group">
              <button 
                className={cn(
                  "p-4 rounded-2xl border transition-all",
                  currentTheme !== 'classic' ? "bg-rose-500/20 border-rose-500/50 text-rose-500" : "bg-white/5 border-white/5 text-slate-400 hover:text-white hover:bg-white/10"
                )}
                title="Focus Themes"
              >
                <Palette size={24} />
              </button>
              
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-4 opacity-0 group-hover:opacity-100 transition-all pointer-events-none group-hover:pointer-events-auto bg-[#0F0F0F] border border-white/10 p-4 rounded-3xl shadow-2xl min-w-[200px] z-50">
                <div className="space-y-3">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Themes</p>
                  {(Object.keys(THEMES) as Theme[]).map(t => (
                    <button 
                      key={t}
                      onClick={() => setCurrentTheme(t)}
                      className={cn("w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors", currentTheme === t ? "bg-rose-500 text-white" : "text-slate-400 hover:bg-white/5")}
                    >
                      {THEMES[t].name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {isFocusModeUnlocked && (
            <button 
              onClick={() => setIsFocusMode(!isFocusMode)}
              className={cn(
                "p-4 rounded-2xl border transition-all flex items-center gap-2",
                isFocusMode ? "bg-rose-500 border-rose-500 text-white shadow-lg shadow-rose-500/20" : "bg-white/5 border-white/5 text-slate-400 hover:text-white hover:bg-white/10"
              )}
              title={isFocusMode ? "Exit Focus Mode" : "Enter Focus Mode"}
            >
              <Zap size={24} className={cn(isFocusMode ? "fill-current" : "")} />
              <span className="text-[10px] font-black uppercase tracking-widest hidden md:block">
                {isFocusMode ? "Focus Active" : "Focus Mode"}
              </span>
            </button>
          )}

          <button 
            onClick={resetTimer}
            className="p-4 rounded-2xl bg-white/5 border border-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all"
            title="Reset Timer"
          >
            <RotateCcw size={24} />
          </button>
          
          <button 
            onClick={toggleTimer}
            className={cn(
              "w-24 h-24 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95",
              isActive ? "bg-white/10 text-white" : "bg-rose-500 text-white shadow-rose-500/20",
              mode === 'endless' && !isActive && timeLeft > 0 && "hidden"
            )}
          >
            {isActive ? <Pause size={40} fill="currentColor" /> : <Play size={40} fill="currentColor" className="ml-2" />}
          </button>

          {mode === 'endless' && !isActive && timeLeft > 0 && (
            <button 
              onClick={() => handleComplete(timeLeft)}
              className="w-24 h-24 rounded-full bg-indigo-500 text-white shadow-2xl shadow-indigo-500/20 flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
            >
              <CheckCircle2 size={40} />
            </button>
          )}
          
          <button 
            onClick={isPiPSupported ? togglePiP : () => {
              setNotification({ message: 'Picture-in-Picture is not supported in this browser.', type: 'error' });
              setTimeout(() => setNotification(null), 3000);
            }}
            className={cn(
              "p-4 rounded-2xl border transition-all",
              isPiPActive ? "bg-rose-500/20 border-rose-500/50 text-rose-500" : "bg-white/5 border-white/5 text-slate-400 hover:text-white hover:bg-white/10",
              !isPiPSupported && "opacity-30 cursor-not-allowed grayscale"
            )}
            title={isPiPSupported ? "Display Over Other Apps (PiP)" : "PiP Not Supported"}
          >
            <Monitor size={24} />
          </button>
        </div>

        {/* Hidden elements for PiP */}
        <canvas ref={canvasRef} width="400" height="300" className="hidden" />
        <video ref={videoRef} className="hidden" muted playsInline disablePictureInPicture={false} />

        <div className="max-w-md mx-auto">
          <input 
            type="text" 
            placeholder="What are you focusing on?" 
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full bg-[#0F0F0F] border border-white/5 rounded-2xl px-6 py-4 text-white placeholder:text-slate-600 focus:outline-none focus:border-rose-500/50 transition-colors text-center font-medium"
          />
        </div>
      </div>

      {/* Notifications */}
      <AnimatePresence>
        {(showCompletion || notification) && (
          <motion.div 
            initial={{ opacity: 0, y: 20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 20, x: '-50%' }}
            className={cn(
              "fixed bottom-8 left-1/2 px-6 py-3 rounded-full shadow-xl flex items-center gap-3 z-50 min-w-[200px] justify-center",
              notification?.type === 'error' ? "bg-rose-500 text-white" : 
              notification?.type === 'info' ? "bg-blue-500 text-white" :
              "bg-emerald-500 text-white"
            )}
          >
            {notification?.type === 'error' ? (
              <AlertTriangle size={20} />
            ) : (
              <CheckCircle2 size={20} />
            )}
            <span className="font-bold">
              {notification ? notification.message : "Session Completed! +Points Earned"}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
