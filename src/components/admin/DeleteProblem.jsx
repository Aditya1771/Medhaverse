import { useState } from 'react';
import axiosClient from '../../utils/axiosClient';
import { motion } from 'framer-motion';
import { Trash2, Search, AlertTriangle, Loader, XCircle } from 'lucide-react';

const DeleteProblem = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [problems, setProblems] = useState([]);
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [searching, setSearching] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Search problems using getAllProblems endpoint
  const searchProblems = async () => {
    if (!searchTerm.trim()) return;
    setSearching(true);
    try {
      const response = await axiosClient.get('/problem/getAllProblems');
      const allProblems = response.data;
      const filtered = allProblems.filter(problem => 
        problem.title.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setProblems(filtered);
    } catch (error) {
      console.error('Error searching problems:', error);
      alert('Failed to search problems');
    } finally {
      setSearching(false);
    }
  };

  // Delete problem using delete endpoint
  const handleDelete = async () => {
    if (!selectedProblem) return;
    
    if (!window.confirm(`Are you sure you want to delete "${selectedProblem.title}"? This action cannot be undone!`)) {
      return;
    }

    setDeleting(true);
    try {
      await axiosClient.delete(`/problem/delete/${selectedProblem._id}`);
      alert('Problem deleted successfully!');
      setSelectedProblem(null);
      setProblems(problems.filter(p => p._id !== selectedProblem._id));
      setSearchTerm('');
    } catch (error) {
      alert(`Error: ${error.response?.data?.message || error.message}`);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-red-500/10 rounded-lg">
          <Trash2 className="text-red-400" size={24} />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white">Delete Problem</h2>
          <p className="text-white/40 text-sm">Permanently remove coding challenges</p>
        </div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-6"
      >
        {!selectedProblem ? (
          <>
            <h3 className="text-lg font-semibold text-white mb-4">Search Problem to Delete</h3>
            <div className="flex gap-3">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Enter problem title..."
                className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-red-500"
                onKeyPress={(e) => e.key === 'Enter' && searchProblems()}
              />
              <button
                onClick={searchProblems}
                disabled={searching}
                className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50"
              >
                {searching ? <Loader size={20} className="animate-spin" /> : <Search size={20} />}
              </button>
            </div>

            {problems.length > 0 && (
              <div className="mt-6 space-y-3">
                <h4 className="text-white/60 text-sm">Search Results:</h4>
                {problems.map((problem) => (
                  <div
                    key={problem._id}
                    onClick={() => setSelectedProblem(problem)}
                    className="p-4 bg-white/5 rounded-xl border border-white/10 hover:border-red-500/50 cursor-pointer transition-all group"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="text-white font-medium group-hover:text-red-400 transition-colors">
                          {problem.title}
                        </h4>
                        <p className="text-white/40 text-sm mt-1">{problem.description?.substring(0, 100)}...</p>
                      </div>
                      <Trash2 size={18} className="text-red-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="space-y-6">
            <button
              onClick={() => setSelectedProblem(null)}
              className="text-red-400 hover:text-red-300 transition-colors flex items-center gap-2"
            >
              <XCircle size={18} /> Cancel Selection
            </button>

            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="text-red-400" size={28} />
                <h3 className="text-xl font-bold text-white">Confirm Deletion</h3>
              </div>
              
              <p className="text-white/80 mb-4">
                You are about to permanently delete the following problem:
              </p>
              
              <div className="bg-black/30 rounded-lg p-4 mb-6">
                <h4 className="text-white font-semibold">{selectedProblem.title}</h4>
                <p className="text-white/60 text-sm mt-1">ID: {selectedProblem._id}</p>
                <p className="text-white/60 text-sm">Difficulty: {selectedProblem.difficulty}</p>
                <p className="text-white/60 text-sm">Tags: {selectedProblem.tags?.join(', ')}</p>
              </div>
              
              <div className="flex gap-3">
                <button
                  onClick={() => setSelectedProblem(null)}
                  className="flex-1 px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {deleting ? <Loader size={18} className="animate-spin" /> : <Trash2 size={18} />}
                  {deleting ? 'Deleting...' : 'Permanently Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default DeleteProblem;