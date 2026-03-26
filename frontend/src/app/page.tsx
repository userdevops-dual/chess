'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Trophy, Sword, Users, Cpu, ShieldCheck, Zap } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#101010] text-white flex flex-col items-center overflow-hidden">
      {/* Hero Section */}
      <section className="relative w-full max-w-[1400px] px-6 pt-20 pb-32 flex flex-col lg:flex-row items-center gap-12">
        <div className="flex-1 text-center lg:text-left z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-block px-4 py-1.5 mb-6 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 text-sm font-bold tracking-widest"
          >
            EXPERIENCE THE ULTIMATE CHESS PLATFORM
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-6xl md:text-8xl font-black mb-8 leading-tight tracking-tighter"
          >
            PRO CHESS <br />
            <span className="bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 bg-clip-text text-transparent">
              ARENA
            </span>
          </motion.h1>
          <motion.p 
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ delay: 0.2 }}
             className="text-xl text-white/60 mb-10 max-w-xl mx-auto lg:mx-0 leading-relaxed"
          >
            Play real-time multiplayer, challenge advanced AI, and master the game on our professional, high-performance chess engine. 100% scratch-built.
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start"
          >
            <Link href="/game" className="px-10 py-5 bg-yellow-500 hover:bg-yellow-400 text-black font-black text-lg rounded-xl transition-all shadow-xl shadow-yellow-500/20 flex items-center justify-center gap-2 group">
              PLAY NOW <Sword className="w-5 h-5 group-hover:rotate-12 transition-transform" />
            </Link>
            <button className="px-10 py-5 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold text-lg rounded-xl transition-all flex items-center justify-center gap-2">
              LEARN MORE <ShieldCheck className="w-5 h-5" />
            </button>
          </motion.div>
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.8, rotate: -5 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ type: 'spring', duration: 1.5 }}
          className="flex-1 relative"
        >
          <div className="absolute -inset-20 bg-yellow-500/10 blur-[100px] rounded-full" />
          <img 
            src="https://images.unsplash.com/photo-1528819622765-d6bcf132f793?auto=format&fit=crop&q=80&w=2070" 
            alt="Chess board" 
            className="rounded-3xl shadow-2xl border border-white/10 aspect-video object-cover"
          />
        </motion.div>
      </section>

      {/* Features */}
      <section className="w-full bg-[#151515] py-24 px-6 border-t border-white/5">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-12">
          <FeatureCard 
            icon={<Zap className="w-8 h-8 text-yellow-500" />}
            title="Real-time Speed"
            desc="No lag, instant move synchronization using high-performance WebSockets."
          />
          <FeatureCard 
            icon={<Cpu className="w-8 h-8 text-orange-500" />}
            title="Advanced AI"
            desc="Minimax engine with Grandmaster difficulty. It thinks, it strategizes, it wins."
          />
          <FeatureCard 
            icon={<Users className="w-8 h-8 text-red-500" />}
            title="Multiplayer"
            desc="Share a link and challenge your friends to a 1v1 duel instantly."
          />
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full py-12 px-6 border-t border-white/5 text-center text-white/20 text-sm">
        &copy; 2026 PRO CHESS ARENA. ALL RIGHTS RESERVED.
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="p-8 bg-white/5 rounded-2xl border border-white/5 hover:border-white/10 transition-all group">
      <div className="mb-6 p-4 bg-black/20 rounded-xl inline-block group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <h3 className="text-2xl font-bold mb-4">{title}</h3>
      <p className="text-white/40 leading-relaxed">{desc}</p>
    </div>
  );
}
