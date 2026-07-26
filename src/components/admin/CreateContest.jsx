import { useEffect, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import axiosClient from '../../utils/axiosClient';
import { Trophy, Plus, Trash2, Zap } from 'lucide-react';

const contestSchema = z.object({
  title: z.string().min(3, 'Title is too short'),
  description: z.string().min(1, 'Description is required'),
  startTime: z.string().min(1, 'Start time is required'),
  endTime: z.string().min(1, 'End time is required'),
  isPrivate: z.boolean().default(false),
  password: z.string().optional(),
  problems: z.array(z.object({
    problemId: z.string().min(1, 'Select a problem'),
    points: z.number().min(1, 'Points required')
  })).min(1, 'Add at least one problem')
});

const CreateContest = () => {
  const [availableProblems, setAvailableProblems] = useState([]);
  
  const { register, control, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(contestSchema),
    defaultValues: { isPrivate: false, problems: [{ problemId: '', points: 100 }] }
  });

  const { fields, append, remove } = useFieldArray({ control, name: "problems" });

  useEffect(() => {
    axiosClient.get('/problem/getAllProblems').then(res => setAvailableProblems(res.data));
  }, []);

  const onSubmit = async (data) => {
    try {
      await axiosClient.post('/contest/createContest', data);
      alert('Contest Broadcasted Successfully!');
      reset();
    } catch (error) {
      alert(error.response?.data || "Error creating contest");
    }
  };

  return (
    <div className="nav-font space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-amber-500/10 rounded-lg border border-amber-500/20">
          <Trophy className="text-amber-400" size={24} />
        </div>
        <h2 className="text-2xl font-bold text-white tracking-tight uppercase">Initialize Arena</h2>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6 space-y-4">
          <input {...register('title')} className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white outline-none focus:border-cyan-500" placeholder="Contest Title" />
          <textarea {...register('description')} rows={3} className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white outline-none focus:border-cyan-500" placeholder="Rules & Description" />
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[9px] font-bold text-white/20 uppercase ml-1">Start Time</label>
              <input type="datetime-local" {...register('startTime')} className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white" />
            </div>
            <div>
              <label className="text-[9px] font-bold text-white/20 uppercase ml-1">End Time</label>
              <input type="datetime-local" {...register('endTime')} className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-[10px] font-bold text-white uppercase tracking-widest flex items-center gap-2">
              <Zap size={14} className="text-cyan-400" /> Arena Problem Set
            </h3>
            <button type="button" onClick={() => append({ problemId: '', points: 100 })} className="text-[9px] font-black uppercase px-3 py-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 rounded-lg hover:bg-cyan-500 hover:text-black transition-all">
              + Add Problem
            </button>
          </div>

          <div className="space-y-3">
            {fields.map((field, index) => (
              <div key={field.id} className="flex gap-3 items-center bg-black/40 p-3 rounded-xl border border-white/5">
                <select {...register(`problems.${index}.problemId`)} className="flex-1 bg-transparent text-xs text-white outline-none">
                  <option value="" className="bg-black">Select Problem</option>
                  {availableProblems.map(p => <option key={p._id} value={p._id} className="bg-black">{p.title}</option>)}
                </select>
                <input type="number" {...register(`problems.${index}.points`, { valueAsNumber: true })} className="w-20 bg-transparent text-xs text-cyan-400 font-mono border-l border-white/10 pl-3 outline-none" placeholder="Pts" />
                <button type="button" onClick={() => remove(index)} className="text-red-500/50 hover:text-red-500"><Trash2 size={14}/></button>
              </div>
            ))}
          </div>
        </div>

        <button type="submit" disabled={isSubmitting} className="w-full py-4 bg-gradient-to-r from-amber-600 to-orange-500 text-white text-[11px] font-black tracking-[0.2em] uppercase rounded-xl shadow-lg border border-white/20">
          {isSubmitting ? 'Syncing...' : 'Broadcast Contest'}
        </button>
      </form>
    </div>
  );
};

export default CreateContest;