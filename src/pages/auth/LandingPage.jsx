import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Activity, Cpu, Zap, Globe, Code, Bot, 
  Terminal, Command, Code2, GitBranch, MessageSquare, 
  Send, ChevronRight, ArrowUpRight, ShieldCheck, HardDrive, 
  BrainCircuit
} from 'lucide-react';
import { useSelector } from 'react-redux';
import { NavLink } from 'react-router';

// --- 1. HEAVY 3D BACKGROUND ENGINE ---
const Deep3DBackground = () => {
  const codeSymbols = ["{ }", "=>", "</>", "( )", "++", "&&", "||", "[]", ";", "=="];
  const isDark = useSelector((state) => state.theme.isDark);
  
  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      transition={{ duration: 2 }}
      className="fixed inset-0 bg-[#020617] overflow-hidden pointer-events-none z-0"
    >
      <div className="absolute inset-0 flex items-center justify-center" style={{ perspective: '1000px' }}>
        <div 
          className="absolute w-[200%] h-[200%] opacity-20"
          style={{
            backgroundImage: `linear-gradient(to right, #0891b2 1px, transparent 1px), linear-gradient(to bottom, #4338ca 1px, transparent 1px)`,
            backgroundSize: '80px 80px',
            transform: 'rotateX(65deg) translateZ(-200px)',
            maskImage: 'radial-gradient(circle, black, transparent 80%)',
          }}
        />

        {codeSymbols.map((symbol, i) => (
          <motion.div
            key={i}
            initial={{ z: -500, opacity: 0 }}
            animate={{ 
              z: [ -500, 500 ], 
              opacity: [0, 0.5, 0],
              x: Math.sin(i) * 300,
              y: Math.cos(i) * 300
            }}
            transition={{ duration: Math.random() * 10 + 10, repeat: Infinity, ease: "linear" }}
            className="absolute font-mono text-4xl font-bold text-cyan-500/40"
          >
            {symbol}
          </motion.div>
        ))}

        <div className="relative w-[600px] h-[600px] flex items-center justify-center">
          <motion.div 
            animate={{ rotateZ: 360, rotateX: 30 }} transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
            className="absolute w-full h-full border-[1px] border-cyan-500/20 rounded-full border-dashed"
          />
          <motion.div 
            animate={{ rotateZ: -360, rotateY: 20 }} transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute w-[80%] h-[80%] border-[2px] border-indigo-500/30 rounded-full border-t-transparent border-b-transparent"
          />
          <motion.div 
            animate={{ rotateZ: 360 }} transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            className="absolute w-[60%] h-[60%] border-[4px] border-red-600/20 rounded-full border-l-transparent border-r-transparent blur-[1px]"
          />
          <div className="w-4 h-4 bg-red-500 rounded-full shadow-[0_0_50px_20px_rgba(239,68,68,0.4)] animate-pulse" />
        </div>
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%] pointer-events-none opacity-20" />
    </motion.div>
  );
};

// --- 2. SHOOTING STAR CURSOR ---
const StarTrailCursor = () => {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const move = (e) => {
      setPos({ x: e.clientX, y: e.clientY });
      setHistory(h => [{ id: Math.random(), x: e.clientX, y: e.clientY }, ...h].slice(0, 15));
    };
    window.addEventListener('mousemove', move);
    return () => window.removeEventListener('mousemove', move);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[9999]">
      <AnimatePresence>
        {history.map((point, i) => (
          <motion.div
            key={point.id}
            initial={{ opacity: 1, scale: 1 }}
            animate={{ opacity: 0, scale: 0 }}
            exit={{ opacity: 0 }}
            className="absolute text-cyan-400 blur-[1px]"
            style={{ left: point.x, top: point.y, opacity: (15 - i) / 15, filter: `hue-rotate(${i * 5}deg)` }}
          >
            <Sparkles size={12 - i / 1.5} fill="currentColor" />
          </motion.div>
        ))}
      </AnimatePresence>
  </div>
  );
};

// --- 3. MAIN PAGE CONTENT ---
const LandingPage = () => {
  const [time, setTime] = useState(new Date().toLocaleTimeString());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(timer);
  }, []);

  const container = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.2, delayChildren: 0.3 } }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" } }
  };

  return (
    <div className="relative min-h-screen text-slate-100 selection:bg-cyan-500/30 overflow-x-hidden font-sans bg-[#020204]">
      <Deep3DBackground />
      <StarTrailCursor />

      {/* Hero Section */}
      <section className="relative z-10 pt-40 pb-20 px-10 max-w-7xl mx-auto">
        <motion.div 
          variants={container} initial="hidden" animate="visible"
          className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center"
        >
          <div>
             <motion.h2 variants={item} className="text-7xl md:text-[110px] font-black tracking-tighter leading-[0.85] mb-10 logo-font">
               MEDHA<br/>
               <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-400 italic">
                  VERSE.
               </span>
             </motion.h2>

             <motion.p variants={item} className="text-slate-400 text-lg font-light leading-relaxed max-w-xl mb-12 border-l-2 border-red-600 pl-6 nav-font uppercase tracking-tight">
               The ultimate AI-augmented coding universe. Build, debug, and deploy with a synaptic neural engine designed to evolve with your logic.
             </motion.p>

             <motion.div variants={item} className="flex gap-4">
                <NavLink to="/login">
                    <button className="group relative px-10 py-5 bg-white text-black font-black uppercase tracking-[0.2em] text-[10px] overflow-hidden transition-all rounded-2xl">
                        <span className="relative z-10">Start Coding</span>
                        <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-cyan-500 translate-y-full group-hover:translate-y-0 transition-transform" />
                    </button>
                </NavLink>
                <NavLink to="/discuss">
                    <button className="px-10 py-5 border border-white/10 text-white font-black uppercase tracking-[0.2em] text-[10px] rounded-2xl hover:bg-white/5 transition-all">
                        Documentation
                    </button>
                </NavLink>
             </motion.div>
          </div>

          <motion.div variants={container} className="hidden lg:grid grid-cols-2 gap-4 relative">
              <div className="absolute inset-0 bg-cyan-500/5 blur-3xl rounded-full" />
              <MiniHUDStat variants={item} label="ACTIVE CODERS" value="42,801" color="text-cyan-400" sub="MV_CORE_v2" />
              <MiniHUDStat variants={item} label="AI ACCURACY" value="99.98%" color="text-red-500" sub="SYNAPSE_v4" />
              <MiniHUDStat variants={item} label="SYSTEM TIME" value={time} color="text-indigo-400" sub="LOCAL_RELAY" />
              <MiniHUDStat variants={item} label="LINES GENERATED" value="8.4M+" color="text-cyan-400" sub="DATA_MESH" />
          </motion.div>
        </motion.div>
      </section>

      {/* Feature Section */}
      <motion.section 
        variants={container}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        className="relative z-10 py-40 px-10 max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8"
      >
        <ModernCard variants={item} icon={<Bot className="text-cyan-500" />} title="Medha AI Helper" tag="INTELLIGENCE" desc="Context-aware neural suggestions that understand your codebase better than you do." />
        <ModernCard variants={item} icon={<Terminal className="text-red-500" />} title="Cloud Runtime" tag="EXECUTION" desc="High-performance sandbox environments capable of compiling complex logic in milliseconds." />
        <ModernCard variants={item} icon={<Globe className="text-indigo-400" />} tag="COLLABORATION" title="Global Mesh" desc="Synchronous pair-programming across distributed nodes with zero-latency synchronization." />
      </motion.section>

      {/* --- DETAILED MISSION CONTROL FOOTER --- */}
      <footer className="relative z-10 bg-[#020204] border-t border-white/5 pt-15 px-6 lg:px-12 overflow-hidden">
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full h-96 bg-indigo-500/5 blur-[120px] pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-16 mb-20">
            
            {/* COLUMN 1: BRAND */}
            <div className="space-y-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center">
                  <BrainCircuit className="text-cyan-400" size={24} />
                </div>
                <div>
                  <h2 className="font-black text-white uppercase tracking-tighter text-2xl leading-none">Medhaverse</h2>
                  <p className="text-[8px] font-black text-white/20 uppercase tracking-[0.4em] mt-1">Coding Platform</p>
                </div>
              </div>
              <p className="text-[9px] font-black text-cyan-500/40 uppercase tracking-[0.2em] italic mt-4 border-l border-cyan-500/20 pl-4">
                "Where the precision of silicon meets the ambition of the architect."
              </p>
            </div>

            {/* COLUMN 2: ARENAS */}
            <div className="space-y-8">
              <h4 className="text-[10px] font-black text-white uppercase tracking-[0.4em] border-l-2 border-cyan-500 pl-4">Sector: Arenas</h4>
              <ul className="space-y-4">
                <FooterLink label="Practice Terminal" to="/practice" />
                <FooterLink label="Live Contests" to="/contest" />
                <FooterLink label="Hackathon Missions" to="/hackathon" />
                <FooterLink label="Global Standings" to="/leaderboard" />
              </ul>
            </div>

            {/* COLUMN 3: RESOURCES */}
            <div className="space-y-8">
              <h4 className="text-[10px] font-black text-white uppercase tracking-[0.4em] border-l-2 border-indigo-500 pl-4">Sector: Resources</h4>
              <ul className="space-y-4">
                <FooterLink label="Documentation" to="/discuss" />
                <FooterLink label="Neural Inbox" to="/notifications" />
                <FooterLink label="API Status" to="/status" />
                <FooterLink label="Editorial" to="/editorial" />
              </ul>
            </div>

            {/* COLUMN 4: PROTOCOLS */}
            <div className="space-y-8">
              <h4 className="text-[10px] font-black text-white uppercase tracking-[0.4em] border-l-2 border-rose-500 pl-4">Sector: Protocols</h4>
              <ul className="space-y-4">
                <FooterLink label="Terms of Service" to="/terms" />
                <FooterLink label="Privacy Policy" to="/privacy" />
                <FooterLink label="Security Shield" to="/security" />
                <FooterLink label="Report Anomaly" to="/report" />
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

// --- SUB-COMPONENTS ---
const MiniHUDStat = ({ label, value, color, sub, variants }) => (
    <motion.div variants={variants} className="p-6 border border-white/10 bg-black/40 backdrop-blur-md relative overflow-hidden group">
        <div className={`absolute top-0 left-0 w-1 h-full ${color.replace('text', 'bg')}`} />
        <div className="text-[10px] font-mono text-slate-500 tracking-widest mb-2 uppercase">{label}</div>
        <div className={`text-3xl font-black tracking-tighter ${color}`}>{value}</div>
        <div className="absolute bottom-2 right-2 opacity-10 font-mono text-[8px]">{sub}</div>
    </motion.div>
);

const ModernCard = ({ icon, title, tag, desc, variants }) => (
  <motion.div variants={variants} whileHover={{ y: -15, scale: 1.02 }} className="relative p-10 border border-white/10 bg-black/40 backdrop-blur-[20px] rounded-[35px] group overflow-hidden">
    <div className="absolute top-0 right-0 w-12 h-12 border-t-2 border-r-2 border-red-500/20" />
    <div className="absolute bottom-0 left-0 w-12 h-12 border-b-2 border-l-2 border-cyan-500/20" />
    <div className="mb-8 p-4 bg-white/5 w-fit rounded-lg group-hover:bg-cyan-500/10 transition-colors">
       {React.cloneElement(icon, { size: 32 })}
    </div>
    <span className="text-[10px] font-mono text-red-500 tracking-[0.4em] mb-4 block uppercase">{tag}</span>
    <h3 className="text-3xl font-black tracking-tighter text-white mb-6 uppercase italic leading-none logo-font">{title}</h3>
    <p className="text-slate-400 text-sm leading-relaxed mb-8 border-l-2 border-white/10 pl-4 nav-font">{desc}</p>
    <button className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-cyan-400 group-hover:text-red-500 transition-all">
       Initialize Session <Zap size={14} />
    </button>
  </motion.div>
);

const FooterLink = ({ label, to }) => (
  <li>
    <NavLink to={to} className="text-[10px] font-black text-white/40 uppercase tracking-widest hover:text-cyan-400 transition-colors flex items-center gap-2 group">
      <ChevronRight size={10} className="opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
      {label}
    </NavLink>
  </li>
);

const FooterSocialLink = ({ icon }) => (
  <button className="group w-10 h-10 bg-white/[0.02] border border-white/5 rounded-xl flex items-center justify-center transition-all hover:bg-white/[0.05] hover:border-white/20">
    {icon}
  </button>
);

export default LandingPage;