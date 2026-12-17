import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Trophy, Users, Search, Calendar, Zap, Loader2,
  Lock, ArrowUpRight, Clock, ShieldCheck, Sparkles,
  Flame, Award, RefreshCw, Filter, Code2, ChevronRight
} from 'lucide-react';
import axiosClient from "../../utils/axiosClient";

// --- ANIMATION VARIANTS ---
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 25 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { type: 'spring', stiffness: 120, damping: 18 }
  }
};

// --- HELPER: FORMAT DURATION ---
const formatDuration = (start, end) => {
  const diffMs = new Date(end) - new Date(start);
  if (diffMs <= 0) return '0m';
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
};

// --- LIVE COUNTDOWN TICKER FOR CARDS ---
const CardLiveTicker = ({ startTime, endTime, serverDrift = 0 }) => {
  const [timeLeft, setTimeLeft] = useState({ label: '', timeString: '', isLive: false, isEnded: false });

  useEffect(() => {
    const updateTime = () => {
      const now = Date.now() + serverDrift;
      const start = new Date(startTime).getTime();
      const end = new Date(endTime).getTime();

      if (now < start) {
        // Upcoming
        const diff = start - now;
        const d = Math.floor(diff / (1000 * 60 * 60 * 24));
        const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);

        let str = '';
        if (d > 0) str += `${d}d `;
        str += `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;

        setTimeLeft({ label: 'Starts In', timeString: str, isLive: false, isEnded: false });
      } else if (now >= start && now < end) {
        // Live
        const diff = end - now;
        const h = Math.floor(diff / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);

        const str = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        setTimeLeft({ label: 'Ends In', timeString: str, isLive: true, isEnded: false });
      } else {
        // Ended
        setTimeLeft({ label: 'Concluded', timeString: '00:00:00', isLive: false, isEnded: true });
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [startTime, endTime, serverDrift]);

  if (timeLeft.isEnded) {
    return (
      <div className="flex items-center gap-1.5 text-[11px] font-mono text-white/30">
        <Clock size={12} className="text-white/20" />
        <span>Concluded</span>
      </div>
    );
  }

  if (timeLeft.isLive) {
    return (
      <div className="flex items-center gap-2 px-3 py-1 bg-rose-500/10 border border-rose-500/30 rounded-lg shadow-[0_0_15px_rgba(244,63,94,0.15)]">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
        </span>
        <span className="text-[10px] font-black uppercase tracking-wider text-rose-400">Live</span>
        <span className="text-xs font-mono font-bold text-white tracking-wider">{timeLeft.timeString}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-3 py-1 bg-cyan-500/10 border border-cyan-500/20 rounded-lg">
      <Clock size={12} className="text-cyan-400" />
      <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400/80">{timeLeft.label}</span>
      <span className="text-xs font-mono font-bold text-cyan-200 tracking-wider">{timeLeft.timeString}</span>
    </div>
  );
};

// --- MAIN CONTEST PAGE COMPONENT ---
const ContestPage = () => {
  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('time');
  const [serverDrift, setServerDrift] = useState(0);

  const fetchContests = async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);

      const res = await axiosClient.get('/contest/getAllContests');
      
      // Calculate server clock drift if provided
      const serverTimeHeader = res.headers?.['x-server-time'] || res.data?.serverTime;
      if (serverTimeHeader) {
        const drift = new Date(serverTimeHeader).getTime() - Date.now();
        setServerDrift(drift);
      }

      // Robust data normalization
      const list = Array.isArray(res.data) 
        ? res.data 
        : (res.data?.contests || []);

      setContests(list);
    } catch (err) {
      console.error("DATA_SYNC_ERROR:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchContests();
  }, []);

  // Compute status consistently using server drift
  const getStatus = (start, end) => {
    const now = Date.now() + serverDrift;
    const startTime = new Date(start).getTime();
    const endTime = new Date(end).getTime();

    if (now < startTime) {
      return { 
        label: 'Upcoming', 
        type: 'upcoming', 
        badgeStyle: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30 shadow-[0_0_12px_rgba(6,182,212,0.15)]' 
      };
    }
    if (now > endTime) {
      return { 
        label: 'Concluded', 
        type: 'ended', 
        badgeStyle: 'text-white/40 bg-white/5 border-white/10' 
      };
    }
    return { 
      label: 'Live Now', 
      type: 'live', 
      badgeStyle: 'text-rose-400 bg-rose-500/10 border-rose-500/40 shadow-[0_0_20px_rgba(244,63,94,0.25)] animate-pulse' 
    };
  };

  // High-level statistics
  const stats = useMemo(() => {
    let live = 0;
    let upcoming = 0;
    let ended = 0;
    let totalParticipants = 0;
    let totalPoints = 0;

    contests.forEach(c => {
      const st = getStatus(c.startTime, c.endTime).type;
      if (st === 'live') live++;
      else if (st === 'upcoming') upcoming++;
      else if (st === 'ended') ended++;

      totalParticipants += c.participantCount || c.participants?.length || 0;
      if (Array.isArray(c.problems)) {
        totalPoints += c.problems.reduce((acc, p) => acc + (p.points || 100), 0);
      }
    });

    return { live, upcoming, ended, total: contests.length, totalParticipants, totalPoints };
  }, [contests, serverDrift]);

  // Filtered and sorted contests
  const filteredContests = useMemo(() => {
    return contests
      .filter(c => {
        const status = getStatus(c.startTime, c.endTime);
        const matchesSearch = 
          c.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (c.description && c.description.toLowerCase().includes(searchTerm.toLowerCase()));
        const matchesFilter = filter === 'all' || status.type === filter;
        return matchesSearch && matchesFilter;
      })
      .sort((a, b) => {
        if (sortBy === 'time') {
          return new Date(b.startTime) - new Date(a.startTime);
        }
        if (sortBy === 'participants') {
          const countA = a.participantCount || a.participants?.length || 0;
          const countB = b.participantCount || b.participants?.length || 0;
          return countB - countA;
        }
        if (sortBy === 'problems') {
          return (b.problems?.length || 0) - (a.problems?.length || 0);
        }
        return 0;
      });
  }, [contests, searchTerm, filter, sortBy, serverDrift]);

  if (loading) return <LoadingScreen />;

  return (
    <div className="nav-font min-h-screen bg-[#030306] text-slate-300 pt-32 pb-24 px-4 sm:px-6 lg:px-12 relative selection:bg-cyan-500 selection:text-black">
      {/* Background Cosmic Glows */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-10 right-10 w-[600px] h-[600px] bg-cyan-500/5 blur-[140px] rounded-full" />
        <div className="absolute bottom-10 left-10 w-[700px] h-[700px] bg-indigo-600/5 blur-[160px] rounded-full" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-purple-500/[0.02] blur-[180px] rounded-full" />
      </div>

      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-7xl mx-auto relative z-10">
        
        {/* --- HERO BANNER & STATS --- */}
        <header className="mb-12">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-8 pb-8 border-b border-white/[0.06]">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[10px] font-black uppercase tracking-[0.25em] mb-4">
                <Sparkles size={12} className="animate-spin" style={{ animationDuration: '6s' }} />
                MedhaVerse Competitive Protocol
              </div>
              <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight uppercase flex items-center gap-3">
                Coding <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-indigo-400 bg-clip-text text-transparent">Arenas</span>
              </h1>
              <p className="text-sm sm:text-base text-white/50 mt-2 max-w-xl font-normal leading-relaxed">
                Battle in timed algorithmic arenas, conquer dynamic challenges, climb global standings, and unlock prestige ratings.
              </p>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto">
              <StatPill label="Live Now" val={stats.live} color="text-rose-400" icon={<Flame size={14} className="text-rose-400 animate-pulse" />} />
              <StatPill label="Upcoming" val={stats.upcoming} color="text-cyan-400" icon={<Calendar size={14} className="text-cyan-400" />} />
              <StatPill label="Total Contests" val={stats.total} color="text-indigo-400" icon={<Trophy size={14} className="text-indigo-400" />} />
              <StatPill label="Competitors" val={stats.totalParticipants} color="text-amber-400" icon={<Users size={14} className="text-amber-400" />} />
            </div>
          </div>
        </header>

        {/* --- SEARCH, TABS & FILTERS --- */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-8">
          
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-2 bg-[#09090d] p-1.5 rounded-2xl border border-white/10 backdrop-blur-md">
            {[
              { id: 'all', label: 'All Arenas', count: stats.total },
              { id: 'live', label: 'Live Now', count: stats.live, pulse: stats.live > 0 },
              { id: 'upcoming', label: 'Upcoming', count: stats.upcoming },
              { id: 'ended', label: 'Concluded', count: stats.ended }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-gradient-to-r from-cyan-500 to-teal-400 text-black shadow-lg shadow-cyan-500/20 font-black'
                    : 'text-white/40 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                {tab.pulse && <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />}
                <span>{tab.label}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                  filter === tab.id ? 'bg-black/20 text-black' : 'bg-white/5 text-white/40'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Search & Sort Controls */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 md:w-64 group">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30 group-focus-within:text-cyan-400 transition-colors" size={15} />
              <input 
                type="text" 
                placeholder="Search arenas..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#09090d] border border-white/10 rounded-xl py-2.5 pl-10 pr-3 focus:outline-none focus:border-cyan-500/50 transition-all text-xs font-medium text-white placeholder:text-white/20"
              />
            </div>

            <button
              onClick={() => fetchContests(true)}
              disabled={refreshing}
              title="Refresh arenas"
              className="p-2.5 bg-[#09090d] hover:bg-white/10 text-white/40 hover:text-white border border-white/10 rounded-xl transition-all cursor-pointer"
            >
              <RefreshCw size={15} className={refreshing ? 'animate-spin text-cyan-400' : ''} />
            </button>
          </div>
        </div>

        {/* --- CONTEST CARDS LIST --- */}
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid gap-5"
        >
          <AnimatePresence mode="popLayout">
            {filteredContests.length > 0 ? (
              filteredContests.map((contest) => (
                <ContestCard 
                  key={contest._id} 
                  contest={contest} 
                  statusFunc={getStatus}
                  serverDrift={serverDrift}
                />
              ))
            ) : (
              <motion.div 
                initial={{ opacity: 0, y: 15 }} 
                animate={{ opacity: 1, y: 0 }}
                className="py-28 flex flex-col items-center justify-center border border-dashed border-white/10 rounded-3xl bg-white/[0.01] text-center px-4"
              >
                <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mb-4 text-cyan-400 shadow-[0_0_30px_rgba(6,182,212,0.1)]">
                  <Zap size={28} />
                </div>
                <h3 className="text-lg font-bold text-white uppercase tracking-wider mb-1">No Arenas Found</h3>
                <p className="text-xs text-white/40 max-w-sm font-normal">
                  {searchTerm 
                    ? `No arenas matching "${searchTerm}". Try refining your search query.`
                    : 'There are currently no active arenas matching the selected filter.'}
                </p>
                {(searchTerm || filter !== 'all') && (
                  <button 
                    onClick={() => { setSearchTerm(''); setFilter('all'); }}
                    className="mt-5 px-4 py-2 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10 rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                  >
                    Reset Filters
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.main>
    </div>
  );
};

/* --- SUB-COMPONENTS --- */

const StatPill = ({ label, val, color = "text-cyan-400", icon }) => (
  <div className="flex items-center gap-3 bg-[#0a0a0f] border border-white/[0.08] px-4 py-3 rounded-2xl backdrop-blur-md">
    <div className="p-2 rounded-xl bg-white/[0.03] border border-white/5">
      {icon}
    </div>
    <div>
      <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest">{label}</p>
      <p className={`text-xl font-mono font-black ${color} tracking-tight`}>{val}</p>
    </div>
  </div>
);

const ContestCard = ({ contest, statusFunc, serverDrift }) => {
  const status = statusFunc(contest.startTime, contest.endTime);
  const startDate = new Date(contest.startTime);
  const formattedDate = startDate.toLocaleDateString('en-US', { 
    month: 'short', day: 'numeric', year: 'numeric'
  });
  const formattedTime = startDate.toLocaleTimeString('en-US', { 
    hour: '2-digit', minute: '2-digit' 
  });
  const duration = formatDuration(contest.startTime, contest.endTime);

  const participantCount = contest.participantCount ?? contest.participants?.length ?? 0;
  const problemCount = contest.problems?.length ?? 0;
  const totalPoints = Array.isArray(contest.problems) 
    ? contest.problems.reduce((acc, p) => acc + (p.points || 100), 0)
    : problemCount * 100;

  const isLive = status.type === 'live';
  const isUpcoming = status.type === 'upcoming';
  const isEnded = status.type === 'ended';

  return (
    <motion.div
      variants={itemVariants}
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      className={`group relative bg-[#09090e] border rounded-3xl p-6 sm:p-7 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 transition-all duration-300 overflow-hidden shadow-xl ${
        isLive 
          ? 'border-rose-500/40 bg-gradient-to-r from-rose-950/[0.08] via-[#09090e] to-rose-950/[0.05] shadow-[0_0_30px_rgba(244,63,94,0.1)]' 
          : isUpcoming
            ? 'border-white/10 hover:border-cyan-500/40 hover:shadow-[0_0_25px_rgba(6,182,212,0.1)]'
            : 'border-white/[0.07] hover:border-white/20 opacity-85 hover:opacity-100'
      }`}
    >
      {/* Background Hover Accent Glow */}
      <div className={`absolute -right-20 -top-20 w-64 h-64 rounded-full blur-[80px] opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none ${
        isLive ? 'bg-rose-500/10' : 'bg-cyan-500/10'
      }`} />

      {/* Left Details Section */}
      <div className="flex items-start gap-5 sm:gap-6 flex-1 w-full min-w-0">
        
        {/* Arena Icon Box */}
        <div className="relative shrink-0 hidden sm:block">
          <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center transition-all duration-300 ${
            isLive 
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.2)]'
              : isUpcoming
                ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400 group-hover:border-cyan-500/40 group-hover:shadow-[0_0_20px_rgba(6,182,212,0.2)]'
                : 'bg-white/[0.02] border-white/10 text-white/30 group-hover:text-white/60'
          }`}>
            <Trophy size={24} strokeWidth={1.75} />
          </div>
        </div>

        {/* Content Info */}
        <div className="flex-1 min-w-0">
          
          {/* Status & Badges Strip */}
          <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
            <span className={`text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-lg border ${status.badgeStyle}`}>
              {status.label}
            </span>

            {contest.isPrivate && (
              <span className="flex items-center gap-1 text-[10px] font-bold text-amber-400 uppercase tracking-wider bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
                <Lock size={11} /> Private
              </span>
            )}

            {contest.isRegistered && (
              <span className="flex items-center gap-1 text-[10px] font-black text-emerald-400 uppercase tracking-wider bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                <ShieldCheck size={12} /> Registered
              </span>
            )}

            {/* Live Ticker */}
            <CardLiveTicker 
              startTime={contest.startTime} 
              endTime={contest.endTime} 
              serverDrift={serverDrift} 
            />
          </div>

          {/* Title */}
          <Link to={`/contest/${contest._id}`}>
            <h3 className={`text-xl sm:text-2xl font-bold uppercase tracking-tight transition-colors line-clamp-1 ${
              isLive 
                ? 'text-white group-hover:text-rose-400' 
                : 'text-white group-hover:text-cyan-400'
            }`}>
              {contest.title}
            </h3>
          </Link>

          {/* Description */}
          <p className="text-white/40 text-xs sm:text-[13px] mt-1.5 line-clamp-2 font-normal leading-relaxed">
            {contest.description || "Compete in this algorithm arena against top programmers worldwide."}
          </p>

          {/* Bottom Metadata Pills */}
          <div className="flex flex-wrap items-center gap-4 mt-4 pt-4 border-t border-white/[0.04] text-[11px] text-white/40">
            <span className="flex items-center gap-1.5 font-medium">
              <Calendar size={13} className="text-cyan-400/70" />
              <span>{formattedDate} • {formattedTime}</span>
            </span>

            <span className="flex items-center gap-1.5 font-medium">
              <Clock size={13} className="text-indigo-400/70" />
              <span>{duration} Duration</span>
            </span>

            <span className="flex items-center gap-1.5 font-medium">
              <Award size={13} className="text-amber-400/70" />
              <span className="font-mono text-amber-400/90">{totalPoints} Pts Pool</span>
            </span>
          </div>
        </div>
      </div>

      {/* Right Stats & Action Section */}
      <div className="flex items-center justify-between lg:justify-end gap-6 w-full lg:w-auto pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-white/[0.06] lg:pl-8">
        
        <div className="flex items-center gap-6">
          <div className="text-center">
            <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-0.5">Competitors</p>
            <p className="text-base sm:text-lg font-mono font-bold text-white">{participantCount}</p>
          </div>

          <div className="text-center">
            <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-0.5">Problems</p>
            <p className="text-base sm:text-lg font-mono font-bold text-white">{problemCount}</p>
          </div>
        </div>

        {/* Action Button */}
        <Link 
          to={`/contest/${contest._id}`}
          className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all duration-300 shadow-xl cursor-pointer ${
            isLive
              ? 'bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white shadow-rose-500/20'
              : isUpcoming
                ? 'bg-gradient-to-r from-cyan-600 to-teal-500 hover:from-cyan-500 hover:to-teal-400 text-black shadow-cyan-500/20'
                : 'bg-white/5 hover:bg-white/10 text-white border border-white/10'
          }`}
        >
          <span>{isLive ? 'Enter Arena' : isUpcoming ? 'View / Register' : 'Standings'}</span>
          <ArrowUpRight size={16} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </Link>
      </div>
    </motion.div>
  );
};

const LoadingScreen = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-[#030306] gap-4">
    <div className="relative">
      <motion.div 
        animate={{ rotate: 360 }} 
        transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }} 
        className="w-12 h-12 border-2 border-white/5 border-t-cyan-500 rounded-full" 
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <Zap size={16} className="text-cyan-400 animate-pulse" />
      </div>
    </div>
    <p className="text-cyan-400/70 font-black text-[11px] uppercase tracking-[0.3em]">
      Synchronizing Arenas...
    </p>
  </div>
);

export default ContestPage;
