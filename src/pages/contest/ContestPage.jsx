import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Trophy, Users, Search, Calendar, Zap, Loader2,
  Lock, ArrowUpRight
} from 'lucide-react';
import axiosClient from "../../utils/axiosClient";

// --- ANIMATION VARIANTS ---
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { type: 'spring', stiffness: 100, damping: 15 }
  }
};

const ContestPage = () => {
  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const fetchContests = async () => {
      try {
        setLoading(true);
        const res = await axiosClient.get('/contest/getAllContests');
        setContests(res.data);
      } catch (err) {
        console.error("DATA_SYNC_ERROR:", err);
      } finally {
        setTimeout(() => setLoading(false), 500);
      }
    };
    fetchContests();
  }, []);

  const getStatus = (start, end) => {
    const now = new Date();
    const startTime = new Date(start);
    const endTime = new Date(end);

    if (now < startTime) return { label: 'Upcoming', color: 'text-blue-400 bg-blue-500/5 border-blue-500/20', type: 'upcoming' };
    if (now > endTime) return { label: 'Ended', color: 'text-white/20 bg-white/5 border-white/10', type: 'ended' };
    return { label: 'Live', color: 'text-rose-500 bg-rose-500/5 border-rose-500/20 animate-pulse', type: 'live' };
  };

  const filteredContests = useMemo(() => {
    return contests.filter(c => {
      const status = getStatus(c.startTime, c.endTime);
      const matchesSearch = c.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesFilter = filter === 'all' || status.type === filter;
      return matchesSearch && matchesFilter;
    });
  }, [contests, searchTerm, filter]);

  const stats = useMemo(() => {
    const live = contests.filter(c => getStatus(c.startTime, c.endTime).type === 'live').length;
    const upcoming = contests.filter(c => getStatus(c.startTime, c.endTime).type === 'upcoming').length;
    return { live, upcoming };
  }, [contests]);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="nav-font min-h-screen bg-[#030306] text-slate-300 pt-36 pb-24 px-6 lg:px-12 relative selection:bg-cyan-500 selection:text-black">
      {/* Background Glows */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-cyan-500/5 blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-500/5 blur-[120px]" />
      </div>

      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-7xl mx-auto relative z-10">
        
        {/* --- HEADER SECTION --- */}
        <header className="flex flex-col lg:flex-row justify-between items-end gap-6 mb-12">
            <motion.div initial={{ x: -50 }} animate={{ x: 0 }}>
                <h1 className="text-4xl font-semibold text-white tracking-tight uppercase">
                    Coding <span className="text-cyan-500">Arenas</span>
                </h1>
                <p className="text-[15px] text-white/40 mt-1 border-l-2 border-rose-500 pl-4">
                    Competitive Programming Protocol
                </p>
            </motion.div>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex gap-12 items-center bg-white/[0.02] border border-white/10 px-8 py-4 rounded-2xl backdrop-blur-md">
                <HeroMetric label="Live Now" val={stats.live} symbol="⚡" color="text-rose-500" />
                <HeroMetric label="Upcoming" val={stats.upcoming} symbol="📅" color="text-blue-400" />
            </motion.div>
        </header>

        {/* --- SEARCH & FILTERS --- */}
        <div className="flex flex-col lg:flex-row gap-4 mb-12">
          <div className="relative flex-1 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-cyan-400 transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="SEARCH PROTOCOLS..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white/[0.02] border border-white/10 rounded-xl py-4 pl-12 pr-4 focus:outline-none focus:border-cyan-500/50 transition-all text-[11px] font-bold tracking-widest text-white placeholder:text-white/20"
            />
          </div>

          <div className="flex gap-2 bg-white/[0.02] p-1.5 rounded-xl border border-white/10 backdrop-blur-md">
            {['all', 'live', 'upcoming', 'ended'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all
                  ${filter === f ? 'bg-cyan-500 text-black' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* --- CONTEST LIST --- */}
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid gap-4"
        >
          <AnimatePresence mode="popLayout">
            {filteredContests.length > 0 ? (
              filteredContests.map((contest, index) => (
                <ContestCard key={contest._id} contest={contest} index={index} statusFunc={getStatus} />
              ))
            ) : (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }}
                className="py-24 flex flex-col items-center justify-center border border-white/5 rounded-3xl bg-white/[0.02]"
              >
                <Zap size={48} className="text-white/10 mb-4" />
                <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/20">No active arenas found in this sector</p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.main>
    </div>
  );
};

/* --- SUB-COMPONENTS --- */

const HeroMetric = ({ label, val, symbol, color = "text-cyan-500" }) => (
    <div className="flex items-center gap-4">
        <div className="text-right">
            <p className="text-[9px] font-bold text-white/30 uppercase tracking-[0.2em] mb-1">{label}</p>
            <div className="flex items-baseline justify-end gap-1">
                <span className={`text-3xl font-medium text-white tracking-tighter italic`}>{val}</span>
                <span className={`${color} font-black text-xs`}>{symbol}</span>
            </div>
        </div>
    </div>
);

const ContestCard = ({ contest, index, statusFunc }) => {
  const status = statusFunc(contest.startTime, contest.endTime);
  const startDate = new Date(contest.startTime).toLocaleDateString('en-US', { 
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
  });

  return (
    <motion.div
      variants={itemVariants}
      whileHover={{ x: 10, backgroundColor: "rgba(255,255,255,0.03)" }}
      className="group relative bg-white/[0.02] border border-white/10 rounded-2xl p-6 lg:p-8 flex flex-col lg:flex-row items-center justify-between gap-8 transition-colors overflow-hidden cursor-pointer"
    >
      <div className="flex items-center gap-8 flex-1 w-full">
        <div className="relative shrink-0 hidden sm:block">
          <div className="p-5 bg-black/40 rounded-2xl border border-white/5 group-hover:text-cyan-400 group-hover:border-cyan-500/30 transition-all relative z-10">
            <Trophy size={32} strokeWidth={1.5} />
          </div>
          <div className="absolute -inset-2 bg-cyan-500/10 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <span className={`text-[9px] font-black uppercase px-3 py-1 rounded-lg border ${status.color}`}>
              {status.label}
            </span>
            {contest.isPrivate && (
              <span className="flex items-center gap-1 text-[9px] font-bold text-amber-500/60 uppercase">
                <Lock size={10} /> Private
              </span>
            )}
            <span className="text-[10px] font-mono font-bold text-white/20 uppercase tracking-tighter flex items-center gap-1">
              <Calendar size={12} className="text-cyan-500/40" /> {startDate}
            </span>
          </div>
          
          <h3 className="text-2xl font-bold text-white uppercase tracking-tight group-hover:text-cyan-400 transition-colors truncate">
            {contest.title}
          </h3>
          <p className="text-white/30 text-[13px] mt-1.5 line-clamp-1 font-medium">
            {contest.description || "No transmission description available for this sector."}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between lg:justify-end gap-10 w-full lg:w-auto border-t lg:border-t-0 lg:border-l border-white/5 pt-6 lg:pt-0 lg:pl-10">
        <div className="flex gap-8">
            <div className="flex flex-col items-center lg:items-start">
                <p className="text-[9px] font-bold text-white/20 uppercase tracking-widest mb-1">Participants</p>
                <p className="text-lg font-mono font-bold text-white">{contest.participants?.length || 0}</p>
            </div>

            <div className="flex flex-col items-center lg:items-start">
                <p className="text-[9px] font-bold text-white/20 uppercase tracking-widest mb-1">Challenges</p>
                <p className="text-lg font-mono font-bold text-white">{contest.problems?.length || 0}</p>
            </div>
        </div>

        <Link 
          to={`/contest/${contest._id}`} 
          className="p-4 bg-white/5 rounded-xl border border-white/10 hover:bg-cyan-500 hover:text-black hover:border-cyan-400 transition-all group/btn shadow-xl"
        >
          <ArrowUpRight size={22} className="group-hover/btn:rotate-45 transition-transform" />
        </Link>
      </div>
    </motion.div>
  );
};

const LoadingSpinner = () => (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#030306] gap-4">
        <motion.div 
            animate={{ rotate: 360 }} 
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }} 
            className="w-10 h-10 border-2 border-white/5 border-t-cyan-500 rounded-full" 
        />
        <p className="text-cyan-500/50 font-bold text-[10px] uppercase tracking-[0.4em]">Syncing Arena Data...</p>
    </div>
);

export default ContestPage;