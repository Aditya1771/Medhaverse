import { useEffect, useState, useMemo, useRef } from 'react';
import { NavLink } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, Rocket, Trophy, Users, Calendar, 
  ArrowUpRight, RotateCcw, Filter, Target, 
  Loader2, Zap, Terminal, Tag, Clock, AlertCircle
} from 'lucide-react';
import axiosClient from "../../utils/axiosClient";

// --- ANIMATION VARIANTS ---
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, y: 0,
    transition: { type: 'spring', stiffness: 100, damping: 15 }
  }
};

function HackathonPage() {
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilters, setActiveFilters] = useState({ status: 'all' });
  const [tempFilters, setTempFilters] = useState({ status: 'all' });
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const filterRef = useRef(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await axiosClient.get('/hackathon/all');
        setHackathons(res.data);
      } catch (error) {
        console.error('SYSTEM_DATA_ERROR:', error);
      } finally {
        setTimeout(() => setLoading(false), 400);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    function handleClickOutside(event) {
      if (filterRef.current && !filterRef.current.contains(event.target)) setIsFilterOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const stats = useMemo(() => {
    const now = new Date();
    const categories = {
      registration: { count: 0, color: 'text-cyan-500', bg: 'bg-cyan-500', label: 'Registration' },
      live: { count: 0, color: 'text-emerald-500', bg: 'bg-emerald-500', label: 'Live' },
      ended: { count: 0, color: 'text-white/20', bg: 'bg-white/20', label: 'Ended' }
    };
    hackathons.forEach(h => {
      const status = getHackathonStatus(h);
      if (categories[status.id]) categories[status.id].count++;
    });
    return categories;
  }, [hackathons]);

  const filteredData = useMemo(() => {
    return hackathons.filter(h => {
      const matchesSearch = h.title.toLowerCase().includes(searchTerm.toLowerCase());
      const status = getHackathonStatus(h);
      const matchesStatus = activeFilters.status === 'all' || status.id === activeFilters.status;
      return matchesSearch && matchesStatus;
    });
  }, [hackathons, searchTerm, activeFilters]);

  const applyFilters = () => { setActiveFilters(tempFilters); setIsFilterOpen(false); };
  const clearFilters = () => {
    const reset = { status: 'all' };
    setTempFilters(reset);
    setActiveFilters(reset);
    setIsFilterOpen(false);
  };

  return (
    <div className="nav-font min-h-screen bg-[#030306] text-slate-300 pt-36 pb-24 px-6 lg:px-12 selection:bg-cyan-500 selection:text-black transition-colors duration-500">
      {/* Background Glows */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-cyan-500/5 blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-500/5 blur-[120px]" />
      </div>

      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-7xl mx-auto relative z-10">
        
        {/* --- TOP BAR (Natural part of the page) --- */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6 mb-10 relative z-50">
          <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="flex items-center gap-4 w-full lg:w-auto flex-1">
            <div className="relative flex-1 max-w-md group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-cyan-400 transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="SEARCH_MISSION_PROTOCOLS..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white/[0.02] border border-white/10 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:border-cyan-500/50 transition-all text-[11px] font-bold tracking-widest text-white placeholder:text-white/20 uppercase"
              />
            </div>

            <div className="relative" ref={filterRef}>
              <motion.button 
                whileHover={{ scale: 1.05 }}
                onClick={() => setIsFilterOpen(!isFilterOpen)} 
                className={`p-3 rounded-xl border transition-all ${isFilterOpen ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400' : 'bg-white/[0.02] border-white/10 text-white/40'}`}
              >
                <Filter size={18} />
              </motion.button>
              <AnimatePresence>
                {isFilterOpen && (
                  <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute left-0 top-full mt-3 w-80 bg-[#0a0a0f] border border-white/10 rounded-2xl shadow-3xl p-6 z-[100] backdrop-blur-2xl"
                  >
                    <div className="flex justify-between items-center mb-6">
                      <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400">Mission Phase</h4>
                      <button onClick={clearFilters} className="text-white/20 hover:text-red-500"><RotateCcw size={16}/></button>
                    </div>
                    <FilterDropdown label="Phase" value={tempFilters.status} options={['all', 'registration', 'live', 'ended']} onChange={(v) => setTempFilters({...tempFilters, status: v})} />
                    <motion.button 
                         whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                         onClick={applyFilters} 
                         className="w-full mt-4 py-3.5 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white text-[10px] font-black uppercase tracking-widest rounded-xl border border-white/10"
                      >
                        Apply Filter
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="flex items-center gap-4 bg-white/[0.02] border border-white/10 px-6 py-3 rounded-xl backdrop-blur-md">
            <Target className="text-cyan-400" size={16} />
            <div>
              <p className="text-[9px] font-bold text-white/40 uppercase tracking-[0.2em] mb-0.5">Arena Analytics</p>
              <p className="text-sm font-mono font-bold text-white tracking-tighter">{hackathons.length} Active</p>
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative z-10">
          
          {/* --- SIDEBAR (Now scrolls with the page) --- */}
          <motion.div variants={containerVariants} initial="hidden" animate="visible" className="lg:col-span-3 space-y-6">
            <section className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-6 border-l-2 border-cyan-500 pl-4">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">Mission Stats</h3>
              </div>
              <div className="space-y-5">
                {Object.entries(stats).map(([key, data]) => (
                  <div key={key}>
                    <div className="flex justify-between items-end mb-2 text-[10px] font-black uppercase tracking-widest">
                      <span className={data.color}>{data.label}</span>
                      <span className="text-white/30 font-mono">{data.count}</span>
                    </div>
                    <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden border border-white/5">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${(data.count / (hackathons.length || 1)) * 100}%` }} className={`h-full ${data.bg}`} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <p className="text-[9px] font-black text-cyan-500 uppercase mb-2 tracking-[0.2em]">Deployment Protocol</p>
                <p className="text-[11px] text-white/40 leading-relaxed uppercase tracking-tighter italic">
                    Finalize squad registration before the countdown expires. System will reject late deployments automatically.
                </p>
            </section>
          </motion.div>

          {/* --- DATA TABLE AREA (Now scales with content height) --- */}
          <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="lg:col-span-9">
            <div className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
              
              {/* Static Header */}
              <div className="grid grid-cols-12 gap-4 px-8 py-5 bg-black/40 border-b border-white/10 text-[9px] font-black uppercase tracking-[0.2em] text-white/30">
                <div className="col-span-1 text-center">Phase</div>
                <div className="col-span-4">Mission Details</div>
                <div className="col-span-3 text-center">Reg. Deadline</div>
                <div className="col-span-3 text-center">Mission Timeline</div>
                <div className="col-span-1 text-right">Join</div>
              </div>

              {/* Natural List (No internal scroll) */}
              <div className="divide-y divide-white/5 bg-black/10">
                {loading ? (
                  <div className="py-20 flex flex-col items-center justify-center space-y-4">
                    <Loader2 className="animate-spin text-cyan-500" size={32} />
                    <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/20">Syncing Arena Data...</p>
                  </div>
                ) : (
                  <motion.div variants={containerVariants} initial="hidden" animate="visible">
                    <AnimatePresence mode="popLayout">
                      {filteredData.map((hack) => {
                        const status = getHackathonStatus(hack);
                        const deadlineStyle = getDeadlineColor(hack.registrationDeadline);
                        return (
                          <motion.div 
                            layout variants={itemVariants} 
                            whileHover={{ x: 10, backgroundColor: "rgba(255,255,255,0.03)" }}
                            key={hack._id} 
                            className="grid grid-cols-12 gap-4 px-8 py-8 items-center transition-colors group cursor-pointer"
                          >
                            <div className="col-span-1 flex justify-center">
                              <status.icon className={`${status.color} drop-shadow-md`} size={18} />
                            </div>

                            <div className="col-span-4 min-w-0 flex flex-col">
                              <NavLink to={`/hackathon/${hack._id}`} className="text-sm font-bold text-white group-hover:text-cyan-400 transition-colors uppercase tracking-tight truncate">
                                {hack.title}
                              </NavLink>
                              <div className="flex flex-wrap gap-2 mt-2">
                                {hack.tracks?.slice(0, 2).map((t, i) => (
                                    <span key={i} className="text-[8px] font-black uppercase px-2 py-0.5 rounded-md bg-amber-950 text-amber-500 border border-amber-500">
                                        {typeof t === 'object' ? t.title : t}
                                    </span>
                                ))}
                                <span className="text-[10px] font-mono text-white/20 flex items-center gap-1.5 ml-1">
                                    <Users size={12} className="text-cyan-500/50"/> {hack.minTeamSize}-{hack.maxTeamSize} Squad
                                </span>
                              </div>
                            </div>

                            {/* REGISTRATION DEADLINE (Amber/Red/Cyan logic) */}
                            <div className="col-span-3 flex flex-col items-center justify-center">
                                <div className={`px-4 py-1.5 rounded-lg border text-[10px] font-mono font-black transition-all ${deadlineStyle}`}>
                                  {formatDate(hack.registrationDeadline)}
                                </div>
                                <span className="text-[7px] font-black uppercase text-white/20 tracking-widest mt-2 italic text-center">Final Registration</span>
                            </div>

                            {/* FULL DATES FOR MISSION TIMELINE */}
                            <div className="col-span-3 flex items-center justify-center gap-5">
                               <div className="flex flex-col items-center">
                                  <span className="text-[10px] font-mono font-bold text-white/60">{formatDate(hack.startTime)}</span>
                                  <span className="text-[8px] font-black uppercase text-white/20 tracking-widest mt-1">Start</span>
                               </div>
                               <div className="w-px h-8 bg-white/5" />
                               <div className="flex flex-col items-center">
                                  <span className="text-[10px] font-mono font-bold text-white/60">{formatDate(hack.endTime)}</span>
                                  <span className="text-[8px] font-black uppercase text-white/20 tracking-widest mt-1">End</span>
                               </div>
                            </div>

                            <div className="col-span-1 text-right">
                              <NavLink to={`/hackathon/${hack._id}`} className="inline-flex text-white/20 hover:text-cyan-400 transition-all transform group-hover:translate-x-1">
                                <ArrowUpRight size={20} />
                              </NavLink>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                    
                    {filteredData.length === 0 && (
                      <div className="py-24 flex flex-col items-center justify-center opacity-40">
                        <Terminal size={48} className="mb-4 text-white/20" />
                        <p className="text-[10px] font-bold uppercase tracking-[0.4em]">Zero Protocols Found</p>
                      </div>
                    )}
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </motion.main>
    </div>
  );
}

// --- LOGIC HELPERS ---

const getDeadlineColor = (dateString) => {
    const diff = new Date(dateString) - new Date();
    const days = diff / (1000 * 60 * 60 * 24);
    
    if (diff < 0) return 'text-white/20 border-white/5'; // Already Closed
    if (days < 2) return 'text-rose-500 bg-rose-500/10 border-rose-500/20 animate-pulse'; // RED (< 2 days)
    if (days < 5) return 'text-amber-500 bg-amber-500/10 border-amber-500/20'; // AMBER (< 5 days)
    return 'text-cyan-500 bg-cyan-500/10 border-cyan-500/20'; // CYAN (Safe)
};

const getHackathonStatus = (hack) => {
  const now = new Date();
  const regDeadline = new Date(hack.registrationDeadline);
  const start = new Date(hack.startTime);
  const end = new Date(hack.endTime);

  if (now <= regDeadline) return { id: 'registration', icon: Zap, color: 'text-cyan-500' };
  if (now >= start && now <= end) return { id: 'live', icon: Rocket, color: 'text-emerald-500' };
  if (now < start) return { id: 'upcoming', icon: Clock, color: 'text-amber-500' };
  return { id: 'ended', icon: Trophy, color: 'text-white/10' };
};

const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString(undefined, { 
        day: '2-digit', 
        month: 'short', 
        year: 'numeric' 
    });
};

const FilterDropdown = ({ label, value, options, onChange }) => (
  <div className="flex flex-col gap-2 mb-4">
    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest ml-1">{label}</label>
    <select 
        value={value} 
        onChange={(e) => onChange(e.target.value)} 
        className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2.5 text-[11px] font-bold text-white outline-none cursor-pointer appearance-none transition-all focus:border-cyan-500/50"
    >
      {options.map(opt => (
        <option key={opt} value={opt} className="bg-[#0a0a0f] text-white uppercase">
            {opt === 'all' ? `Any ${label}` : opt}
        </option>
      ))}
    </select>
  </div>
);

export default HackathonPage;