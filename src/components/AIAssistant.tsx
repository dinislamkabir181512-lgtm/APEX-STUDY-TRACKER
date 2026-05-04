import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Bot, 
  User as UserIcon, 
  Sparkles, 
  BrainCircuit,
  Loader2,
  Trash2,
  BookOpen
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import { cn } from '../lib/utils';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export default function AIAssistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: input,
        config: {
          systemInstruction: "You are an elite AI Study Assistant. Your goal is to help the user master their study subjects. Provide clear, concise, and academically rigorous explanations. Use formatting like bold text and bullet points for clarity. Encourage active recall and spaced repetition techniques.",
        },
      });

      const assistantMessage: Message = {
        role: 'assistant',
        content: response.text || "I'm sorry, I couldn't process that request.",
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('AI Assistant Error:', error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "An error occurred while connecting to the AI brain. Please try again later.",
        timestamp: Date.now()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)] flex flex-col bg-[#0F0F0F] rounded-[40px] border border-white/5 overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="p-6 border-b border-white/5 bg-white/[0.02] flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-purple-500 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/20">
            <BrainCircuit className="text-white w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white tracking-tight uppercase italic">Sage AI Assistant</h2>
            <p className="text-xs text-slate-500 font-medium tracking-wide">Elite Scholarly Intelligence</p>
          </div>
        </div>
        <button 
          onClick={() => setMessages([])}
          className="p-3 hover:bg-white/5 rounded-xl text-slate-500 hover:text-rose-500 transition-all"
          title="Clear Conversation"
        >
          <Trash2 size={20} />
        </button>
      </div>

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-6 max-w-sm mx-auto">
            <div className="w-20 h-20 bg-purple-500/10 rounded-[32px] flex items-center justify-center">
              <Sparkles className="text-purple-500 w-10 h-10" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white mb-2">How can I assist your mastery today?</h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Ask me to explain complex concepts, summarize your notes, or create a study plan for your next exam.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 w-full">
              {["Explain Quantum Entanglement", "Summarize the French Revolution", "How to use Spaced Repetition?"].map(prompt => (
                <button 
                  key={prompt}
                  onClick={() => setInput(prompt)}
                  className="px-4 py-3 bg-white/5 border border-white/5 rounded-2xl text-xs font-medium text-slate-400 hover:text-white hover:bg-white/10 transition-all text-left"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "flex gap-4 max-w-[85%]",
                msg.role === 'user' ? "ml-auto flex-row-reverse" : ""
              )}
            >
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-lg",
                msg.role === 'user' ? "bg-rose-500 text-white" : "bg-purple-500 text-white"
              )}>
                {msg.role === 'user' ? <UserIcon size={18} /> : <Bot size={18} />}
              </div>
              <div className={cn(
                "p-4 rounded-3xl text-sm leading-relaxed",
                msg.role === 'user' 
                  ? "bg-rose-500/10 border border-rose-500/20 text-white rounded-tr-none" 
                  : "bg-white/5 border border-white/5 text-slate-300 rounded-tl-none"
              )}>
                <div className="whitespace-pre-wrap">{msg.content}</div>
              </div>
            </motion.div>
          ))
        )}
        {isLoading && (
          <div className="flex gap-4 max-w-[85%]">
            <div className="w-10 h-10 rounded-xl bg-purple-500 text-white flex items-center justify-center shrink-0 shadow-lg">
              <Bot size={18} />
            </div>
            <div className="p-4 rounded-3xl bg-white/5 border border-white/5 text-slate-400 rounded-tl-none flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-xs font-medium italic">Sage is thinking...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-6 border-t border-white/5 bg-white/[0.01]">
        <div className="relative">
          <input 
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask Sage anything..."
            className="w-full bg-black/40 border border-white/5 rounded-[24px] pl-6 pr-16 py-5 text-white placeholder:text-slate-600 focus:outline-none focus:border-purple-500/50 transition-all shadow-inner"
          />
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 bg-purple-500 text-white rounded-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100 shadow-lg shadow-purple-500/20"
          >
            <Send size={20} />
          </button>
        </div>
        <p className="text-[10px] text-center text-slate-600 mt-4 font-bold uppercase tracking-widest">
          Powered by Gemini 3 Flash Elite Intelligence
        </p>
      </div>
    </div>
  );
}
