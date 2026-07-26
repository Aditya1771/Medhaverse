import { useState } from 'react';
import axiosClient from '../../utils/axiosClient';
import { motion } from 'framer-motion';
import { Trash2, Search, AlertTriangle, Loader, XCircle, Rocket } from 'lucide-react';

const DeleteHackathon = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [hackathons, setHackathons] = useState([]);
  const [selectedHack, setSelectedHack] = useState(null);
  const [searching, setSearching] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const searchHackathons = async () => {
    if (!searchTerm.trim()) return;
    setSearching(true);
    try {
      const response = await axiosClient.get('/hackathon/all');
      const filtered = response.data.filter(h => h.title.toLowerCase().includes(searchTerm.toLowerCase()));
      setHackathons(filtered);
    } finally { setSearching(false); }
  };

  const handleDelete = async () => {
    if (!selectedHack) return;
    setDeleting(true);
    try {
      await axiosClient.delete(`/hackathon/delete/${selectedHack._id}`);
      alert('Hackathon Decommissioned Successfully.');
      setSelectedHack(null);
      setHackathons([]);
    } catch (error) { alert("Error"); } finally { setDeleting(false); }
  };

  return (
    <div className="nav-font space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-red-500/10 rounded-lg border border-red-500/20">
          <Trash2 className="text-red-500" size={24} />
        </div>
        <h2 className="text-2xl font-black text-white uppercase italic">Terminate Hackathon</h2>
      </div>

      <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-8">
        {!selectedHack ? (
          <>
            <div className="flex gap-3 mb-6">
              <input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search event..." className="flex-1 px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white outline-none" />
              <button onClick={searchHackathons} className="px-6 bg-red-500/10 text-red-500 rounded-xl border border-red-500/20">
                {searching ? <Loader className="animate-spin" size={20}/> : <Search size={20}/>}
              </button>
            </div>
            {hackathons.map(h => (
              <div key={h._id} onClick={() => setSelectedHack(h)} className="p-4 bg-black/40 border border-white/5 rounded-xl hover:border-red-500/40 cursor-pointer mb-2 flex justify-between group">
                 <span className="text-xs font-bold text-white uppercase">{h.title}</span>
                 <Trash2 size={14} className="text-red-500 opacity-0 group-hover:opacity-100" />
              </div>
            ))}
          </>
        ) : (
          <div className="bg-red-500/5 border border-red-500/20 p-10 rounded-[2.5rem] text-center">
            <AlertTriangle size={48} className="text-red-500 mx-auto mb-4" />
            <h3 className="text-xl font-black text-white uppercase mb-2">Critical Purge</h3>
            <p className="text-white/40 text-xs mb-8 italic">Deleting "{selectedHack.title}" will wipe all team data and submissions.</p>
            <div className="flex gap-4">
              <button onClick={() => setSelectedHack(null)} className="flex-1 py-4 bg-white/5 text-white/40 text-[10px] font-black uppercase rounded-xl">Abort</button>
              <button onClick={handleDelete} className="flex-1 py-4 bg-red-600 text-white text-[10px] font-black uppercase rounded-xl shadow-lg shadow-red-600/20">
                 {deleting ? 'Wiping...' : 'Confirm Purge'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DeleteHackathon;