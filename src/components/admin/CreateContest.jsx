import { useEffect, useState, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import axiosClient from '../../utils/axiosClient';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { 
  Trophy, Plus, Trash2, Zap, Lock, Unlock, Calendar, 
  Clock, ShieldAlert, CheckCircle2, AlertCircle, Eye, EyeOff, 
  Sparkles, Layers, ArrowRight, Loader2
} from 'lucide-react';

const contestSchema = z.object({
  title: z.string().trim()
    .min(3, 'Contest title must contain at least 3 characters')
    .max(100, 'Contest title cannot exceed 100 characters'),
  description: z.string().trim()
    .min(10, 'Description must be at least 10 characters')
    .max(2000, 'Description cannot exceed 2000 characters'),
  startTime: z.string().min(1, 'Start time is required'),
  endTime: z.string().min(1, 'End time is required'),
  isPrivate: z.boolean().default(false),
  password: z.string().optional(),
  problems: z.array(z.object({
    problemId: z.string().min(1, 'Please select a challenge'),
    points: z.coerce.number().int().min(1, 'Points must be at least 1')
  })).min(1, 'Contest must contain at least one problem')
}).superRefine((data, ctx) => {
  const start = new Date(data.startTime).getTime();
  const end = new Date(data.endTime).getTime();
  const now = Date.now();

  if (isNaN(start)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Invalid start time', path: ['startTime'] });
  } else if (start <= now) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Contest start time must be in the future', path: ['startTime'] });
  }

  if (isNaN(end)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Invalid end time', path: ['endTime'] });
  } else if (end <= start) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'End time must be after start time', path: ['endTime'] });
  }

  if (data.isPrivate) {
    if (!data.password || data.password.trim().length < 8) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Password must be at least 8 characters for private arenas', path: ['password'] });
    } else if (data.password.length > 72) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Password cannot exceed 72 characters', path: ['password'] });
    }
  }

  // Duplicate problem IDs check
  const ids = data.problems.map(p => p.problemId).filter(Boolean);
  if (new Set(ids).size !== ids.length) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Duplicate problems are not allowed in the arena', path: ['problems'] });
  }
});

const CreateContest = () => {
  const [availableProblems, setAvailableProblems] = useState([]);
  const [loadingProblems, setLoadingProblems] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const { 
    register, 
    control, 
    handleSubmit, 
    reset, 
    watch, 
    setValue,
    formState: { errors, isSubmitting } 
  } = useForm({
    resolver: zodResolver(contestSchema),
    defaultValues: { 
      isPrivate: false, 
      password: '',
      problems: [{ problemId: '', points: 100 }] 
    }
  });

  const { fields, append, remove } = useFieldArray({ control, name: "problems" });

  const watchIsPrivate = watch('isPrivate');
  const watchStartTime = watch('startTime');
  const watchEndTime = watch('endTime');
  const watchProblems = watch('problems') || [];

  useEffect(() => {
    const fetchProblems = async () => {
      try {
        setLoadingProblems(true);
        const res = await axiosClient.get('/problem/getAllProblems');
        const list = Array.isArray(res.data) ? res.data : (res.data?.problems || []);
        setAvailableProblems(list);
      } catch (err) {
        console.error("Failed to load problems:", err);
      } finally {
        setLoadingProblems(false);
      }
    };
    fetchProblems();
  }, []);

  // Compute calculated duration
  const durationText = useMemo(() => {
    if (!watchStartTime || !watchEndTime) return null;
    const s = new Date(watchStartTime).getTime();
    const e = new Date(watchEndTime).getTime();
    if (isNaN(s) || isNaN(e) || e <= s) return null;
    const diffMs = e - s;
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  }, [watchStartTime, watchEndTime]);

  // Compute total points pool
  const totalPoints = useMemo(() => {
    return watchProblems.reduce((acc, curr) => acc + (Number(curr?.points) || 0), 0);
  }, [watchProblems]);

  // Set quick end time preset
  const setQuickDuration = (hours) => {
    const start = watchStartTime ? new Date(watchStartTime) : new Date(Date.now() + 15 * 60 * 1000);
    const end = new Date(start.getTime() + hours * 60 * 60 * 1000);
    
    // Format to local ISO datetime string (YYYY-MM-DDTHH:MM)
    const formatLocal = (d) => {
      const pad = (n) => n.toString().padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    setValue('startTime', formatLocal(start), { shouldValidate: true });
    setValue('endTime', formatLocal(end), { shouldValidate: true });
  };

  const onSubmit = async (data) => {
    setFeedback(null);
    try {
      const payload = {
        title: data.title.trim(),
        description: data.description.trim(),
        startTime: new Date(data.startTime).toISOString(),
        endTime: new Date(data.endTime).toISOString(),
        isPrivate: !!data.isPrivate,
        password: data.isPrivate ? data.password : undefined,
        problems: data.problems.map(p => ({
          problemId: p.problemId,
          points: Number(p.points)
        }))
      };

      const res = await axiosClient.post('/contest/createContest', payload);
      const successMsg = res.data?.message || 'Arena protocol initialized and broadcasted successfully!';
      setFeedback({
        type: 'success',
        message: successMsg
      });
      toast.success(successMsg, { icon: '🏆' });

      reset({
        title: '',
        description: '',
        startTime: '',
        endTime: '',
        isPrivate: false,
        password: '',
        problems: [{ problemId: '', points: 100 }]
      });
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.response?.data || "Unable to broadcast arena protocol";
      setFeedback({
        type: 'error',
        message: errorMsg
      });
      toast.error(errorMsg);
    }
  };

  return (
    <div className="nav-font max-w-4xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between pb-6 border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-tr from-amber-500/20 to-orange-500/10 rounded-2xl border border-amber-500/30 text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.15)]">
            <Trophy size={26} strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight uppercase">
              Initialize <span className="bg-gradient-to-r from-amber-400 to-orange-400 bg-clip-text text-transparent">Arena</span>
            </h2>
            <p className="text-xs text-white/40 tracking-wider font-normal">
              Deploy timed algorithmic competitions with cryptographic security and scoring directives
            </p>
          </div>
        </div>

        {totalPoints > 0 && (
          <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-xs font-black">
            <Zap size={14} />
            <span>{totalPoints} PTS TOTAL</span>
          </div>
        )}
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

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        
        {/* Section 1: Core Parameters */}
        <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-5 shadow-xl">
          <h3 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center gap-2">
            <Layers size={14} className="text-cyan-400" /> General Parameters
          </h3>

          {/* Title */}
          <div>
            <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
              Arena Title <span className="text-rose-400">*</span>
            </label>
            <input 
              {...register('title')} 
              placeholder="e.g. Weekly Algorithmic Clash #42" 
              className={`w-full px-4 py-3 bg-white/[0.03] border rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none transition-all ${
                errors.title ? 'border-rose-500/50 focus:border-rose-500' : 'border-white/10 focus:border-cyan-500/50'
              }`}
            />
            {errors.title && <p className="text-[10px] text-rose-400 mt-1 font-medium">{errors.title.message}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
              Rules & Directives <span className="text-rose-400">*</span>
            </label>
            <textarea 
              {...register('description')} 
              rows={3} 
              placeholder="Outline the scoring system, penalty rules, and arena guidelines..." 
              className={`w-full px-4 py-3 bg-white/[0.03] border rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none transition-all ${
                errors.description ? 'border-rose-500/50 focus:border-rose-500' : 'border-white/10 focus:border-cyan-500/50'
              }`}
            />
            {errors.description && <p className="text-[10px] text-rose-400 mt-1 font-medium">{errors.description.message}</p>}
          </div>

          {/* Time Sequence */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider">
                Arena Time Sequence (Local Time) <span className="text-rose-400">*</span>
              </label>
              {durationText && (
                <span className="text-[10px] font-mono text-cyan-400 font-bold bg-cyan-500/10 px-2.5 py-0.5 rounded-lg border border-cyan-500/20">
                  Duration: {durationText}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[9px] font-bold text-white/30 uppercase mb-1 block">Start Time</label>
                <div className="relative">
                  <Calendar size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
                  <input 
                    type="datetime-local" 
                    {...register('startTime')} 
                    className={`w-full pl-10 pr-4 py-2.5 bg-white/[0.03] border rounded-xl text-xs text-white focus:outline-none ${
                      errors.startTime ? 'border-rose-500/50' : 'border-white/10 focus:border-cyan-500/50'
                    }`}
                  />
                </div>
                {errors.startTime && <p className="text-[10px] text-rose-400 mt-1 font-medium">{errors.startTime.message}</p>}
              </div>

              <div>
                <label className="text-[9px] font-bold text-white/30 uppercase mb-1 block">End Time</label>
                <div className="relative">
                  <Clock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
                  <input 
                    type="datetime-local" 
                    {...register('endTime')} 
                    className={`w-full pl-10 pr-4 py-2.5 bg-white/[0.03] border rounded-xl text-xs text-white focus:outline-none ${
                      errors.endTime ? 'border-rose-500/50' : 'border-white/10 focus:border-cyan-500/50'
                    }`}
                  />
                </div>
                {errors.endTime && <p className="text-[10px] text-rose-400 mt-1 font-medium">{errors.endTime.message}</p>}
              </div>
            </div>

            {/* Quick Duration Presets */}
            <div className="flex items-center gap-2 mt-3">
              <span className="text-[9px] text-white/30 font-bold uppercase tracking-wider">Presets:</span>
              {[1, 2, 3, 24].map((hours) => (
                <button
                  key={hours}
                  type="button"
                  onClick={() => setQuickDuration(hours)}
                  className="px-2.5 py-1 bg-white/[0.03] hover:bg-white/[0.08] text-white/50 hover:text-white border border-white/5 rounded-lg text-[10px] font-mono transition-all"
                >
                  +{hours}h
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Section 2: Privacy & Security */}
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
                  Sector Access Key (Password) <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <input 
                    type={showPassword ? 'text' : 'password'}
                    {...register('password')}
                    placeholder="Minimum 8 characters..."
                    className={`w-full px-4 py-2.5 pr-10 bg-white/[0.03] border rounded-xl text-xs text-white focus:outline-none font-mono ${
                      errors.password ? 'border-rose-500/50' : 'border-amber-500/30 focus:border-amber-500'
                    }`}
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                  >
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                {errors.password && <p className="text-[10px] text-rose-400 mt-1 font-medium">{errors.password.message}</p>}
                <p className="text-[9px] text-white/30 mt-1">This key will be required by competitors at the registration gate.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Section 3: Problem Set Builder */}
        <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-4 shadow-xl">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.05]">
            <div>
              <h3 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center gap-2">
                <Zap size={14} className="text-amber-400" /> Challenge Directives ({fields.length})
              </h3>
              <p className="text-[11px] text-white/40">Select verified problems and assign point allocations</p>
            </div>

            <button 
              type="button" 
              onClick={() => append({ problemId: '', points: 100 })} 
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/20 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
            >
              <Plus size={13} />
              <span>Add Challenge</span>
            </button>
          </div>

          {errors.problems && typeof errors.problems.message === 'string' && (
            <p className="text-[11px] text-rose-400 font-medium bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/20">
              {errors.problems.message}
            </p>
          )}

          <div className="space-y-3 pt-2">
            {fields.map((field, index) => {
              const selectedProblemId = watchProblems[index]?.problemId;
              const selectedProblem = availableProblems.find(p => p._id === selectedProblemId);

              return (
                <div 
                  key={field.id} 
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-white/[0.02] border border-white/5 rounded-2xl p-3.5 transition-all hover:border-white/10"
                >
                  <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center font-mono font-bold text-xs text-white/60 shrink-0">
                    {String.fromCharCode(65 + index)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <select 
                      {...register(`problems.${index}.problemId`)} 
                      className={`w-full bg-[#050508] border rounded-xl px-3 py-2 text-xs text-white focus:outline-none ${
                        errors.problems?.[index]?.problemId ? 'border-rose-500/50' : 'border-white/10 focus:border-cyan-500/40'
                      }`}
                    >
                      <option value="" className="bg-black text-white/40">Choose Algorithmic Problem...</option>
                      {availableProblems.map(p => (
                        <option key={p._id} value={p._id} className="bg-black text-white">
                          [{p.difficulty?.toUpperCase()}] {p.title}
                        </option>
                      ))}
                    </select>
                    {errors.problems?.[index]?.problemId && (
                      <p className="text-[9px] text-rose-400 mt-1 font-medium">{errors.problems[index].problemId.message}</p>
                    )}
                  </div>

                  {/* Points Input */}
                  <div className="flex items-center gap-2">
                    <div className="relative w-24">
                      <input 
                        type="number" 
                        {...register(`problems.${index}.points`, { valueAsNumber: true })} 
                        placeholder="Points"
                        className="w-full bg-[#050508] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono font-bold text-amber-400 text-right focus:outline-none focus:border-amber-500/40"
                      />
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-white/30 uppercase">PTS</span>
                    </div>

                    <button 
                      type="button" 
                      onClick={() => remove(index)} 
                      disabled={fields.length === 1}
                      title="Remove challenge"
                      className="p-2 text-white/30 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all disabled:opacity-20 cursor-pointer"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Submit Button */}
        <button 
          type="submit" 
          disabled={isSubmitting} 
          className="w-full py-4 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-400 text-black text-xs font-black tracking-[0.25em] uppercase rounded-2xl shadow-xl shadow-amber-500/20 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="animate-spin" size={16} />
              <span>Broadcasting Arena Protocol...</span>
            </>
          ) : (
            <>
              <Sparkles size={16} />
              <span>Initialize & Broadcast Arena</span>
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default CreateContest;
