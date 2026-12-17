import React, { useEffect, useState, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { NavLink } from 'react-router';
import { Tooltip } from 'react-tooltip';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import 'react-tooltip/dist/react-tooltip.css';
import {
  Mail, ShieldCheck, Target, Flame, Award, Trophy, Settings,
  Building2, Layers
} from 'lucide-react';
import { getLeaderboard } from '../../store/authSlice';
import axiosClient from '../../utils/axiosClient';

// --- HIGH-TECH BADGE COMPONENT ---
const BadgeCrest = ({ icon: Icon, colorClass = 'text-cyan-400', label = 'EARNED' }) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, rotateY: -30 }}
      animate={{ opacity: 1, scale: 1, rotateY: 0 }}
      whileHover={{ y: -10, scale: 1.1, rotateY: 10, rotateX: -5 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className="relative group flex flex-col items-center justify-center w-full aspect-[4/5] cursor-pointer [perspective:1000px]"
    >
      {/* 1. Ambient Outer Glow */}
      <motion.div 
        animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.35, 0.15] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute inset-2 rounded-full bg-current ${colorClass} blur-3xl pointer-events-none z-0`} 
      />

      {/* 2. The 3D Shield (SVG) */}
      <svg viewBox="0 0 120 140" className="absolute inset-0 w-full h-full drop-shadow-[0_25px_25px_rgba(0,0,0,0.9)] z-10">
        <defs>
          {/* Complex Metallic Gold Gradients */}
          <linearGradient id="goldOuter" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF8D6" />
            <stop offset="20%" stopColor="#E6C27A" />
            <stop offset="50%" stopColor="#8C6A1D" />
            <stop offset="80%" stopColor="#FCE181" />
            <stop offset="100%" stopColor="#B8860B" />
          </linearGradient>
          
          <linearGradient id="goldInner" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FCE181" />
            <stop offset="50%" stopColor="#5E460D" />
            <stop offset="100%" stopColor="#FFF8D6" />
          </linearGradient>

          {/* Dark Velvet Core */}
          <radialGradient id="coreGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#27272a" />
            <stop offset="70%" stopColor="#121214" />
            <stop offset="100%" stopColor="#000000" />
          </radialGradient>

          {/* Subtle Diagonal Texture */}
          <pattern id="texture" x="0" y="0" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <path d="M0 6 L6 0" stroke="#ffffff" strokeWidth="0.5" opacity="0.03" />
          </pattern>
        </defs>

        {/* Outer Gold Frame (Base) */}
        <path
          d="M60 5 L115 25 L115 80 Q115 120 60 135 Q5 120 5 80 L5 25 Z"
          fill="url(#goldOuter)"
          stroke="#1a1303"
          strokeWidth="1.5"
        />
        
        {/* 3D Bevel Depth */}
        <path
          d="M60 12 L108 30 L108 80 Q108 115 60 128 Q12 115 12 80 L12 30 Z"
          fill="none"
          stroke="#000"
          strokeWidth="3"
          opacity="0.7"
        />

        {/* Dark Velvet Inner Shield */}
        <path
          d="M60 16 L104 31 L104 79 Q104 110 60 123 Q16 110 16 79 L16 31 Z"
          fill="url(#coreGrad)"
          stroke="url(#goldInner)"
          strokeWidth="2.5"
        />

        {/* Texture Overlay */}
        <path
          d="M60 16 L104 31 L104 79 Q104 110 60 123 Q16 110 16 79 L16 31 Z"
          fill="url(#texture)"
        />

        {/* Gold Filigree Line (Dashed) */}
        <path
          d="M60 22 L98 35 L98 78 Q98 105 60 116 Q22 105 22 78 L22 35 Z"
          fill="none"
          stroke="url(#goldInner)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
          opacity="0.8"
        />

        {/* Center Crown Motif */}
        <path d="M60 8 L63 15 L70 15 L65 20 L67 27 L60 23 L53 27 L55 20 L50 15 L57 15 Z" fill="#FFF8D6" />
        <path d="M35 14 L45 18 M85 14 L75 18" stroke="url(#goldInner)" strokeWidth="1.5" strokeLinecap="round" />

        {/* Bottom Ribbon Banner */}
        <path d="M12 95 L35 88 L60 95 L85 88 L108 95 L115 115 L60 130 L5 115 Z" fill="url(#goldOuter)" stroke="#1a1303" strokeWidth="1.5" />
        <path d="M15 97 L36 91 L60 97 L84 91 L105 97 L110 113 L60 126 L10 113 Z" fill="url(#coreGrad)" stroke="url(#goldInner)" strokeWidth="1" />
        
        {/* Animated Circuitry Lines (Hover) */}
        <motion.path 
          initial={{ pathLength: 0, opacity: 0 }}
          whileHover={{ pathLength: 1, opacity: 0.6 }}
          transition={{ duration: 1.5, ease: "easeInOut" }}
          d="M25 40 L40 50 M95 40 L80 50 M25 70 L40 60 M95 70 L80 60" 
          stroke="url(#goldInner)" 
          strokeWidth="1.5" 
          strokeLinecap="round"
        />
      </svg>

      {/* 3. Detailed Laurel Wreaths & Crystal Gems */}
      <svg viewBox="0 0 120 140" className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] z-10">
        {/* Left Laurel */}
        <g fill="url(#goldOuter)" stroke="#1a1303" strokeWidth="0.5">
          <path d="M25 50 Q10 60 15 80 Q10 65 25 50 Z" />
          <path d="M20 65 Q5 80 12 100 Q8 85 20 65 Z" />
          <path d="M28 80 Q15 95 25 113 Q20 100 28 80 Z" />
          <path d="M40 100 Q30 115 40 125 Q35 110 40 100 Z" />
        </g>
        {/* Right Laurel */}
        <g fill="url(#goldOuter)" stroke="#1a1303" strokeWidth="0.5">
          <path d="M95 50 Q110 60 105 80 Q110 65 95 50 Z" />
          <path d="M100 65 Q115 80 108 100 Q112 85 100 65 Z" />
          <path d="M92 80 Q105 95 95 113 Q100 100 92 80 Z" />
          <path d="M80 100 Q90 115 80 125 Q85 110 80 100 Z" />
        </g>
        
        {/* Glowing Crystal Gems (Colored dynamically) */}
        <motion.circle 
          animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 2, repeat: Infinity }}
          cx="15" cy="80" r="2.5" className={`fill-current ${colorClass} drop-shadow-[0_0_5px_currentColor]`} 
        />
        <motion.circle 
          animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 2, repeat: Infinity, delay: 1 }}
          cx="105" cy="80" r="2.5" className={`fill-current ${colorClass} drop-shadow-[0_0_5px_currentColor]`} 
        />
      </svg>

      {/* 4. Center Content (Icon Plate & Label) */}
      <div className="relative z-20 flex flex-col items-center justify-center w-full h-full pt-2 pb-6">
        
        {/* Icon Plate */}
        <div className="relative flex items-center justify-center w-12 h-12 rounded-full border border-[#D4AF37]/60 bg-[#050505] shadow-[inset_0_2px_15px_rgba(0,0,0,1),0_0_20px_rgba(212,175,55,0.2)] mb-1">
          {/* Inner Energy Ring */}
          <motion.div 
            animate={{ rotate: 360 }} transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
            className={`absolute inset-0.5 rounded-full border border-dashed border-current ${colorClass} opacity-30`} 
          />
          <div className={`absolute inset-1 rounded-full bg-current ${colorClass} opacity-10 blur-sm`} />
          
          <Icon 
            size={24} 
            className={`${colorClass} drop-shadow-[0_0_8px_currentColor] transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6`} 
            strokeWidth={1.5}
          />
        </div>

        {/* Label inside Ribbon */}
        <div className="absolute bottom-[18px] flex flex-col items-center w-full">
          <h4 className="text-[10px] font-black uppercase tracking-[0.15em] text-[#FFF8D6] drop-shadow-[0_1px_2px_rgba(0,0,0,1)] text-center leading-tight max-w-[80px] truncate">
            {label}
          </h4>
          <div className="flex gap-1 mt-1">
            <span className={`w-1 h-1 rounded-full bg-current ${colorClass} opacity-80`} />
            <span className={`w-1 h-1 rounded-full bg-current ${colorClass} opacity-80`} />
            <span className={`w-1 h-1 rounded-full bg-current ${colorClass} opacity-80`} />
          </div>
        </div>
      </div>

      {/* 5. Cinematic Holographic Shine Sweep */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-30 rounded-b-[40px]">
        <motion.div
          initial={{ x: '-150%', skewX: -25 }}
          whileHover={{ x: '200%' }}
          transition={{ duration: 1.2, ease: 'easeInOut' }}
          className="absolute top-0 bottom-0 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent"
        />
      </div>
    </motion.div>
  );
};

const TiltCard = ({ children, className }) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mouseXSpring = useSpring(x);
  const mouseYSpring = useSpring(y);
  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ['7deg', '-7deg']);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ['-7deg', '7deg']);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  return (
    <div style={{ perspective: '1200px' }} className={className}>
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseLeave={() => { x.set(0); y.set(0); }}
        style={{
          rotateY, rotateX,
          transformStyle: 'preserve-3d',
          willChange: 'transform',
          backfaceVisibility: 'hidden',
          WebkitFontSmoothing: 'antialiased'
        }}
        className="w-full h-full"
      >
        <div style={{
          transform: 'translateZ(30px)',
          transformStyle: 'preserve-3d',
          backfaceVisibility: 'hidden'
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
        setSolvedProblems(Array.isArray(solvedRes.data) ? solvedRes.data : []);
        setAllProblems(Array.isArray(allRes.data) ? allRes.data : (allRes.data?.problems || []));
      } catch (err) {
        console.error('DATA_FETCH_ERROR:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [dispatch]);

  const stats = useMemo(() => {
    const rankIndex = leaderboard?.findIndex(u => u._id === user?._id);
    const rank = rankIndex !== -1 && rankIndex !== undefined ? `${rankIndex + 1}` : 'N/A';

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
    const companyMap = {};

    solvedProblems.forEach(p => {
      const d = p.difficulty?.toLowerCase();
      if (diffMap[d]) diffMap[d].solved++;
      (p.tags || []).forEach(tag => { topicMap[tag] = (topicMap[tag] || 0) + 1; });
      (p.companies || []).forEach(c => { companyMap[c] = (companyMap[c] || 0) + 1; });
    });

    return {
      rank,
      totalSolved: solvedProblems.length,
      diffMap,
      topicMap: Object.entries(topicMap).sort((a, b) => b[1] - a[1]),
      companyMap: Object.entries(companyMap).sort((a, b) => b[1] - a[1])
    };
  }, [solvedProblems, allProblems, leaderboard, user]);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="nav-font min-h-screen bg-[#030306] text-slate-300 pt-32 pb-16 px-6 lg:px-12 relative selection:bg-cyan-500 selection:text-black overflow-x-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-cyan-500/5 blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-500/5 blur-[120px]" />
      </div>

      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-7xl mx-auto relative z-10">

        {/* HEADER */}
        <header className="flex flex-col lg:flex-row justify-between items-end gap-6 mb-10">
          <motion.div initial={{ x: -50 }} animate={{ x: 0 }}>
            <h1 className="text-4xl font-semibold text-white tracking-tight">
              Welcome in, {user?.firstName}
            </h1>
            <p className="text-[15px] text-white/40 mt-1">
              Here's your coding journey so far. Keep pushing your limits!
            </p>
          </motion.div>
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex gap-12 items-center bg-white/[0.02] border border-white/10 px-8 py-4 rounded-2xl backdrop-blur-md"
          >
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
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-6 bg-white/[0.02] border border-white/10 rounded-2xl p-6 flex flex-col h-[340px]"
          >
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
                      transition={{ type: 'spring', stiffness: 50, damping: 10, delay: 0.5 }}
                      className={`h-full ${data.bg} shadow-[0_0_10px_rgba(0,0,0,0.5)]`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </TiltCard>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* 4. ACHIEVEMENTS */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-3 bg-white/[0.02] border border-white/10 rounded-2xl p-6 h-[420px]"
          >
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/80 mb-6 border-l-2 border-cyan-500 pl-4">Achievements</h3>
            <div className="grid grid-cols-3 gap-3">
              {user?.badges?.length > 0 ? user.badges.map((b, i) => {
                const badgeLabel = typeof b === 'string' ? b : (b?.badgeId || 'EARNED');
                return (
                  <motion.div key={i} whileHover={{ scale: 1.05 }}>
                    <BadgeCrest
                      icon={Award}
                      label={badgeLabel}
                      colorClass={i % 2 === 0 ? 'text-cyan-400' : 'text-amber-500'}
                    />
                  </motion.div>
                );
              }) : (
                <>
                  <BadgeCrest icon={Trophy} label="VETERAN" colorClass="text-amber-500" />
                  <BadgeCrest icon={Flame} label="STREAK" colorClass="text-rose-500" />
                  <BadgeCrest icon={Target} label="SNIPER" colorClass="text-emerald-500" />
                </>
              )}
            </div>
          </motion.div>

          {/* 5. RECENT SUBMISSIONS */}
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="lg:col-span-6 bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden flex flex-col h-[420px]"
          >
            <div className="grid grid-cols-12 gap-4 px-8 py-5 bg-black/40 border-b border-white/10 text-xs font-black uppercase tracking-[0.2em] text-white/30">
              <div className="col-span-9">Solved Problems</div>
              <div className="col-span-3 text-right">Complexity</div>
            </div>
            <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar divide-y divide-white/5 bg-black/10">
              {solvedProblems.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center opacity-40">
                  <Target size={48} className="mb-4 text-white/20" />
                  <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/40">No solved problems yet</p>
                </div>
              )}
              {solvedProblems.map((p, i) => (
                <motion.div
                  whileHover={{ x: 10, backgroundColor: 'rgba(255,255,255,0.03)' }}
                  key={p._id || i}
                  className="grid grid-cols-12 gap-4 px-8 py-5 items-center transition-colors group cursor-pointer"
                >
                  <div className="col-span-9 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      {p.problemCode && (
                        <span className="text-[9px] font-mono font-bold text-cyan-400/80 bg-cyan-500/10 border border-cyan-500/20 px-1.5 py-0.5 rounded">
                          {p.problemCode}
                        </span>
                      )}
                      {p.category && (
                        <span className="text-[9px] font-bold text-indigo-300/80 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded flex items-center gap-1">
                          <Layers size={8} /> {p.category}
                        </span>
                      )}
                    </div>
                    <NavLink
                      to={`/problem/${p._id}`}
                      className="text-sm font-bold text-white/80 group-hover:text-cyan-400 transition-colors uppercase tracking-tight break-words"
                    >
                      {p.title}
                    </NavLink>
                  </div>
                  <div className="col-span-3 text-right">
                    <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-lg border ${getDiffStyle(p.difficulty)}`}>
                      {p.difficulty}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* 6. EXPERTISE (topics + companies) */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="lg:col-span-3 bg-white/[0.02] border border-white/10 rounded-2xl p-6 flex flex-col h-[420px]"
          >
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/80 mb-4 border-l-2 border-amber-500 pl-4">Expertise</h3>
            <div className="flex-1 overflow-y-auto custom-scrollbar overflow-x-hidden pr-2 space-y-5">
              <div>
                <p className="text-[9px] font-bold text-white/30 uppercase tracking-[0.2em] mb-2">Topics</p>
                <div className="flex flex-wrap gap-2">
                  {stats.topicMap.length === 0 && (
                    <span className="text-[10px] text-white/20 italic">No topic data yet</span>
                  )}
                  {stats.topicMap.map(([name, count]) => (
                    <motion.div
                      whileHover={{ scale: 1.05, borderColor: 'rgba(245, 158, 11, 0.5)' }}
                      key={`topic-${name}`}
                      className="flex items-center gap-2 px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-lg transition-all"
                    >
                      <span className="text-[10px] font-bold text-white/50 uppercase">{name}</span>
                      <span className="text-[10px] font-black text-amber-500 font-mono">x{count}</span>
                    </motion.div>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[9px] font-bold text-white/30 uppercase tracking-[0.2em] mb-2 flex items-center gap-1">
                  <Building2 size={10} /> Companies
                </p>
                <div className="flex flex-wrap gap-2">
                  {stats.companyMap.length === 0 && (
                    <span className="text-[10px] text-white/20 italic">No company data yet</span>
                  )}
                  {stats.companyMap.map(([name, count]) => (
                    <motion.div
                      whileHover={{ scale: 1.05, borderColor: 'rgba(99, 102, 241, 0.5)' }}
                      key={`co-${name}`}
                      className="flex items-center gap-2 px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-lg transition-all"
                    >
                      <span className="text-[10px] font-bold text-white/50 uppercase">{name}</span>
                      <span className="text-[10px] font-black text-indigo-400 font-mono">x{count}</span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.main>
    </div>
  );
};

// --- Sub-components ---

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
              const count = (typeof calendar?.get === 'function') ? (calendar.get(dateKey) || 0) : (calendar?.[dateKey] || 0);
              const color = count > 5
                ? 'bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.4)]'
                : count > 2
                ? 'bg-white/40'
                : count > 0
                ? 'bg-white/10'
                : 'bg-white/[0.03]';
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
      <Tooltip
        id="hm-tooltip"
        style={{ backgroundColor: '#000', fontSize: '10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}
      />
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
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
      className="w-8 h-8 border-2 border-white/5 border-t-cyan-500 rounded-full"
    />
  </div>
);

export default ProfilePage;
