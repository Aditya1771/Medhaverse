import { useEffect, useState, useMemo, useRef } from 'react';
import { NavLink } from 'react-router';
import { useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, CheckCircle, Terminal, Filter,
  ArrowUpDown, ArrowUpRight, RotateCcw, Tag, Target, Loader2,
  Building2, Layers
} from 'lucide-react';
import axiosClient from '../../utils/axiosClient';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 120, damping: 18 } }
};

function PracticePage() {
  const { user } = useSelector((state) => state.auth);
  const [problems, setProblems] = useState([]);
  const [solvedProblems, setSolvedProblems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
 

  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilters, setActiveFilters] = useState({
    difficulty: 'all', tag: 'all', company: 'all', status: 'all'
  });
  const [tempFilters, setTempFilters] = useState({
    difficulty: 'all', tag: 'all', company: 'all', status: 'all'
  });
  const [sortBy, setSortBy] = useState('none');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);

  const filterRef = useRef(null);
  const sortRef = useRef(null);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const allProblemsResponse = await axiosClient.get('/problem/getAllProblems');
        const list = Array.isArray(allProblemsResponse.data) 
          ? allProblemsResponse.data 
          : (allProblemsResponse.data?.problems || []);
        setProblems(list);
        if (user) {
          const solvedResponse = await axiosClient.get('/problem/problemsSolvedByUser');
          const raw = solvedResponse.data;
          const ids = (Array.isArray(raw) ? raw : [])
            .map(s => (typeof s === 'string' ? s : s?._id?.toString?.()))
            .filter(Boolean);
          setSolvedProblems(ids);
        } else {
          setSolvedProblems([]);
        }
      } catch (error) {
        console.error('SYSTEM_DATA_ERROR:', error);
      } finally {
        setTimeout(() => setIsLoading(false), 300);
      }
    };
    fetchData();
  }, [user]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (filterRef.current && !filterRef.current.contains(event.target)) setIsFilterOpen(false);
      if (sortRef.current && !sortRef.current.contains(event.target)) setIsSortOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const stats = useMemo(() => {
    const difficultyMap = {
      easy: { total: 0, solved: 0, color: 'text-emerald-500', bg: 'bg-emerald-500' },
      medium: { total: 0, solved: 0, color: 'text-amber-500', bg: 'bg-amber-500' },
      hard: { total: 0, solved: 0, color: 'text-rose-500', bg: 'bg-rose-500' }
    };
    const topicMap = {};
    const companyMap = {};

    problems.forEach(p => {
      const diff = p.difficulty?.toLowerCase();
      const isSolved = solvedProblems.includes(p._id?.toString());
      if (difficultyMap[diff]) {
        difficultyMap[diff].total++;
        if (isSolved) difficultyMap[diff].solved++;
      }
      const tags = Array.isArray(p.tags) ? p.tags : [];
      tags.forEach(t => { if (t) topicMap[t] = (topicMap[t] || 0) + 1; });

      const companies = Array.isArray(p.companies) ? p.companies : [];
      companies.forEach(c => { if (c) companyMap[c] = (companyMap[c] || 0) + 1; });
    });

    return {
      difficultyMap,
      topicMap: Object.entries(topicMap).sort((a, b) => b[1] - a[1]),
      companyMap: Object.entries(companyMap).sort((a, b) => b[1] - a[1])
    };
  }, [problems, solvedProblems]);

  const uniqueTags = useMemo(() => ['all', ...stats.topicMap.map(([n]) => n)], [stats.topicMap]);
  const uniqueCompanies = useMemo(() => ['all', ...stats.companyMap.map(([n]) => n)], [stats.companyMap]);

  const filteredData = useMemo(() => {
    let result = problems.filter(p => {
      const isSolved = solvedProblems.includes(p._id?.toString());
      const q = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !q ||
        p.title?.toLowerCase().includes(q) ||
        p.problemCode?.toLowerCase().includes(q) ||
        (Array.isArray(p.companies) && p.companies.some(c => c.toLowerCase().includes(q))) ||
        (Array.isArray(p.tags) && p.tags.some(t => t.toLowerCase().includes(q)));

      const matchesDiff = activeFilters.difficulty === 'all' || p.difficulty?.toLowerCase() === activeFilters.difficulty.toLowerCase();
      const matchesTag = activeFilters.tag === 'all' || (Array.isArray(p.tags) && p.tags.includes(activeFilters.tag));
      const matchesCompany = activeFilters.company === 'all' || (Array.isArray(p.companies) && p.companies.includes(activeFilters.company));
      const matchesStatus = activeFilters.status === 'all' || (activeFilters.status === 'solved' ? isSolved : !isSolved);
      return matchesSearch && matchesDiff && matchesTag && matchesCompany && matchesStatus;
    });

    if (sortBy === 'difficulty') {
      const order = { easy: 1, medium: 2, hard: 3 };
      result.sort((a, b) => order[a.difficulty?.toLowerCase()] - order[b.difficulty?.toLowerCase()]);
    } else if (sortBy === 'title') {
      result.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'code') {
      result.sort((a, b) => (a.problemCode || '').localeCompare(b.problemCode || ''));
    }
    return result;
  }, [problems, solvedProblems, searchTerm, activeFilters, sortBy]);

  const applyFilters = () => { setActiveFilters(tempFilters); setIsFilterOpen(false); };
  const clearFilters = () => {
    const reset = { difficulty: 'all', tag: 'all', company: 'all', status: 'all' };
    setTempFilters(reset);
    setActiveFilters(reset);
    setIsFilterOpen(false);
  };

  return (
    <div className="nav-font min-h-screen bg-[#030306] text-slate-300 pt-36 pb-24 px-6 lg:px-12 selection:bg-cyan-500 selection:text-black">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-cyan-500/5 blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-500/5 blur-[120px]" />
      </div>

      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-7xl mx-auto relative z-10">

        {/* Top bar */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6 mb-10 relative z-50">
          <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="flex items-center gap-4 w-full lg:w-auto flex-1">
            <div className="relative flex-1 max-w-md group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-cyan-400 transition-colors" size={18} />
              <input
                type="text"
                placeholder="SEARCH TITLE, CODE, TAG, COMPANY..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white/[0.02] border border-white/10 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:border-cyan-500/50 transition-all text-[11px] font-bold tracking-widest text-white placeholder:text-white/20"
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="relative" ref={filterRef}>
                <motion.button
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={(e) => { e.stopPropagation(); setIsFilterOpen(!isFilterOpen); setIsSortOpen(false); }}
                  className={`p-3 rounded-xl border transition-all ${isFilterOpen ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400' : 'bg-white/[0.02] border-white/10 text-white/40 hover:border-white/20'}`}
                >
                  <Filter size={18} />
                </motion.button>
                <AnimatePresence>
                  {isFilterOpen && (
                    <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute left-0 top-full mt-3 w-80 bg-[#0a0a0f] border border-white/10 rounded-2xl shadow-3xl p-6 z-[100] backdrop-blur-2xl"
                    >
                      <div className="flex justify-between items-center mb-6">
                        <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400">Filter Sequence</h4>
                        <button onClick={clearFilters} className="text-white/20 hover:text-red-500 transition-colors"><RotateCcw size={16} /></button>
                      </div>
                      <div className="space-y-5">
                        <FilterDropdown label="Difficulty" value={tempFilters.difficulty} options={['all', 'easy', 'medium', 'hard']} onChange={(v) => setTempFilters({ ...tempFilters, difficulty: v })} />
                        <FilterDropdown label="Tag" value={tempFilters.tag} options={uniqueTags} onChange={(v) => setTempFilters({ ...tempFilters, tag: v })} />
                        <FilterDropdown label="Company" value={tempFilters.company} options={uniqueCompanies} onChange={(v) => setTempFilters({ ...tempFilters, company: v })} />
                        <FilterDropdown label="Status" value={tempFilters.status} options={['all', 'solved', 'unsolved']} onChange={(v) => setTempFilters({ ...tempFilters, status: v })} />
                        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={applyFilters}
                          className="w-full py-3.5 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white text-[10px] font-black tracking-[0.2em] uppercase rounded-xl border border-white/10 shadow-lg shadow-cyan-500/20"
                        >
                          Apply Selection
                        </motion.button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="relative" ref={sortRef}>
                <motion.button
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={(e) => { e.stopPropagation(); setIsSortOpen(!isSortOpen); setIsFilterOpen(false); }}
                  className={`p-3 rounded-xl border transition-all ${isSortOpen ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400' : 'bg-white/[0.02] border-white/10 text-white/40 hover:border-white/20'}`}
                >
                  <ArrowUpDown size={18} />
                </motion.button>
                <AnimatePresence>
                  {isSortOpen && (
                    <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 top-full mt-3 w-48 bg-[#0a0a0f] border border-white/10 rounded-2xl shadow-3xl p-2 z-[100] backdrop-blur-2xl"
                    >
                      {['none', 'difficulty', 'title', 'code'].map((opt) => (
                        <button key={opt} onClick={() => { setSortBy(opt); setIsSortOpen(false); }}
                          className={`w-full text-left px-4 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${sortBy === opt ? 'bg-cyan-500/10 text-cyan-400' : 'hover:bg-white/5 text-white/40'}`}
                        >
                          {opt === 'none' ? 'DEFAULT' : opt}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="flex items-center gap-4 bg-white/[0.02] border border-white/10 px-6 py-3 rounded-xl backdrop-blur-md">
            <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/20">
              <Target className="text-cyan-400" size={16} />
            </div>
            <div>
              <p className="text-[9px] font-bold text-white/40 uppercase tracking-[0.2em] mb-0.5">Problem Solved</p>
              <p className="text-sm font-mono font-bold text-white tracking-tighter">
                {isLoading ? '...' : solvedProblems.length} <span className="text-white/20 mx-1">/</span> {isLoading ? '...' : problems.length}
              </p>
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative z-10">

          {/* Sidebar */}
          <motion.div variants={containerVariants} initial="hidden" animate="visible" className="lg:col-span-3 space-y-6 lg:sticky lg:top-36">
            <section className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-6 border-l-2 border-cyan-500 pl-4">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">Progress Analytics</h3>
              </div>
              <div className="space-y-5">
                {Object.entries(stats.difficultyMap).map(([key, data]) => (
                  <div key={key}>
                    <div className="flex justify-between items-end mb-2 text-[10px] font-black uppercase tracking-widest">
                      <span className={data.color}>{key}</span>
                      <span className="text-white/30 font-mono">{data.solved} / {data.total}</span>
                    </div>
                    <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden border border-white/5">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(data.solved / (data.total || 1)) * 100}%` }}
                        transition={{ type: 'spring', stiffness: 50, damping: 10, delay: 0.3 }}
                        className={`h-full ${data.bg}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex flex-col max-h-[320px]">
              <div className="flex items-center gap-2 mb-4 border-l-2 border-amber-500 pl-4">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">Topic Map</h3>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                <div className="flex flex-wrap gap-2 p-1">
                  {stats.topicMap.map(([tag, count]) => {
                    const isActive = activeFilters.tag === tag;
                    return (
                      <motion.button
                        key={tag}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setActiveFilters(prev => ({ ...prev, tag }))}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-all
                          ${isActive ? 'bg-amber-500/20 border-amber-500 text-amber-400' : 'bg-black/40 border-white/10 text-white/50 hover:text-amber-400'}`}
                      >
                        <Tag size={10} />
                        <span className="text-[10px] font-bold uppercase tracking-wider">{tag}</span>
                        <span className={`text-[10px] font-black font-mono ${isActive ? 'text-amber-300' : 'text-amber-500'}`}>x{count}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex flex-col max-h-[320px]">
              <div className="flex items-center gap-2 mb-4 border-l-2 border-indigo-500 pl-4">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">Companies</h3>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                <div className="flex flex-wrap gap-2 p-1">
                  {stats.companyMap.map(([company, count]) => {
                    const isActive = activeFilters.company === company;
                    return (
                      <motion.button
                        key={company}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setActiveFilters(prev => ({ ...prev, company }))}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-all
                          ${isActive ? 'bg-indigo-500/20 border-indigo-500 text-indigo-300' : 'bg-black/40 border-white/10 text-white/50 hover:text-indigo-300'}`}
                      >
                        <Building2 size={10} />
                        <span className="text-[10px] font-bold uppercase tracking-wider">{company}</span>
                        <span className={`text-[10px] font-black font-mono ${isActive ? 'text-indigo-300' : 'text-indigo-400'}`}>x{count}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </section>
          </motion.div>

          {/* Table */}
          <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }} className="lg:col-span-9">
            <div className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col h-[calc(100vh-320px)] min-h-[600px]">

              <div className="grid grid-cols-12 gap-4 px-6 py-4 bg-black/40 border-b border-white/10 text-[10px] font-black uppercase tracking-[0.2em] text-white/30">
                <div className="col-span-1 text-center">Status</div>
                <div className="col-span-8">Problem</div>
                <div className="col-span-2">Complexity</div>
                <div className="col-span-1 text-right">Link</div>
              </div>

              <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar divide-y divide-white/5 bg-black/10">
                {isLoading ? (
                  <div className="h-full flex flex-col items-center justify-center space-y-4">
                    <Loader2 className="animate-spin text-cyan-500" size={32} />
                    <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/20">Syncing Problem Data...</p>
                  </div>
                ) : (
                  <motion.div variants={containerVariants} initial="hidden" animate="visible">
                    <AnimatePresence mode="popLayout">
                      {filteredData.map((problem) => {
                        const isSolved = solvedProblems.includes(problem._id?.toString());
                        return (
                          <motion.div
                            layout
                            variants={itemVariants}
                            whileHover={{ x: 8, backgroundColor: 'rgba(255,255,255,0.03)' }}
                            key={problem._id}
                            className="grid grid-cols-12 gap-4 px-6 py-4 items-center transition-colors group cursor-pointer"
                          >
                            <div className="col-span-1 flex justify-center">
                              {isSolved ? (
                                <div className="text-emerald-500/80 drop-shadow-[0_0_8px_rgba(16,185,129,0.4)]">
                                  <CheckCircle size={18} />
                                </div>
                              ) : (
                                <div className="w-5 h-5 rounded-md border border-white/10 bg-black/20" />
                              )}
                            </div>

                            <div className="col-span-8 min-w-0 flex flex-col">
                              {problem.category && (
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-[9px] font-black uppercase text-indigo-300/70 bg-indigo-500/5 border border-indigo-500/10 px-1.5 py-0.5 rounded flex items-center gap-1">
                                    <Layers size={8} /> {problem.category}
                                  </span>
                                </div>
                              )}
                              <NavLink
                                to={`/problem/${problem._id}`}
                                className="text-sm font-bold text-white group-hover:text-cyan-400 transition-colors uppercase tracking-tight break-words"
                              >
                                {problem.title}
                              </NavLink>

                              {/* ============ IMPROVED COMPANY + TAG ROW ============ */}
                              {(problem.tags?.length > 0 || problem.companies?.length > 0) && (
                                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                  {(Array.isArray(problem.tags) ? problem.tags.slice(0, 3) : []).map((t, i) => (
                                    <span
                                      key={`tag-${i}`}
                                      className="text-[9px] font-semibold uppercase tracking-wider text-amber-400/70 bg-amber-500/5 border border-amber-500/10 px-1.5 py-0.5 rounded flex items-center gap-1"
                                    >
                                      <Tag size={8} /> {t}
                                    </span>
                                  ))}

                                  {(Array.isArray(problem.companies) ? problem.companies.slice(0, 3) : []).map((c, i) => (
                                    <span
                                      key={`co-${i}`}
                                      className="text-[9px] font-semibold uppercase tracking-wider text-indigo-300/80 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded flex items-center gap-1"
                                    >
                                      <Building2 size={8} /> {c}
                                    </span>
                                  ))}

                                  {problem.companies?.length > 3 && (
                                    <span className="text-[9px] font-bold uppercase tracking-wider text-white/40 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded">
                                      +{problem.companies.length - 3} more
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="col-span-2">
                              <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-lg border ${getDiffStyle(problem.difficulty)}`}>
                                {problem.difficulty}
                              </span>
                            </div>
                            <div className="col-span-1 text-right">
                              <NavLink to={`/problem/${problem._id}`} className="inline-flex text-white/20 hover:text-cyan-400 transition-all transform group-hover:translate-x-1">
                                <ArrowUpRight size={20} />
                              </NavLink>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>

                    {filteredData.length === 0 && (
                      <div className="h-64 flex flex-col items-center justify-center opacity-40">
                        <Terminal size={48} className="mb-4 text-white/20" />
                        <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/40">No match criteria</p>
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

const FilterDropdown = ({ label, value, options, onChange }) => (
  <div className="flex flex-col gap-2">
    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest ml-1">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2.5 text-[11px] font-bold text-white outline-none cursor-pointer capitalize transition-all appearance-none focus:border-cyan-500/50"
    >
      {options.map(opt => (
        <option key={opt} value={opt} className="bg-[#0a0a0f] text-white">
          {opt === 'all' ? `Any ${label}` : opt}
        </option>
      ))}
    </select>
  </div>
);

const getDiffStyle = (d) => {
  switch (d?.toLowerCase()) {
    case 'easy': return 'text-emerald-500 bg-emerald-500/5 border-emerald-500/20';
    case 'medium': return 'text-amber-500 bg-amber-500/5 border-amber-500/20';
    case 'hard': return 'text-rose-500 bg-rose-500/5 border-rose-500/20';
    default: return 'text-white/20 border-white/10';
  }
};

export default PracticePage;