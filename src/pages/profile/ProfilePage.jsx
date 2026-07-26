import React, { useEffect, useState, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { NavLink } from 'react-router';
import { Tooltip } from 'react-tooltip';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import 'react-tooltip/dist/react-tooltip.css';
import { 
  Mail, ArrowUpRight, ShieldCheck, 
  Target, Flame, Award, Tag, Terminal, Cpu, Zap, Trophy, Hexagon,Settings, Users
} from 'lucide-react';
import { getLeaderboard } from '../../store/authSlice';
import axiosClient from "../../utils/axiosClient";

// --- REDESIGNED HIGH-TECH BADGE COMPONENT ---
const BadgeCrest = ({ icon: Icon, colorClass = "text-cyan-400", label = "EARNED" }) => {
    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ y: -5 }}
            className="relative group flex flex-col items-center justify-center w-full aspect-square"
        >
            {/* Rotating Outer Tech Ring */}
            <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className={`absolute inset-0 border-2 border-dashed border-current ${colorClass} opacity-20 group-hover:opacity-40 rounded-full`}
            />

            {/* Pulsing Aura */}
            <div className={`absolute inset-4 rounded-full ${colorClass} opacity-5 blur-xl group-hover:opacity-20 transition-opacity duration-500`} />

            <svg viewBox="0 0 100 100" className={`absolute inset-0 w-full h-full fill-none stroke-current ${colorClass} drop-shadow-[0_0_8px_rgba(0,0,0,0.5)]`}>
                <defs>
                    <linearGradient id="badgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="currentColor" stopOpacity="0.2" />
                        <stop offset="50%" stopColor="currentColor" stopOpacity="0.05" />
                        <stop offset="100%" stopColor="currentColor" stopOpacity="0.2" />
                    </linearGradient>
                </defs>

                {/* Technical Hexagon Shield */}
                <path 
                    d="M50 5 L85 25 L85 65 L50 92 L15 65 L15 25 Z" 
                    strokeWidth="1.5" 
                    fill="url(#badgeGrad)"
                    className="group-hover:stroke-[2] transition-all duration-500"
                />

                {/* Inner Tech Details */}
                <path d="M25 32 L35 32 M65 32 L75 32 M50 80 V90" strokeWidth="1" opacity="0.5" />
                <circle cx="50" cy="50" r="38" strokeWidth="0.5" strokeDasharray="2 4" opacity="0.3" />

                {/* Holographic Ribbon Banner */}
                <path
                    d="M20 75 L35 70 L50 75 L65 70 L80 75 V85 L50 92 L20 85 Z"
                    strokeWidth="1"
                    className="fill-black/80 opacity-90"
                />
            </svg>

            {/* Icon and Label Container */}
            <div className="relative z-10 flex flex-col items-center">
                <motion.div 
                    whileHover={{ scale: 1.2, rotate: [0, -10, 10, 0] }}
                    className={`${colorClass} mb-1 drop-shadow-[0_0_10px_currentColor]`}
                >
                    {Icon && <Icon size={22} strokeWidth={1.5} />}
                </motion.div>
                
                <span className="mt-8 text-[7px] font-black uppercase tracking-[0.25em] text-white group-hover:text-cyan-400 transition-colors duration-300 max-w-[60px] text-center leading-tight">
                    {label}
                </span>
            </div>

            {/* Scanning Light Effect */}
            <motion.div 
                animate={{ top: ['0%', '100%', '0%'] }}
                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                className={`absolute left-0 right-0 h-[1px] bg-current ${colorClass} opacity-0 group-hover:opacity-20 blur-[1px]`}
            />
        </motion.div>
    );
};

const TiltCard = ({ children, className }) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x);
  const mouseYSpring = useSpring(y);

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["7deg", "-7deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-7deg", "7deg"]);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  return (
    <div style={{ perspective: "1200px" }} className={className}> 
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseLeave={() => { x.set(0); y.set(0); }}
        style={{ 
            rotateY, 
            rotateX, 
            transformStyle: "preserve-3d",
            willChange: "transform",
            backfaceVisibility: "hidden", 
            WebkitFontSmoothing: "antialiased" 
        }}
        className="w-full h-full"
      >
        <div style={{ 
            transform: "translateZ(30px)", 
            transformStyle: "preserve-3d",
            backfaceVisibility: "hidden" 
        }}>
          {children}
        </div>
      </motion.div>
    </div>
  );
};

const ProfilePage = () => {
  const dispatch = useDispatch();
  const { user, leaderboard } = useSelector((state) => state.auth);
  const [solvedProblems, setSolvedProblems] = useState([]);
  const [allProblems, setAllProblems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        dispatch(getLeaderboard());
        const [solvedRes, allRes] = await Promise.all([
          axiosClient.get('/problem/problemsSolvedByUser'),
          axiosClient.get('/problem/getAllProblems')
        ]);
        setSolvedProblems(solvedRes.data);
        setAllProblems(allRes.data);
      } catch (err) {
        console.error("DATA_FETCH_ERROR:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [dispatch]);

  const stats = useMemo(() => {
    const rankIndex = leaderboard?.findIndex(u => u._id === user?._id);
    const rank = rankIndex !== -1 ? `${rankIndex + 1}` : 'N/A';
    const diffMap = {
      easy: { solved: 0, total: 0, color: 'text-emerald-500', bg: 'bg-emerald-500' },
      medium: { solved: 0, total: 0, color: 'text-amber-500', bg: 'bg-amber-500' },
      hard: { solved: 0, total: 0, color: 'text-rose-500', bg: 'bg-rose-500' }
    };
    allProblems.forEach(p => {
      const d = p.difficulty?.toLowerCase();
      if (diffMap[d]) diffMap[d].total++;
    });
    const topicMap = {};
    solvedProblems.forEach(p => {
      const d = p.difficulty?.toLowerCase();
      if (diffMap[d]) diffMap[d].solved++;
      p.tags?.forEach(tag => { topicMap[tag] = (topicMap[tag] || 0) + 1; });
    });
    return { rank, totalSolved: solvedProblems.length, diffMap, topicMap: Object.entries(topicMap).sort((a,b) => b[1]-a[1]) };
  }, [solvedProblems, allProblems, leaderboard, user]);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="nav-font min-h-screen bg-[#030306] text-slate-300 pt-32 pb-16 px-6 lg:px-12 relative selection:bg-cyan-500 selection:text-black overflow-x-hidden transition-colors duration-500">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-cyan-500/5 blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-500/5 blur-[120px]" />
      </div>

      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-7xl mx-auto relative z-10">
        {/* --- HEADER --- */}
        <header className="flex flex-col lg:flex-row justify-between items-end gap-6 mb-10">
            <motion.div initial={{ x: -50 }} animate={{ x: 0 }}>
                <h1 className="text-4xl font-semibold text-white tracking-tight">
                    Welcome in, {user?.firstName}
                </h1>
                <p className="text-[15px] text-white/40 mt-1">
                    Here's your coding journey so far. Keep pushing your limits!
                </p>
            </motion.div>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex gap-12 items-center bg-white/[0.02] border border-white/10 px-8 py-4 rounded-2xl backdrop-blur-md">
                <HeroMetric label="Total Points" val={user?.totalPoints || 0} symbol="XP" />
                <HeroMetric label="Solved" val={stats.totalSolved} symbol="Σ" />
            </motion.div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
            {/* 1. PROFILE CARD */}
            <div className="lg:col-span-3 relative group/settings-wrapper">
                <NavLink 
                    to="/profile/update" 
                    className="absolute -top-3 -right-3 z-[100] p-2.5 bg-[#030306] border border-white/10 rounded-xl text-white/40 hover:text-cyan-400 hover:border-cyan-400/50 hover:shadow-[0_0_20px_rgba(34,211,238,0.15)] transition-all duration-300 backdrop-blur-xl"
                >
                    <Settings size={18} className="group-hover/settings-wrapper:rotate-90 transition-transform duration-500" />
                </NavLink>
                
                <TiltCard className="w-full border border-white/10 rounded-2xl overflow-hidden flex flex-col h-[340px]">
                    <div className="h-32 relative shrink-0">
                        <img 
                            src={user?.profilePicture || `https://cdn.pixabay.com/photo/2024/08/01/18/20/anime-8937914_640.png`} 
                            className="w-full h-[265px] object-cover opacity-40 hover:grayscale-0 transition-all duration-700" 
                            alt="profile"
                        />
                        <div className="absolute inset-0" />
                    </div>

                    <div className="px-6 pb-6 flex-1 flex flex-col justify-end relative z-10">
                        <div className="mb-4">
                            <div className="flex items-center gap-2 mt-13">
                                <span className="px-2 py-0.5 rounded bg-amber-500 text-[#030306] text-[10px] font-black uppercase tracking-tighter">
                                    Rank #{stats.rank}
                                </span>
                            </div>
                            <h2 className="text-2xl font-bold text-white tracking-tight leading-none">
                                {user?.firstName} {user?.lastName}
                            </h2>
                            <p className="text-[11px] font-mono text-white/50 mt-1">
                                UID: {user?._id?.slice(-8)}
                            </p>
                        </div>

                        <div className="pt-4 border-t border-white/5 space-y-3 text-[11px] font-medium text-white/50">
                            <div className="flex items-center gap-3">
                                <Mail size={12} className="shrink-0 text-cyan-500/60" />
                                <span className="truncate">{user?.emailId}</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <ShieldCheck size={12} className="shrink-0 text-cyan-500/60" />
                                <span className="uppercase tracking-widest">{user?.role || 'Member'}</span>
                            </div>
                        </div>
                    </div>
                </TiltCard>
            </div>

            {/* 2. HEATMAP */}
            <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="lg:col-span-6 bg-white/[0.02] border border-white/10 rounded-2xl p-6 flex flex-col h-[340px]">
                <div className="flex justify-between items-start mb-6">
                    <div>
                        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">Submission Activity</h3>
                        <p className="text-[10px] font-mono text-white/20 mt-1">CORE_LOG_{new Date().getFullYear()}</p>
                    </div>
                    <div className="flex gap-6">
                        <div className="text-right">
                            <p className="text-[9px] uppercase tracking-widest text-white/30 font-bold mb-1">Current Streak</p>
                            <div className="flex items-center justify-end gap-2">
                                <span className="text-xl font-black text-amber-500 font-mono">{user?.currentStreak || 0}</span>
                                <Flame size={16} className="text-amber-500 fill-amber-500/20" />
                            </div>
                        </div>
                        <div className="text-right border-l border-white/10 pl-6">
                            <p className="text-[9px] uppercase tracking-widest text-white/30 font-bold mb-1">Longest Streak</p>
                            <div className="flex items-center justify-end gap-2">
                                <span className="text-xl font-black text-cyan-400 font-mono">{user?.longestStreak || user?.currentStreak || 0}</span>
                                <Trophy size={16} className="text-cyan-400" />
                            </div>
                        </div>
                    </div>
                </div>
                <div className="flex-1 flex items-center overflow-x-auto pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    <HeatmapGrid calendar={user?.submissionCalendar || {}} />
                </div>
            </motion.div>

            {/* 3. LEVELING */}
            <TiltCard className="lg:col-span-3 bg-white/[0.02] border border-white/10 rounded-2xl p-6 h-[340px] flex flex-col">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/80 mb-8 border-l-2 border-cyan-500 pl-4">Difficulty Distribution</h3>
                <div className="space-y-8 flex-1 flex flex-col justify-center">
                    {Object.entries(stats.diffMap).map(([key, data]) => (
                        <div key={key}>
                            <div className="flex justify-between items-end mb-2 text-[10px] font-black uppercase tracking-widest">
                                <span className={data.color}>{key}</span>
                                <span className="text-white/30 font-mono">{data.solved} / {data.total}</span>
                            </div>
                            <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden border border-white/5">
                                <motion.div 
                                    initial={{ width: 0 }} 
                                    animate={{ width: `${(data.solved / (data.total || 1)) * 100}%` }}
                                    transition={{ type: "spring", stiffness: 50, damping: 10, delay: 0.5 }}
                                    className={`h-full ${data.bg} shadow-[0_0_10px_rgba(0,0,0,0.5)]`} 
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </TiltCard>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* 4. ACHIEVEMENTS SECTION */}
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 }} className="lg:col-span-3 bg-white/[0.02] border border-white/10 rounded-2xl p-6 h-[420px]">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/80 mb-6 border-l-2 border-cyan-500 pl-4">Achievements</h3>
                <div className="grid grid-cols-3 gap-3">
                    {user?.badges?.length > 0 ? user.badges.map((b, i) => (
                        <motion.div key={i} whileHover={{ scale: 1.05 }}>
                            <BadgeCrest 
                                icon={Award} 
                                label={b.badgeId || "EARNED"} 
                                colorClass={i % 2 === 0 ? "text-cyan-400" : "text-amber-500"}
                            />
                        </motion.div>
                    )) : (
                        <>
                            <BadgeCrest icon={Trophy} label="VETERAN" colorClass="text-amber-500" />
                            <BadgeCrest icon={Flame} label="STREAK" colorClass="text-rose-500" />
                            <BadgeCrest icon={Target} label="SNIPER" colorClass="text-emerald-500" />
                        </>
                    )}
                </div>
            </motion.div>

            <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="lg:col-span-6 bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden flex flex-col h-[420px]">
                <div className="grid grid-cols-12 gap-4 px-8 py-5 bg-black/40 border-b border-white/10 text-xs font-black uppercase tracking-[0.2em] text-white/30">
                    <div className="col-span-9">Recent Submissions</div>
                    <div className="col-span-3 text-right">Complexity</div>
                </div>
                <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar divide-y divide-white/5 bg-black/10">
                    {solvedProblems.map((p, i) => (
                        <motion.div whileHover={{ x: 10, backgroundColor: "rgba(255,255,255,0.03)" }} key={i} className="grid grid-cols-12 gap-4 px-8 py-5 items-center transition-colors group cursor-pointer">
                            <div className="col-span-9">
                                <NavLink to={`/problem/${p._id}`} className="text-sm font-bold text-white/80 group-hover:text-cyan-400 transition-colors uppercase tracking-tight">{p.title}</NavLink>
                            </div>
                            <div className="col-span-3 text-right">
                                <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-lg border ${getDiffStyle(p.difficulty)}`}>{p.difficulty}</span>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </motion.div>

            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.4 }} className="lg:col-span-3 bg-white/[0.02] border border-white/10 rounded-2xl p-6 flex flex-col h-[420px]">
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/80 mb-6 border-l-2 border-amber-500 pl-4">Expertise</h3>
            <div className="flex-1 overflow-y-auto custom-scrollbar overflow-x-hidden pr-2">
                <div className="flex flex-wrap gap-2.5 p-1">
                    {stats.topicMap.map(([name, count]) => (
                        <motion.div 
                            whileHover={{ scale: 1.05, borderColor: "rgba(245, 158, 11, 0.5)" }}
                            key={name} 
                            className="flex items-center gap-3 px-3 py-2 bg-black/40 border border-white/10 rounded-xl transition-all"
                        >
                            <span className="text-[10px] font-bold text-white/50 uppercase">{name}</span>
                            <span className="text-[11px] font-black text-amber-500 font-mono">x{count}</span>
                        </motion.div>
                    ))}
                </div>
            </div>
        </motion.div>
        </div>
      </motion.main>
    </div>
  );
};

// Sub-components
const HeroMetric = ({ label, val, symbol }) => (
    <div className="flex items-center gap-4">
        <div className="text-right">
            <p className="text-[9px] font-bold text-white/30 uppercase tracking-[0.2em] mb-1">{label}</p>
            <div className="flex items-baseline justify-end gap-1">
                <span className="text-3xl font-medium text-white tracking-tighter italic">{val}</span>
                <span className="text-cyan-500 font-black text-xs">{symbol}</span>
            </div>
        </div>
    </div>
);

const HeatmapGrid = ({ calendar }) => {
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const today = new Date();
  const months = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
    months.push({ 
        name: monthNames[d.getMonth()], 
        m: d.getMonth(), 
        y: d.getFullYear(), 
        days: new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() 
    });
  }
  
  return (
    <div className="flex gap-4 min-w-max">
      {months.map((m, mIdx) => (
        <div key={mIdx} className="flex flex-col gap-3">
          <span className="text-[9px] font-bold uppercase text-white/20 text-center tracking-tighter">{m.name}</span>
          <div className="grid grid-rows-7 grid-flow-col gap-1.5">
            {[...Array(m.days)].map((_, dIdx) => {
              const dateKey = `${m.y}-${String(m.m + 1).padStart(2, '0')}-${String(dIdx + 1).padStart(2, '0')}`;
              const count = calendar[dateKey] || 0;
              const color = count > 5 ? "bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.4)]" : count > 2 ? "bg-white/40" : count > 0 ? "bg-white/10" : "bg-white/[0.03]";
              return (
                <motion.div 
                    whileHover={{ scale: 1.5, zIndex: 50 }}
                    key={dIdx} 
                    className={`w-3.5 h-3.5 rounded-[2px] ${color} cursor-pointer transition-colors`} 
                    data-tooltip-id="hm-tooltip" 
                    data-tooltip-content={`${dateKey}: ${count} Submissions`} 
                />
              );
            })}
          </div>
        </div>
      ))}
      <Tooltip id="hm-tooltip" style={{ backgroundColor: '#000', fontSize: '10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }} />
    </div>
  );
};

const getDiffStyle = (d) => {
  switch (d?.toLowerCase()) {
    case 'easy': return 'text-emerald-500 bg-emerald-500/5 border-emerald-500/20';
    case 'medium': return 'text-amber-500 bg-amber-500/5 border-amber-500/20';
    case 'hard': return 'text-rose-500 bg-rose-500/5 border-rose-500/20';
    default: return 'text-white/20 border-white/10';
  }
};

const LoadingSpinner = () => (
    <div className="min-h-screen flex items-center justify-center bg-[#030306]">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="w-8 h-8 border-2 border-white/5 border-t-cyan-500 rounded-full" />
    </div>
);

export default ProfilePage;