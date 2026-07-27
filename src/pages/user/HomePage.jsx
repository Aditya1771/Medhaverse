import React, { useEffect, useState, useMemo } from 'react';
import { NavLink } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Rocket, Trophy, Terminal, Cpu, Zap, 
  ChevronRight, ArrowUpRight, Globe, Users, 
  ShieldCheck, Sparkles, Code2, Calendar, Clock,
  Activity, HardDrive, Search,BrainCircuit
} from 'lucide-react';
import axiosClient from "../../utils/axiosClient";

const HomePage = () => {
  const [contests, setContests] = useState([]);
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGlobalData = async () => {
      try {
        setLoading(true);
        const [contestRes, hackRes] = await Promise.all([
          axiosClient.get('/contest/getAllContests'),
          axiosClient.get('/hackathon/all')
        ]);
        setContests(contestRes.data || []);
        setHackathons(hackRes.data || []);
      } catch (error) {
        console.error("DATA_SYNC_ERROR", error);
      } finally {
        setLoading(false);
      }
    };
    fetchGlobalData();
  }, []);

  // Filter for upcoming/live events
  const upcomingEvents = useMemo(() => {
    const now = new Date();
    
    const nextContests = contests
      .filter(c => new Date(c.endTime) > now)
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
      .slice(0, 2);

    const nextHackathons = hackathons
      .filter(h => new Date(h.endTime) > now)
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
      .slice(0, 2);

    return { nextContests, nextHackathons };
  }, [contests, hackathons]);

  return (
    <div className="nav-font min-h-screen bg-[#030306] text-slate-300 selection:bg-cyan-500 selection:text-black overflow-x-hidden">
      
      {/* --- PHANTOM BACKGROUND LAYER --- */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-cyan-500/5 blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-indigo-500/5 blur-[120px]" />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-50 contrast-150 mix-blend-overlay" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto pt-28 px-6 lg:px-12">
        
        {/* --- HERO SECTION --- */}
        <section className="py-20 text-center lg:text-left grid lg:grid-cols-2 items-center gap-12 border-b border-white/5 pb-24">
          <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 mb-6">
              <Sparkles size={14} className="text-cyan-400" />
              <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400">The Next Gen Coding Protocol</span>
            </div>
            <h1 className="text-6xl lg:text-8xl font-black text-white leading-[0.9] tracking-tighter mb-8">
              ELEVATE YOUR <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-600 italic">LOGIC GATE.</span>
            </h1>
            <p className="text-lg text-white/40 max-w-lg mb-10 leading-relaxed font-medium uppercase tracking-tight">
              Medhaverse is a high-performance ecosystem for competitive architects. Master algorithms, deploy hackathon squads, and sync with AI mentorship.
            </p>
            <div className="flex flex-wrap gap-4 justify-center lg:justify-start">
              <NavLink to="/practice" className="px-8 py-4 bg-gradient-to-r from-indigo-600 to-cyan-500 text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-2xl shadow-cyan-500/20 hover:scale-105 transition-all">
                Initialize Arena
              </NavLink>
              <NavLink to="/hackathon" className="px-8 py-4 bg-white/5 border border-white/10 rounded-2xl text-white font-black uppercase tracking-widest text-xs hover:bg-white/10 transition-all">
                Join Missions
              </NavLink>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="hidden lg:block relative">
              <div className="absolute inset-0 bg-cyan-500/10 blur-[100px] rounded-full animate-pulse" />
              <div className="relative bg-[#0a0a0f] border border-white/10 p-8 rounded-[3rem] shadow-2xl backdrop-blur-3xl">
                <div className="flex items-center justify-between mb-8">
                   <div className="flex gap-2">
                     <div className="w-3 h-3 rounded-full bg-rose-500/50" />
                     <div className="w-3 h-3 rounded-full bg-amber-500/50" />
                     <div className="w-3 h-3 rounded-full bg-emerald-500/50" />
                   </div>
                   <span className="text-[10px] font-mono text-white/20 uppercase tracking-widest">medhaverse_core_v2.4</span>
                </div>
                <div className="space-y-4 font-mono text-sm">
                   <p className="text-cyan-400"><span>&gt;</span> sudo apt-get install skill</p>
                   <p className="text-indigo-400"><span>[SUCCESS]</span> Knowledge base expanded.</p>
                   <p className="text-white/40"><span>&gt;</span> initializing_neural_link...</p>
                   <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                      <motion.div initial={{ width: 0 }} animate={{ width: '85%' }} transition={{ duration: 2, repeat: Infinity }} className="h-full bg-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.5)]" />
                   </div>
                   <p className="text-emerald-500"><span>STATUS:</span> READY_TO_CODE</p>
                </div>
              </div>
          </motion.div>
        </section>

        {/* --- DYNAMIC EVENT FEED --- */}
        <section className="py-24">
          <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
            <div>
              <h2 className="text-xs font-black text-cyan-500 uppercase tracking-[0.4em] mb-2">Live Transmissions</h2>
              <h3 className="text-4xl font-bold text-white uppercase italic tracking-tighter">Upcoming Arenas</h3>
            </div>
            <div className="flex gap-4">
              <NavLink to="/contest" className="text-[10px] font-black text-white/20 hover:text-cyan-400 uppercase tracking-widest transition-colors flex items-center gap-2">
                All Contests <ChevronRight size={14} />
              </NavLink>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            <div className="space-y-4">
              <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] px-4">Sector: Competitive</p>
              {loading ? <SkeletonLoader /> : upcomingEvents.nextContests.map(c => (
                <EventCard key={c._id} type="contest" data={c} />
              ))}
              {!loading && upcomingEvents.nextContests.length === 0 && <EmptyState msg="No contests scheduled." />}
            </div>

            <div className="space-y-4">
              <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] px-4">Sector: Development</p>
              {loading ? <SkeletonLoader /> : upcomingEvents.nextHackathons.map(h => (
                <EventCard key={h._id} type="hackathon" data={h} />
              ))}
              {!loading && upcomingEvents.nextHackathons.length === 0 && <EmptyState msg="No hackathons active." />}
            </div>
          </div>
        </section>

        {/* --- QUICK ROUTING HUB --- */}
        <section className="py-24 grid md:grid-cols-3 gap-6">
           <RouteCard to="/practice" icon={<Terminal />} title="The Lab" desc="Solve algorithm challenges in our high-performance IDE." color="text-cyan-400" />
           <RouteCard to="/leaderboard" icon={<Globe />} title="Global Grid" desc="Compare metrics across the global neural network." color="text-indigo-400" />
           <RouteCard to="/notifications" icon={<Zap />} title="Pulse" desc="View system updates and streak alerts." color="text-amber-500" />
        </section>
      </div>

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

// --- SUB COMPONENTS ---

const EventCard = ({ type, data }) => {
  const isContest = type === 'contest';
  const start = new Date(data.startTime);
  const now = new Date();
  const isLive = now >= start && now <= new Date(data.endTime);

  return (
    <NavLink to={isContest ? `/contest/${data._id}` : `/hackathon/${data._id}`}>
      <motion.div whileHover={{ x: 10 }} className="group bg-white/[0.02] border border-white/10 p-6 rounded-3xl flex items-center justify-between hover:border-cyan-500/30 transition-all">
        <div className="flex items-center gap-6">
          <div className="p-4 rounded-2xl bg-black border border-white/5 group-hover:text-cyan-400 transition-colors">
            {isContest ? <Trophy size={20} /> : <Rocket size={20} />}
          </div>
          <div>
            <div className="flex items-center gap-3 mb-1">
               <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded border ${isLive ? 'bg-rose-500/10 border-rose-500/20 text-rose-500 animate-pulse' : 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400'}`}>
                 {isLive ? 'LIVE' : 'UPCOMING'}
               </span>
               <span className="text-[10px] font-mono text-white/20 flex items-center gap-1">
                 <Clock size={10} /> {start.toLocaleDateString()}
               </span>
            </div>
            <h4 className="text-lg font-bold text-white group-hover:text-white uppercase tracking-tight">{data.title}</h4>
          </div>
        </div>
        <ArrowUpRight size={20} className="text-white/10 group-hover:text-cyan-400 transition-colors" />
      </motion.div>
    </NavLink>
  );
};

const RouteCard = ({ to, icon, title, desc, color }) => (
  <NavLink to={to} className="group bg-white/[0.02] border border-white/10 p-10 rounded-[2.5rem] hover:bg-white/[0.04] hover:border-white/20 transition-all text-center md:text-left">
    <div className={`mb-6 ${color} transform group-hover:scale-110 group-hover:rotate-6 transition-transform w-fit mx-auto md:mx-0`}>
      {React.cloneElement(icon, { size: 32 })}
    </div>
    <h3 className="text-xl font-black text-white uppercase italic tracking-tighter mb-4">{title}</h3>
    <p className="text-xs text-white/30 leading-relaxed uppercase tracking-widest font-bold">{desc}</p>
  </NavLink>
);

const FooterLink = ({ label, to }) => (
  <li>
    <NavLink to={to} className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] hover:text-cyan-400 transition-colors flex items-center gap-2 group">
      <ChevronRight size={10} className="opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
      {label}
    </NavLink>
  </li>
);


const SkeletonLoader = () => (
  <div className="h-24 w-full bg-white/5 rounded-3xl animate-pulse" />
);

const EmptyState = ({ msg }) => (
  <div className="p-10 border border-dashed border-white/5 rounded-3xl text-center">
    <p className="text-[10px] font-bold text-white/10 uppercase tracking-[0.4em]">{msg}</p>
  </div>
);

export default HomePage;