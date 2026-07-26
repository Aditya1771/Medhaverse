import React, { useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getLeaderboard } from '../../store/authSlice';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Loader2, Target, ChevronRight, Globe, AlertCircle } from 'lucide-react';

const Leaderboard = () => {
  const dispatch = useDispatch();
  const { leaderboard, leaderboardLoading, user } = useSelector((state) => state.auth);
  const [searchTerm, setSearchTerm] = useState("");

  // 1. Fetch data on mount
  useEffect(() => {
    dispatch(getLeaderboard());
  }, [dispatch]);

  // 2. Prepare ranked data with safety checks
  const rankedData = useMemo(() => {
    return (leaderboard || []).map((entry, index) => {
      // If backend sends array, get length. If it sends number, use it.
      const solvedCount = Array.isArray(entry.problemSolved) 
        ? entry.problemSolved.length 
        : (entry.problemSolved ?? 0);

      return {
        ...entry,
        globalRank: index + 1,
        problemSolved: solvedCount,
        totalPoints: entry.totalPoints ?? 0,
        avatar: entry.profilePicture || `https://ui-avatars.com/api/?name=${entry.firstName}&background=0a0a0a&color=fff`
      };
    });
  }, [leaderboard]);

  // 3. Podium data (always based on top 3 overall)
  const topThree = useMemo(() => rankedData.slice(0, 3), [rankedData]);
  
  // 4. Search logic for the list below the podium
  const filteredList = useMemo(() => 
    rankedData.filter(p => 
      `${p.firstName} ${p.lastName || ""}`.toLowerCase().includes(searchTerm.toLowerCase())
    ), [rankedData, searchTerm]);

  if (leaderboardLoading && (!leaderboard || leaderboard.length === 0)) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="text-cyan-500 animate-spin" size={32} strokeWidth={1} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white/90 selection:bg-cyan-500/30 overflow-x-hidden pb-20" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
      
      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/5 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-6xl mx-auto px-6 pt-28 relative z-10">
        
        {/* HEADER */}
        <header className="text-center mb-16">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-8xl tracking-[-0.05em] uppercase leading-none text-white/20 font-black"
          >
            ELITE <span className="text-white">DECK</span>
          </motion.h1>
          <p className="text-cyan-500/40 text-[10px] tracking-[0.5em] uppercase mt-4">Global Neural Ranking System</p>
        </header>

        {/* 🏆 PODIUM SECTION */}
        <div className="flex flex-col md:flex-row items-end justify-center gap-6 mb-24 h-auto md:h-[360px]">
          {/* Rank 2 */}
          <div className="order-2 md:order-1 w-full md:w-1/4">
            {topThree[1] && (
              <GlassShard player={topThree[1]} rank={2} height="h-40 md:h-48" color="from-cyan-400 to-blue-600" delay={0.2} />
            )}
          </div>
          {/* Rank 1 */}
          <div className="order-1 md:order-2 w-full md:w-1/3 z-20">
            {topThree[0] && (
              <GlassShard player={topThree[0]} rank={1} height="h-48 md:h-55" color="from-yellow-300 via-amber-500 to-orange-600" delay={0.1} />
            )}
          </div>
          {/* Rank 3 */}
          <div className="order-3 md:order-3 w-full md:w-1/4">
            {topThree[2] && (
              <GlassShard player={topThree[2]} rank={3} height="h-32 md:h-42" color="from-orange-400 to-rose-700" delay={0.3} />
            )}
          </div>
        </div>

        {/* SEARCH BAR */}
        <div className="max-w-2xl mx-auto mb-16 relative">
          <div className="relative border-b border-white/10 flex items-center px-4 py-3 group focus-within:border-cyan-500/50 transition-all">
            <Search className="text-white/20 group-focus-within:text-cyan-500 search-icon" size={18} strokeWidth={1} />
            <input 
              type="text"
              placeholder="SEARCH OPERATIVE..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent w-full px-6 text-[11px] tracking-[0.3em] font-light uppercase focus:outline-none placeholder:text-white/10 text-white"
            />
            <Globe size={14} className="text-white/10 animate-pulse" />
          </div>
        </div>

        {/* RANKED LIST TABLE */}
        <div className="bg-white/5 border border-white/10 rounded-xl backdrop-blur-md overflow-hidden shadow-2xl">
          {/* Table Header */}
          <div className="grid grid-cols-12 px-8 py-6 text-[12px] tracking-[0.4em] uppercase text-white/20 border-b border-white/10 bg-black/40 table-header">
            <div className="col-span-1 text-center">Rank</div>
            <div className="col-span-6 md:col-span-5">Operative</div>
            <div className="hidden md:block col-span-2 text-center">Solved</div>
            <div className="col-span-5 md:col-span-4 text-right">Points</div>
          </div>

          {/* List Rows */}
          <div className="divide-y divide-white/5 min-h-[400px]">
            <AnimatePresence mode="popLayout">
              {filteredList.length > 0 ? (
                filteredList.map((player) => (
                  <RankRow 
                    key={player._id} 
                    player={player} 
                    isUser={player._id === user?._id}
                  />
                ))
              ) : (
                <motion.div 
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }} 
                  className="flex flex-col items-center justify-center py-20 text-white/20"
                >
                  <AlertCircle size={40} strokeWidth={1} className="mb-4 opacity-50" />
                  <p className="text-[10px] tracking-[0.3em] uppercase font-bold">No operative found in current database</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

/* --- SUB-COMPONENT: PODIUM SHARD --- */
const GlassShard = ({ player, rank, height, color, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    className="relative flex flex-col items-center w-full"
  >
    {/* Avatar Section */}
    <div className="relative mb-6">
      <div className={`absolute inset-[-15px] bg-gradient-to-tr ${color} rounded-full blur-2xl opacity-20 animate-pulse`} />
      <div className={`w-20 h-20 md:w-28 md:h-28 rounded-full p-[2px] bg-gradient-to-tr ${color} relative z-10`}>
        <div className="w-full h-full rounded-full bg-black p-1 overflow-hidden">
          <img src={player.avatar} className="w-full h-full rounded-full object-cover grayscale transition-all" alt="avatar" />
        </div>
      </div>
      <div className={`absolute -bottom-2 left-1/2 -translate-x-1/2 z-20 bg-gradient-to-r ${color} px-4 py-1 rounded-full shadow-lg`}>
        <span className="text-[11px] text-black tracking-widest font-black uppercase">
          #{rank}
        </span>
      </div>
    </div>

    {/* Pillar Section */}
    <div className={`w-full ${height} bg-gradient-to-b from-white/10 to-transparent border-t border-x border-white/10 rounded-t-2xl flex flex-col items-center pt-10 px-4 transition-all duration-500`}>
      <h3 className="text-white text-[13px] tracking-[0.2em] uppercase text-center font-bold mb-4 truncate w-full">
        {player.firstName}
      </h3>
      <div className="flex flex-col items-center gap-1">
        <span className={`text-2xl bg-gradient-to-r ${color} bg-clip-text text-transparent font-black tracking-tighter`}>
          {player.totalPoints.toLocaleString()}
        </span>
        <span className="text-[8px] tracking-[0.4em] text-white/30 uppercase font-bold">Credits</span>
      </div>
      
      {/* Solved Mini Badge for top 3 */}
      <div className="mt-4 px-3 py-1 bg-black/20 rounded-full border border-white/5 flex items-center gap-2">
        <Target size={10} className="text-cyan-500" />
        <span className="text-[10px] text-white/40 font-mono">{player.problemSolved}</span>
      </div>
    </div>
  </motion.div>
);

/* --- SUB-COMPONENT: RANK ROW --- */
const RankRow = ({ player, isUser }) => (
  <motion.div 
    layout
    initial={{ opacity: 0, x: -10 }}
    animate={{ opacity: 1, x: 0 }}
    exit={{ opacity: 0, scale: 0.98 }}
    className={`grid grid-cols-12 px-8 py-6 items-center group transition-all ${isUser ? 'bg-cyan-500/10 border-l-2 border-cyan-500' : 'hover:bg-white/5'}`}
  >
    {/* Rank Number */}
    <div className="col-span-1 text-center font-mono text-[11px] text-white/20 group-hover:text-cyan-500 transition-colors">
      {player.globalRank.toString().padStart(2, '0')}
    </div>

    {/* Avatar & Name */}
    <div className="col-span-6 md:col-span-5 flex items-center gap-6">
      <div className={`relative w-10 h-10 rounded-full border ${isUser ? 'border-cyan-500' : 'border-white/10'} p-0.5 group-hover:scale-105 transition-transform`}>
        <img src={player.avatar} className="w-full h-full rounded-full object-cover grayscale group-hover:grayscale-0 transition-all" alt="" />
        {isUser && <div className="absolute -top-1 -right-1 w-3 h-3 bg-cyan-500 rounded-full border-2 border-black shadow-sm" />}
      </div>
      <div className="truncate flex flex-col">
        <span className={`text-[13px] tracking-widest uppercase font-bold ${isUser ? 'text-cyan-400' : 'text-white'}`}>
          {player.firstName} {player.lastName}
        </span>
        <span className="text-[8px] text-white/20 uppercase tracking-[0.2em] font-medium">Neural operative</span>
      </div>
    </div>

    {/* Problem Solved Count */}
    <div className="hidden md:flex col-span-2 justify-center items-center gap-3">
      <div className="p-1.5 bg-white/5 rounded-lg">
         <Target size={14} strokeWidth={1.5} className="text-white/40 group-hover:text-cyan-400 transition-colors" />
      </div>
      <span className="text-[14px] font-mono font-bold text-white/60">{player.problemSolved}</span>
    </div>

    {/* Points & Action */}
    <div className="col-span-5 md:col-span-4 flex items-center justify-end gap-8">
      <div className="text-right">
        <span className={`text-[15px] font-black tracking-tight ${isUser ? 'text-cyan-400' : 'text-white'}`}>
          {player.totalPoints.toLocaleString()}
        </span>
        <p className="text-[7px] text-white/20 uppercase tracking-widest font-black">Points</p>
      </div>
      <ChevronRight size={18} strokeWidth={1} className="text-white/5 group-hover:text-cyan-500 transition-all" />
    </div>
  </motion.div>
);

export default Leaderboard;