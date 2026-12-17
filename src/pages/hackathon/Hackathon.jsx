import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Rocket, Trophy, Users, Search, Calendar, Zap, Loader2,
  Clock, ShieldCheck, Sparkles, Flame, Award, RefreshCw, 
  ArrowUpRight, Tag, Terminal, ChevronRight, Layers, Cpu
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
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours === 0) return `${minutes}m`;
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
        const d = Math.floor(diff / (1000 * 60 * 60 * 24));
        const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);

        let str = '';
        if (d > 0) str += `${d}d `;
        str += `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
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

// --- MAIN HACKATHON PAGE COMPONENT ---
const HackathonPage = () => {
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [serverDrift, setServerDrift] = useState(0);

  const fetchHackathons = async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);

      const res = await axiosClient.get('/hackathon/all');
      
      // Calculate server clock drift if provided
      const serverTimeHeader = res.headers?.['x-server-time'] || res.data?.serverTime;
      if (serverTimeHeader) {
        const drift = new Date(serverTimeHeader).getTime() - Date.now();
        setServerDrift(drift);
      }

      // Robust data normalization (handles both array and paginated wrapped responses)
      const list = Array.isArray(res.data) 
        ? res.data 
        : (res.data?.hackathons || []);

      setHackathons(list);
    } catch (err) {
      console.error("HACKATHON_SYNC_ERROR:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchHackathons();
  }, []);

  // Compute status consistently using server drift
  const getStatus = (start, end, regDeadline) => {
    const now = Date.now() + serverDrift;
    const startTime = new Date(start).getTime();
    const endTime = new Date(end).getTime();

    if (now >= endTime) {
      return { 
        label: 'Concluded', 
        type: 'ended', 
        badgeStyle: 'text-white/40 bg-white/5 border-white/10' 
      };
    }
    if (now >= startTime && now < endTime) {
      return { 
        label: 'Live Now', 
        type: 'live', 
        badgeStyle: 'text-rose-400 bg-rose-500/10 border-rose-500/40 shadow-[0_0_20px_rgba(244,63,94,0.25)] animate-pulse' 
      };
    }
    return { 
      label: 'Upcoming', 
      type: 'upcoming', 
      badgeStyle: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30 shadow-[0_0_12px_rgba(6,182,212,0.15)]' 
    };
  };

  // High-level statistics
  const stats = useMemo(() => {
    let live = 0;
    let upcoming = 0;
    let ended = 0;
    let totalParticipants = 0;

    hackathons.forEach(h => {
      const st = getStatus(h.startTime, h.endTime, h.registrationDeadline).type;
      if (st === 'live') live++;
      else if (st === 'upcoming') upcoming++;
      else if (st === 'ended') ended++;

      totalParticipants += h.participantCount || h.participants?.length || 0;
    });

    return { live, upcoming, ended, total: hackathons.length, totalParticipants };
  }, [hackathons, serverDrift]);

  // Filtered hackathons
  const filteredHackathons = useMemo(() => {
    return hackathons.filter(h => {
      const status = getStatus(h.startTime, h.endTime, h.registrationDeadline);
      const q = searchTerm.toLowerCase();
      const matchesSearch = 
        h.title?.toLowerCase().includes(q) ||
        (h.description && h.description.toLowerCase().includes(q)) ||
        (Array.isArray(h.tracks) && h.tracks.some(t => (t.title || t).toLowerCase().includes(q)));
      
      const matchesFilter = filter === 'all' || status.type === filter;
      return matchesSearch && matchesFilter;
    });
  }, [hackathons, searchTerm, filter, serverDrift]);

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
                MedhaVerse Innovation Engine
              </div>
              <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight uppercase flex items-center gap-3">
                Global <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-indigo-400 bg-clip-text text-transparent">Hackathons</span>
              </h1>
              <p className="text-sm sm:text-base text-white/50 mt-2 max-w-xl font-normal leading-relaxed">
                Assemble high-caliber squads, build groundbreaking software across specialized tracks, and present to industry evaluators.
              </p>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto">
              <StatPill label="Live Now" val={stats.live} color="text-rose-400" icon={<Flame size={14} className="text-rose-400 animate-pulse" />} />
              <StatPill label="Upcoming" val={stats.upcoming} color="text-cyan-400" icon={<Calendar size={14} className="text-cyan-400" />} />
              <StatPill label="Total Missions" val={stats.total} color="text-indigo-400" icon={<Rocket size={14} className="text-indigo-400" />} />
              <StatPill label="Builders" val={stats.totalParticipants} color="text-amber-400" icon={<Users size={14} className="text-amber-400" />} />
            </div>
          </div>
        </header>

        {/* --- SEARCH, TABS & FILTERS --- */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-8">
          
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-2 bg-[#09090d] p-1.5 rounded-2xl border border-white/10 backdrop-blur-md">
            {[
              { id: 'all', label: 'All Missions', count: stats.total },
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

          {/* Search & Refresh Controls */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 md:w-64 group">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30 group-focus-within:text-cyan-400 transition-colors" size={15} />
              <input 
                type="text" 
                placeholder="Search missions, tracks..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#09090d] border border-white/10 rounded-xl py-2.5 pl-10 pr-3 focus:outline-none focus:border-cyan-500/50 transition-all text-xs font-medium text-white placeholder:text-white/20"
              />
            </div>

            <button
              onClick={() => fetchHackathons(true)}
              disabled={refreshing}
              title="Refresh hackathons"
              className="p-2.5 bg-[#09090d] hover:bg-white/10 text-white/40 hover:text-white border border-white/10 rounded-xl transition-all cursor-pointer"
            >
              <RefreshCw size={15} className={refreshing ? 'animate-spin text-cyan-400' : ''} />
            </button>
          </div>
        </div>

        {/* --- HACKATHON CARDS LIST --- */}
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid gap-5"
        >
          <AnimatePresence mode="popLayout">
            {filteredHackathons.length > 0 ? (
              filteredHackathons.map((hackathon) => (
                <HackathonCard 
                  key={hackathon._id} 
                  hackathon={hackathon} 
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
                  <Rocket size={28} />
                </div>
                <h3 className="text-lg font-bold text-white uppercase tracking-wider mb-1">No Hackathons Found</h3>
                <p className="text-xs text-white/40 max-w-sm font-normal">
                  {searchTerm 
                    ? `No missions matching "${searchTerm}". Try refining your search query.`
                    : 'There are currently no missions matching the selected filter category.'}
                </p>
                {(searchTerm || filter !== 'all') && (
                  <button 
                    onClick={() => { setSearchTerm(''); setFilter('all'); }}
                    className="mt-5 px-4 py-2 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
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

const HackathonCard = ({ hackathon, statusFunc, serverDrift }) => {
  const status = statusFunc(hackathon.startTime, hackathon.endTime, hackathon.registrationDeadline);
  const startDate = new Date(hackathon.startTime);
  const formattedDate = startDate.toLocaleDateString('en-US', { 
    month: 'short', day: 'numeric', year: 'numeric'
  });
  const duration = formatDuration(hackathon.startTime, hackathon.endTime);
  const participantCount = hackathon.participantCount ?? hackathon.participants?.length ?? 0;

  const isLive = status.type === 'live';
  const isUpcoming = status.type === 'upcoming';

  const regDeadline = new Date(hackathon.registrationDeadline);
  const now = Date.now() + serverDrift;
  const isRegClosed = now > regDeadline.getTime();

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
        
        {/* Mission Icon Box */}
        <div className="relative shrink-0 hidden sm:block">
          <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center transition-all duration-300 ${
            isLive 
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.2)]'
              : isUpcoming
                ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400 group-hover:border-cyan-500/40 group-hover:shadow-[0_0_20px_rgba(6,182,212,0.2)]'
                : 'bg-white/[0.02] border-white/10 text-white/30 group-hover:text-white/60'
          }`}>
            <Rocket size={24} strokeWidth={1.75} />
          </div>
        </div>

        {/* Content Info */}
        <div className="flex-1 min-w-0">
          
          {/* Status & Badges Strip */}
          <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
            <span className={`text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-lg border ${status.badgeStyle}`}>
              {status.label}
            </span>

            {/* Registration Status Pill */}
            <span className={`text-[10px] font-mono px-2.5 py-1 rounded-lg border ${
              isRegClosed
                ? 'bg-white/[0.03] border-white/10 text-white/30'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300 font-bold'
            }`}>
              {isRegClosed ? 'Reg. Closed' : `Reg. Cutoff: ${regDeadline.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`}
            </span>

            {/* Squad limits badge */}
            <span className="text-[10px] font-mono text-white/40 bg-white/5 border border-white/10 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
              <Users size={11} className="text-cyan-400" />
              {hackathon.minTeamSize}-{hackathon.maxTeamSize} Squad
            </span>

            {/* Registered Badge if user already joined */}
            {hackathon.isRegistered && (
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg flex items-center gap-1">
                <ShieldCheck size={11} /> Registered
              </span>
            )}
          </div>

          {/* Hackathon Title */}
          <Link 
            to={`/hackathon/${hackathon._id}`} 
            className="group/link block"
          >
            <h3 className="text-lg sm:text-xl font-bold text-white group-hover/link:text-cyan-300 transition-colors tracking-tight line-clamp-1 uppercase">
              {hackathon.title}
            </h3>
          </Link>

          {/* Hackathon Description Excerpt */}
          <p className="text-xs text-white/40 mt-1 line-clamp-1 max-w-2xl font-normal leading-relaxed">
            {hackathon.description}
          </p>

          {/* Tracks Chips */}
          {Array.isArray(hackathon.tracks) && hackathon.tracks.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mt-3">
              {hackathon.tracks.slice(0, 3).map((track, idx) => (
                <span 
                  key={idx} 
                  className="text-[9px] font-mono uppercase px-2 py-0.5 rounded-md bg-white/[0.03] border border-white/10 text-cyan-300/80 flex items-center gap-1"
                >
                  <Tag size={9} className="text-cyan-400" />
                  {typeof track === 'object' ? track.title : track}
                </span>
              ))}
              {hackathon.tracks.length > 3 && (
                <span className="text-[9px] font-mono text-white/30 px-1.5 py-0.5">
                  +{hackathon.tracks.length - 3} more
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Action / Countdown Strip */}
      <div className="flex lg:flex-col items-center lg:items-end justify-between w-full lg:w-auto pt-4 lg:pt-0 border-t lg:border-t-0 border-white/5 gap-3 shrink-0">
        
        {/* Dynamic Live Ticker */}
        <CardLiveTicker 
          startTime={hackathon.startTime} 
          endTime={hackathon.endTime} 
          serverDrift={serverDrift} 
        />

        {/* Enter Arena Button */}
        <Link
          to={`/hackathon/${hackathon._id}`}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 cursor-pointer ${
            isLive
              ? 'bg-rose-500 hover:bg-rose-400 text-white shadow-lg shadow-rose-500/25 hover:scale-105'
              : 'bg-white/5 hover:bg-cyan-500 hover:text-black text-white border border-white/10 hover:border-cyan-400 hover:shadow-lg hover:shadow-cyan-500/20'
          }`}
        >
          <span>{isLive ? 'Enter Hackathon' : 'Mission Details'}</span>
          <ArrowUpRight size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </Link>
      </div>
    </motion.div>
  );
};

// --- LOADING SCREEN ---
const LoadingScreen = () => (
  <div className="min-h-screen bg-[#030306] flex flex-col items-center justify-center space-y-4">
    <div className="relative">
      <div className="w-16 h-16 rounded-3xl bg-cyan-500/10 border border-cyan-500/20 animate-pulse flex items-center justify-center">
        <Rocket className="text-cyan-400 animate-bounce" size={28} />
      </div>
    </div>
    <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/40">Synchronizing Mission Protocols...</p>
  </div>
);

export default HackathonPage;
