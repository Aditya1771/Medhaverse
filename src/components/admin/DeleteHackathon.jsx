import { useState, useEffect, useMemo } from 'react';
import axiosClient from '../../utils/axiosClient';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { 
  Trash2, Search, AlertTriangle, XCircle, Rocket, 
  Calendar, ShieldAlert, CheckCircle2, AlertCircle, 
  RefreshCw, Users, Zap, Terminal, ArrowRight, Loader2
} from 'lucide-react';

const DeleteHackathon = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [hackathons, setHackathons] = useState([]);
  const [selectedHack, setSelectedHack] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmInput, setConfirmInput] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadHackathons = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get('/hackathon/all');
      const list = Array.isArray(res.data) ? res.data : (res.data?.hackathons || []);
      setHackathons(list);
    } catch (err) {
      console.error("Failed to load hackathons for deletion:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHackathons();
  }, []);

  // Filtered hackathons by search term
  const filteredHackathons = useMemo(() => {
    if (!searchTerm.trim()) return hackathons;
    const term = searchTerm.toLowerCase();
    return hackathons.filter(h => 
      h.title?.toLowerCase().includes(term) ||
      h._id?.toLowerCase().includes(term)
    );
  }, [hackathons, searchTerm]);

  const handleSelectHackathon = (hack) => {
    setSelectedHack(hack);
    setConfirmInput('');
    setFeedback(null);
  };

  const handleDelete = async () => {
    if (!selectedHack) return;
    if (confirmInput.trim().toUpperCase() !== 'DELETE') {
      const err = 'Please type DELETE in all caps to confirm decommissioning';
      setFeedback({ type: 'error', message: err });
      toast.error(err);
      return;
    }

    setDeleting(true);
    setFeedback(null);

    try {
      const res = await axiosClient.delete(`/hackathon/delete/${selectedHack._id}`);
      const successMsg = res.data?.message || 'Hackathon and associated squads purged successfully from database.';
      setFeedback({
        type: 'success',
        message: successMsg
      });
      toast.success(successMsg, { icon: '🗑️' });
      setSelectedHack(null);
      setConfirmInput('');
      await loadHackathons();
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data || "Unable to delete hackathon";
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
              Terminate <span className="bg-gradient-to-r from-rose-400 to-red-500 bg-clip-text text-transparent">Hackathon</span>
            </h2>
            <p className="text-xs text-white/40 tracking-wider font-normal">
              Permanently decommission hackathon events, squads, and project submissions with safety confirmation
            </p>
          </div>
        </div>

        <button 
          onClick={loadHackathons}
          disabled={loading}
          title="Reload hackathons"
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

      {!selectedHack ? (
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
              placeholder="Search by mission title or ID to decommission..."
              className="w-full pl-11 pr-4 py-3.5 bg-white/[0.03] border border-white/10 rounded-2xl text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-rose-500/50 transition-all"
            />
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] font-bold text-white/30 uppercase tracking-widest">
              Available Hackathons ({filteredHackathons.length})
            </h4>

            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3">
                <Loader2 className="animate-spin text-rose-400" size={24} />
                <span className="text-xs text-white/40 uppercase tracking-widest font-bold">Scanning Mission Catalog...</span>
              </div>
            ) : filteredHackathons.length > 0 ? (
              <div className="grid gap-3 max-h-[500px] overflow-y-auto pr-1 custom-scrollbar">
                {filteredHackathons.map((hack) => {
                  const now = Date.now();
                  const s = new Date(hack.startTime).getTime();
                  const e = new Date(hack.endTime).getTime();
                  const status = now < s ? 'UPCOMING' : now >= e ? 'ENDED' : 'LIVE';

                  return (
                    <div
                      key={hack._id}
                      onClick={() => handleSelectHackathon(hack)}
                      className="group p-4 sm:p-5 bg-white/[0.02] border border-white/5 hover:border-rose-500/40 rounded-2xl transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-[0_0_25px_rgba(244,63,94,0.1)]"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/30 group-hover:text-rose-400 group-hover:border-rose-500/30 transition-all shrink-0">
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
                            <span className="text-[10px] text-white/40 font-mono">
                              {hack.minTeamSize}-{hack.maxTeamSize} Squad
                            </span>
                          </div>
                          
                          <h4 className="text-sm font-bold text-white uppercase group-hover:text-rose-300 transition-colors">
                            {hack.title}
                          </h4>
                          <p className="text-[10px] text-white/30 font-mono mt-0.5">
                            ID: {hack._id} • {new Date(hack.startTime).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 self-end sm:self-center text-xs">
                        <span className="text-[11px] font-mono text-white/40">
                          {hack.participantCount ?? hack.participants?.length ?? 0} Builders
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
                  No hackathons found matching search criteria
                </p>
              </div>
            )}
          </div>
        </motion.div>
      ) : (
        /* PART 2: SAFETY CONFIRMATION VIEW */
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-6"
        >
          {/* Back button */}
          <button
            onClick={() => { setSelectedHack(null); setFeedback(null); }}
            className="text-white/40 hover:text-white text-xs font-bold uppercase tracking-widest transition-colors flex items-center gap-2 cursor-pointer"
          >
            <XCircle size={15} /> Back to Search
          </button>

          {/* Danger Warning Card */}
          <div className="bg-[#0a0a0f] border border-rose-500/30 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative overflow-hidden">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-rose-500/20 text-rose-400 rounded-2xl shrink-0 mt-0.5 border border-rose-500/30">
                <ShieldAlert size={26} />
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-black uppercase text-white tracking-tight">
                  High-Consequence Administrative Action
                </h3>
                <p className="text-xs text-white/60 leading-relaxed font-normal">
                  You have requested the permanent decommission of <span className="text-white font-bold uppercase">"{selectedHack.title}"</span>. 
                  This will purge all event directives, registered squads, and project submissions. This action is irreversible.
                </p>
              </div>
            </div>

            {/* Target Details Summary Box */}
            <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
              <div>
                <span className="text-[9px] uppercase font-bold text-white/30 block mb-1">Hackathon ID</span>
                <span className="text-white truncate block">{selectedHack._id}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-white/30 block mb-1">Squad Limits</span>
                <span className="text-cyan-400 font-bold">{selectedHack.minTeamSize}-{selectedHack.maxTeamSize} nodes</span>
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-white/30 block mb-1">Start Time</span>
                <span className="text-white">{new Date(selectedHack.startTime).toLocaleDateString()}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-white/30 block mb-1">End Time</span>
                <span className="text-white">{new Date(selectedHack.endTime).toLocaleDateString()}</span>
              </div>
            </div>

            {/* Confirmation Input Guard */}
            <div className="space-y-3 pt-2">
              <label className="text-xs font-bold text-rose-300 uppercase tracking-wider block">
                Type <span className="font-mono font-black text-rose-400 underline decoration-rose-400/50">DELETE</span> to authorize decommission protocol:
              </label>

              <input
                type="text"
                value={confirmInput}
                onChange={(e) => setConfirmInput(e.target.value)}
                placeholder="Type DELETE in capital letters..."
                className="w-full px-4 py-3.5 bg-black/50 border border-rose-500/30 focus:border-rose-500 rounded-xl text-sm font-mono text-white placeholder:text-white/20 focus:outline-none transition-all uppercase"
              />
            </div>

            {/* Confirm Delete Button */}
            <button
              onClick={handleDelete}
              disabled={confirmInput.trim() !== 'DELETE' || deleting}
              className="w-full py-4 bg-rose-600 hover:bg-rose-500 text-white text-xs font-black tracking-[0.25em] uppercase rounded-xl shadow-xl shadow-rose-600/20 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-40 disabled:hover:scale-100"
            >
              {deleting ? (
                <>
                  <Loader2 className="animate-spin" size={16} />
                  <span>Purging Event Directives...</span>
                </>
              ) : (
                <>
                  <Trash2 size={16} />
                  <span>Execute Permanent Decommission</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default DeleteHackathon;
