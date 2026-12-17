import { useState, useEffect, useMemo } from 'react';
import axiosClient from '../../utils/axiosClient';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { 
  Trash2, Search, AlertTriangle, XCircle, Code2, 
  Layers, Tag, Building2, ShieldCheck, Clock, 
  CheckCircle2, AlertCircle, RefreshCw, Loader2,
  Terminal, ShieldAlert, ArrowRight, Zap
} from 'lucide-react';

const DeleteProblem = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [problems, setProblems] = useState([]);
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmInput, setConfirmInput] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProblems = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get('/problem/getAllProblems');
      const list = Array.isArray(res.data) ? res.data : (res.data?.problems || []);
      setProblems(list);
    } catch (err) {
      console.error("Failed to load problems for deletion:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProblems();
  }, []);

  // Filter problems by search query (title, problemCode, category, tags)
  const filteredProblems = useMemo(() => {
    if (!searchTerm.trim()) return problems;
    const q = searchTerm.toLowerCase();
    return problems.filter(p => 
      p.title?.toLowerCase().includes(q) ||
      p.problemCode?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      p._id?.toLowerCase().includes(q) ||
      (Array.isArray(p.tags) && p.tags.some(t => t.toLowerCase().includes(q)))
    );
  }, [problems, searchTerm]);

  const handleSelectProblem = (problem) => {
    setSelectedProblem(problem);
    setConfirmInput('');
    setFeedback(null);
  };

  const handleDelete = async () => {
    if (!selectedProblem) return;
    if (confirmInput.trim().toUpperCase() !== 'DELETE') {
      const err = 'Please type DELETE in all caps to confirm';
      setFeedback({ type: 'error', message: err });
      toast.error(err);
      return;
    }

    setDeleting(true);
    setFeedback(null);

    try {
      const res = await axiosClient.delete(`/problem/delete/${selectedProblem._id}`);
      const successMsg = res.data?.message || res.data || 'Problem decommissioned and purged successfully from database.';
      setFeedback({
        type: 'success',
        message: successMsg
      });
      toast.success(successMsg, { icon: '🗑️' });
      setSelectedProblem(null);
      setConfirmInput('');
      await loadProblems();
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data || "Unable to delete problem challenge";
      setFeedback({
        type: 'error',
        message: errMsg
      });
      toast.error(errMsg);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="nav-font max-w-4xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between pb-6 border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-tr from-rose-500/20 to-red-600/10 rounded-2xl border border-rose-500/30 text-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.15)]">
            <Trash2 size={24} strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight uppercase">
              Purge <span className="bg-gradient-to-r from-rose-400 to-red-500 bg-clip-text text-transparent">Problem</span>
            </h2>
            <p className="text-xs text-white/40 tracking-wider font-normal">
              Permanently decommission algorithmic challenges with safety verification guards
            </p>
          </div>
        </div>

        <button 
          onClick={loadProblems}
          disabled={loading}
          title="Refresh problem database"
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

      {!selectedProblem ? (
        /* Search & Catalog View */
        <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-6 shadow-xl">
          
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" size={16} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by problem title, code, category, or ID..."
              className="w-full pl-11 pr-4 py-3.5 bg-white/[0.03] border border-white/10 rounded-2xl text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-rose-500/50 transition-all"
            />
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] font-bold text-white/30 uppercase tracking-widest">
              Available Challenges ({filteredProblems.length})
            </h4>

            {filteredProblems.length > 0 ? (
              <div className="grid gap-3 max-h-[520px] overflow-y-auto pr-1">
                {filteredProblems.map((problem) => {
                  const difficultyColor = 
                    problem.difficulty?.toLowerCase() === 'easy' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' :
                    problem.difficulty?.toLowerCase() === 'medium' ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' :
                    'text-rose-400 bg-rose-500/10 border-rose-500/20';

                  return (
                    <div
                      key={problem._id}
                      onClick={() => handleSelectProblem(problem)}
                      className="group p-4 sm:p-5 bg-white/[0.02] border border-white/5 hover:border-rose-500/40 rounded-2xl transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-[0_0_25px_rgba(244,63,94,0.1)]"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/30 group-hover:text-rose-400 group-hover:border-rose-500/30 transition-all shrink-0 mt-0.5 sm:mt-0">
                          <Code2 size={18} />
                        </div>

                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {problem.problemCode && (
                              <span className="text-[10px] font-mono font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-md">
                                {problem.problemCode}
                              </span>
                            )}
                            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${difficultyColor}`}>
                              {problem.difficulty || 'Medium'}
                            </span>
                            {problem.category && (
                              <span className="text-[10px] font-bold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-md flex items-center gap-1">
                                <Layers size={10} /> {problem.category}
                              </span>
                            )}
                          </div>

                          <h4 className="text-sm font-bold text-white uppercase group-hover:text-rose-300 transition-colors line-clamp-1">
                            {problem.title}
                          </h4>

                          <p className="text-[11px] text-white/30 line-clamp-1 font-normal">
                            {problem.description?.substring(0, 120)}...
                          </p>

                          {/* Tags & Companies */}
                          <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] text-white/30">
                            {(problem.tags || []).slice(0, 3).map((tag, idx) => (
                              <span key={idx} className="flex items-center gap-1 bg-white/[0.02] border border-white/5 px-2 py-0.5 rounded-md">
                                <Tag size={9} className="text-cyan-400/60" /> {tag}
                              </span>
                            ))}
                            {(problem.companies || []).slice(0, 2).map((comp, idx) => (
                              <span key={idx} className="flex items-center gap-1 bg-white/[0.02] border border-white/5 px-2 py-0.5 rounded-md text-amber-300/60">
                                <Building2 size={9} /> {comp}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 self-end sm:self-center text-xs">
                        <div className="text-right hidden sm:block">
                          <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest">Time / Mem</p>
                          <p className="text-[11px] font-mono text-white/50">{problem.timeLimit ?? 2}s • {problem.memoryLimit ?? 256}MB</p>
                        </div>
                        <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20 group-hover:bg-rose-500 group-hover:text-white transition-all">
                          <Trash2 size={15} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-20 text-center border border-dashed border-white/10 rounded-2xl">
                <p className="text-xs text-white/30 uppercase font-bold tracking-widest">
                  No challenges found matching search criteria
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Critical Confirmation Screen */
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-[#0a0a0f] border border-rose-500/30 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative overflow-hidden"
        >
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.06]">
            <button
              onClick={() => setSelectedProblem(null)}
              className="text-white/40 hover:text-white text-xs font-bold uppercase tracking-widest transition-colors flex items-center gap-2 cursor-pointer"
            >
              <XCircle size={15} /> Back to Problem Directory
            </button>

            <span className="text-xs font-mono text-rose-400 font-bold bg-rose-500/10 px-3 py-1 rounded-xl border border-rose-500/20">
              PURGE PROTOCOL
            </span>
          </div>

          {/* Danger Warning Box */}
          <div className="bg-rose-500/10 border border-rose-500/40 rounded-2xl p-5 flex items-start gap-4">
            <div className="p-2.5 bg-rose-500/20 text-rose-400 rounded-xl shrink-0 mt-0.5">
              <AlertTriangle size={22} />
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-rose-300">
                Critical Warning // Irreversible Operation
              </h4>
              <p className="text-xs text-rose-300/80 mt-1 leading-relaxed">
                You are initiating the permanent deletion of problem <strong className="text-white">"{selectedProblem.title}"</strong> ({selectedProblem.problemCode || selectedProblem._id}). 
                This will remove all associated test suites, starter codes, and problem configurations permanently from the database.
              </p>
            </div>
          </div>

          {/* Problem Details Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-black/40 border border-white/5 p-3.5 rounded-2xl">
              <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-1">Difficulty</p>
              <p className="text-xs font-bold uppercase text-white">{selectedProblem.difficulty || 'Medium'}</p>
            </div>

            <div className="bg-black/40 border border-white/5 p-3.5 rounded-2xl">
              <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-1">Category</p>
              <p className="text-xs font-bold uppercase text-white">{selectedProblem.category || 'DSA'}</p>
            </div>

            <div className="bg-black/40 border border-white/5 p-3.5 rounded-2xl">
              <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-1">Time Limit</p>
              <p className="text-xs font-mono font-bold text-cyan-400">{selectedProblem.timeLimit ?? 2}s</p>
            </div>

            <div className="bg-black/40 border border-white/5 p-3.5 rounded-2xl">
              <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-1">Memory Limit</p>
              <p className="text-xs font-mono font-bold text-emerald-400">{selectedProblem.memoryLimit ?? 256} MB</p>
            </div>
          </div>

          {/* Problem Description Summary */}
          <div className="bg-black/30 border border-white/5 p-4 rounded-2xl">
            <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-1.5">Problem Statement Excerpt</p>
            <p className="text-xs text-white/60 leading-relaxed font-mono line-clamp-3">
              {selectedProblem.description}
            </p>
          </div>

          {/* Confirmation Input */}
          <div className="pt-2">
            <label className="text-[10px] font-bold text-white/50 uppercase tracking-widest block mb-2">
              Type <span className="text-rose-400 font-mono font-black">DELETE</span> to authorize purge
            </label>
            <input
              type="text"
              value={confirmInput}
              onChange={(e) => setConfirmInput(e.target.value)}
              placeholder="Type DELETE..."
              className="w-full px-4 py-3 bg-white/[0.03] border border-rose-500/30 rounded-xl text-xs text-white placeholder:text-white/20 font-mono tracking-widest uppercase focus:outline-none focus:border-rose-500"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-2">
            <button
              onClick={() => setSelectedProblem(null)}
              className="flex-1 py-3.5 bg-white/[0.04] hover:bg-white/10 text-white/60 hover:text-white text-xs font-bold uppercase tracking-widest rounded-2xl transition-all cursor-pointer"
            >
              Abort Operation
            </button>

            <button
              onClick={handleDelete}
              disabled={deleting || confirmInput.trim().toUpperCase() !== 'DELETE'}
              className="flex-1 py-3.5 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-black uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-rose-900/30 transition-all flex items-center justify-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              {deleting ? (
                <>
                  <Loader2 className="animate-spin" size={15} />
                  <span>Purging Problem...</span>
                </>
              ) : (
                <>
                  <Trash2 size={15} />
                  <span>Execute Permanent Deletion</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default DeleteProblem;
