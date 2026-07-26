import { useState, useEffect, useRef } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import axiosClient from '../../utils/axiosClient';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, Edit3, Trophy, Trash2, Search, X, UserPlus, Check } from 'lucide-react';

const hackathonSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description cannot be empty'),
  startTime: z.string().min(1, 'Activation time required'),
  endTime: z.string().min(1, 'Termination time required'),
  registrationDeadline: z.string().min(1, 'Deadline required'),
  minTeamSize: z.number({ invalid_type_error: 'Must be a number' }).min(1),
  maxTeamSize: z.number({ invalid_type_error: 'Must be a number' }).min(1),
  judges: z.array(z.string()).min(1, 'At least one judge required'),
  tracks: z.array(
    z.object({
      title: z.string().min(1, 'Title required'),
      description: z.string().min(1, 'Description required'),
      prizes: z.string().min(1, 'Prize info required')
    })
  ).min(1, 'At least one track required')
});

const UpdateHackathon = () => {
  const [hackathons, setHackathons] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedJudges, setSelectedJudges] = useState([]); 
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const { register, control, handleSubmit, reset, setValue, watch, formState: { isSubmitting, errors } } = useForm({
    resolver: zodResolver(hackathonSchema)
  });

  const { fields, append, remove } = useFieldArray({ control, name: "tracks" });
  const currentJudgeIds = watch('judges') || [];

  useEffect(() => {
    // Note: Backend getAllHackathons must .populate('judges') to show names initially
    axiosClient.get('/hackathon/all').then(res => setHackathons(res.data));
  }, []);

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchTerm.trim().length > 1) {
        try {
          const res = await axiosClient.get(`/user/search?q=${searchTerm}`);
          setSearchResults(res.data);
        } catch (e) { console.error("Search failed"); }
      } else { setSearchResults([]); }
    }, 300);
    return () => clearTimeout(delayDebounceFn);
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

  const handleSelect = (id) => {
    const hack = hackathons.find(h => h._id === id);
    if (hack) {
      setSelectedId(id);
      const populatedJudges = hack.judges || [];
      setSelectedJudges(populatedJudges); 
      
      reset({
        title: hack.title,
        description: hack.description,
        startTime: new Date(hack.startTime).toISOString().slice(0, 16),
        endTime: new Date(hack.endTime).toISOString().slice(0, 16),
        registrationDeadline: new Date(hack.registrationDeadline).toISOString().slice(0, 16),
        minTeamSize: hack.minTeamSize,
        maxTeamSize: hack.maxTeamSize,
        judges: populatedJudges.map(j => (j._id ? j._id : j)),
        tracks: hack.tracks || []
      });
    }
  };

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
    try {
      await axiosClient.patch(`/hackathon/update/${selectedId}`, data);
      alert("Hackathon Protocol Updated!");
      const res = await axiosClient.get('/hackathon/all');
      setHackathons(res.data);
    } catch (err) { alert(err.response?.data || err.message); }
  };

  return (
    <div className="nav-font space-y-6">
      <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
        <label className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mb-4 block">Select Event</label>
        <select value={selectedId} onChange={(e) => handleSelect(e.target.value)} className="w-full px-4 py-3 bg-black border border-white/10 rounded-xl text-white outline-none focus:border-amber-500 mb-8 font-bold">
           <option value="">Choose Protocol...</option>
           {hackathons.map(h => <option key={h._id} value={h._id} className="bg-black">{h.title}</option>)}
        </select>

        {selectedId && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
             {/* General Meta */}
             <div className="space-y-4">
                <div>
                   <input {...register('title')} className="w-full px-4 py-2 bg-black border border-white/10 rounded-lg text-white outline-none focus:border-amber-500" placeholder="Title" />
                   {errors.title && <p className="text-red-500 text-[9px] mt-1 uppercase font-bold ml-1">{errors.title.message}</p>}
                </div>
                <div>
                   <textarea {...register('description')} rows={3} className="w-full px-4 py-2 bg-black border border-white/10 rounded-lg text-white outline-none focus:border-amber-500" placeholder="Description" />
                   {errors.description && <p className="text-red-500 text-[9px] mt-1 uppercase font-bold ml-1">{errors.description.message}</p>}
                </div>
             </div>
             
             {/* EVALUATION COMMITTEE - Fixed Stacking order */}
             <div className="bg-white/[0.02] p-4 rounded-xl border border-white/5 relative z-[100] overflow-visible">
                <label className="text-[10px] font-bold text-white/40 uppercase mb-3 block tracking-widest">Authorized Evaluators</label>
                
                {/* Search Box Wrapper - Higher Z-Index */}
                <div className="relative mb-4 z-[110]" ref={dropdownRef}>
                    <div className="flex items-center bg-black border border-white/10 rounded-lg px-3">
                        <Search size={14} className="text-white/20"/>
                        <input 
                          value={searchTerm} 
                          onChange={(e) => {setSearchTerm(e.target.value); setShowDropdown(true);}} 
                          className="bg-transparent w-full p-2 text-xs text-white outline-none" 
                          placeholder="Search judge by name or emailId..." 
                          autoComplete="off"
                        />
                    </div>
                    
                    <AnimatePresence>
                        {showDropdown && searchTerm.trim().length > 1 && (
                            <motion.div 
                              initial={{ opacity: 0, y: -5 }} 
                              animate={{ opacity: 1, y: 0 }} 
                              exit={{ opacity: 0 }}
                              className="absolute w-full mt-2 bg-[#0a0a0c] border border-white/20 rounded-xl overflow-hidden z-[200] shadow-[0_10px_40px_rgba(0,0,0,0.8)]"
                            >
                                {searchResults.length > 0 ? searchResults.map(user => {
                                    const isAdded = currentJudgeIds.includes(user._id);
                                    return (
                                        <div 
                                          key={user._id} 
                                          onClick={() => !isAdded && addJudge(user)} 
                                          className={`p-3 flex items-center justify-between border-b border-white/5 bg-black transition-colors ${isAdded ? 'opacity-30 cursor-not-allowed' : 'hover:bg-white/5 cursor-pointer'}`}
                                        >
                                            <div className="text-[10px] text-white">
                                                <p className="font-bold uppercase tracking-tight">{user.firstName} {user.lastName}</p>
                                                <p className="opacity-40 italic">{user.emailId}</p>
                                            </div>
                                            {isAdded ? <Check size={14} className="text-emerald-500" /> : <UserPlus size={14} className="text-amber-500" />}
                                        </div>
                                    )
                                }) : (
                                    <div className="p-4 text-center text-[10px] text-white/20 uppercase italic">Identity not found</div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
                
                {/* Chip Area - Lower Z-Index so dropdown goes OVER it */}
                <div className="flex flex-wrap gap-2 relative z-10">
                    {selectedJudges.map(judge => (
                        <div key={judge._id} className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-md">
                            <span className="text-[9px] font-bold text-amber-500 uppercase">
                                {judge.firstName} {judge.lastName}
                            </span>
                            <button type="button" onClick={() => removeJudge(judge._id)}><X size={12} className="text-amber-500"/></button>
                        </div>
                    ))}
                    {selectedJudges.length === 0 && <span className="text-[9px] text-white/10 uppercase italic">No judges identified</span>}
                </div>
                {errors.judges && <p className="text-red-500 text-[9px] mt-2 uppercase font-bold ml-1">{errors.judges.message}</p>}
             </div>

             {/* Timelines */}
             <div className="grid grid-cols-3 gap-4 relative z-0">
                <div>
                   <label className="text-[8px] text-white/20 uppercase ml-1 block mb-1">Start</label>
                   <input type="datetime-local" {...register('startTime')} className="w-full bg-black border border-white/10 p-2 rounded-lg text-[10px] text-white outline-none" />
                   {errors.startTime && <p className="text-red-500 text-[8px] mt-1 font-bold uppercase">{errors.startTime.message}</p>}
                </div>
                <div>
                   <label className="text-[8px] text-white/20 uppercase ml-1 block mb-1">End</label>
                   <input type="datetime-local" {...register('endTime')} className="w-full bg-black border border-white/10 p-2 rounded-lg text-[10px] text-white outline-none" />
                   {errors.endTime && <p className="text-red-500 text-[8px] mt-1 font-bold uppercase">{errors.endTime.message}</p>}
                </div>
                <div>
                   <label className="text-[8px] text-white/20 uppercase ml-1 block mb-1">Deadline</label>
                   <input type="datetime-local" {...register('registrationDeadline')} className="w-full bg-black border border-white/10 p-2 rounded-lg text-[10px] text-white outline-none" />
                   {errors.registrationDeadline && <p className="text-red-500 text-[8px] mt-1 font-bold uppercase">{errors.registrationDeadline.message}</p>}
                </div>
             </div>

             {/* Tracks Area */}
             <div className="bg-white/[0.02] p-4 rounded-xl border border-white/5 relative z-0">
                <div className="flex justify-between mb-4">
                    <h3 className="text-[10px] font-bold text-white/40 uppercase tracking-widest flex items-center gap-2"><Trophy size={14}/> Tracks</h3>
                    <button type="button" onClick={() => append({ title: '', description: '', prizes: '' })} className="text-[10px] text-amber-500 uppercase font-black tracking-widest">+ Add Track</button>
                </div>
                {fields.map((field, index) => (
                  <div key={field.id} className="mb-4 bg-black/40 p-3 rounded-lg border border-white/5 relative">
                    <button type="button" onClick={() => remove(index)} className="absolute top-2 right-2 text-red-500/40 hover:text-red-500"><Trash2 size={14}/></button>
                    <div className="space-y-2">
                        <input {...register(`tracks.${index}.title`)} className="bg-transparent border-b border-white/10 w-full text-xs text-white outline-none py-1 focus:border-amber-500" placeholder="Track Name" />
                        {errors.tracks?.[index]?.title && <p className="text-red-500 text-[8px] font-bold uppercase">{errors.tracks[index].title.message}</p>}
                        
                        <textarea {...register(`tracks.${index}.description`)} className="bg-transparent border-b border-white/10 w-full text-[10px] text-white/60 outline-none focus:border-amber-500" placeholder="Description" rows={1} />
                        {errors.tracks?.[index]?.description && <p className="text-red-500 text-[8px] font-bold uppercase">{errors.tracks[index].description.message}</p>}
                        
                        <input {...register(`tracks.${index}.prizes`)} className="bg-transparent text-[10px] text-emerald-500 w-full outline-none" placeholder="Prizes" />
                        {errors.tracks?.[index]?.prizes && <p className="text-red-500 text-[8px] font-bold uppercase">{errors.tracks[index].prizes.message}</p>}
                    </div>
                  </div>
                ))}
             </div>

             <button type="submit" disabled={isSubmitting} className="w-full py-4 bg-amber-500 text-black font-black uppercase text-[11px] rounded-xl flex justify-center items-center gap-2 hover:bg-amber-600 transition-all shadow-lg shadow-amber-500/10">
                {isSubmitting ? <RefreshCw className="animate-spin" size={16}/> : <Edit3 size={16}/>}
                {isSubmitting ? 'Syncing...' : 'Confirm Changes'}
             </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default UpdateHackathon;