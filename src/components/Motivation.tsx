import React, { useState, useEffect } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { motion, AnimatePresence } from 'motion/react';
import { Quote, Sparkles, RefreshCw, Brain } from 'lucide-react';
import { cn } from '../lib/utils';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

interface LessonData {
  en: string;
  bn: string;
  source: string;
  type: string;
}

export default function Motivation() {
  const [quoteData, setQuoteData] = useState<LessonData | null>(null);
  const [language, setLanguage] = useState<'en' | 'bn'>('en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchQuote = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Generate a short, deep, and powerful motivational quote for a student. 
        Category: AI Logic, Success, Movies, or Anime.
        Requirements:
        - Max 25 words.
        - Must be profound and focus on discipline or the "path of the warrior".
        - Provide a high-quality Bengali translation.
        - Returns JSON: { "en": "quote", "bn": "bengali translation", "source": "author/media", "type": "category" }`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              en: { type: Type.STRING },
              bn: { type: Type.STRING },
              source: { type: Type.STRING },
              type: { type: Type.STRING }
            },
            required: ["en", "bn", "source", "type"]
          }
        }
      });
      
      const data = JSON.parse(response.text || '{}') as LessonData;
      setQuoteData(data);
    } catch (err) {
      console.error(err);
      setError("The void is silent. Refresh to try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuote();
  }, []);

  return (
    <div className="max-w-4xl mx-auto flex flex-col items-center justify-center min-h-[60vh] space-y-12">
      <div className="flex items-center gap-2 p-1 bg-white/5 rounded-2xl border border-white/5">
        <button
          onClick={() => setLanguage('en')}
          className={cn(
            "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
            language === 'en' ? "bg-rose-500 text-white shadow-lg shadow-rose-500/20" : "text-slate-500 hover:text-slate-300"
          )}
        >
          EN
        </button>
        <button
          onClick={() => setLanguage('bn')}
          className={cn(
            "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
            language === 'bn' ? "bg-rose-500 text-white shadow-lg shadow-rose-500/20" : "text-slate-500 hover:text-slate-300"
          )}
        >
          BN
        </button>
      </div>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div 
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center space-y-4"
          >
            <div className="w-12 h-12 border-2 border-rose-500/20 border-t-rose-500 rounded-full animate-spin" />
            <p className="text-[10px] font-black text-rose-500 uppercase tracking-[0.3em] animate-pulse">Calculating Wisdom</p>
          </motion.div>
        ) : error ? (
          <motion.div 
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center space-y-4"
          >
            <p className="text-rose-400 font-bold">{error}</p>
            <button 
              onClick={fetchQuote}
              className="px-6 py-2 bg-rose-500 text-white text-xs font-black rounded-lg hover:bg-rose-600 transition-all uppercase tracking-widest"
            >
              Retry
            </button>
          </motion.div>
        ) : quoteData && (
          <motion.div 
            key="content"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full text-center space-y-12 px-6"
          >
            <div className="flex flex-col items-center gap-6">
              <div className="flex items-center gap-3 px-4 py-1.5 bg-rose-500/5 border border-rose-500/10 rounded-full">
                <Sparkles size={12} className="text-rose-500" />
                <span className="text-[10px] font-black text-rose-500 uppercase tracking-[0.3em]">{quoteData.type}</span>
              </div>
              
              <div className="relative inline-block max-w-2xl">
                <Quote className="absolute -top-12 -left-12 text-rose-500/10 w-24 h-24 rotate-12" />
                <h2 className="text-4xl md:text-6xl font-black text-white italic tracking-tighter leading-[1.1] uppercase relative z-10 transition-all duration-700">
                  "{language === 'en' ? quoteData.en : quoteData.bn}"
                </h2>
              </div>

              <div className="flex items-center gap-4">
                <div className="h-px w-8 bg-rose-500/30" />
                <p className="text-lg font-black text-slate-500 italic uppercase tracking-widest">
                  {quoteData.source}
                </p>
                <div className="h-px w-8 bg-rose-500/30" />
              </div>
            </div>

            <button 
              onClick={fetchQuote}
              className="group flex items-center gap-3 mx-auto px-8 py-4 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white rounded-2xl border border-white/5 transition-all"
            >
              <RefreshCw size={20} className="group-hover:rotate-180 transition-transform duration-700" />
              <span className="text-xs font-black uppercase tracking-[0.2em]">Next Insight</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

