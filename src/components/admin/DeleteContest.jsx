import { useState, useEffect, useMemo } from 'react';
import axiosClient from '../../utils/axiosClient';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { 
  Trash2, Search, AlertTriangle, XCircle, Trophy, 
  Calendar, ShieldAlert, CheckCircle2, AlertCircle, 
  RefreshCw, Users, Zap, Terminal, Lock, ArrowRight, Loader2
} from 'lucide-react';

const DeleteContest = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [contests, setContests] = useState([]);
  const [selectedContest, setSelectedContest] = useState(null);
  const [contestStats, setContestStats] = useState(null);
  const [checkingStats, setCheckingStats] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmInput, setConfirmInput] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadContests = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get('/contest/getAllContests');
      const list = Array.isArray(res.data) ? res.data : (res.data?.contests || []);
      setContests(list);
    } catch (err) {
      console.error("Failed to load contests for deletion:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContests();
  }, []);

  // Filtered contests by search term
  const filteredContests = useMemo(() => {
    if (!searchTerm.trim()) return contests;
    const term = searchTerm.toLowerCase();
    return contests.filter(c => 
      c.title?.toLowerCase().includes(term) ||
      c._id?.toLowerCase().includes(term)
    );
  }, [contests, searchTerm]);

  // When a contest is selected, check its submission stats
  const handleSelectContest = async (contest) => {
    setSelectedContest(contest);
    setConfirmInput('');
    setFeedback(null);
    setCheckingStats(true);

    try {
      const res = await axiosClient.get(`/contest/stats/${contest._id}`);
      setContestStats(res.data);
    } catch (err) {
      console.warn("Could not fetch contest stats:", err);
      setContestStats(null);
    } finally {
      setCheckingStats(false);
    }
  };

  // Has submissions flag
  const hasSubmissions = contestStats && contestStats.totalSubmissions > 0;

  const handleDelete = async () => {
    if (!selectedContest) return;
    if (confirmInput.trim().toUpperCase() !== 'DELETE') {
      const err = 'Please type DELETE in all caps to confirm';
      setFeedback({ type: 'error', message: err });
      toast.error(err);
      return;
    }

    setDeleting(true);
    setFeedback(null);

    try {
      const res = await axiosClient.delete(`/contest/delete/${selectedContest._id}`);
      const successMsg = res.data?.message || 'Contest arena purged successfully from database.';
      setFeedback({
        type: 'success',
        message: successMsg
      });
      toast.success(successMsg, { icon: '🗑️' });
      setSelectedContest(null);
      setContestStats(null);
      setConfirmInput('');
      await loadContests();
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data || "Unable to delete contest arena";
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
              Purge <span className="bg-gradient-to-r from-rose-400 to-red-500 bg-clip-text text-transparent">Arena</span>
            </h2>
            <p className="text-xs text-white/40 tracking-wider font-normal">
              Permanently decommission competitive events with backend submission safeguards
            </p>
          </div>
        </div>

        <button 
          onClick={loadContests}
          disabled={loading}
          title="Refresh list"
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
        /* Search & Catalog View */
        <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-6 shadow-xl">
          
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" size={16} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by arena title or ID..."
              className="w-full pl-11 pr-4 py-3.5 bg-white/[0.03] border border-white/10 rounded-2xl text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-rose-500/50 transition-all"
            />
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] font-bold text-white/30 uppercase tracking-widest">
              Available Arenas ({filteredContests.length})
            </h4>

            {filteredContests.length > 0 ? (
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
                      className="group p-4 sm:p-5 bg-white/[0.02] border border-white/5 hover:border-rose-500/40 rounded-2xl transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-[0_0_25px_rgba(244,63,94,0.1)]"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/30 group-hover:text-rose-400 group-hover:border-rose-500/30 transition-all shrink-0">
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
                          
                          <h4 className="text-sm font-bold text-white uppercase group-hover:text-rose-300 transition-colors">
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
                        <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20 group-hover:bg-rose-500 group-hover:text-white transition-all">
                          <Trash2 size={14} />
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
              onClick={() => { setSelectedContest(null); setContestStats(null); }}
              className="text-white/40 hover:text-white text-xs font-bold uppercase tracking-widest transition-colors flex items-center gap-2 cursor-pointer"
            >
              <XCircle size={15} /> Back to Arena List
            </button>

            <span className="text-xs font-mono text-rose-400 font-bold bg-rose-500/10 px-3 py-1 rounded-xl border border-rose-500/20">
              PURGE PROTOCOL
            </span>
          </div>

          {/* Submission Safeguard Alert */}
          {checkingStats ? (
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center gap-3 text-xs text-white/50">
              <Loader2 size={16} className="animate-spin text-cyan-400" />
              <span>Verifying submission safety records...</span>
            </div>
          ) : hasSubmissions ? (
            <div className="bg-rose-500/10 border border-rose-500/40 rounded-2xl p-5 flex items-start gap-4">
              <div className="p-2.5 bg-rose-500/20 text-rose-400 rounded-xl shrink-0 mt-0.5">
                <ShieldAlert size={22} />
              </div>
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-rose-300">
                  Deletion Blocked: Submissions Detected ({contestStats.totalSubmissions})
                </h4>
                <p className="text-xs text-rose-300/80 mt-1 leading-relaxed">
                  This arena already contains <strong className="text-white">{contestStats.totalSubmissions} participant code submissions</strong>. 
                  The backend engine strictly prohibits deleting active or past arenas with verified submissions 
                  to preserve historical ranking data and prevent participant score corruption.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-5 flex items-start gap-4">
              <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl shrink-0 mt-0.5">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-amber-300">
                  Critical Warning // Irreversible Operation
                </h4>
                <p className="text-xs text-amber-300/80 mt-1 leading-relaxed">
                  You are initiating the permanent deletion of arena <strong className="text-white">"{selectedContest.title}"</strong>. 
                  This will remove the competition from all catalogs, unbind registered participants, and purge associated Redis caches.
                </p>
              </div>
            </div>
          )}

          {/* Arena Metadata Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-black/40 border border-white/5 p-3.5 rounded-2xl">
              <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-1">Start Time</p>
              <p className="text-xs font-mono font-bold text-white">{new Date(selectedContest.startTime).toLocaleDateString()}</p>
            </div>

            <div className="bg-black/40 border border-white/5 p-3.5 rounded-2xl">
              <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-1">End Time</p>
              <p className="text-xs font-mono font-bold text-white">{new Date(selectedContest.endTime).toLocaleDateString()}</p>
            </div>

            <div className="bg-black/40 border border-white/5 p-3.5 rounded-2xl">
              <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-1">Participants</p>
              <p className="text-xs font-mono font-bold text-white">{selectedContest.participants?.length || 0}</p>
            </div>

            <div className="bg-black/40 border border-white/5 p-3.5 rounded-2xl">
              <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-1">Submissions</p>
              <p className={`text-xs font-mono font-bold ${hasSubmissions ? 'text-rose-400' : 'text-emerald-400'}`}>
                {contestStats ? contestStats.totalSubmissions : 0}
              </p>
            </div>
          </div>

          {/* Confirmation Input (Enabled only if 0 submissions) */}
          {!hasSubmissions && (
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
          )}

          {/* Action Buttons */}
          <div className="flex gap-4 pt-2">
            <button
              onClick={() => { setSelectedContest(null); setContestStats(null); }}
              className="flex-1 py-3.5 bg-white/[0.04] hover:bg-white/10 text-white/60 hover:text-white text-xs font-bold uppercase tracking-widest rounded-2xl transition-all cursor-pointer"
            >
              Abort Operation
            </button>

            <button
              onClick={handleDelete}
              disabled={deleting || hasSubmissions || confirmInput.trim().toUpperCase() !== 'DELETE'}
              className="flex-1 py-3.5 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-black uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-rose-900/30 transition-all flex items-center justify-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              {deleting ? (
                <>
                  <Loader2 className="animate-spin" size={15} />
                  <span>Purging Arena...</span>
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

export default DeleteContest;
