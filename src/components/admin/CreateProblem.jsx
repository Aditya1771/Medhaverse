import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import axiosClient from '../../utils/axiosClient';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  Plus, Trash2, Code, Terminal, BookOpen,
  Building2, ShieldCheck, Layers
} from 'lucide-react';
import SmartFillPanel from '../../components/common/SmartFillPanel';

const problemSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  problemCode: z.string().min(1, 'Problem code is required'),
  description: z.string().min(1, 'Description is required'),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  category: z.enum(['DSA', 'SQL', 'System Design', 'Concurrency', 'Math', 'Other']),
  tags: z.array(z.string()).min(1, 'At least one tag required'),
  companies: z.string().optional().default(''),
  constraints: z.string().optional().default(''),
  timeLimit: z.coerce.number().min(0.5).max(30).default(2),
  memoryLimit: z.coerce.number().min(16).max(1024).default(256),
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
      output: z.string().trim().min(0, 'Output is required')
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
    register, control, reset, handleSubmit, setValue,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(problemSchema),
    defaultValues: {
      tags: [],
      problemCode: '',
      category: 'DSA',
      companies: '',
      constraints: '',
      timeLimit: 2,
      memoryLimit: 256,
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
    fields: visibleFields, append: appendVisible,
    remove: removeVisible, replace: replaceVisible
  } = useFieldArray({ control, name: 'visibleTestCases' });

  const {
    fields: hiddenFields, append: appendHidden,
    remove: removeHidden, replace: replaceHidden
  } = useFieldArray({ control, name: 'hiddenTestCases' });

  const handleApplySmartFill = (parsed) => {
    if (parsed.title) setValue('title', parsed.title, { shouldValidate: true });
    if (parsed.problemCode) setValue('problemCode', parsed.problemCode, { shouldValidate: true });
    if (parsed.description) setValue('description', parsed.description, { shouldValidate: true });
    if (parsed.difficulty) setValue('difficulty', parsed.difficulty, { shouldValidate: true });
    if (parsed.category) setValue('category', parsed.category, { shouldValidate: true });
    setValue('companies', parsed.companies.join(', '), { shouldValidate: true });
    setValue('constraints', parsed.constraints.join('\n'), { shouldValidate: true });
    setValue('timeLimit', parsed.timeLimit, { shouldValidate: true });
    setValue('memoryLimit', parsed.memoryLimit, { shouldValidate: true });
    setValue('tags', parsed.tags, { shouldValidate: true });

    replaceVisible(
      parsed.visibleTestCases.length > 0
        ? parsed.visibleTestCases.map(tc => ({
            input: tc.input,
            output: tc.output,
            explanation: tc.explanation || '-'
          }))
        : [{ input: '', output: '', explanation: '' }]
    );

    replaceHidden(
      parsed.hiddenTestCases.length > 0
        ? parsed.hiddenTestCases.map(tc => ({ input: tc.input, output: tc.output }))
        : [{ input: '', output: '' }]
    );

    parsed.startCode.forEach((sc, idx) => {
      setValue(`startCode.${idx}.initialCode`, sc.initialCode || '', { shouldValidate: true });
    });
    parsed.referenceSolution.forEach((sc, idx) => {
      setValue(`referenceSolution.${idx}.completeCode`, sc.completeCode || '', { shouldValidate: true });
    });
  };

  const onSubmit = async (data) => {
    try {
      const payload = {
        ...data,
        companies: data.companies
          ? data.companies.split(',').map(c => c.trim()).filter(Boolean)
          : [],
        constraints: data.constraints
          ? data.constraints.split('\n').map(c => c.trim()).filter(Boolean)
          : []
      };
      await axiosClient.post('/problem/create', payload);
      toast.success('Problem created and broadcasted successfully!');
      reset();
    } catch (error) {
      const serverError = error.response?.data;
      if (serverError && serverError.message) {
        toast.error(
          `${serverError.message}${serverError.testCase ? ` (Case #${serverError.testCase})` : ''}`
        );
      } else {
        toast.error(error.message || 'Failed to create problem');
      }
    }
  };

  const availableTags = [
    'array', 'string', 'linked-list', 'tree', 'graph', 'dp', 'stack', 'queue',
    'sorting', 'searching', 'binary-search', 'two-pointers', 'sliding-window',
    'backtracking', 'greedy', 'math', 'bit-manipulation', 'trie', 'heap',
    'hash-table', 'divide-and-conquer', 'monotonic-stack', 'recursion',
    'binary-tree', 'bst', 'union-find', 'topological-sort', 'design',
    'simulation', 'prefix-sum', 'counting', 'matrix', 'string-matching'
  ];

  return (
    <div className="nav-font space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/20">
          <Code className="text-cyan-400" size={24} />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight uppercase">Create New Problem</h2>
          <p className="text-white/40 text-[10px] font-bold tracking-widest uppercase">
            Add a new coding challenge to the platform
          </p>
        </div>
      </div>

      <SmartFillPanel onApply={handleApplySmartFill} />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

        {/* Basic Information */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/[0.02] backdrop-blur-xl rounded-2xl border border-white/10 p-6"
        >
          <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider">Basic Information</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">Title</label>
                <input
                  {...register('title')}
                  placeholder="e.g., Two Sum"
                  className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white focus:outline-none focus:border-cyan-500 transition-all"
                />
                {errors.title && <p className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter">{errors.title.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">Problem Code</label>
                <input
                  {...register('problemCode')}
                  placeholder="e.g., MED001"
                  className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white uppercase font-mono focus:outline-none focus:border-cyan-500 transition-all"
                />
                {errors.problemCode && <p className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter">{errors.problemCode.message}</p>}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">Description</label>
              <textarea
                {...register('description')}
                rows={6}
                placeholder="Describe the problem..."
                className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white focus:outline-none focus:border-cyan-500 transition-all"
              />
              {errors.description && <p className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter">{errors.description.message}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2 flex items-center gap-1">
                  <Layers size={10} /> Category
                </label>
                <select
                  {...register('category')}
                  className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white focus:outline-none focus:border-cyan-500"
                >
                  {['DSA', 'SQL', 'System Design', 'Concurrency', 'Math', 'Other'].map(c => (
                    <option key={c} value={c} className="bg-[#0A0A0C]">{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2 flex items-center gap-1">
                <Building2 size={10} /> Companies (comma separated)
              </label>
              <input
                {...register('companies')}
                placeholder="e.g., Amazon, Google, Microsoft"
                className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white focus:outline-none focus:border-cyan-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">Tags</label>
              <div className="flex flex-wrap gap-2 p-2 bg-black/40 border border-white/10 rounded-lg min-h-[42px] max-h-48 overflow-y-auto custom-scrollbar">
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
              {errors.tags && <p className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter">{errors.tags.message}</p>}
            </div>
          </div>
        </motion.div>

        {/* Constraints & Limits */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-white/[0.02] backdrop-blur-xl rounded-2xl border border-white/10 p-6"
        >
          <div className="flex items-center gap-3 mb-4">
            <ShieldCheck className="text-cyan-400" size={20} />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Constraints & Limits</h3>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">
                Constraints (one per line)
              </label>
              <textarea
                {...register('constraints')}
                rows={4}
                placeholder={'1 <= n <= 10^5\n1 <= arr[i] <= 10^9'}
                className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white font-mono text-xs focus:outline-none focus:border-cyan-500 transition-all"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">Time Limit (sec)</label>
                <input
                  type="number" step="0.5" min="0.5" max="30"
                  {...register('timeLimit')}
                  className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white font-mono focus:outline-none focus:border-cyan-500"
                />
                {errors.timeLimit && <p className="text-red-500 text-[10px] font-bold mt-1">{errors.timeLimit.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">Memory Limit (MB)</label>
                <input
                  type="number" min="16" max="1024"
                  {...register('memoryLimit')}
                  className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-white font-mono focus:outline-none focus:border-cyan-500"
                />
                {errors.memoryLimit && <p className="text-red-500 text-[10px] font-bold mt-1">{errors.memoryLimit.message}</p>}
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

          {/* Visible */}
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
                  <button type="button" onClick={() => removeVisible(index)} className="text-red-500/60 hover:text-red-500 transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="space-y-3">
                  <div>
                    <textarea
                      {...register(`visibleTestCases.${index}.input`)}
                      placeholder="Input" rows={2}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white text-xs font-mono focus:border-cyan-500/50 outline-none"
                    />
                    {errors.visibleTestCases?.[index]?.input && (
                      <p className="text-red-500 text-[10px] font-bold mt-1">{errors.visibleTestCases[index].input.message}</p>
                    )}
                  </div>
                  <div>
                    <textarea
                      {...register(`visibleTestCases.${index}.output`)}
                      placeholder="Output" rows={2}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white text-xs font-mono focus:border-cyan-500/50 outline-none"
                    />
                    {errors.visibleTestCases?.[index]?.output && (
                      <p className="text-red-500 text-[10px] font-bold mt-1">{errors.visibleTestCases[index].output.message}</p>
                    )}
                  </div>
                  <div>
                    <input
                      {...register(`visibleTestCases.${index}.explanation`)}
                      placeholder="Explanation"
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white text-xs focus:border-cyan-500/50 outline-none"
                    />
                    {errors.visibleTestCases?.[index]?.explanation && (
                      <p className="text-red-500 text-[10px] font-bold mt-1">{errors.visibleTestCases[index].explanation.message}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {errors.visibleTestCases?.root?.message && (
              <p className="text-red-500 text-sm mt-2">{errors.visibleTestCases.root.message}</p>
            )}
          </div>

          {/* Hidden */}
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
                  <button type="button" onClick={() => removeHidden(index)} className="text-red-500/60 hover:text-red-500">
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="space-y-3">
                  <div>
                    <textarea
                      {...register(`hiddenTestCases.${index}.input`)}
                      placeholder="Hidden Input" rows={2}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white text-xs font-mono focus:border-red-500/40 outline-none"
                    />
                    {errors.hiddenTestCases?.[index]?.input && (
                      <p className="text-red-500 text-[10px] font-bold mt-1">{errors.hiddenTestCases[index].input.message}</p>
                    )}
                  </div>
                  <div>
                    <textarea
                      {...register(`hiddenTestCases.${index}.output`)}
                      placeholder="Expected Output" rows={2}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white text-xs font-mono focus:border-red-500/40 outline-none"
                    />
                    {errors.hiddenTestCases?.[index]?.output && (
                      <p className="text-red-500 text-[10px] font-bold mt-1">{errors.hiddenTestCases[index].output.message}</p>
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
                      <p className="text-red-500 text-[10px] font-bold mt-1">{errors.startCode[idx].initialCode.message}</p>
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
                      <p className="text-red-500 text-[10px] font-bold mt-1">{errors.referenceSolution[idx].completeCode.message}</p>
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