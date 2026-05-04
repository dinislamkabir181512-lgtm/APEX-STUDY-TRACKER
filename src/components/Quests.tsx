import React, { useState, useEffect } from 'react';
import { 
  Zap, 
  CheckCircle2, 
  Clock, 
  Trophy, 
  Flame,
  Target,
  Sparkles,
  Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { 
  collection, 
  onSnapshot, 
  query, 
  where, 
  doc, 
  updateDoc, 
  setDoc,
  getDoc
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { startOfDay, isToday } from 'date-fns';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

interface Quest {
  id: string;
  title: string;
  description: string;
  reward: number;
  requirement: number;
  current: number;
  completed: boolean;
  type: 'study' | 'goals' | 'sessions';
}

export default function Quests({ points }: { points: number }) {
  const [quests, setQuests] = useState<Quest[]>([]);
  const isUnlocked = points >= 7500;

  useEffect(() => {
    if (!auth.currentUser || !isUnlocked) return;

    const questRef = doc(db, 'users', auth.currentUser.uid, 'quests', 'daily');
    
    const unsubscribe = onSnapshot(questRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (isToday(data.lastUpdated)) {
          setQuests(data.list);
        } else {
          // Generate new quests for the day
          generateNewQuests();
        }
      } else {
        generateNewQuests();
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${auth.currentUser?.uid}/quests/daily`);
    });

    return () => unsubscribe();
  }, [isUnlocked]);

  const generateNewQuests = async () => {
    if (!auth.currentUser) return;

    const newQuests: Quest[] = [
      { 
        id: 'q1', 
        title: 'Deep Focus', 
        description: 'Study for 120 minutes today.', 
        reward: 200, 
        requirement: 120, 
        current: 0, 
        completed: false,
        type: 'study'
      },
      { 
        id: 'q2', 
        title: 'Goal Crusher', 
        description: 'Complete 5 goals today.', 
        reward: 150, 
        requirement: 5, 
        current: 0, 
        completed: false,
        type: 'goals'
      },
      { 
        id: 'q3', 
        title: 'Consistent Scholar', 
        description: 'Complete 4 study sessions.', 
        reward: 100, 
        requirement: 4, 
        current: 0, 
        completed: false,
        type: 'sessions'
      }
    ];

    await setDoc(doc(db, 'users', auth.currentUser.uid, 'quests', 'daily'), {
      list: newQuests,
      lastUpdated: Date.now()
    });
  };

  if (!isUnlocked) {
    return (
      <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)] flex flex-col items-center justify-center text-center space-y-8">
        <div className="w-24 h-24 bg-amber-500/10 rounded-[40px] flex items-center justify-center border border-amber-500/20">
          <Lock className="text-amber-500 w-10 h-10" />
        </div>
        <div>
          <h2 className="text-3xl font-black text-white uppercase italic tracking-widest mb-2">Quests Locked</h2>
          <p className="text-slate-500 font-medium max-w-md mx-auto">
            Ascend to the rank of <span className="text-amber-500 font-bold">Scholar</span> (7,500 Points) to unlock daily high-reward challenges.
          </p>
        </div>
        <div className="px-8 py-4 bg-white/5 rounded-2xl border border-white/5 text-xs font-black text-slate-400 uppercase tracking-widest">
          Current Points: {points.toLocaleString()} / 7,500
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black text-white tracking-tight uppercase italic flex items-center gap-4">
            <Zap className="text-amber-500 w-8 h-8" />
            Daily Quests
          </h2>
          <p className="text-slate-500 font-medium mt-1">High-reward challenges for elite discipline</p>
        </div>
        <div className="flex items-center gap-3 px-6 py-3 bg-white/5 rounded-2xl border border-white/5">
          <Clock className="text-slate-500 w-4 h-4" />
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Refreshes in 14h 22m</span>
        </div>
      </div>

      <div className="grid gap-6">
        {quests.map((quest, index) => {
          const progress = Math.min(100, (quest.current / quest.requirement) * 100);
          
          return (
            <motion.div
              key={quest.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={cn(
                "relative group p-8 rounded-[40px] border transition-all duration-500 overflow-hidden",
                quest.completed 
                  ? "bg-emerald-500/5 border-emerald-500/20" 
                  : "bg-[#0F0F0F] border-white/5 hover:border-amber-500/30"
              )}
            >
              <div className="flex items-center gap-8 relative z-10">
                <div className={cn(
                  "w-16 h-16 rounded-[24px] flex items-center justify-center shadow-lg transition-transform duration-500 group-hover:scale-110",
                  quest.completed 
                    ? "bg-emerald-500 text-white shadow-emerald-500/20" 
                    : "bg-amber-500 text-white shadow-amber-500/20"
                )}>
                  {quest.completed ? <CheckCircle2 size={32} /> : <Target size={32} />}
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className={cn(
                      "text-xl font-black tracking-tight uppercase italic",
                      quest.completed ? "text-emerald-500" : "text-white"
                    )}>
                      {quest.title}
                    </h3>
                    <div className="flex items-center gap-2 text-rose-500 font-black text-sm uppercase tracking-widest">
                      <Sparkles size={16} />
                      +{quest.reward} Pts
                    </div>
                  </div>
                  <p className="text-slate-500 text-sm font-medium mb-6">
                    {quest.description}
                  </p>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-500">
                      <span>Progress</span>
                      <span>{quest.current} / {quest.requirement}</span>
                    </div>
                    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        className={cn(
                          "h-full rounded-full transition-all duration-1000",
                          quest.completed ? "bg-emerald-500" : "bg-amber-500"
                        )}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Decorative Background Element */}
              <div className="absolute -bottom-6 -right-6 text-8xl font-black text-white/[0.02] select-none pointer-events-none italic tracking-tighter group-hover:text-white/[0.04] transition-colors uppercase">
                {quest.type}
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="p-8 rounded-[40px] bg-amber-500/5 border border-amber-500/10 flex items-center gap-6">
        <div className="w-14 h-14 bg-amber-500/10 rounded-2xl flex items-center justify-center text-amber-500">
          <Trophy size={28} />
        </div>
        <div>
          <h4 className="text-lg font-black text-white uppercase italic tracking-tight">Quest Master Bonus</h4>
          <p className="text-slate-500 text-sm font-medium">Complete all 3 daily quests to earn an extra <span className="text-amber-500 font-bold">500 Points</span> and a streak multiplier.</p>
        </div>
      </div>
    </div>
  );
}
