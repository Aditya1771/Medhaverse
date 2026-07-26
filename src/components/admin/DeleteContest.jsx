import { useState } from 'react';
import axiosClient from '../../utils/axiosClient';
import { motion } from 'framer-motion';
import { Trash2, Search, AlertTriangle, Loader, XCircle, Trophy, Calendar } from 'lucide-react';

const DeleteContest = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [contests, setContests] = useState([]);
  const [selectedContest, setSelectedContest] = useState(null);
  const [searching, setSearching] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Search contests using getAllContests endpoint
  const searchContests = async () => {
    if (!searchTerm.trim()) return;
    setSearching(true);
    try {
      const response = await axiosClient.get('/contest/getAllContests');
      const allContests = response.data;
      const filtered = allContests.filter(contest => 
        contest.title.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setContests(filtered);
    } catch (error) {
      console.error('Error searching contests:', error);
      alert('Failed to search contests');
    } finally {
      setSearching(false);
    }
  };

  // Delete contest using delete endpoint
  const handleDelete = async () => {
    if (!selectedContest) return;
    
    if (!window.confirm(`Are you sure you want to delete the contest "${selectedContest.title}"? All submissions linked to this contest will be unlinked!`)) {
      return;
    }

    setDeleting(true);
    try {
      await axiosClient.delete(`/contest/delete/${selectedContest._id}`);
      alert('Contest deleted successfully!');
      setSelectedContest(null);
      setContests(contests.filter(c => c._id !== selectedContest._id));
      setSearchTerm('');
    } catch (error) {
      alert(`Error: ${error.response?.data?.message || error.message}`);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="nav-font space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-red-500/10 rounded-lg border border-red-500/20">
          <Trash2 className="text-red-400" size={24} />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight uppercase">Delete Contest</h2>
          <p className="text-white/40 text-[10px] font-bold tracking-widest uppercase">Permanently remove competitive events</p>
        </div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/[0.02] backdrop-blur-xl rounded-2xl border border-white/10 p-6"
      >
        {!selectedContest ? (
          <>
            <h3 className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-4">Search Contest Database</h3>
            <div className="flex gap-3">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Enter contest title..."
                className="flex-1 px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all"
                onKeyPress={(e) => e.key === 'Enter' && searchContests()}
              />
              <button
                onClick={searchContests}
                disabled={searching}
                className="px-6 py-2 bg-red-500/20 text-red-500 border border-red-500/30 rounded-lg hover:bg-red-500 hover:text-white transition-all disabled:opacity-50"
              >
                {searching ? <Loader size={20} className="animate-spin" /> : <Search size={20} />}
              </button>
            </div>

            {contests.length > 0 && (
              <div className="mt-6 space-y-3">
                <h4 className="text-white/20 text-[9px] font-bold uppercase tracking-widest">Search Results:</h4>
                {contests.map((contest) => (
                  <div
                    key={contest._id}
                    onClick={() => setSelectedContest(contest)}
                    className="p-4 bg-black/40 rounded-xl border border-white/5 hover:border-red-500/50 cursor-pointer transition-all group"
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-4">
                        <Trophy size={18} className="text-white/20 group-hover:text-red-400 transition-colors" />
                        <div>
                          <h4 className="text-white text-sm font-bold uppercase tracking-tight">
                            {contest.title}
                          </h4>
                          <p className="text-white/20 text-[10px] uppercase font-mono mt-1">
                            ID: {contest._id}
                          </p>
                        </div>
                      </div>
                      <Trash2 size={16} className="text-red-500 opacity-0 group-hover:opacity-100 transition-all" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="space-y-6">
            <button
              onClick={() => setSelectedContest(null)}
              className="text-white/40 hover:text-white text-[10px] font-bold uppercase tracking-widest transition-colors flex items-center gap-2"
            >
              <XCircle size={14} /> Back to Search
            </button>

            <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute -top-10 -right-10 opacity-10">
                 <AlertTriangle size={120} className="text-red-500" />
              </div>
              
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-6">
                  <AlertTriangle className="text-red-500" size={24} />
                  <h3 className="text-lg font-black text-white uppercase italic">Critical Confirmation</h3>
                </div>
                
                <p className="text-white/60 text-xs mb-6 leading-relaxed">
                  You are initiating the permanent deletion of <span className="text-white font-bold">"{selectedContest.title}"</span>. 
                  This will remove the contest from the public arena and decouple all associated submission records.
                </p>
                
                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                    <p className="text-[8px] font-bold text-white/20 uppercase mb-1">Start Time</p>
                    <p className="text-[10px] font-mono text-white/60">{new Date(selectedContest.startTime).toLocaleString()}</p>
                  </div>
                  <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                    <p className="text-[8px] font-bold text-white/20 uppercase mb-1">Participants</p>
                    <p className="text-[10px] font-mono text-white/60">{selectedContest.participants?.length || 0} Registered</p>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <button
                    onClick={() => setSelectedContest(null)}
                    className="flex-1 py-3 bg-white/5 text-white/40 text-[10px] font-bold uppercase tracking-widest rounded-xl hover:bg-white/10 transition-all"
                  >
                    Abort Deletion
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={deleting}
                    className="flex-1 py-3 bg-red-600 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-red-500 transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-red-900/20"
                  >
                    {deleting ? <Loader size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    {deleting ? 'Processing...' : 'Confirm Deletion'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default DeleteContest;