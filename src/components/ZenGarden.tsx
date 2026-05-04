import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Wind, Leaf, RefreshCw, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export default function ZenGarden() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const mouse = useRef({ x: 0, y: 0 });

  class Particle {
    x: number;
    y: number;
    size: number;
    speedX: number;
    speedY: number;
    color: string;

    constructor(width: number, height: number) {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.size = Math.random() * 3 + 1;
      this.speedX = Math.random() * 1 - 0.5;
      this.speedY = Math.random() * 1 - 0.5;
      this.color = `rgba(16, 185, 129, ${Math.random() * 0.5 + 0.2})`; // Emerald colors
    }

    update(width: number, height: number) {
      this.x += this.speedX;
      this.y += this.speedY;

      // Mouse attraction
      const dx = mouse.current.x - this.x;
      const dy = mouse.current.y - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < 150) {
        this.x += dx * 0.01;
        this.y += dy * 0.01;
      }

      if (this.x > width) this.x = 0;
      else if (this.x < 0) this.x = width;
      if (this.y > height) this.y = 0;
      else if (this.y < 0) this.y = height;
    }

    draw(ctx: CanvasRenderingContext2D) {
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleResize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const particleCount = 100;
    const pArray: Particle[] = [];
    for (let i = 0; i < particleCount; i++) {
      pArray.push(new Particle(canvas.width, canvas.height));
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pArray.forEach(p => {
        p.update(canvas.width, canvas.height);
        p.draw(ctx);
      });
      requestAnimationFrame(animate);
    };

    animate();

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    };

    canvas.addEventListener('mousemove', handleMouseMove);

    return () => {
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return (
    <div className="max-w-5xl mx-auto space-y-8 h-[calc(100vh-12rem)] flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black text-white tracking-tight uppercase italic flex items-center gap-4">
            <Sparkles className="text-emerald-500 w-8 h-8" />
            Zen Garden
          </h2>
          <p className="text-slate-500 font-medium mt-1">A sanctuary for your mind during breaks</p>
        </div>
      </div>

      <div className="flex-1 relative bg-[#050505] rounded-[48px] border border-emerald-500/10 overflow-hidden group shadow-2xl">
        <canvas 
          ref={canvasRef} 
          className="w-full h-full cursor-none"
        />
        
        {/* Custom Cursor */}
        <div 
          className="fixed w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none z-10 transition-transform duration-75"
          style={{ 
            left: `${mouse.current.x}px`, 
            top: `${mouse.current.y}px`,
            transform: 'translate(-50%, -50%)'
          }}
        />

        <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center text-center p-12">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            <div className="w-24 h-24 bg-emerald-500/10 rounded-[40px] flex items-center justify-center mx-auto border border-emerald-500/20">
              <Wind className="text-emerald-500 w-10 h-10 animate-pulse" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-white uppercase italic tracking-widest mb-2">Breathe In. Breathe Out.</h3>
              <p className="text-slate-500 font-medium max-w-md mx-auto">
                Move your cursor to interact with the essence of focus. Let the particles guide your breath.
              </p>
            </div>
          </motion.div>
        </div>

        {/* Floating Leaves */}
        <div className="absolute top-12 left-12">
          <Leaf className="text-emerald-500/20 w-12 h-12 rotate-45" />
        </div>
        <div className="absolute bottom-12 right-12">
          <Leaf className="text-emerald-500/20 w-12 h-12 -rotate-12" />
        </div>

        {/* Decorative Background Element */}
        <div className="absolute -bottom-10 -right-10 text-[12rem] font-black text-white/[0.01] select-none pointer-events-none italic tracking-tighter uppercase">
          ZEN
        </div>
      </div>

      <div className="flex items-center justify-center gap-4">
        <div className="px-6 py-3 bg-white/5 border border-white/5 rounded-2xl text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-3">
          <RefreshCw size={14} className="animate-spin-slow" />
          Interactive Particle Field Active
        </div>
      </div>
    </div>
  );
}
