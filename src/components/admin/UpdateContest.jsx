import { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import axiosClient from '../../utils/axiosClient';
import { Calendar, RefreshCw, Zap, Trash2, Edit3 } from 'lucide-react';

const UpdateContest = () => {
  const [contests, setContests] = useState([]);
  const [availableProblems, setAvailableProblems] = useState([]);
  const [selectedId, setSelectedId] = useState('');

  const { register, control, handleSubmit, reset, formState: { isSubmitting } } = useForm();
  const { fields, append, remove } = useFieldArray({ control, name: "problems" });

  useEffect(() => {
    axiosClient.get('/contest/getAllContests').then(res => setContests(res.data));
    axiosClient.get('/problem/getAllProblems').then(res => setAvailableProblems(res.data));
  }, []);

  const handleSelectContest = (id) => {
    const contest = contests.find(c => c._id === id);
    if (contest) {
      setSelectedId(id);
      reset({
        title: contest.title,
        description: contest.description,
        startTime: new Date(contest.startTime).toISOString().slice(0, 16),
        endTime: new Date(contest.endTime).toISOString().slice(0, 16),
        problems: contest.problems.map(p => ({
          problemId: p.problemId?._id || p.problemId, // handle populated or unpopulated ID
          points: p.points
        }))
      });
    }
  };

  const onSubmit = async (data) => {
    try {
      await axiosClient.patch(`/contest/update/${selectedId}`, data);
      alert("Contest Protocol Updated!");
      const res = await axiosClient.get('/contest/getAllContests');
      setContests(res.data);
    } catch (err) {
      alert("Update Failed: " + (err.response?.data || err.message));
    }
  };

  return (
    <div className="nav-font space-y-6">
      <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6 space-y-6">
        <div>
          <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2 block">Select Arena to Modify</label>
          <select 
            onChange={(e) => handleSelectContest(e.target.value)} 
            className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white outline-none"
          >
            <option value="">Choose Contest...</option>
            {contests.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
          </select>
        </div>

        {selectedId && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
            {/* Metadata */}
            <div className="space-y-4">
              <input {...register('title')} className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white outline-none focus:border-amber-500" placeholder="Update Title" />
              <textarea {...register('description')} rows={3} className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white outline-none focus:border-amber-500" placeholder="Update Description" />
              
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-black/20 p-3 rounded-xl border border-white/5">
                  <label className="text-[8px] font-bold text-amber-500 uppercase block mb-1">Start Sequence</label>
                  <input type="datetime-local" {...register('startTime')} className="w-full bg-transparent text-xs text-white outline-none" />
                </div>
                <div className="bg-black/20 p-3 rounded-xl border border-white/5">
                  <label className="text-[8px] font-bold text-amber-500 uppercase block mb-1">End Sequence</label>
                  <input type="datetime-local" {...register('endTime')} className="w-full bg-transparent text-xs text-white outline-none" />
                </div>
              </div>
            </div>

            {/* Problem Management */}
            <div className="bg-black/20 border border-white/5 rounded-2xl p-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-[9px] font-bold text-white/40 uppercase tracking-[0.2em] flex items-center gap-2">
                  <Zap size={12} className="text-amber-500" /> Modify Problem Set
                </h3>
                <button type="button" onClick={() => append({ problemId: '', points: 100 })} className="text-[8px] font-black uppercase px-2 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-md">
                  + Add
                </button>
              </div>

              <div className="space-y-2">
                {fields.map((field, index) => (
                  <div key={field.id} className="flex gap-2 items-center bg-black/40 p-2 rounded-lg border border-white/5">
                    <select {...register(`problems.${index}.problemId`)} className="flex-1 bg-transparent text-[10px] text-white outline-none">
                      <option value="" className="bg-black">Select Problem</option>
                      {availableProblems.map(p => <option key={p._id} value={p._id} className="bg-black">{p.title}</option>)}
                    </select>
                    <input type="number" {...register(`problems.${index}.points`, { valueAsNumber: true })} className="w-16 bg-transparent text-[10px] text-amber-500 font-mono border-l border-white/10 pl-2 outline-none" />
                    <button type="button" onClick={() => remove(index)} className="text-red-500/30 hover:text-red-500"><Trash2 size={12}/></button>
                  </div>
                ))}
              </div>
            </div>

            <button type="submit" disabled={isSubmitting} className="w-full py-4 bg-amber-600/20 text-amber-500 text-[11px] font-black tracking-[0.2em] uppercase rounded-xl border border-amber-500/30 hover:bg-amber-600 hover:text-white transition-all flex items-center justify-center gap-2">
              {isSubmitting ? <RefreshCw size={14} className="animate-spin" /> : <Edit3 size={14} />}
              {isSubmitting ? 'Updating Arena...' : 'Confirm Changes'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default UpdateContest;