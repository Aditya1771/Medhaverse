import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageSquare, Plus, Search, Trophy, Terminal, 
  Binary, BrainCircuit, Star, ChevronRight, 
  Zap, ShieldCheck, Cpu, ArrowUpRight, Filter,
  MessageCircle, BarChart3, Radio
} from 'lucide-react';
import { Link } from 'react-router';

const DiscussPage = () => {
  const { user } = useSelector((state) => state.auth);
  const isAdmin = user?.role === 'admin';
  const [activeFilter, setActiveFilter] = useState('All Feed');

  const filters = ['All Feed', 'Problem Solvers', 'Contest Arena', 'Hackathon Nexus', 'ChanakyaAI'];

  return (
    <div className="nav-font min-h-screen bg-[#020204] text-slate-300 pt-32 pb-20 px-6 lg:px-12 relative overflow-hidden">
      {/* Dynamic Background Effects */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-cyan-500/10 blur-[150px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[150px] rounded-full" />

      <div className="max-w-7xl mx-auto relative z-10">
        
        {/* --- TOP BAR: SEARCH & SYSTEM CONTROLS --- */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div className="space-y-1">
            <h1 className="text-5xl font-black text-white tracking-tighter uppercase italic leading-none">
              Neural <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-600">Nexus</span>
            </h1>
            <p className="text-[10px] font-bold text-white/20 uppercase tracking-[0.4em]">Community Intelligence Exchange</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-cyan-500 transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="Search the nexus..."
                className="bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-6 w-full md:w-80 text-xs focus:outline-none focus:border-cyan-500/50 focus:ring-4 focus:ring-cyan-500/10 transition-all backdrop-blur-xl"
              />
            </div>
            
            <motion.button 
              whileHover={{ scale: 1.05, boxShadow: "0 0 20px rgba(34, 211, 238, 0.3)" }}
              whileTap={{ scale: 0.95 }}
              className="bg-gradient-to-r from-indigo-600 to-cyan-500 text-white px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2"
            >
              <Plus size={16} /> New Thread
            </motion.button>
          </div>
        </div>

        {/* --- MAIN LAYOUT --- */}
        <div className="grid lg:grid-cols-12 gap-10">
          
          {/* LEFT: CHANNEL NAVIGATION */}
          <div className="lg:col-span-3 space-y-8">
            {/* Filter Pill List */}
            <div className="space-y-2">
              <p className="text-[10px] font-black text-white/20 uppercase tracking-widest mb-4 px-2">Data Channels</p>
              {filters.map((f) => (
                <button
                  key={f}
                  onClick={() => setActiveFilter(f)}
                  className={`w-full text-left px-5 py-3 rounded-xl text-[11px] font-bold uppercase tracking-[0.1em] transition-all border ${
                    activeFilter === f 
                    ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30' 
                    : 'text-white/30 border-transparent hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {/* ChanakyaAI Special Card */}
            <div className="relative p-6 rounded-[2rem] border border-cyan-500/20 bg-gradient-to-br from-cyan-500/5 to-transparent overflow-hidden group">
               <div className="absolute top-0 right-0 p-4">
                  <BrainCircuit className="text-cyan-400/20 group-hover:text-cyan-400 transition-colors" size={40} />
               </div>
               <h3 className="text-xs font-black text-cyan-400 uppercase tracking-widest mb-2">Chanakya AI</h3>
               <p className="text-[10px] text-white/40 leading-relaxed uppercase font-bold">
                 Stuck on a problem? Tag <span className="text-white">#ChanakyaHelp</span> for a hint without the spoilers.
               </p>
               <button className="mt-4 text-[9px] font-black text-white uppercase tracking-widest flex items-center gap-2 group-hover:gap-3 transition-all">
                  Consult AI <ArrowUpRight size={12} />
               </button>
            </div>

            {/* Admin Control Panel */}
            {isAdmin && (
               <div className="p-6 rounded-[2rem] border border-red-500/20 bg-red-500/5 backdrop-blur-md">
                  <div className="flex items-center gap-2 mb-4">
                    <ShieldCheck className="text-red-500" size={16} />
                    <span className="text-xs font-black text-white uppercase tracking-widest">Admin Access</span>
                  </div>
                  <div className="space-y-3">
                    <AdminLink to="/admin/problem" label="New Problem" />
                    <AdminLink to="/admin/contest" label="New Contest" />
                    <AdminLink to="/admin/hackathon" label="New Hackathon" />
                  </div>
               </div>
            )}
          </div>

          {/* MIDDLE: FEED */}
          <div className="lg:col-span-6 space-y-6">
             <FeedItem 
                category="Hackathon"
                title="Neural-Hack 2025: Team 'Binary Ghosts' is looking for a Backend specialized Node."
                author="Ghost_Runner"
                stats={{ likes: '1.2k', comments: '45' }}
                glowColor="border-indigo-500/30"
             />
             <FeedItem 
                category="Contest"
                title="Review of the Medha-Weekly #42: That Hard problem was really a brain burner!"
                author="Logic_King"
                stats={{ likes: '840', comments: '128' }}
                glowColor="border-amber-500/30"
             />
             <FeedItem 
                category="AI Helper"
                title="ChanakyaAI just shared a shortcut for Graph Traversal using Bitmasks. Check it!"
                author="System_Admin"
                stats={{ likes: '3.4k', comments: '90' }}
                glowColor="border-cyan-500/30"
                isVerified
             />
          </div>

          {/* RIGHT: NUXUS DIAGNOSTICS */}
          <div className="lg:col-span-3 space-y-8">
             <div className="bg-white/[0.02] border border-white/5 rounded-[2rem] p-8 backdrop-blur-md">
                <h4 className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                  <BarChart3 size={14} className="text-cyan-500" /> Nexus Stats
                </h4>
                <div className="space-y-6">
                   <StatRow label="Active Nodes" val="14.2k" />
                   <StatRow label="Solved Today" val="3.1k" />
                   <StatRow label="Live Hackathons" val="02" />
                </div>
             </div>

             <div className="bg-gradient-to-b from-white/[0.05] to-transparent border border-white/5 rounded-[2rem] p-8">
                <h4 className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                  <Radio size={14} className="text-red-500" /> Trending Now
                </h4>
                <div className="space-y-4">
                   <p className="text-xs font-bold text-white/60 hover:text-cyan-400 transition-colors cursor-pointer">#DynamicProgramming</p>
                   <p className="text-xs font-bold text-white/60 hover:text-cyan-400 transition-colors cursor-pointer">#NeuralHack2025</p>
                   <p className="text-xs font-bold text-white/60 hover:text-cyan-400 transition-colors cursor-pointer">#GoogleInterviewLogs</p>
                </div>
             </div>
          </div>

        </div>
      </div>
    </div>
  );
};

/* --- HELPER COMPONENTS --- */

const FeedItem = ({ category, title, author, stats, glowColor, isVerified }) => (
  <motion.div 
    whileHover={{ y: -5, backgroundColor: "rgba(255,255,255,0.04)" }}
    className={`p-8 rounded-[2.5rem] bg-white/[0.02] border ${glowColor} backdrop-blur-sm cursor-pointer transition-all group`}
  >
    <div className="flex items-center justify-between mb-4">
      <span className="text-[9px] font-black text-cyan-400 uppercase tracking-widest bg-cyan-500/5 px-3 py-1 rounded-full border border-cyan-500/10">
        {category}
      </span>
      <span className="text-[10px] text-white/20 font-mono">ID: {Math.floor(Math.random()*10000)}</span>
    </div>
    
    <h2 className="text-xl font-bold text-white mb-6 group-hover:text-cyan-400 transition-colors leading-tight uppercase tracking-tight">
      {title}
    </h2>

    <div className="flex items-center justify-between pt-6 border-t border-white/5">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10" />
        <div className="flex flex-col">
          <span className="text-[11px] font-black text-white/60 uppercase flex items-center gap-1">
            {author} {isVerified && <ShieldCheck size={10} className="text-cyan-400" />}
          </span>
          <span className="text-[8px] text-white/20 uppercase tracking-widest font-bold">Contributor</span>
        </div>
      </div>
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-1.5 text-white/20 text-xs font-mono"><Zap size={14} /> {stats.likes}</div>
        <div className="flex items-center gap-1.5 text-white/20 text-xs font-mono"><MessageCircle size={14} /> {stats.comments}</div>
      </div>
    </div>
  </motion.div>
);

const AdminLink = ({ to, label }) => (
  <Link to={to} className="flex items-center justify-between group p-3 hover:bg-red-500/10 rounded-xl transition-all">
    <span className="text-[10px] font-black text-white/40 group-hover:text-red-400 uppercase tracking-widest">{label}</span>
    <Plus size={14} className="text-white/20 group-hover:text-red-400" />
  </Link>
);

const StatRow = ({ label, val }) => (
  <div className="flex justify-between items-center">
    <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">{label}</span>
    <span className="text-sm font-black text-cyan-400 font-mono">{val}</span>
  </div>
);

export default DiscussPage;