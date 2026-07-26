import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import axiosClient from '../../utils/axiosClient';
import { useNavigate } from 'react-router';
import { motion } from 'framer-motion';
import { Plus, Trash2, Code, Terminal, BookOpen } from 'lucide-react';

const problemSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  tags: z.array(z.string()).min(1, 'At least one tag required'),
  visibleTestCases: z.array(
    z.object({
       input: z.string().trim().min(1, 'Input is required'),
       output: z.string().trim().min(0, 'Output is required'),
      explanation: z.string().min(1, 'Explanation is required')
    })
  ).min(1, 'At least one visible test case required'),
  hiddenTestCases: z.array(
    z.object({
      input: z.string().trim().min(1, 'Input is required'),
      output: z.string().trim().min(0, 'Output is required'),
    })
  ).min(1, 'At least one hidden test case required'),
  startCode: z.array(
    z.object({
      language: z.enum(['C++', 'Java', 'JavaScript']),
      initialCode: z.string().min(1, 'Initial code is required')
    })
  ).length(3, 'All three languages required'),
  referenceSolution: z.array(
    z.object({
      language: z.enum(['C++', 'Java', 'JavaScript']),
      completeCode: z.string().min(1, 'Complete code is required')
    })
  ).length(3, 'All three languages required')
});

const CreateProblem = () => {
  const {
    register,
    control,
    reset,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(problemSchema),
    defaultValues: {
      tags: [],
      startCode: [
        { language: 'C++', initialCode: '// Write your solution here\nclass Solution {\npublic:\n    \n};' },
        { language: 'Java', initialCode: 'class Solution {\n    public void solve() {\n        \n    }\n}' },
        { language: 'JavaScript', initialCode: '/**\n * @param {any} input\n * @return {any}\n */\nfunction solution(input) {\n    \n}' }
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

// --- UPDATE onSubmit inside CreateProblem.jsx ---
const onSubmit = async (data) => {
  try {
    await axiosClient.post('/problem/create', data);
    alert('Problem created successfully!');
    reset();
  } catch (error) {
    const serverError = error.response?.data;
    if (serverError && serverError.message) {
      alert(
        `Error: ${serverError.message}\n` +
        `Test Case: ${serverError.testCase || 'N/A'}\n` +
        `Detail: ${serverError.error || 'Check your reference solution output'}`
      );
    } else {
      alert(`Error: ${error.message}`);
    }
  }
};

  const availableTags = [
    'array', 'string', 'linked-list', 'tree', 'graph', 'dp', 'stack', 'queue', 'sorting', 'searching', 'binary-search', 'two-pointers', 'sliding-window', 'backtracking', 'greedy', 'math', 'bit-manipulation', 'trie', 'heap', 'hash-table', 'divide-and-conquer', 'monotonic-stack', 'recursion', 'binary-tree', 'bst', 'union-find', 'topological-sort', 'design', 'simulation', 'prefix-sum', 'counting', 'matrix', 'string-matching'
  ];

  return (
    <div className="nav-font space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/20">
          <Code className="text-cyan-400" size={24} />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight uppercase">Create New Problem</h2>
          <p className="text-white/40 text-[10px] font-bold tracking-widest uppercase">Add a new coding challenge to the platform</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Information */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/[0.02] backdrop-blur-xl rounded-2xl border border-white/10 p-6"
        >
          <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider">Basic Information</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">Title</label>
              <input
                {...register('title')}
                placeholder="e.g., Two Sum"
                className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white focus:outline-none focus:border-cyan-500 transition-all"
              />
              {errors.title && (
                <p className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter">{errors.title.message}</p>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">Description</label>
              <textarea
                {...register('description')}
                rows={6}
                placeholder="Describe the problem..."
                className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white focus:outline-none focus:border-cyan-500 transition-all"
              />
              {errors.description && (
                <p className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter">{errors.description.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">Difficulty</label>
                <select
                  {...register('difficulty')}
                  className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="easy" className="bg-[#0A0A0C]">Easy</option>
                  <option value="medium" className="bg-[#0A0A0C]">Medium</option>
                  <option value="hard" className="bg-[#0A0A0C]">Hard</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">Tags</label>
                <div className="flex flex-wrap gap-2 p-2 bg-black/40 border border-white/10 rounded-lg min-h-[42px]">
                  {availableTags.map((tag) => (
                    <label key={tag} className="flex items-center gap-1 px-2 py-1 bg-white/5 rounded-lg cursor-pointer hover:bg-cyan-500/10 transition-colors border border-transparent hover:border-cyan-500/20">
                      <input
                        type="checkbox"
                        value={tag}
                        {...register('tags')}
                        className="w-3 h-3 accent-cyan-500"
                      />
                      <span className="text-[9px] font-bold text-white/60 uppercase tracking-tighter ml-1">{tag}</span>
                    </label>
                  ))}
                </div>
                {errors.tags && (
                  <p className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter">{errors.tags.message}</p>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Test Cases */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white/[0.02] backdrop-blur-xl rounded-2xl border border-white/10 p-6"
        >
          <div className="flex items-center gap-3 mb-6">
            <Terminal className="text-cyan-400" size={20} />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Test Cases</h3>
          </div>
          
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Visible Test Cases</h4>
              <button
                type="button"
                onClick={() => appendVisible({ input: '', output: '', explanation: '' })}
                className="flex items-center gap-2 px-3 py-1.5 bg-cyan-500/10 text-cyan-400 rounded-lg hover:bg-cyan-500/20 border border-cyan-500/20 transition-all text-[10px] font-bold uppercase tracking-widest"
              >
                <Plus size={14} /> Add Case
              </button>
            </div>
            
            {visibleFields.map((field, index) => (
              <div key={field.id} className="mb-4 p-4 bg-black/40 rounded-xl border border-white/5">
                <div className="flex justify-end mb-3">
                  <button
                    type="button"
                    onClick={() => removeVisible(index)}
                    className="text-red-500/60 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="space-y-3">
                  <div>
                    <textarea
                      {...register(`visibleTestCases.${index}.input`)}
                      placeholder="Input"
                      rows={2}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white text-xs font-mono focus:border-cyan-500/50 outline-none"
                    />
                    {errors.visibleTestCases?.[index]?.input && (
                      <p className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter">{errors.visibleTestCases[index].input.message}</p>
                    )}
                  </div>
                  <div>
                    <textarea
                      {...register(`visibleTestCases.${index}.output`)}
                      placeholder="Output"
                      rows={2}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white text-xs font-mono focus:border-cyan-500/50 outline-none"
                    />
                    {errors.visibleTestCases?.[index]?.output && (
                      <p className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter">{errors.visibleTestCases[index].output.message}</p>
                    )}
                  </div>
                  <div>
                    <input
                      {...register(`visibleTestCases.${index}.explanation`)}
                      placeholder="Explanation"
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white text-xs focus:border-cyan-500/50 outline-none"
                    />
                    {errors.visibleTestCases?.[index]?.explanation && (
                      <p className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter">{errors.visibleTestCases[index].explanation.message}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {errors.visibleTestCases?.root?.message && (
              <p className="text-red-500 text-sm mt-2">{errors.visibleTestCases.root.message}</p>
            )}
          </div>

          <div>
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-[10px] font-bold text-red-500/60 uppercase tracking-widest">Hidden Test Cases</h4>
              <button
                type="button"
                onClick={() => appendHidden({ input: '', output: '' })}
                className="flex items-center gap-2 px-3 py-1.5 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20 border border-red-500/20 transition-all text-[10px] font-bold uppercase tracking-widest"
              >
                <Plus size={14} /> Add Hidden Case
              </button>
            </div>
            
            {hiddenFields.map((field, index) => (
              <div key={field.id} className="mb-4 p-4 bg-black/40 rounded-xl border border-white/5">
                <div className="flex justify-end mb-3">
                  <button
                    type="button"
                    onClick={() => removeHidden(index)}
                    className="text-red-500/60 hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="space-y-3">
                  <div>
                    <textarea
                      {...register(`hiddenTestCases.${index}.input`)}
                      placeholder="Hidden Input"
                      rows={2}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white text-xs font-mono focus:border-red-500/40 outline-none"
                    />
                    {errors.hiddenTestCases?.[index]?.input && (
                      <p className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter">{errors.hiddenTestCases[index].input.message}</p>
                    )}
                  </div>
                  <div>
                    <textarea
                      {...register(`hiddenTestCases.${index}.output`)}
                      placeholder="Expected Output"
                      rows={2}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white text-xs font-mono focus:border-red-500/40 outline-none"
                    />
                    {errors.hiddenTestCases?.[index]?.output && (
                      <p className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter">{errors.hiddenTestCases[index].output.message}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {errors.hiddenTestCases?.root?.message && (
              <p className="text-red-500 text-sm mt-2">{errors.hiddenTestCases.root.message}</p>
            )}
          </div>
        </motion.div>

        {/* Code Templates */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white/[0.02] backdrop-blur-xl rounded-2xl border border-white/10 p-6"
        >
          <div className="flex items-center gap-3 mb-6">
            <BookOpen className="text-cyan-400" size={20} />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Code Templates</h3>
          </div>
          
          <div className="space-y-6">
            {['C++', 'Java', 'JavaScript'].map((lang, idx) => (
              <div key={lang} className="space-y-3">
                <h4 className="text-[11px] font-bold text-white/80 uppercase tracking-widest border-l-2 border-cyan-500 pl-2">{lang}</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[9px] text-white/30 mb-1 uppercase font-bold tracking-tighter">Initial Code</label>
                    <textarea
                      {...register(`startCode.${idx}.initialCode`)}
                      rows={8}
                      className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-lg text-white text-[11px] font-mono focus:border-cyan-500/50 outline-none"
                    />
                    {errors.startCode?.[idx]?.initialCode && (
                      <p className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter">{errors.startCode[idx].initialCode.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-[9px] text-white/30 mb-1 uppercase font-bold tracking-tighter">Reference Solution</label>
                    <textarea
                      {...register(`referenceSolution.${idx}.completeCode`)}
                      rows={8}
                      className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-lg text-white text-[11px] font-mono focus:border-cyan-500/50 outline-none"
                    />
                    {errors.referenceSolution?.[idx]?.completeCode && (
                      <p className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter">{errors.referenceSolution[idx].completeCode.message}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {(errors.startCode?.root?.message || errors.referenceSolution?.root?.message) && (
              <p className="text-red-500 text-sm mt-2">
                {errors.startCode?.root?.message || errors.referenceSolution?.root?.message}
              </p>
            )}
          </div>
        </motion.div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-4 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white text-[11px] font-black tracking-[0.2em] uppercase rounded-xl shadow-[0_0_20px_rgba(34,211,238,0.3)] hover:shadow-[0_0_30px_rgba(34,211,238,0.4)] transition-all disabled:opacity-50 border border-white/20"
        >
          {isSubmitting ? 'Creating Problem...' : 'Create Problem'}
        </button>
      </form>
    </div>
  );
};

export default CreateProblem;