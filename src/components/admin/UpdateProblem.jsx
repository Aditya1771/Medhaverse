import { useState, useEffect, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import axiosClient from '../../utils/axiosClient';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  Edit3, Search, Trash2, Plus, Loader2, XCircle,
  Building2, ShieldCheck, Layers, Tag, Code2,
  RefreshCw, CheckCircle2, AlertCircle, ArrowRight,
  Zap, Terminal
} from 'lucide-react';
import SmartFillPanel from '../../components/common/SmartFillPanel';

const updateProblemSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  problemCode: z.string().min(1, 'Problem code is required'),
  description: z.string().min(1, 'Description is required'),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  category: z.enum(['DSA', 'SQL', 'System Design', 'Concurrency', 'Math', 'Other']),
  tags: z.array(z.string()).min(1, 'At least one tag required'),
  companies: z.string().optional().default(''),
  constraints: z.string().optional().default(''),
  timeLimit: z.coerce.number().min(0.5).max(30),
  memoryLimit: z.coerce.number().min(16).max(1024),
  visibleTestCases: z.array(z.any()),
  hiddenTestCases: z.array(z.any()),
  startCode: z.array(z.any()),
  referenceSolution: z.array(z.any())
});

const availableTags = [
  'array', 'string', 'linked-list', 'tree', 'graph', 'dp', 'stack', 'queue',
  'sorting', 'searching', 'binary-search', 'two-pointers', 'sliding-window',
  'backtracking', 'greedy', 'math', 'bit-manipulation', 'trie', 'heap',
  'hash-table', 'divide-and-conquer', 'recursion', 'design', 'simulation'
];

const UpdateProblem = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [problems, setProblems] = useState([]);
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [feedback, setFeedback] = useState(null);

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
      problemCode: '',
      description: '',
      difficulty: 'easy',
      category: 'DSA',
      tags: [],
      companies: '',
      constraints: '',
      timeLimit: 2,
      memoryLimit: 256,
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
    remove: removeVisible,
    replace: replaceVisible
  } = useFieldArray({ control, name: 'visibleTestCases' });

  const {
    fields: hiddenFields,
    append: appendHidden,
    remove: removeHidden,
    replace: replaceHidden
  } = useFieldArray({ control, name: 'hiddenTestCases' });

  const watchTags = watch('tags') || [];
  const watchDifficulty = watch('difficulty');
  const watchCategory = watch('category');
  const watchProblemCode = watch('problemCode');

  const loadProblems = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get('/problem/getAllProblems');
      const list = Array.isArray(res.data) ? res.data : (res.data?.problems || []);
      setProblems(list);
    } catch (err) {
      console.error('Failed to load problems:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProblems();
  }, []);

  // Filter problems by search term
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

  const loadProblem = async (problemId) => {
    setLoadingDetail(true);
    setFeedback(null);
    try {
      const response = await axiosClient.get(`/problem/problemById/${problemId}`);
      const problem = response.data?.data ?? response.data;
      if (!problem) throw new Error('Problem not found');

      const formatted = {
        ...problem,
        problemCode: problem.problemCode || '',
        category: problem.category || 'DSA',
        difficulty: problem.difficulty || 'easy',
        tags: Array.isArray(problem.tags) ? problem.tags : [],
        companies: Array.isArray(problem.companies) ? problem.companies.join(', ') : (problem.companies || ''),
        constraints: Array.isArray(problem.constraints) ? problem.constraints.join('\n') : (problem.constraints || ''),
        timeLimit: problem.timeLimit ?? 2,
        memoryLimit: problem.memoryLimit ?? 256,
        visibleTestCases: problem.visibleTestCases || [],
        hiddenTestCases: problem.hiddenTestCases || [],
        startCode: problem.startCode?.length === 3 ? problem.startCode : [
          { language: 'C++', initialCode: '' },
          { language: 'Java', initialCode: '' },
          { language: 'JavaScript', initialCode: '' }
        ],
        referenceSolution: problem.referenceSolution?.length === 3 ? problem.referenceSolution : [
          { language: 'C++', completeCode: '' },
          { language: 'Java', completeCode: '' },
          { language: 'JavaScript', completeCode: '' }
        ]
      };
      setSelectedProblem(formatted);
      reset(formatted);
    } catch (error) {
      setFeedback({
        type: 'error',
        message: 'Failed to load challenge details: ' + (error.response?.data?.message || error.message)
      });
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleApplySmartFill = (parsed) => {
    if (parsed.title) setValue('title', parsed.title, { shouldValidate: true });
    if (parsed.problemCode) setValue('problemCode', parsed.problemCode, { shouldValidate: true });
    if (parsed.description) setValue('description', parsed.description, { shouldValidate: true });
    if (parsed.difficulty) setValue('difficulty', parsed.difficulty, { shouldValidate: true });
    if (parsed.category) setValue('category', parsed.category, { shouldValidate: true });
    if (Array.isArray(parsed.companies)) setValue('companies', parsed.companies.join(', '), { shouldValidate: true });
    if (Array.isArray(parsed.constraints)) setValue('constraints', parsed.constraints.join('\n'), { shouldValidate: true });
    if (parsed.timeLimit != null) setValue('timeLimit', parsed.timeLimit, { shouldValidate: true });
    if (parsed.memoryLimit != null) setValue('memoryLimit', parsed.memoryLimit, { shouldValidate: true });
    if (Array.isArray(parsed.tags)) setValue('tags', parsed.tags, { shouldValidate: true });

    if (Array.isArray(parsed.visibleTestCases) && parsed.visibleTestCases.length > 0) {
      replaceVisible(parsed.visibleTestCases);
    }
    if (Array.isArray(parsed.hiddenTestCases) && parsed.hiddenTestCases.length > 0) {
      replaceHidden(parsed.hiddenTestCases);
    }

    if (Array.isArray(parsed.startCode)) {
      parsed.startCode.forEach((sc, idx) => {
        if (sc?.initialCode != null) {
          setValue(`startCode.${idx}.initialCode`, sc.initialCode, { shouldValidate: true });
        }
      });
    }
    if (Array.isArray(parsed.referenceSolution)) {
      parsed.referenceSolution.forEach((sc, idx) => {
        if (sc?.completeCode != null) {
          setValue(`referenceSolution.${idx}.completeCode`, sc.completeCode, { shouldValidate: true });
        }
      });
    }
    setFeedback({
      type: 'success',
      message: 'Smart fill parsed and populated challenge parameters successfully!'
    });
  };

  const handleTagToggle = (tag) => {
    const updated = watchTags.includes(tag)
      ? watchTags.filter(t => t !== tag)
      : [...watchTags, tag];
    setValue('tags', updated, { shouldValidate: true });
  };

  const onSubmit = async (data) => {
    setUpdating(true);
    setFeedback(null);
    try {
      const payload = {
        ...data,
        problemCode: data.problemCode?.trim().toUpperCase(),
        companies: data.companies
          ? data.companies.split(',').map(c => c.trim()).filter(Boolean)
          : [],
        constraints: data.constraints
          ? data.constraints.split('\n').map(c => c.trim()).filter(Boolean)
          : []
      };

      await axiosClient.patch(`/problem/update/${selectedProblem._id}`, payload);
      const successMsg = 'Problem directives and evaluation test suites updated successfully!';
      setFeedback({
        type: 'success',
        message: successMsg
      });
      toast.success(successMsg, { icon: '⚡' });
      setSelectedProblem(prev => ({ ...prev, ...payload }));
      await loadProblems();
    } catch (error) {
      const errMsg = error.response?.data?.message || error.response?.data?.details || error.response?.data || error.message;
      setFeedback({
        type: 'error',
        message: errMsg
      });
      toast.error(errMsg);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="nav-font max-w-4xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between pb-6 border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-tr from-cyan-500/20 to-blue-600/10 rounded-2xl border border-cyan-500/30 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.15)]">
            <Edit3 size={24} strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight uppercase">
              Modify <span className="bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">Problem</span>
            </h2>
            <p className="text-xs text-white/40 tracking-wider font-normal">
              Search and select a problem challenge to reconfigure algorithmic directives, test cases, and code templates
            </p>
          </div>
        </div>

        <button
          onClick={loadProblems}
          disabled={loading}
          title="Reload problem challenges"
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
            <button onClick={() => setFeedback(null)} className="text-white/40 hover:text-white cursor-pointer">✕</button>
          </motion.div>
        )}
      </AnimatePresence>

      {!selectedProblem ? (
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
              placeholder="Search by title, problem code, category, or tags to modify..."
              className="w-full pl-11 pr-4 py-3.5 bg-white/[0.03] border border-white/10 rounded-2xl text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50 transition-all"
            />
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] font-bold text-white/30 uppercase tracking-widest">
              Available Challenges ({filteredProblems.length})
            </h4>

            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3">
                <Loader2 className="animate-spin text-cyan-400" size={24} />
                <span className="text-xs text-white/40 uppercase tracking-widest font-bold">Scanning Problem Catalog...</span>
              </div>
            ) : filteredProblems.length > 0 ? (
              <div className="grid gap-3 max-h-[520px] overflow-y-auto pr-1">
                {filteredProblems.map((problem) => {
                  const diff = (problem.difficulty || 'easy').toLowerCase();
                  return (
                    <div
                      key={problem._id}
                      onClick={() => loadProblem(problem._id)}
                      className="group p-4 sm:p-5 bg-white/[0.02] border border-white/5 hover:border-cyan-500/40 rounded-2xl transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-[0_0_25px_rgba(6,182,212,0.1)]"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/30 group-hover:text-cyan-400 group-hover:border-cyan-500/30 transition-all shrink-0 mt-0.5 sm:mt-0">
                          <Code2 size={18} />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                            {problem.problemCode && (
                              <span className="text-[9px] font-mono font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-md">
                                {problem.problemCode}
                              </span>
                            )}
                            <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${
                              diff === 'easy' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                              diff === 'medium' ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' :
                              'bg-rose-500/10 border-rose-500/30 text-rose-400'
                            }`}>
                              {diff}
                            </span>
                            {problem.category && (
                              <span className="text-[9px] font-bold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-md flex items-center gap-1">
                                <Layers size={9} /> {problem.category}
                              </span>
                            )}
                          </div>

                          <h4 className="text-sm font-bold text-white uppercase group-hover:text-cyan-300 transition-colors truncate">
                            {problem.title}
                          </h4>
                          <p className="text-[11px] text-white/40 line-clamp-1 mt-0.5">
                            {problem.description}
                          </p>

                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {(problem.tags || []).slice(0, 3).map((tag, idx) => (
                              <span key={idx} className="text-[9px] px-2 py-0.5 bg-white/5 border border-white/10 rounded-md text-white/40 flex items-center gap-1">
                                <Tag size={8} /> {tag}
                              </span>
                            ))}
                            {(problem.companies || []).slice(0, 2).map((comp, idx) => (
                              <span key={idx} className="text-[9px] px-2 py-0.5 bg-cyan-500/5 border border-cyan-500/20 rounded-md text-cyan-300/70 flex items-center gap-1">
                                <Building2 size={8} /> {comp}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                        <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 group-hover:bg-cyan-500 group-hover:text-black transition-all">
                          <Edit3 size={14} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-20 text-center border border-dashed border-white/10 rounded-2xl">
                <p className="text-xs text-white/30 uppercase font-bold tracking-widest">
                  No problem challenges found matching "{searchTerm}"
                </p>
              </div>
            )}
          </div>
        </motion.div>
      ) : (
        /* PART 2: EDIT DETAIL PAGE VIEW */
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-6"
        >
          {/* Top action bar */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <button
              type="button"
              onClick={() => { setSelectedProblem(null); setFeedback(null); }}
              className="text-white/40 hover:text-white text-xs font-bold uppercase tracking-widest transition-colors flex items-center gap-2 cursor-pointer"
            >
              <XCircle size={15} /> Back to Search
            </button>

            {/* Selected Problem Metadata Pills */}
            <div className="flex items-center gap-2 flex-wrap">
              {watchProblemCode && (
                <span className="text-[10px] font-mono font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2.5 py-1 rounded-lg">
                  {watchProblemCode}
                </span>
              )}
              <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-lg border ${
                watchDifficulty === 'easy' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                watchDifficulty === 'medium' ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' :
                'bg-rose-500/10 border-rose-500/30 text-rose-400'
              }`}>
                {watchDifficulty}
              </span>
              <span className="text-[10px] font-bold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded-lg flex items-center gap-1">
                <Layers size={10} /> {watchCategory}
              </span>
              <span className="text-[10px] text-white/30 font-mono bg-white/5 border border-white/10 px-2.5 py-1 rounded-lg hidden sm:inline-block">
                ID: {selectedProblem._id}
              </span>
            </div>
          </div>

          {loadingDetail ? (
            <div className="py-24 flex flex-col items-center justify-center gap-3 bg-[#0a0a0f] border border-white/10 rounded-3xl">
              <Loader2 className="animate-spin text-cyan-400" size={32} />
              <span className="text-xs text-white/40 uppercase tracking-widest font-bold">Synchronizing Problem Specification...</span>
            </div>
          ) : (
            <>
              {/* Smart Fill Panel */}
              <SmartFillPanel onApply={handleApplySmartFill} />

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                
                {/* Card 1: Core Directives */}
                <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-4 shadow-xl">
                  <h3 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center gap-2">
                    <Edit3 size={14} className="text-cyan-400" /> Core Directives
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                        Problem Title
                      </label>
                      <input
                        {...register('title')}
                        placeholder="e.g. Two Sum Matrix Optimization"
                        className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50 transition-all"
                      />
                      {errors.title && <p className="text-rose-400 text-[10px] mt-1 font-mono">{errors.title.message}</p>}
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                        Problem Code
                      </label>
                      <input
                        {...register('problemCode')}
                        placeholder="e.g. LC-001"
                        className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs font-mono uppercase placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50 transition-all"
                      />
                      {errors.problemCode && <p className="text-rose-400 text-[10px] mt-1 font-mono">{errors.problemCode.message}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                      Algorithmic Specification & Description
                    </label>
                    <textarea
                      {...register('description')}
                      rows={4}
                      placeholder="Detailed breakdown of the problem requirements..."
                      className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50 transition-all leading-relaxed"
                    />
                    {errors.description && <p className="text-rose-400 text-[10px] mt-1 font-mono">{errors.description.message}</p>}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                        Difficulty Classification
                      </label>
                      <select
                        {...register('difficulty')}
                        className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-cyan-500/50 cursor-pointer"
                      >
                        <option value="easy" className="bg-[#0a0a0f] text-emerald-400">Easy</option>
                        <option value="medium" className="bg-[#0a0a0f] text-amber-400">Medium</option>
                        <option value="hard" className="bg-[#0a0a0f] text-rose-400">Hard</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
                        <Layers size={11} className="text-indigo-400" /> Category Sector
                      </label>
                      <select
                        {...register('category')}
                        className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-cyan-500/50 cursor-pointer"
                      >
                        {['DSA', 'SQL', 'System Design', 'Concurrency', 'Math', 'Other'].map(cat => (
                          <option key={cat} value={cat} className="bg-[#0a0a0f] text-white">{cat}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
                      <Building2 size={11} className="text-cyan-400" /> Target Companies (comma separated)
                    </label>
                    <input
                      {...register('companies')}
                      placeholder="e.g. Google, Meta, Amazon, Microsoft"
                      className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50 transition-all"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-1.5"><Tag size={11} className="text-cyan-400" /> Topic Taxonomies ({watchTags.length} selected)</span>
                      {errors.tags && <span className="text-rose-400 normal-case">{errors.tags.message}</span>}
                    </label>
                    <div className="flex flex-wrap gap-1.5 p-3 bg-white/[0.02] border border-white/5 rounded-2xl max-h-40 overflow-y-auto custom-scrollbar">
                      {availableTags.map((t) => {
                        const isSelected = watchTags.includes(t);
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => handleTagToggle(t)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-mono uppercase tracking-wider transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_10px_rgba(6,182,212,0.2)] font-bold'
                                : 'bg-white/[0.03] text-white/40 border border-white/5 hover:border-white/20 hover:text-white'
                            }`}
                          >
                            {t}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Card 2: Constraints & Limits */}
                <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-4 shadow-xl">
                  <h3 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center gap-2">
                    <ShieldCheck size={14} className="text-cyan-400" /> Constraints & Execution Limits
                  </h3>

                  <div>
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                      Algorithmic Constraints (one per line)
                    </label>
                    <textarea
                      {...register('constraints')}
                      rows={3}
                      placeholder={'1 <= n <= 10^5\n-10^9 <= nums[i] <= 10^9\nTime complexity target: O(n)'}
                      className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs font-mono placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50 transition-all leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                        CPU Time Limit (seconds)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        max="30"
                        {...register('timeLimit')}
                        className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs font-mono focus:outline-none focus:border-cyan-500/50"
                      />
                      {errors.timeLimit && <p className="text-rose-400 text-[10px] mt-1 font-mono">{errors.timeLimit.message}</p>}
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                        Memory Allocation Limit (MB)
                      </label>
                      <input
                        type="number"
                        min="16"
                        max="1024"
                        {...register('memoryLimit')}
                        className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs font-mono focus:outline-none focus:border-cyan-500/50"
                      />
                      {errors.memoryLimit && <p className="text-rose-400 text-[10px] mt-1 font-mono">{errors.memoryLimit.message}</p>}
                    </div>
                  </div>
                </div>

                {/* Card 3: Test Vectors */}
                <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-6 shadow-xl">
                  <h3 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center gap-2">
                    <Layers size={14} className="text-cyan-400" /> Test Vectors & Evaluation Suite
                  </h3>

                  {/* Visible Test Cases */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-white/[0.05]">
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider">Visible Test Cases ({visibleFields.length})</h4>
                        <p className="text-[10px] text-white/40">Exposed directly to candidates in the problem description</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => appendVisible({ input: '', output: '', explanation: '' })}
                        className="px-3 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus size={12} /> Add Case
                      </button>
                    </div>

                    <div className="space-y-3">
                      {visibleFields.length === 0 && (
                        <div className="text-center text-white/30 py-4 text-xs">
                          No visible test cases configured.
                        </div>
                      )}
                      {visibleFields.map((field, idx) => (
                        <div key={field.id} className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold text-cyan-400/80 bg-cyan-500/5 border border-cyan-500/20 px-2 py-0.5 rounded-md">
                              VISIBLE CASE #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeVisible(idx)}
                              className="p-1 text-white/30 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="text-[9px] font-bold text-white/30 uppercase mb-1 block">Input (stdin)</label>
                              <textarea
                                {...register(`visibleTestCases.${idx}.input`)}
                                rows={2}
                                placeholder="e.g. [2,7,11,15]\n9"
                                className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-white text-xs font-mono focus:border-cyan-500/50 outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] font-bold text-white/30 uppercase mb-1 block">Expected Output (stdout)</label>
                              <textarea
                                {...register(`visibleTestCases.${idx}.output`)}
                                rows={2}
                                placeholder="e.g. [0,1]"
                                className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-white text-xs font-mono focus:border-cyan-500/50 outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[9px] font-bold text-white/30 uppercase mb-1 block">Explanation (optional)</label>
                            <input
                              {...register(`visibleTestCases.${idx}.explanation`)}
                              placeholder="Because nums[0] + nums[1] == 9, we return [0, 1]."
                              className="w-full px-3 py-2 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs focus:border-cyan-500/50 outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Hidden Test Cases */}
                  <div className="space-y-4 pt-4 border-t border-white/[0.05]">
                    <div className="flex items-center justify-between pb-2 border-b border-white/[0.05]">
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider">Hidden Test Cases ({hiddenFields.length})</h4>
                        <p className="text-[10px] text-white/40">Used exclusively during final submission evaluation</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => appendHidden({ input: '', output: '' })}
                        className="px-3 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus size={12} /> Add Hidden Case
                      </button>
                    </div>

                    <div className="space-y-3">
                      {hiddenFields.length === 0 && (
                        <div className="text-center text-white/30 py-4 text-xs">
                          No hidden test cases configured.
                        </div>
                      )}
                      {hiddenFields.map((field, idx) => (
                        <div key={field.id} className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold text-indigo-300/80 bg-indigo-500/5 border border-indigo-500/20 px-2 py-0.5 rounded-md">
                              HIDDEN CASE #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeHidden(idx)}
                              className="p-1 text-white/30 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="text-[9px] font-bold text-white/30 uppercase mb-1 block">Hidden Input (stdin)</label>
                              <textarea
                                {...register(`hiddenTestCases.${idx}.input`)}
                                rows={2}
                                placeholder="Hidden input vector..."
                                className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-white text-xs font-mono focus:border-indigo-500/50 outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] font-bold text-white/30 uppercase mb-1 block">Expected Output (stdout)</label>
                              <textarea
                                {...register(`hiddenTestCases.${idx}.output`)}
                                rows={2}
                                placeholder="Expected output vector..."
                                className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-white text-xs font-mono focus:border-indigo-500/50 outline-none"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Card 4: Code Templates */}
                <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-6 shadow-xl">
                  <div className="flex items-center justify-between pb-2 border-b border-white/[0.05]">
                    <h3 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center gap-2">
                      <Code2 size={14} className="text-cyan-400" /> Language Runtimes & Boilerplates
                    </h3>
                    <span className="text-[10px] text-white/40 uppercase font-mono tracking-wider">3 Runtimes Configured</span>
                  </div>

                  <div className="space-y-6">
                    {['C++', 'Java', 'JavaScript'].map((lang, idx) => (
                      <div key={lang} className="p-5 bg-white/[0.02] border border-white/5 rounded-2xl space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                            <h4 className="text-xs font-bold text-white tracking-widest uppercase font-mono">{lang} Runtime</h4>
                          </div>
                          <span className="text-[9px] font-mono text-cyan-400/80 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20 uppercase font-bold">
                            Slot #{idx + 1}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5 flex items-center gap-1">
                              <Terminal size={11} className="text-cyan-400" /> Initial Starter Code (Candidate)
                            </label>
                            <textarea
                              {...register(`startCode.${idx}.initialCode`)}
                              rows={9}
                              placeholder={`// Initial starter code for ${lang}...`}
                              className="w-full p-3.5 bg-black/50 border border-white/10 rounded-xl text-cyan-300/90 text-xs font-mono leading-relaxed focus:border-cyan-500/50 outline-none"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5 flex items-center gap-1">
                              <Zap size={11} className="text-indigo-400" /> Reference Solution (Judge0 Verified)
                            </label>
                            <textarea
                              {...register(`referenceSolution.${idx}.completeCode`)}
                              rows={9}
                              placeholder={`// Full reference solution in ${lang}...`}
                              className="w-full p-3.5 bg-black/50 border border-white/10 rounded-xl text-emerald-300/90 text-xs font-mono leading-relaxed focus:border-indigo-500/50 outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={updating}
                  className="w-full py-4 bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-black text-xs font-black tracking-[0.25em] uppercase rounded-2xl shadow-xl shadow-cyan-500/20 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {updating ? (
                    <>
                      <Loader2 className="animate-spin" size={16} />
                      <span>Synchronizing Problem Changes...</span>
                    </>
                  ) : (
                    <>
                      <Edit3 size={16} />
                      <span>Confirm Problem Modifications</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default UpdateProblem;