import { useState, useEffect, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import axiosClient from '../../utils/axiosClient';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { 
  Calendar, RefreshCw, Zap, Trash2, Edit3, Lock, 
  Unlock, Clock, AlertTriangle, CheckCircle2, AlertCircle,
  Eye, EyeOff, Plus, Trophy, ShieldAlert, ArrowRight, Loader2,
  Search, XCircle, Users
} from 'lucide-react';

const UpdateContest = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [contests, setContests] = useState([]);
  const [availableProblems, setAvailableProblems] = useState([]);
  const [selectedContest, setSelectedContest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const { 
    register, 
    control, 
    handleSubmit, 
    reset, 
    watch, 
    setValue,
    formState: { isSubmitting } 
  } = useForm({
    defaultValues: {
      title: '',
      description: '',
      startTime: '',
      endTime: '',
      isPrivate: false,
      password: '',
      problems: []
    }
  });

  const { fields, append, remove } = useFieldArray({ control, name: "problems" });

  const watchIsPrivate = watch('isPrivate');
  const watchStartTime = watch('startTime');
  const watchEndTime = watch('endTime');
  const watchProblems = watch('problems') || [];

  const loadData = async () => {
    try {
      setLoading(true);
      const [contestRes, problemRes] = await Promise.all([
        axiosClient.get('/contest/getAllContests'),
        axiosClient.get('/problem/getAllProblems')
      ]);

      const cList = Array.isArray(contestRes.data) 
        ? contestRes.data 
        : (contestRes.data?.contests || []);
      setContests(cList);

      const pList = Array.isArray(problemRes.data) 
        ? problemRes.data 
        : (problemRes.data?.problems || []);
      setAvailableProblems(pList);
    } catch (err) {
      console.error("Failed to load contest admin data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filtered contests matching search query (same search flow as UpdateProblem)
  const filteredContests = useMemo(() => {
    if (!searchTerm.trim()) return contests;
    const q = searchTerm.toLowerCase();
    return contests.filter(c => 
      c.title?.toLowerCase().includes(q) ||
      c._id?.toLowerCase().includes(q)
    );
  }, [contests, searchTerm]);

  // Check if selected contest has already started or ended
  const isStartedOrEnded = useMemo(() => {
    if (!selectedContest) return false;
    const now = new Date().getTime();
    const start = new Date(selectedContest.startTime).getTime();
    return now >= start;
  }, [selectedContest]);

  const handleSelectContest = (contest) => {
    setSelectedContest(contest);
    setFeedback(null);

    // Format local datetime strings
    const toLocalISO = (d) => {
      const date = new Date(d);
      if (isNaN(date.getTime())) return '';
      const pad = (n) => n.toString().padStart(2, '0');
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
    };

    reset({
      title: contest.title || '',
      description: contest.description || '',
      startTime: toLocalISO(contest.startTime),
      endTime: toLocalISO(contest.endTime),
      isPrivate: !!contest.isPrivate,
      password: '',
      problems: Array.isArray(contest.problems) ? contest.problems.map(p => ({
        problemId: p.problemId?._id || p.problemId,
        points: p.points || 100
      })) : []
    });
  };

  // Compute total points pool
  const totalPoints = useMemo(() => {
    return watchProblems.reduce((acc, curr) => acc + (Number(curr?.points) || 0), 0);
  }, [watchProblems]);

  const onSubmit = async (data) => {
    if (!selectedContest) return;
    setFeedback(null);

    // Validation checks
    if (data.title.trim().length < 3) {
      setFeedback({ type: 'error', message: 'Contest title must contain at least 3 characters' });
      return;
    }

    const start = new Date(data.startTime).getTime();
    const end = new Date(data.endTime).getTime();
    const now = Date.now();

    if (start <= now) {
      setFeedback({ type: 'error', message: 'Contest start time must be in the future' });
      return;
    }

    if (end <= start) {
      setFeedback({ type: 'error', message: 'End time must be after start time' });
      return;
    }

    if (data.isPrivate && data.password && data.password.trim().length < 8) {
      setFeedback({ type: 'error', message: 'Password must be at least 8 characters' });
      return;
    }

    try {
      const payload = {
        title: data.title.trim(),
        description: data.description.trim(),
        startTime: new Date(data.startTime).toISOString(),
        endTime: new Date(data.endTime).toISOString(),
        isPrivate: !!data.isPrivate
      };

      // Only pass password if it was entered
      if (data.isPrivate && data.password && data.password.trim().length >= 8) {
        payload.password = data.password.trim();
      }

      const res = await axiosClient.patch(`/contest/update/${selectedContest._id}`, payload);
      const successMsg = res.data?.message || 'Contest parameters updated successfully!';
      setFeedback({
        type: 'success',
        message: successMsg
      });
      toast.success(successMsg, { icon: '🏆' });

      // Reload contest catalog
      await loadData();
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data || "Unable to update contest";
      setFeedback({
        type: 'error',
        message: errMsg
      });
      toast.error(errMsg);
    }
  };

  return (
    <div className="nav-font max-w-4xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between pb-6 border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-tr from-amber-500/20 to-yellow-500/10 rounded-2xl border border-amber-500/30 text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.15)]">
            <Edit3 size={24} strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight uppercase">
              Modify <span className="bg-gradient-to-r from-amber-400 to-yellow-400 bg-clip-text text-transparent">Arena</span>
            </h2>
            <p className="text-xs text-white/40 tracking-wider font-normal">
              Search and select an arena to reconfigure parameters, timing sequences, and security controls
            </p>
          </div>
        </div>

        <button 
          onClick={loadData}
          disabled={loading}
          title="Reload arenas"
          className="p-2.5 bg-white/[0.03] hover:bg-white/10 text-white/50 hover:text-white rounded-xl border border-white/5 transition-all cursor-pointer"
        >
          <RefreshCw size={15} className={loading ? 'animate-spin text-cyan-400' : ''} />
        </button>
      </div>

      {/* Feedback Banner */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`p-4 rounded-2xl border flex items-center gap-3 text-xs font-medium ${
              feedback.type === 'success' 
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' 
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span className="flex-1">{feedback.message}</span>
            <button onClick={() => setFeedback(null)} className="text-white/40 hover:text-white">✕</button>
          </motion.div>
        )}
      </AnimatePresence>

      {!selectedContest ? (
        /* PART 1: SEARCH & SELECT DIRECTORY VIEW (Same flow as UpdateProblem) */
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-6 shadow-xl"
        >
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" size={16} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by arena title or ID to modify..."
              className="w-full pl-11 pr-4 py-3.5 bg-white/[0.03] border border-white/10 rounded-2xl text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-amber-500/50 transition-all"
            />
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] font-bold text-white/30 uppercase tracking-widest">
              Available Arenas ({filteredContests.length})
            </h4>

            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3">
                <Loader2 className="animate-spin text-amber-400" size={24} />
                <span className="text-xs text-white/40 uppercase tracking-widest font-bold">Loading arenas...</span>
              </div>
            ) : filteredContests.length > 0 ? (
              <div className="grid gap-3 max-h-[500px] overflow-y-auto pr-1">
                {filteredContests.map((contest) => {
                  const now = Date.now();
                  const s = new Date(contest.startTime).getTime();
                  const e = new Date(contest.endTime).getTime();
                  const status = now < s ? 'UPCOMING' : now >= e ? 'ENDED' : 'LIVE';

                  return (
                    <div
                      key={contest._id}
                      onClick={() => handleSelectContest(contest)}
                      className="group p-4 sm:p-5 bg-white/[0.02] border border-white/5 hover:border-amber-500/40 rounded-2xl transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-[0_0_25px_rgba(245,158,11,0.1)]"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/30 group-hover:text-amber-400 group-hover:border-amber-500/30 transition-all shrink-0">
                          <Trophy size={18} />
                        </div>

                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${
                              status === 'LIVE' ? 'bg-rose-500/10 border-rose-500/30 text-rose-400' :
                              status === 'UPCOMING' ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400' :
                              'bg-white/5 border-white/10 text-white/30'
                            }`}>
                              {status}
                            </span>
                            {contest.isPrivate && (
                              <span className="flex items-center gap-1 text-[9px] text-amber-400 font-bold uppercase">
                                <Lock size={9} /> Private
                              </span>
                            )}
                          </div>
                          
                          <h4 className="text-sm font-bold text-white uppercase group-hover:text-amber-300 transition-colors">
                            {contest.title}
                          </h4>
                          <p className="text-[10px] text-white/30 font-mono mt-0.5">
                            ID: {contest._id} • {new Date(contest.startTime).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 self-end sm:self-center text-xs">
                        <span className="text-[11px] font-mono text-white/40">
                          {contest.participantCount ?? contest.participants?.length ?? 0} Competitors
                        </span>
                        <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 group-hover:bg-amber-500 group-hover:text-black transition-all">
                          <Edit3 size={14} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-20 text-center border border-dashed border-white/10 rounded-2xl">
                <p className="text-xs text-white/30 uppercase font-bold tracking-widest">
                  No arenas found matching search criteria
                </p>
              </div>
            )}
          </div>
        </motion.div>
      ) : (
        /* PART 2: EDIT DETAIL PAGE VIEW */
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-6"
        >
          {/* Back to Search Bar */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => { setSelectedContest(null); setFeedback(null); }}
              className="text-white/40 hover:text-white text-xs font-bold uppercase tracking-widest transition-colors flex items-center gap-2 cursor-pointer"
            >
              <XCircle size={15} /> Back to Search
            </button>

            {/* Selected Arena Summary Pill */}
            <div className="flex items-center gap-2">
              <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${
                isStartedOrEnded 
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-400' 
                  : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
              }`}>
                {isStartedOrEnded ? 'Locked // Active or Ended' : 'Editable // Upcoming'}
              </span>

              {selectedContest.isPrivate && (
                <span className="flex items-center gap-1 text-[10px] font-bold text-amber-400 uppercase bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
                  <Lock size={11} /> Private
                </span>
              )}
            </div>
          </div>

          {/* Locked Notice if already started */}
          {isStartedOrEnded && (
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-3xl p-6 flex items-start gap-4">
              <div className="p-2.5 bg-rose-500/20 text-rose-400 rounded-xl shrink-0 mt-0.5">
                <ShieldAlert size={20} />
              </div>
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-rose-300">
                  Modification Prohibited by Security Protocol
                </h4>
                <p className="text-xs text-rose-300/70 mt-1 leading-relaxed">
                  This arena has already reached its scheduled start time. Backend integrity constraints strictly prohibit 
                  modifying title, timings, or parameters of active or concluded competitions to protect participant rankings.
                </p>
              </div>
            </div>
          )}

          {/* Edit Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <fieldset disabled={isStartedOrEnded} className="space-y-6 disabled:opacity-50">
              
              {/* General Parameters */}
              <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-4 shadow-xl">
                <h3 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center gap-2">
                  <Edit3 size={14} className="text-amber-400" /> Core Directives
                </h3>

                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                    Arena Title
                  </label>
                  <input 
                    {...register('title')} 
                    className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none focus:border-amber-500/50" 
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                    Rules & Description
                  </label>
                  <textarea 
                    {...register('description')} 
                    rows={3} 
                    className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none focus:border-amber-500/50" 
                  />
                </div>

                {/* Timing */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="text-[9px] font-bold text-white/30 uppercase mb-1 block">Start Time</label>
                    <input 
                      type="datetime-local" 
                      {...register('startTime')} 
                      className="w-full px-4 py-2.5 bg-white/[0.03] border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500/50" 
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-bold text-white/30 uppercase mb-1 block">End Time</label>
                    <input 
                      type="datetime-local" 
                      {...register('endTime')} 
                      className="w-full px-4 py-2.5 bg-white/[0.03] border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500/50" 
                    />
                  </div>
                </div>
              </div>

              {/* Privacy Section */}
              <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl border ${
                      watchIsPrivate 
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' 
                        : 'bg-white/5 border-white/10 text-white/40'
                    }`}>
                      {watchIsPrivate ? <Lock size={16} /> : <Unlock size={16} />}
                    </div>
                    <div>
                      <h3 className="text-xs font-black text-white uppercase tracking-wider">Private Sector Arena</h3>
                      <p className="text-[11px] text-white/40">Require a secret cryptographic access key for registration</p>
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      {...register('isPrivate')} 
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                  </label>
                </div>

                <AnimatePresence>
                  {watchIsPrivate && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="pt-2 overflow-hidden"
                    >
                      <label className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block mb-1.5">
                        New Sector Access Key (Leave blank to keep existing key)
                      </label>
                      <div className="relative">
                        <input 
                          type={showPassword ? 'text' : 'password'}
                          {...register('password')}
                          placeholder="Enter minimum 8 characters to update..."
                          className="w-full px-4 py-2.5 pr-10 bg-white/[0.03] border border-amber-500/30 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
                        />
                        <button 
                          type="button" 
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                        >
                          {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Problem Set Overview */}
              <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-4 shadow-xl">
                <div className="flex items-center justify-between pb-2 border-b border-white/[0.05]">
                  <h3 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center gap-2">
                    <Zap size={14} className="text-amber-400" /> Challenge Set ({fields.length} Problems)
                  </h3>
                  <span className="text-xs font-mono text-amber-400 font-bold">{totalPoints} PTS TOTAL</span>
                </div>

                <div className="space-y-3">
                  {fields.map((field, index) => {
                    const pid = watchProblems[index]?.problemId;
                    const prob = availableProblems.find(p => p._id === pid);

                    return (
                      <div 
                        key={field.id} 
                        className="flex items-center justify-between bg-white/[0.02] border border-white/5 rounded-2xl p-3.5"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center font-mono font-bold text-xs text-white/60">
                            {String.fromCharCode(65 + index)}
                          </span>
                          <div>
                            <p className="text-xs font-bold text-white uppercase">{prob?.title || "Assigned Problem"}</p>
                            <p className="text-[10px] text-white/30 font-mono">ID: {pid}</p>
                          </div>
                        </div>

                        <span className="text-xs font-mono font-bold text-amber-400 px-3 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20">
                          {watchProblems[index]?.points || 100} PTS
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Submit Button */}
              {!isStartedOrEnded && (
                <button 
                  type="submit" 
                  disabled={isSubmitting} 
                  className="w-full py-4 bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-400 text-black text-xs font-black tracking-[0.25em] uppercase rounded-2xl shadow-xl shadow-amber-500/20 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="animate-spin" size={16} />
                      <span>Synchronizing Changes...</span>
                    </>
                  ) : (
                    <>
                      <Edit3 size={16} />
                      <span>Confirm Arena Modifications</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              )}
            </fieldset>
          </form>
        </motion.div>
      )}
    </div>
  );
};

export default UpdateContest;
