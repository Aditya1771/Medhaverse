import React, { useState, useEffect, useRef } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import axiosClient from '../../utils/axiosClient';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, Trash2, Rocket, Trophy, Calendar, 
  Users, Info, Gavel, Search, X, 
  Loader2, UserPlus, Check 
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

// 1. Zod Schema with specific statements
const hackathonSchema = z.object({
  title: z.string().min(1, 'Protocol identifier is required for broadcast'),
  description: z.string().min(1, 'Instruction set/description cannot be empty'),
  startTime: z.string().min(1, 'Activation timestamp is required'),
  endTime: z.string().min(1, 'Termination timestamp is required'),
  registrationDeadline: z.string().min(1, 'Entry cutoff deadline is required'),
  minTeamSize: z.number({ invalid_type_error: 'Min nodes must be a number' }).min(1, 'Minimum 1 node required'),
  maxTeamSize: z.number({ invalid_type_error: 'Max nodes must be a number' }).min(1, 'Maximum 1 node required'),
  judges: z.array(z.string()).min(1, 'Authorize at least one evaluator (Judge)'),
  tracks: z.array(
    z.object({
      title: z.string().min(1, 'Track title required'),
      description: z.string().min(1, 'Track focus area required'),
      prizes: z.string().min(1, 'Reward allocation details required')
    })
  ).min(1, 'Define at least one incentive track')
});

const CreateHackathon = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedJudges, setSelectedJudges] = useState([]);
  const dropdownRef = useRef(null);

  const { register, control, reset, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(hackathonSchema),
    defaultValues: {
      minTeamSize: 1, maxTeamSize: 4, judges: [],
      tracks: [{ title: '', description: '', prizes: '' }]
    }
  });

  const { fields: trackFields, append: appendTrack, remove: removeTrack } = useFieldArray({ control, name: 'tracks' });
  const currentJudgeIds = watch('judges');

  useEffect(() => {
    const searchUsers = async () => {
      if (searchTerm.trim().length < 2) {
        setSearchResults([]);
        setIsSearching(false);
        return;
      }
      setIsSearching(true);
      setShowDropdown(true);
      try {
        const res = await axiosClient.get(`/user/search?q=${searchTerm}`);
        setSearchResults(res.data);
      } catch (e) { console.error("Search failed", e); }
      finally { setIsSearching(false); }
    };
    const debounceId = setTimeout(searchUsers, 400);
    return () => clearTimeout(debounceId);
  }, [searchTerm]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const addJudge = (user) => {
    if (currentJudgeIds.includes(user._id)) return;
    setValue('judges', [...currentJudgeIds, user._id]);
    setSelectedJudges([...selectedJudges, user]);
    setSearchTerm('');
    setShowDropdown(false);
  };

  const removeJudge = (id) => {
    setValue('judges', currentJudgeIds.filter(jid => jid !== id));
    setSelectedJudges(selectedJudges.filter(j => j._id !== id));
  };

  const onSubmit = async (data) => {
    const tid = toast.loading("Deploying Protocol...");
    try {
      await axiosClient.post('/hackathon/create', data);
      toast.success('Hackathon Broadcasted Successfully!', { id: tid });
      reset();
      setSelectedJudges([]);
    } catch (error) {
      toast.error(error.response?.data?.message || error.response?.data || "Broadcast failed", { id: tid });
    }
  };

  const inputStyles = "w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white outline-none focus:border-cyan-500 transition-all text-sm";
  const labelStyles = "text-[9px] font-bold text-white/20 uppercase ml-1 block mb-1 tracking-widest";
  const sectionBase = "bg-white/[0.02] border border-white/10 rounded-2xl p-6";

  return (
    <div className="nav-font space-y-6 max-w-4xl mx-auto pb-20 pt-10 px-4">
      <Toaster position="bottom-right" />
      
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/20">
          <Rocket className="text-cyan-400" size={24} />
        </div>
        <h2 className="text-2xl font-bold text-white tracking-tight uppercase">Initialize Arena</h2>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        
        {/* Meta Section */}
        <div className={`${sectionBase} relative z-10`}>
          <div className="flex items-center gap-2 mb-4 text-cyan-500">
             <Info size={14} />
             <h3 className="text-[10px] font-bold uppercase tracking-widest text-white">Metadata_Buffer</h3>
          </div>
          <div className="space-y-4">
            <div>
              <input {...register('title')} className={inputStyles} placeholder="Protocol Title" />
              {errors.title && <p className="text-red-500 text-[9px] mt-1 uppercase font-bold">{errors.title.message}</p>}
            </div>
            <div>
              <textarea {...register('description')} rows={3} className={inputStyles} placeholder="Instruction Brief" />
              {errors.description && <p className="text-red-500 text-[9px] mt-1 uppercase font-bold">{errors.description.message}</p>}
            </div>
          </div>
        </div>

        {/* Evaluation Committee (FIXED Z-INDEX & INTERACTION) */}
        <div className={`${sectionBase} relative z-[100] overflow-visible`}>
          <div className="flex items-center gap-2 mb-4 text-amber-500">
             <Gavel size={14} />
             <h3 className="text-[10px] font-bold uppercase tracking-widest text-white">Evaluation_Committee</h3>
          </div>
          
          <div className="relative" ref={dropdownRef}>
            <div className="relative z-[110]">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20">
                {isSearching ? <Loader2 size={16} className="animate-spin text-cyan-500" /> : <Search size={16}/>}
              </div>
              <input 
                value={searchTerm}
                onFocus={() => setShowDropdown(true)}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`${inputStyles} pl-10 h-11 focus:ring-1 focus:ring-cyan-500/30`}
                placeholder="Search nodes by name or emailId..." 
                autoComplete="off"
              />
            </div>
            
            {/* Dropdown with high priority */}
            <AnimatePresence>
              {showDropdown && searchTerm.trim().length >= 2 && (
                <motion.div 
                  initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} 
                  className="absolute left-0 right-0 top-full mt-2 bg-[#0a0a0c] border border-white/20 rounded-xl overflow-hidden shadow-[0_15px_40px_rgba(0,0,0,0.9)] z-[200]"
                >
                  {searchResults.length > 0 ? (
                    <div className="max-h-60 overflow-y-auto custom-scrollbar">
                      {searchResults.map((user) => {
                        const isAdded = currentJudgeIds.includes(user._id);
                        return (
                          <div 
                            key={user._id} 
                            onClick={() => !isAdded && addJudge(user)}
                            className={`p-3 flex items-center justify-between border-b border-white/5 last:border-0 transition-colors ${isAdded ? 'opacity-30 cursor-not-allowed' : 'hover:bg-cyan-500/10 cursor-pointer bg-black/80'}`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-[10px] text-white/40 font-bold border border-white/5 uppercase">
                                {user.firstName?.[0] || '?'}{user.lastName?.[0] || ''}
                              </div>
                              <div>
                                <p className="text-xs font-bold text-white uppercase">{user.firstName} {user.lastName}</p>
                                <p className="text-[10px] text-white/40 font-mono">{user.emailId}</p>
                              </div>
                            </div>
                            {isAdded ? <Check size={14} className="text-emerald-500" /> : <UserPlus size={14} className="text-cyan-500" />}
                          </div>
                        );
                      })}
                    </div>
                  ) : !isSearching && (
                    <div className="p-4 text-center text-[10px] text-white/20 uppercase tracking-widest italic">Identity not found</div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* CHIPS ARE NOW BELOW THE SEARCH FLOW IN THE DOM */}
          <div className="flex flex-wrap gap-2 mt-4 relative z-10">
            {selectedJudges.map(judge => (
              <div key={judge._id} className="flex items-center gap-2 bg-white/5 border border-white/10 pl-3 pr-1 py-1 rounded-lg">
                <span className="text-[10px] font-bold text-cyan-400 uppercase">
                    {judge.firstName ? `${judge.firstName} ${judge.lastName}` : judge.emailId}
                </span>
                <button type="button" onClick={() => removeJudge(judge._id)} className="p-1 hover:text-red-500 text-white/20"><X size={12}/></button>
              </div>
            ))}
            {selectedJudges.length === 0 && <span className="text-[9px] text-white/10 uppercase italic">No evaluators authorized</span>}
          </div>
          {errors.judges && <p className="text-red-500 text-[9px] font-bold mt-2 uppercase">{errors.judges.message}</p>}
        </div>

        {/* Timeline & Squad Size */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-0">
           <div className={sectionBase}>
              <div className="flex items-center gap-2 mb-4 text-indigo-500"><Calendar size={14} /><h3 className="text-[10px] font-bold uppercase tracking-widest text-white">Timing_Sequence</h3></div>
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className={labelStyles}>Registration Deadline</label>
                  <input type="datetime-local" {...register('registrationDeadline')} className={inputStyles} />
                  {errors.registrationDeadline && <p className="text-red-500 text-[9px] uppercase font-bold">{errors.registrationDeadline.message}</p>}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className={labelStyles}>Start</label>
                    <input type="datetime-local" {...register('startTime')} className={inputStyles} />
                    {errors.startTime && <p className="text-red-500 text-[9px] uppercase font-bold">{errors.startTime.message}</p>}
                  </div>
                  <div className="space-y-1">
                    <label className={labelStyles}>End</label>
                    <input type="datetime-local" {...register('endTime')} className={inputStyles} />
                    {errors.endTime && <p className="text-red-500 text-[9px] uppercase font-bold">{errors.endTime.message}</p>}
                  </div>
                </div>
              </div>
           </div>

           <div className={sectionBase}>
              <div className="flex items-center gap-2 mb-4 text-emerald-500"><Users size={14} /><h3 className="text-[10px] font-bold uppercase tracking-widest text-white">Squad_Parameters</h3></div>
              <div className="space-y-3 pt-1">
                <div className="space-y-1">
                  <label className={labelStyles}>Min Nodes</label>
                  <input type="number" {...register('minTeamSize', { valueAsNumber: true })} className={inputStyles} />
                  {errors.minTeamSize && <p className="text-red-500 text-[9px] uppercase font-bold">{errors.minTeamSize.message}</p>}
                </div>
                <div className="space-y-1">
                  <label className={labelStyles}>Max Nodes</label>
                  <input type="number" {...register('maxTeamSize', { valueAsNumber: true })} className={inputStyles} />
                  {errors.maxTeamSize && <p className="text-red-500 text-[9px] uppercase font-bold">{errors.maxTeamSize.message}</p>}
                </div>
              </div>
           </div>
        </div>

        {/* Tracks */}
        <div className={`${sectionBase} relative z-0`}>
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2 text-rose-500"><Trophy size={14} /><h3 className="text-[10px] font-bold uppercase tracking-widest text-white">Incentive_Tracks</h3></div>
            <button type="button" onClick={() => appendTrack({ title: '', description: '', prizes: '' })} className="text-[9px] font-black uppercase px-3 py-1 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-lg hover:bg-rose-500 hover:text-black transition-all">+ Add Track</button>
          </div>

          <div className="space-y-4">
            {trackFields.map((field, index) => (
              <div key={field.id} className="p-4 bg-black/40 rounded-xl border border-white/5 relative border-l-2 border-l-rose-500/20">
                <button type="button" onClick={() => removeTrack(index)} className="absolute top-4 right-4 text-white/10 hover:text-rose-500"><Trash2 size={14}/></button>
                <div className="space-y-4">
                    <input {...register(`tracks.${index}.title`)} placeholder="Track Title" className="w-full bg-transparent border-b border-white/10 text-xs text-white pb-1 outline-none focus:border-rose-500 font-bold uppercase" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <textarea {...register(`tracks.${index}.description`)} placeholder="Focus area description..." className="w-full bg-black/20 border border-white/5 rounded-lg text-[11px] text-white/50 p-2 outline-none h-20 resize-none italic" />
                        <textarea {...register(`tracks.${index}.prizes`)} placeholder="Prize pool structure..." className="w-full bg-emerald-500/5 border border-emerald-500/10 rounded-lg text-[11px] text-emerald-400 p-2 outline-none h-20 resize-none font-mono" />
                    </div>
                </div>
              </div>
            ))}
            {errors.tracks && <p className="text-red-500 text-[9px] font-bold uppercase">{errors.tracks.message}</p>}
          </div>
        </div>

        <button type="submit" disabled={isSubmitting} className="w-full py-4 bg-gradient-to-r from-cyan-600 to-indigo-500 text-white text-[11px] font-black tracking-[0.2em] uppercase rounded-xl shadow-lg border border-white/20 active:scale-95 transition-all disabled:opacity-50">
          {isSubmitting ? 'Syncing_Broadcast...' : 'Broadcast Hackathon'}
        </button>
      </form>
    </div>
  );
};

export default CreateHackathon;