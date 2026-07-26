import { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import axiosClient from '../../utils/axiosClient';
import { motion } from 'framer-motion';
import { Search, Edit, Trash2, Plus, Loader, X } from 'lucide-react';

const updateProblemSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  tags: z.array(z.string()),
  visibleTestCases: z.array(z.any()),
  hiddenTestCases: z.array(z.any()),
  startCode: z.array(z.any()),
  referenceSolution: z.array(z.any())
});

const UpdateProblem = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [problems, setProblems] = useState([]);
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [updating, setUpdating] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(updateProblemSchema),
    defaultValues: {
      title: '',
      description: '',
      difficulty: 'easy',
      tags: [],
      visibleTestCases: [],
      hiddenTestCases: [],
      startCode: [
        { language: 'C++', initialCode: '' },
        { language: 'Java', initialCode: '' },
        { language: 'JavaScript', initialCode: '' }
      ],
      referenceSolution: [
        { language: 'C++', completeCode: '' },
        { language: 'Java', completeCode: '' },
        { language: 'JavaScript', completeCode: '' }
      ]
    }
  });

  const {
    fields: visibleFields,
    append: appendVisible,
    remove: removeVisible
  } = useFieldArray({ control, name: 'visibleTestCases' });

  const {
    fields: hiddenFields,
    append: appendHidden,
    remove: removeHidden
  } = useFieldArray({ control, name: 'hiddenTestCases' });

  // Watch current tags for UI updates
  const currentTags = watch('tags') || [];

  // Search problems using getAllProblems endpoint
  const searchProblems = async () => {
    if (!searchTerm.trim()) return;
    setSearching(true);
    try {
      const response = await axiosClient.get('/problem/getAllProblems');
      console.log('All problems response:', response.data);
      
      // Handle different response structures
      let allProblems = [];
      if (Array.isArray(response.data)) {
        allProblems = response.data;
      } else if (response.data.data && Array.isArray(response.data.data)) {
        allProblems = response.data.data;
      } else if (response.data.problems && Array.isArray(response.data.problems)) {
        allProblems = response.data.problems;
      } else {
        allProblems = [];
      }
      
      const filtered = allProblems.filter(problem => 
        problem.title?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setProblems(filtered);
    } catch (error) {
      console.error('Error searching problems:', error);
      alert('Failed to search problems: ' + (error.response?.data?.message || error.message));
    } finally {
      setSearching(false);
    }
  };

  // Load problem by ID using problemById endpoint
  const loadProblem = async (problemId) => {
    setLoading(true);
    try {
      const response = await axiosClient.get(`/problem/problemById/${problemId}`);
      console.log('Problem details response:', response.data);
      
      // Handle different response structures
      let problem = response.data;
      if (response.data.data) {
        problem = response.data.data;
      }
      
      if (!problem) {
        throw new Error('Problem not found');
      }
      
      // Ensure arrays exist
      const formattedProblem = {
        ...problem,
        tags: problem.tags || [],
        visibleTestCases: problem.visibleTestCases || [],
        hiddenTestCases: problem.hiddenTestCases || [],
        startCode: problem.startCode || [
          { language: 'C++', initialCode: '' },
          { language: 'Java', initialCode: '' },
          { language: 'JavaScript', initialCode: '' }
        ],
        referenceSolution: problem.referenceSolution || [
          { language: 'C++', completeCode: '' },
          { language: 'Java', completeCode: '' },
          { language: 'JavaScript', completeCode: '' }
        ]
      };
      
      setSelectedProblem(formattedProblem);
      reset(formattedProblem);
    } catch (error) {
      console.error('Error loading problem:', error);
      alert('Failed to load problem: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  // Update problem using patch endpoint
  const onSubmit = async (data) => {
    setUpdating(true);
    try {
      await axiosClient.patch(`/problem/update/${selectedProblem._id}`, data);
      alert('Problem updated successfully!');
      setSelectedProblem(null);
      reset();
      setProblems([]);
      setSearchTerm('');
    } catch (error) {
      console.error('Error updating problem:', error);
      alert(`Error: ${error.response?.data?.message || error.message}`);
    } finally {
      setUpdating(false);
    }
  };

  const availableTags = ['array', 'string', 'linkedList', 'graph', 'dp', 'stack', 'queue', 'tree'];

  const handleTagToggle = (tag) => {
    const updatedTags = currentTags.includes(tag)
      ? currentTags.filter(t => t !== tag)
      : [...currentTags, tag];
    setValue('tags', updatedTags);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-indigo-500/10 rounded-lg">
          <Edit className="text-indigo-400" size={24} />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white">Update Problem</h2>
          <p className="text-white/40 text-sm">Modify existing coding challenges</p>
        </div>
      </div>

      {!selectedProblem ? (
        // Search Interface
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-4">Search Problem</h3>
          <div className="flex gap-3">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Enter problem title..."
              className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-indigo-500"
              onKeyPress={(e) => e.key === 'Enter' && searchProblems()}
            />
            <button
              onClick={searchProblems}
              disabled={searching}
              className="px-6 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {searching ? <Loader size={20} className="animate-spin" /> : <Search size={20} />}
              {searching ? 'Searching...' : 'Search'}
            </button>
          </div>

          {/* Problems List */}
          {problems.length > 0 && (
            <div className="mt-6 space-y-3">
              <h4 className="text-white/60 text-sm">Search Results ({problems.length}):</h4>
              {problems.map((problem) => (
                <div
                  key={problem._id}
                  onClick={() => loadProblem(problem._id)}
                  className="p-4 bg-white/5 rounded-xl border border-white/10 hover:border-indigo-500/50 cursor-pointer transition-all group"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="text-white font-medium group-hover:text-indigo-400 transition-colors">
                        {problem.title}
                      </h4>
                      <p className="text-white/40 text-sm mt-1">
                        {problem.description?.substring(0, 100)}...
                      </p>
                      {problem.tags && problem.tags.length > 0 && (
                        <div className="flex gap-1 mt-2">
                          {problem.tags.slice(0, 3).map((tag, idx) => (
                            <span key={idx} className="text-[10px] px-2 py-0.5 bg-white/10 rounded-full text-white/40">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      problem.difficulty === 'easy' ? 'bg-green-500/20 text-green-400' :
                      problem.difficulty === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      {problem.difficulty}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {searchTerm && !searching && problems.length === 0 && (
            <div className="mt-6 text-center text-white/40 py-8">
              No problems found matching "{searchTerm}"
            </div>
          )}
        </motion.div>
      ) : (
        // Update Form
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <button
            onClick={() => {
              setSelectedProblem(null);
              setProblems([]);
              setSearchTerm('');
            }}
            className="mb-4 text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-2"
          >
            <X size={18} /> Back to search
          </button>
          
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader size={40} className="animate-spin text-indigo-400" />
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Basic Information */}
              <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Basic Information</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-white/60 mb-2">Title</label>
                    <input
                      {...register('title')}
                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-indigo-500"
                    />
                    {errors.title && <p className="text-red-400 text-sm mt-1">{errors.title.message}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-white/60 mb-2">Description</label>
                    <textarea
                      {...register('description')}
                      rows={6}
                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-indigo-500"
                    />
                    {errors.description && <p className="text-red-400 text-sm mt-1">{errors.description.message}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-white/60 mb-2">Difficulty</label>
                      <select
                        {...register('difficulty')}
                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-indigo-500"
                      >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-white/60 mb-2">Tags</label>
                      <div className="flex flex-wrap gap-2 p-2 bg-white/5 border border-white/10 rounded-lg min-h-[42px]">
                        {availableTags.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => handleTagToggle(tag)}
                            className={`px-2 py-1 rounded-lg text-xs transition-all ${
                              currentTags.includes(tag)
                                ? 'bg-indigo-500 text-white'
                                : 'bg-white/10 text-white/60 hover:bg-white/20'
                            }`}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                      {errors.tags && <p className="text-red-400 text-sm mt-1">{errors.tags.message}</p>}
                    </div>
                  </div>
                </div>
              </div>

              {/* Test Cases Section */}
              <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Test Cases</h3>
                
                {/* Visible Test Cases */}
                <div className="mb-6">
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-white/80 font-medium">Visible Test Cases ({visibleFields.length})</h4>
                    <button
                      type="button"
                      onClick={() => appendVisible({ input: '', output: '', explanation: '' })}
                      className="flex items-center gap-2 px-3 py-1.5 bg-indigo-500/20 text-indigo-400 rounded-lg hover:bg-indigo-500/30 transition-colors text-sm"
                    >
                      <Plus size={14} /> Add Case
                    </button>
                  </div>
                  
                  {visibleFields.length === 0 && (
                    <div className="text-center text-white/40 py-4 text-sm">
                      No visible test cases added. Click "Add Case" to add one.
                    </div>
                  )}
                  
                  {visibleFields.map((field, index) => (
                    <div key={field.id} className="mb-4 p-4 bg-white/5 rounded-xl border border-white/10">
                      <div className="flex justify-end mb-3">
                        <button
                          type="button"
                          onClick={() => removeVisible(index)}
                          className="text-red-400 hover:text-red-300 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <div className="space-y-3">
                        <textarea
                          {...register(`visibleTestCases.${index}.input`)}
                          placeholder="Input"
                          rows={2}
                          className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-lg text-white text-sm font-mono"
                        />
                        <textarea
                          {...register(`visibleTestCases.${index}.output`)}
                          placeholder="Output"
                          rows={2}
                          className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-lg text-white text-sm font-mono"
                        />
                        <input
                          {...register(`visibleTestCases.${index}.explanation`)}
                          placeholder="Explanation"
                          className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-lg text-white text-sm"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Hidden Test Cases */}
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-white/80 font-medium">Hidden Test Cases ({hiddenFields.length})</h4>
                    <button
                      type="button"
                      onClick={() => appendHidden({ input: '', output: '' })}
                      className="flex items-center gap-2 px-3 py-1.5 bg-indigo-500/20 text-indigo-400 rounded-lg hover:bg-indigo-500/30 transition-colors text-sm"
                    >
                      <Plus size={14} /> Add Hidden Case
                    </button>
                  </div>
                  
                  {hiddenFields.length === 0 && (
                    <div className="text-center text-white/40 py-4 text-sm">
                      No hidden test cases added. Click "Add Hidden Case" to add one.
                    </div>
                  )}
                  
                  {hiddenFields.map((field, index) => (
                    <div key={field.id} className="mb-4 p-4 bg-white/5 rounded-xl border border-white/10">
                      <div className="flex justify-end mb-3">
                        <button
                          type="button"
                          onClick={() => removeHidden(index)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <div className="space-y-3">
                        <textarea
                          {...register(`hiddenTestCases.${index}.input`)}
                          placeholder="Hidden Input"
                          rows={2}
                          className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-lg text-white text-sm font-mono"
                        />
                        <textarea
                          {...register(`hiddenTestCases.${index}.output`)}
                          placeholder="Expected Output"
                          rows={2}
                          className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-lg text-white text-sm font-mono"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={updating}
                className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all disabled:opacity-50"
              >
                {updating ? 'Updating...' : 'Update Problem'}
              </button>
            </form>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default UpdateProblem;