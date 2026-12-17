import { useState, useEffect, useMemo, useRef } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import axiosClient from '../../utils/axiosClient';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { 
  Edit3, RefreshCw, Trophy, Trash2, Search, X, UserPlus, Check, 
  XCircle, Loader2, Calendar, Users, ShieldAlert, CheckCircle2, 
  AlertCircle, AlertTriangle, Clock, Rocket, Sparkles, Layers,
  ChevronRight, ArrowRight, Lock
} from 'lucide-react';

const hackathonSchema = z.object({
  title: z.string().min(3, 'Title must contain at least 3 characters'),
  description: z.string().min(5, 'Instruction set/description cannot be empty'),
  startTime: z.string().min(1, 'Activation timestamp is required'),
  endTime: z.string().min(1, 'Termination timestamp is required'),
  registrationDeadline: z.string().min(1, 'Entry cutoff deadline is required'),
  minTeamSize: z.coerce.number().min(1, 'Minimum 1 builder per squad').max(50, 'Max squad limit is 50'),
  maxTeamSize: z.coerce.number().min(1, 'Maximum 1 builder per squad').max(50, 'Max squad limit is 50'),
  judges: z.array(z.string()).min(1, 'Authorize at least one evaluator (Judge)'),
  tracks: z.array(
    z.object({
      title: z.string().min(1, 'Track title required'),
      description: z.string().min(1, 'Track focus area required'),
      prizes: z.string().min(1, 'Reward allocation details required')
    })
  ).min(1, 'Define at least one incentive track')
}).refine(data => Number(data.maxTeamSize) >= Number(data.minTeamSize), {
  message: "Max squad size cannot be less than min squad size",
  path: ["maxTeamSize"]
});

const UpdateHackathon = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [hackathons, setHackathons] = useState([]);
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  // Judge autocomplete search states
  const [judgeSearchTerm, setJudgeSearchTerm] = useState('');
  const [judgeSearchResults, setJudgeSearchResults] = useState([]);
  const [isSearchingJudges, setIsSearchingJudges] = useState(false);
  const [showJudgeDropdown, setShowJudgeDropdown] = useState(false);
  const [selectedJudges, setSelectedJudges] = useState([]);
  const dropdownRef = useRef(null);

  const { 
    register, 
    control, 
    handleSubmit, 
    reset, 
    watch, 
    setValue,
    formState: { isSubmitting, errors } 
  } = useForm({
    resolver: zodResolver(hackathonSchema),
    defaultValues: {
      title: '',
      description: '',
      startTime: '',
      endTime: '',
      registrationDeadline: '',
      minTeamSize: 1,
      maxTeamSize: 4,
      judges: [],
      tracks: []
    }
  });

  const { fields: trackFields, append: appendTrack, remove: removeTrack } = useFieldArray({
    control,
    name: "tracks"
  });

  const currentJudgeIds = watch('judges') || [];

  const loadHackathons = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get('/hackathon/all');
      const list = Array.isArray(res.data) ? res.data : (res.data?.hackathons || []);
      setHackathons(list);
    } catch (err) {
      console.error("Failed to load hackathons:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHackathons();
  }, []);

  // Filter hackathons for directory search view
  const filteredHackathons = useMemo(() => {
    if (!searchTerm.trim()) return hackathons;
    const q = searchTerm.toLowerCase();
    return hackathons.filter(h => 
      h.title?.toLowerCase().includes(q) ||
      h._id?.toLowerCase().includes(q) ||
      h.slug?.toLowerCase().includes(q)
    );
  }, [hackathons, searchTerm]);

  // Check if hackathon has started or ended (timings cannot be altered on backend)
  const isStartedOrEnded = useMemo(() => {
    if (!selectedHackathon) return false;
    const now = Date.now();
    const start = new Date(selectedHackathon.startTime).getTime();
    return now >= start;
  }, [selectedHackathon]);

  // Debounced search for evaluator identities
  useEffect(() => {
    const searchJudges = async () => {
      if (judgeSearchTerm.trim().length < 2) {
        setJudgeSearchResults([]);
        setIsSearchingJudges(false);
        return;
      }
      setIsSearchingJudges(true);
      setShowJudgeDropdown(true);
      try {
        const res = await axiosClient.get(`/user/search?q=${judgeSearchTerm}`);
        setJudgeSearchResults(Array.isArray(res.data) ? res.data : []);
      } catch (e) {
        console.error("Judge lookup failed", e);
      } finally {
        setIsSearchingJudges(false);
      }
    };
    const debounceId = setTimeout(searchJudges, 300);
    return () => clearTimeout(debounceId);
  }, [judgeSearchTerm]);

  // Close judge dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowJudgeDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Format local ISO datetime for datetime-local input
  const toLocalISO = (d) => {
    if (!d) return '';
    const date = new Date(d);
    if (isNaN(date.getTime())) return '';
    const pad = (n) => n.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  const handleSelectHackathon = (hack) => {
    setSelectedHackathon(hack);
    setFeedback(null);

    const populatedJudges = Array.isArray(hack.judges) ? hack.judges : [];
    setSelectedJudges(populatedJudges);

    reset({
      title: hack.title || '',
      description: hack.description || '',
      startTime: toLocalISO(hack.startTime),
      endTime: toLocalISO(hack.endTime),
      registrationDeadline: toLocalISO(hack.registrationDeadline),
      minTeamSize: hack.minTeamSize || 1,
      maxTeamSize: hack.maxTeamSize || 4,
      judges: populatedJudges.map(j => (j._id ? j._id : j)),
      tracks: Array.isArray(hack.tracks) && hack.tracks.length > 0 ? hack.tracks.map(t => ({
        title: t.title || '',
        description: t.description || '',
        prizes: t.prizes || ''
      })) : [{ title: '', description: '', prizes: '' }]
    });
  };

  const addJudge = (user) => {
    if (currentJudgeIds.includes(user._id)) return;
    setValue('judges', [...currentJudgeIds, user._id], { shouldValidate: true });
    setSelectedJudges([...selectedJudges, user]);
    setJudgeSearchTerm('');
    setShowJudgeDropdown(false);
  };

  const removeJudge = (id) => {
    setValue('judges', currentJudgeIds.filter(jid => jid !== id), { shouldValidate: true });
    setSelectedJudges(selectedJudges.filter(j => (j._id || j) !== id));
  };

  const onSubmit = async (data) => {
    if (!selectedHackathon) return;
    setFeedback(null);

    try {
      const payload = {
        title: data.title.trim(),
        description: data.description.trim(),
        minTeamSize: Number(data.minTeamSize),
        maxTeamSize: Number(data.maxTeamSize),
        judges: data.judges || [],
        tracks: (data.tracks || []).map(t => ({
          title: t.title.trim(),
          description: t.description.trim(),
          prizes: t.prizes.trim()
        }))
      };

      // Only include timestamps if the hackathon has not yet started
      if (!isStartedOrEnded) {
        payload.startTime = new Date(data.startTime).toISOString();
        payload.endTime = new Date(data.endTime).toISOString();
        payload.registrationDeadline = new Date(data.registrationDeadline).toISOString();
      }

      const res = await axiosClient.patch(`/hackathon/update/${selectedHackathon._id}`, payload);
      const successMsg = res.data?.message || 'Hackathon parameters and protocols updated successfully!';
      setFeedback({
        type: 'success',
        message: successMsg
      });
      toast.success(successMsg, { icon: '🚀' });

      // Refresh list
      await loadHackathons();
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data || "Unable to update hackathon";
      setFeedback({
        type: 'error',
        message: errMsg
      });
      toast.error(errMsg);
    }
  };

  return (
    <div className="nav-font max-w-4xl mx-auto space-y-6 pb-20 pt-6 px-4">
      
      {/* Header */}
      <div className="flex items-center justify-between pb-6 border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-tr from-amber-500/20 to-yellow-500/10 rounded-2xl border border-amber-500/30 text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.15)]">
            <Edit3 size={24} strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight uppercase">
              Modify <span className="bg-gradient-to-r from-amber-400 to-yellow-400 bg-clip-text text-transparent">Hackathon</span>
            </h2>
            <p className="text-xs text-white/40 tracking-wider font-normal">
              Search and select a hackathon to reconfigure directives, mission timelines, judges, and bounty tracks
            </p>
          </div>
        </div>

        <button 
          onClick={loadHackathons}
          disabled={loading}
          title="Reload hackathons"
          className="p-2.5 bg-white/[0.03] hover:bg-white/10 text-white/50 hover:text-white rounded-xl border border-white/5 transition-all cursor-pointer"
        >
          <RefreshCw size={15} className={loading ? 'animate-spin text-amber-400' : ''} />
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

      {!selectedHackathon ? (
        /* PART 1: SEARCH & SELECT DIRECTORY VIEW */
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
              placeholder="Search by hackathon title or ID to modify..."
              className="w-full pl-11 pr-4 py-3.5 bg-white/[0.03] border border-white/10 rounded-2xl text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-amber-500/50 transition-all"
            />
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] font-bold text-white/30 uppercase tracking-widest">
              Available Hackathons ({filteredHackathons.length})
            </h4>

            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3">
                <Loader2 className="animate-spin text-amber-400" size={24} />
                <span className="text-xs text-white/40 uppercase tracking-widest font-bold">Loading hackathon catalog...</span>
              </div>
            ) : filteredHackathons.length > 0 ? (
              <div className="grid gap-3 max-h-[520px] overflow-y-auto pr-1">
                {filteredHackathons.map((hack) => {
                  const now = Date.now();
                  const s = new Date(hack.startTime).getTime();
                  const e = new Date(hack.endTime).getTime();
                  const status = now < s ? 'UPCOMING' : now >= e ? 'ENDED' : 'LIVE';

                  return (
                    <div
                      key={hack._id}
                      onClick={() => handleSelectHackathon(hack)}
                      className="group p-4 sm:p-5 bg-white/[0.02] border border-white/5 hover:border-amber-500/40 rounded-2xl transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-[0_0_25px_rgba(245,158,11,0.1)]"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/30 group-hover:text-amber-400 group-hover:border-amber-500/30 transition-all shrink-0">
                          <Rocket size={18} />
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
                            <span className="text-[9px] text-white/40 uppercase font-mono">
                              Squads: {hack.minTeamSize}-{hack.maxTeamSize} Builders
                            </span>
                          </div>
                          
                          <h4 className="text-sm font-bold text-white uppercase group-hover:text-amber-300 transition-colors">
                            {hack.title}
                          </h4>
                          <p className="text-[10px] text-white/30 font-mono mt-0.5">
                            ID: {hack._id} • Starts {new Date(hack.startTime).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 self-end sm:self-center text-xs">
                        <div className="text-right">
                          <span className="text-[11px] font-mono text-white/40 block">
                            {hack.participantCount ?? hack.participants?.length ?? 0} Builders
                          </span>
                          <span className="text-[10px] font-mono text-amber-400/70 block">
                            {hack.tracks?.length || 0} Tracks
                          </span>
                        </div>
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
                  No hackathons found matching search criteria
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
              onClick={() => { setSelectedHackathon(null); setFeedback(null); }}
              className="text-white/40 hover:text-white text-xs font-bold uppercase tracking-widest transition-colors flex items-center gap-2 cursor-pointer"
            >
              <XCircle size={15} /> Back to Search
            </button>

            {/* Selected Hackathon Summary Pill */}
            <div className="flex items-center gap-2">
              <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${
                isStartedOrEnded 
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-400' 
                  : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
              }`}>
                {isStartedOrEnded ? 'Active/Concluded // Timings Locked' : 'Upcoming // Timings Modifiable'}
              </span>

              <span className="text-[10px] font-bold text-amber-400 uppercase bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
                Squad: {watch('minTeamSize')}-{watch('maxTeamSize')} Nodes
              </span>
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
                  Mission Timelines Locked
                </h4>
                <p className="text-xs text-rose-300/70 mt-1 leading-relaxed">
                  This hackathon has already reached its scheduled activation time. Backend integrity constraints prohibit 
                  modifying start and end dates once underway to protect builder submissions. You may still reconfigure 
                  descriptions, tracks, and evaluators.
                </p>
              </div>
            </div>
          )}

          {/* Edit Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            
            {/* Card 1: Core Directives */}
            <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-4 shadow-xl">
              <h3 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center gap-2">
                <Edit3 size={14} className="text-amber-400" /> Core Directives
              </h3>

              <div>
                <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                  Hackathon Title
                </label>
                <input 
                  {...register('title')} 
                  className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none focus:border-amber-500/50" 
                  placeholder="e.g. MedhaVerse Global Web3 & AI Hackathon"
                />
                {errors.title && <p className="text-rose-400 text-[10px] mt-1 font-mono">{errors.title.message}</p>}
              </div>

              <div>
                <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                  Instruction Set & Rules
                </label>
                <textarea 
                  {...register('description')} 
                  rows={4} 
                  className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none focus:border-amber-500/50" 
                  placeholder="Detailed guidelines, objectives, and evaluation criteria..."
                />
                {errors.description && <p className="text-rose-400 text-[10px] mt-1 font-mono">{errors.description.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
                    <Users size={12} className="text-amber-400" /> Min Squad Size
                  </label>
                  <input 
                    type="number"
                    min={1}
                    max={50}
                    {...register('minTeamSize')} 
                    className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none focus:border-amber-500/50" 
                  />
                  {errors.minTeamSize && <p className="text-rose-400 text-[10px] mt-1 font-mono">{errors.minTeamSize.message}</p>}
                </div>

                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
                    <Users size={12} className="text-amber-400" /> Max Squad Size
                  </label>
                  <input 
                    type="number"
                    min={1}
                    max={50}
                    {...register('maxTeamSize')} 
                    className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none focus:border-amber-500/50" 
                  />
                  {errors.maxTeamSize && <p className="text-rose-400 text-[10px] mt-1 font-mono">{errors.maxTeamSize.message}</p>}
                </div>
              </div>
            </div>

            {/* Card 2: Mission Timelines */}
            <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-4 shadow-xl">
              <h3 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center gap-2">
                <Clock size={14} className="text-cyan-400" /> Mission Timelines
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
                    <Calendar size={12} /> Activation Timestamp
                  </label>
                  <input 
                    type="datetime-local" 
                    disabled={isStartedOrEnded}
                    {...register('startTime')} 
                    className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-cyan-500/50 disabled:opacity-40 disabled:cursor-not-allowed" 
                  />
                  {errors.startTime && <p className="text-rose-400 text-[10px] mt-1 font-mono">{errors.startTime.message}</p>}
                </div>

                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
                    <Calendar size={12} /> Termination Timestamp
                  </label>
                  <input 
                    type="datetime-local" 
                    disabled={isStartedOrEnded}
                    {...register('endTime')} 
                    className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-cyan-500/50 disabled:opacity-40 disabled:cursor-not-allowed" 
                  />
                  {errors.endTime && <p className="text-rose-400 text-[10px] mt-1 font-mono">{errors.endTime.message}</p>}
                </div>

                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
                    <Clock size={12} /> Registration Deadline
                  </label>
                  <input 
                    type="datetime-local" 
                    {...register('registrationDeadline')} 
                    className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-cyan-500/50" 
                  />
                  {errors.registrationDeadline && <p className="text-rose-400 text-[10px] mt-1 font-mono">{errors.registrationDeadline.message}</p>}
                </div>
              </div>
            </div>

            {/* Card 3: Evaluation Committee */}
            <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-4 shadow-xl relative z-20">
              <h3 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center gap-2">
                <Users size={14} className="text-amber-400" /> Authorized Evaluators (Judges)
              </h3>

              {/* Judge Autocomplete Box */}
              <div className="relative" ref={dropdownRef}>
                <div className="flex items-center bg-white/[0.03] border border-white/10 rounded-xl px-3.5 focus-within:border-amber-500/50 transition-all">
                  <Search size={15} className="text-white/30 shrink-0" />
                  <input 
                    value={judgeSearchTerm} 
                    onChange={(e) => setJudgeSearchTerm(e.target.value)} 
                    className="w-full px-3 py-3 bg-transparent text-white text-xs placeholder:text-white/20 focus:outline-none" 
                    placeholder="Search judge by identity or email address..." 
                    autoComplete="off"
                  />
                  {isSearchingJudges && <Loader2 size={15} className="animate-spin text-amber-400" />}
                </div>

                <AnimatePresence>
                  {showJudgeDropdown && judgeSearchTerm.trim().length >= 2 && (
                    <motion.div 
                      initial={{ opacity: 0, y: -5 }} 
                      animate={{ opacity: 1, y: 0 }} 
                      exit={{ opacity: 0 }}
                      className="absolute w-full mt-2 bg-[#0c0d14] border border-white/20 rounded-2xl overflow-hidden z-50 shadow-[0_15px_40px_rgba(0,0,0,0.9)] max-h-56 overflow-y-auto"
                    >
                      {judgeSearchResults.length > 0 ? judgeSearchResults.map(user => {
                        const isAdded = currentJudgeIds.includes(user._id);
                        return (
                          <div 
                            key={user._id} 
                            onClick={() => !isAdded && addJudge(user)} 
                            className={`p-3.5 flex items-center justify-between border-b border-white/5 transition-colors ${
                              isAdded 
                                ? 'opacity-30 cursor-not-allowed bg-black/40' 
                                : 'hover:bg-amber-500/10 cursor-pointer bg-black/80'
                            }`}
                          >
                            <div className="text-xs text-white">
                              <p className="font-bold uppercase tracking-tight">{user.firstName} {user.lastName}</p>
                              <p className="text-[10px] text-white/40 font-mono">{user.emailId}</p>
                            </div>
                            {isAdded ? (
                              <Check size={16} className="text-emerald-400" />
                            ) : (
                              <UserPlus size={16} className="text-amber-400" />
                            )}
                          </div>
                        );
                      }) : (
                        <div className="p-4 text-center text-xs text-white/30 uppercase italic">
                          No matching evaluators found
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Selected Judge Chips */}
              <div className="flex flex-wrap gap-2 pt-2">
                {selectedJudges.map(judge => {
                  const jid = judge._id || judge;
                  const name = judge.firstName 
                    ? `${judge.firstName} ${judge.lastName || ''}` 
                    : `Judge [${String(jid).slice(-4)}]`;

                  return (
                    <div 
                      key={jid} 
                      className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-xl"
                    >
                      <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">
                        {name}
                      </span>
                      <button 
                        type="button" 
                        onClick={() => removeJudge(jid)}
                        className="text-amber-400/60 hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  );
                })}
                {selectedJudges.length === 0 && (
                  <span className="text-xs text-white/20 uppercase italic">
                    No evaluators currently assigned
                  </span>
                )}
              </div>
              {errors.judges && <p className="text-rose-400 text-[10px] mt-1 font-mono">{errors.judges.message}</p>}
            </div>

            {/* Card 4: Specialized Tracks & Bounties */}
            <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-4 shadow-xl relative z-10">
              <div className="flex items-center justify-between pb-2 border-b border-white/5">
                <h3 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center gap-2">
                  <Trophy size={14} className="text-amber-400" /> Specialized Tracks & Bounties ({trackFields.length})
                </h3>

                <button 
                  type="button" 
                  onClick={() => appendTrack({ title: '', description: '', prizes: '' })}
                  className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Trophy size={12} /> + Add Bounty Track
                </button>
              </div>

              <div className="space-y-4 pt-2">
                {trackFields.map((field, index) => (
                  <div 
                    key={field.id} 
                    className="p-5 bg-white/[0.02] border border-white/5 rounded-2xl space-y-3 relative group hover:border-amber-500/20 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">
                        Track #{index + 1}
                      </span>
                      {trackFields.length > 1 && (
                        <button 
                          type="button" 
                          onClick={() => removeTrack(index)} 
                          className="text-white/30 hover:text-rose-400 transition-colors p-1"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div>
                        <input 
                          {...register(`tracks.${index}.title`)} 
                          className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-amber-500/50" 
                          placeholder="Track Identifier (e.g. AI-Powered Developer Tooling)" 
                        />
                        {errors.tracks?.[index]?.title && (
                          <p className="text-rose-400 text-[9px] mt-1 font-mono">{errors.tracks[index].title.message}</p>
                        )}
                      </div>

                      <div>
                        <textarea 
                          {...register(`tracks.${index}.description`)} 
                          rows={2}
                          className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-amber-500/50" 
                          placeholder="Track focus area, technical expectations, and submission requirements..." 
                        />
                        {errors.tracks?.[index]?.description && (
                          <p className="text-rose-400 text-[9px] mt-1 font-mono">{errors.tracks[index].description.message}</p>
                        )}
                      </div>

                      <div>
                        <input 
                          {...register(`tracks.${index}.prizes`)} 
                          className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-emerald-400 placeholder:text-white/20 focus:outline-none focus:border-emerald-500/50" 
                          placeholder="Prize Pool Allocation (e.g. $5,000 USD + Cloud Credits)" 
                        />
                        {errors.tracks?.[index]?.prizes && (
                          <p className="text-rose-400 text-[9px] mt-1 font-mono">{errors.tracks[index].prizes.message}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {errors.tracks && typeof errors.tracks.message === 'string' && (
                <p className="text-rose-400 text-[10px] mt-1 font-mono">{errors.tracks.message}</p>
              )}
            </div>

            {/* Submit Action */}
            <button 
              type="submit" 
              disabled={isSubmitting} 
              className="w-full py-4 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black font-black uppercase text-xs tracking-wider rounded-2xl flex justify-center items-center gap-2 shadow-[0_0_30px_rgba(245,158,11,0.25)] transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin" size={16} />
                  <span>Syncing Modifications...</span>
                </>
              ) : (
                <>
                  <Edit3 size={16} />
                  <span>Confirm Hackathon Modifications</span>
                </>
              )}
            </button>
          </form>
        </motion.div>
      )}
    </div>
  );
};

export default UpdateHackathon;
