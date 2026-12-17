import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useLocation, Link } from 'react-router';
import Editor from '@monaco-editor/react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { checkAuth } from '../../store/authSlice';
import { toggleThemeAction } from '../../store/themeSlice';
import {
  Play, Send, Code2, FileText, BookOpen, Lightbulb,
  History, CheckCircle, XCircle, Clock, Database,
  ChevronDown, ChevronUp, Copy, Terminal,
  Maximize2, Minimize2, Pause, RotateCcw, Award, AlertCircle,
  ExternalLink, ClipboardCheck, Coins, Tag, Sparkles, Lock,
  Building2, Layers, ChevronLeft, CheckCircle2, Layout,
  Columns2, Rows2, PanelLeft, PanelRight, ArrowLeftRight,
  Settings, Sun, Moon, SlidersHorizontal, WrapText, Keyboard, Check
} from 'lucide-react';
import axiosClient from '../../utils/axiosClient';
import SubmissionHistory from '../../components/common/SubmissionHistory';
import ChatAI from '../../components/common/ChatAI';
import toast from 'react-hot-toast';

const LANGUAGES = [
  { id: 'javascript', label: 'JavaScript', file: 'solution.js', runtimeLabel: 'Node.js', backend: 'javascript', monaco: 'javascript', dot: 'bg-amber-400' },
  { id: 'cpp', label: 'C++', file: 'solution.cpp', runtimeLabel: 'GCC C++17', backend: 'c++', monaco: 'cpp', dot: 'bg-sky-400' },
  { id: 'java', label: 'Java', file: 'Solution.java', runtimeLabel: 'OpenJDK 17', backend: 'java', monaco: 'java', dot: 'bg-orange-400' }
];

const LAYOUT_PRESETS = [
  { id: 'split', label: 'Default Split', desc: 'Problem & Editor side-by-side', icon: Columns2 },
  { id: 'stack', label: 'Stacked View', desc: 'Problem above, Editor below', icon: Rows2 },
  { id: 'focus-problem', label: 'Focus Problem', desc: 'Expand problem description', icon: PanelLeft },
  { id: 'focus-code', label: 'Focus Editor', desc: 'Expand code IDE workspace', icon: PanelRight }
];

const ProblemPage = () => {
  const { problemId } = useParams();
  const location = useLocation();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const isDark = useSelector((state) => state.theme?.isDark ?? true);

  const queryParams = new URLSearchParams(location.search);
  const contestId = queryParams.get('contestId');

  // Core data states
  const [problem, setProblem] = useState(null);
  const [contest, setContest] = useState(null);
  const [selectedLang, setSelectedLang] = useState(LANGUAGES[0]);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [processingMode, setProcessingMode] = useState(null); // null | 'run' | 'submit' | 'custom'
  const processing = processingMode !== null;

  // Navigation & Results
  const [activeLeftTab, setActiveLeftTab] = useState('description');
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [consoleMaximized, setConsoleMaximized] = useState(false);
  const [consoleTab, setConsoleTab] = useState('testcase'); // 'testcase' | 'result' | 'submission'
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);
  const [customInputMode, setCustomInputMode] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [runResult, setRunResult] = useState(null);
  const [submitResult, setSubmitResult] = useState(null);
  const [submissionVersion, setSubmissionVersion] = useState(0);

  // Layout & Resizing
  const [layoutMode, setLayoutMode] = useState('split');
  const [swappedPanes, setSwappedPanes] = useState(false);
  const [splitRatio, setSplitRatio] = useState(48);
  const [consoleRatio, setConsoleRatio] = useState(38);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [isDraggingConsole, setIsDraggingConsole] = useState(false);
  const [showLayoutMenu, setShowLayoutMenu] = useState(false);

  // Editor preferences & status
  const [editorFontSize, setEditorFontSize] = useState(14);
  const [editorWordWrap, setEditorWordWrap] = useState(true);
  const [editorMinimap, setEditorMinimap] = useState(false);
  const [showEditorSettings, setShowEditorSettings] = useState(false);
  const [cursorPos, setCursorPos] = useState({ lineNumber: 1, column: 1 });
  const [codeCopied, setCodeCopied] = useState(false);

  // Timer & popups
  const [seconds, setSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showPointsPopup, setShowPointsPopup] = useState(false);
  const [activeSolutionLang, setActiveSolutionLang] = useState(null);

  // Accordions
  const [openTopics, setOpenTopics] = useState(true);
  const [openCompanies, setOpenCompanies] = useState(true);

  const workspaceRef = useRef(null);
  const rightPaneRef = useRef(null);
  const editorRef = useRef(null);
  const settingsRef = useRef(null);
  const layoutMenuRef = useRef(null);
  const topicsRef = useRef(null);
  const companiesRef = useRef(null);

  const handleRunRef = useRef(null);
  const handleSubmitRef = useRef(null);

  const isSolved = Array.isArray(user?.problemSolved) && user.problemSolved.some((entry) => {
    const id = typeof entry === 'string' ? entry : entry?._id || entry?.toString?.();
    return id && problem?._id && id.toString() === problem._id.toString();
  });

  const getDraftKey = useCallback(
    (langId) => `medhaverse_draft_${problemId}_${langId}`,
    [problemId]
  );

  const getStarterCode = useCallback(
    (prob, langObj) => {
      if (!prob?.startCode) return '// Start coding...';
      const initial = prob.startCode.find(
        (sc) => sc.language.toLowerCase() === langObj.backend.toLowerCase()
      );
      return initial?.initialCode || '// Start coding...';
    },
    []
  );

  // Timer
  useEffect(() => {
    let interval = null;
    if (isTimerRunning) {
      interval = setInterval(() => setSeconds((s) => s + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  // Close popovers on outside click
  useEffect(() => {
    const onOutside = (e) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target)) {
        setShowEditorSettings(false);
      }
      if (layoutMenuRef.current && !layoutMenuRef.current.contains(e.target)) {
        setShowLayoutMenu(false);
      }
    };
    if (showEditorSettings || showLayoutMenu) {
      document.addEventListener('mousedown', onOutside);
    }
    return () => document.removeEventListener('mousedown', onOutside);
  }, [showEditorSettings, showLayoutMenu]);

  // Drag resize for main split
  useEffect(() => {
    if (!isDraggingSplit) return;
    const onMove = (e) => {
      if (!workspaceRef.current) return;
      const rect = workspaceRef.current.getBoundingClientRect();
      let pct = layoutMode === 'stack'
        ? ((e.clientY - rect.top) / rect.height) * 100
        : ((e.clientX - rect.left) / rect.width) * 100;
      if (swappedPanes) pct = 100 - pct;
      setSplitRatio(Math.min(72, Math.max(28, pct)));
    };
    const onUp = () => setIsDraggingSplit(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isDraggingSplit, layoutMode, swappedPanes]);

  // Drag resize for console split
  useEffect(() => {
    if (!isDraggingConsole) return;
    const onMove = (e) => {
      if (!rightPaneRef.current) return;
      const rect = rightPaneRef.current.getBoundingClientRect();
      const fromBottomPct = ((rect.bottom - e.clientY) / rect.height) * 100;
      setConsoleRatio(Math.min(75, Math.max(22, fromBottomPct)));
    };
    const onUp = () => setIsDraggingConsole(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isDraggingConsole]);

  const fetchProblem = async () => {
    try {
      setLoading(true);
      const response = await axiosClient.get(`/problem/problemById/${problemId}`);
      const data = response.data;
      setProblem(data);

      if (contestId) {
        const contestRes = await axiosClient.get(`/contest/getContestById/${contestId}`);
        setContest(contestRes.data);
      }

      const savedDraft = typeof window !== 'undefined' ? localStorage.getItem(getDraftKey(selectedLang.id)) : null;
      setCode(savedDraft || getStarterCode(data, selectedLang));

      if (Array.isArray(data.visibleTestCases) && data.visibleTestCases.length > 0) {
        setCustomInput(data.visibleTestCases[0].input || '');
      }

      if (Array.isArray(data.referenceSolution) && data.referenceSolution.length > 0) {
        setActiveSolutionLang(data.referenceSolution[0].language);
      }
    } catch (error) {
      console.error('Error fetching problem:', error);
      toast.error('Failed to load problem details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (problemId) fetchProblem();
  }, [problemId, contestId]);

  const isContestActive = contest && new Date() < new Date(contest.endTime);
  const leftTabs = ['description', 'editorial', 'solutions', 'submissions', 'ai-help'];

  const handleCodeChange = (val) => {
    const nextCode = val || '';
    setCode(nextCode);
    if (typeof window !== 'undefined' && problemId) {
      localStorage.setItem(getDraftKey(selectedLang.id), nextCode);
    }
  };

  const handleLanguageChange = (langObj) => {
    if (langObj.id === selectedLang.id) return;
    if (typeof window !== 'undefined' && problemId) {
      localStorage.setItem(getDraftKey(selectedLang.id), code);
    }
    setSelectedLang(langObj);
    const saved = typeof window !== 'undefined' ? localStorage.getItem(getDraftKey(langObj.id)) : null;
    setCode(saved || getStarterCode(problem, langObj));
  };

  const handleResetCode = () => {
    const starter = getStarterCode(problem, selectedLang);
    setCode(starter);
    if (typeof window !== 'undefined' && problemId) {
      localStorage.removeItem(getDraftKey(selectedLang.id));
    }
    toast.success(`Reset ${selectedLang.label} to starter template`, { icon: '↺' });
  };

  const handleCopyEditorCode = () => {
    navigator.clipboard.writeText(code);
    setCodeCopied(true);
    toast.success('Editor code copied!', { icon: '📋' });
    setTimeout(() => setCodeCopied(false), 1800);
  };

  const handleJumpToTopics = () => {
    setOpenTopics(true);
    setTimeout(() => {
      topicsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleJumpToCompanies = () => {
    setOpenCompanies(true);
    setTimeout(() => {
      companiesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Reference code copied to clipboard!', { icon: '📋' });
    setTimeout(() => setCopied(false), 2000);
  };

  const formatTime = (totalSeconds) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return hrs > 0
      ? `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
      : `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleRun = async () => {
    if (!code || !code.trim()) {
      toast.error('Please write some code before running.');
      return;
    }

    setProcessingMode('run');
    try {
      const response = await axiosClient.post(`/submission/run/${problemId}`, {
        code,
        language: selectedLang.backend
      });

      const data = response.data;
      const rawCases = Array.isArray(data)
        ? data
        : (Array.isArray(data.cases) ? data.cases : (Array.isArray(data.testCases) ? data.testCases : []));

      const isSuccess = data.overallStatus === 'accepted' ||
        (rawCases.length > 0 && rawCases.every((t) => t.passed === true || t.statusId === 3 || t.status_id === 3 || t.status === 'accepted'));

      const runtimeVal = data.runtimeMs !== undefined
        ? `${Math.round(data.runtimeMs)} ms`
        : (rawCases[0]?.runtime !== undefined ? `${Math.round(rawCases[0].runtime)} ms` : '0 ms');

      setRunResult({
        custom: false,
        success: isSuccess,
        testCases: rawCases,
        overallStatus: data.overallStatus || (isSuccess ? 'accepted' : 'wrong'),
        userMessage: data.userMessage || (isSuccess ? 'All visible test cases passed' : 'Output mismatch detected'),
        compileError: data.compileError,
        runtime: runtimeVal,
        memory: data.memoryKb
      });

      setSelectedCaseIdx(0);
      setConsoleOpen(true);
      setConsoleTab('result');

      if (isSuccess) {
        toast.success('Execution passed! All visible test cases succeeded.', { icon: '✅' });
      } else {
        toast.error(data.userMessage || 'Test case execution failed.');
      }
    } catch (error) {
      console.error('Execution error details:', error);
      const errMsg = error.response?.data?.message || error.response?.data?.error || error.message || 'Execution error. Please check syntax.';
      toast.error(errMsg);
    } finally {
      setProcessingMode(null);
    }
  };

  const handleCustomRun = async () => {
    if (!code || !code.trim()) {
      toast.error('Please write some code before running.');
      return;
    }

    setProcessingMode('custom');
    try {
      const response = await axiosClient.post(`/submission/run/${problemId}`, {
        code,
        language: selectedLang.backend,
        customInput: customInput ?? ''
      });

      const data = response.data || {};
      const isSuccess = data.passed === true || data.statusId === 3 || data.status === 'accepted';
      setRunResult({
        custom: true,
        success: isSuccess,
        testCases: [data],
        overallStatus: data.status || (isSuccess ? 'accepted' : 'error'),
        userMessage: isSuccess ? 'Custom input executed cleanly.' : (data.message || data.statusLabel || 'Execution finished with errors.'),
        compileError: data.statusId === 6 ? { stderr: data.stderr || data.compileOutput, message: data.message } : null,
        runtime: data.runtime !== undefined ? `${Math.round(data.runtime)} ms` : '0 ms',
        memory: data.memory
      });

      setSelectedCaseIdx(0);
      setConsoleOpen(true);
      setConsoleTab('result');

      if (isSuccess) {
        toast.success('Custom input executed!', { icon: '⚡' });
      } else {
        toast.error(data.statusLabel || 'Custom execution encountered an error.');
      }
    } catch (error) {
      console.error('Custom run error:', error);
      const errMsg = error.response?.data?.message || error.response?.data?.error || error.message || 'Custom execution failed.';
      toast.error(errMsg);
    } finally {
      setProcessingMode(null);
    }
  };

  const handleSubmit = async () => {
    if (!code || !code.trim()) {
      toast.error('Please write some code before submitting.');
      return;
    }

    setProcessingMode('submit');
    try {
      const payload = {
        code,
        language: selectedLang.backend
      };
      if (contestId) {
        payload.contestId = contestId;
      }

      const response = await axiosClient.post(`/submission/submit/${problemId}`, payload);
      const data = response.data || {};
      const cases = Array.isArray(data.cases) ? data.cases : [];
      const totalCases = data.totalTestCases ?? cases.length;
      const passedCases = data.passedTestCases ?? cases.filter((c) => c.passed).length;
      const isAccepted = Boolean(data.accepted || data.status === 'accepted');

      setSubmitResult({
        ...data,
        accepted: isAccepted,
        totalTestCases: totalCases,
        passedTestCases: passedCases,
        cases
      });
      setSubmissionVersion((v) => v + 1);
      setConsoleOpen(true);
      setConsoleTab('submission');

      if (isAccepted) {
        setIsTimerRunning(false);
        dispatch(checkAuth());
        toast.success('Accepted! All test cases passed.', { icon: '🎉' });
        if (data.pointsEarned > 0 && !contestId) {
          setShowPointsPopup(true);
        }
      } else {
        const failMsg = data.message || data.firstFailure?.message || 'Submission rejected on test suites.';
        toast.error(failMsg);
      }
    } catch (error) {
      console.error('Submission error details:', error);
      const status = error.response?.status;
      const errMsg = error.response?.data?.message || error.response?.data?.error || error.message || 'Failed to submit code.';
      toast.error(errMsg);

      if (status !== 429) {
        setSubmitResult({
          accepted: false,
          isError: true,
          status: 'error',
          message: errMsg,
          totalTestCases: 0,
          passedTestCases: 0,
          cases: []
        });
        setConsoleOpen(true);
        setConsoleTab('submission');
      }
    } finally {
      setProcessingMode(null);
    }
  };

  handleRunRef.current = handleRun;
  handleSubmitRef.current = handleSubmit;

  const handleEditorMount = (editor, monaco) => {
    editorRef.current = editor;
    editor.onDidChangeCursorPosition((e) => {
      setCursorPos({ lineNumber: e.position.lineNumber, column: e.position.column });
    });

    if (monaco) {
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
        handleRunRef.current?.();
      });
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter, () => {
        handleSubmitRef.current?.();
      });
    }
  };

  // Restricted content view
  const RestrictedContent = ({ title }) => (
    <motion.div className="h-full flex flex-col items-center justify-center p-12 text-center">
      <div className="relative mb-8">
        <div className="absolute inset-0 bg-rose-500/10 blur-3xl rounded-full" />
        <div className={`relative p-8 rounded-3xl backdrop-blur-xl border ${
          isDark ? 'bg-[#090a0d] border-white/10' : 'bg-rose-50 border-rose-200'
        }`}>
          <Lock size={44} className="text-rose-500" strokeWidth={1.3} />
        </div>
      </div>
      <h2 className={`text-2xl font-bold uppercase tracking-tighter mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
        Contest <span className="text-rose-500">Mode Active</span>
      </h2>
      <p className={`text-[11px] uppercase tracking-[0.22em] max-w-[300px] leading-relaxed ${
        isDark ? 'text-slate-400' : 'text-slate-500'
      }`}>
        {title} is restricted while the contest is live to ensure competitive integrity.
      </p>
    </motion.div>
  );

  if (loading) return (
    <div className={`problem-workspace h-screen w-full flex items-center justify-center ${isDark ? 'bg-[#08090c]' : 'bg-[#eef2f6]'}`}>
      <div className="flex flex-col items-center gap-4">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="w-11 h-11 border-4 border-cyan-500 border-t-transparent rounded-full"
        />
        <p className="text-cyan-600 font-bold uppercase tracking-[0.3em] text-[10px] animate-pulse">
          Initializing Workspace...
        </p>
      </div>
    </div>
  );

  // Pane layout sizing
  const showLeftPane = layoutMode !== 'focus-code';
  const showRightPane = layoutMode !== 'focus-problem';
  const isStackMode = layoutMode === 'stack';

  const firstSize = layoutMode === 'split' || layoutMode === 'stack' ? `${splitRatio}%` : '100%';
  const secondSize = layoutMode === 'split' || layoutMode === 'stack' ? `${100 - splitRatio}%` : '100%';

  const leftPaneStyle = !showLeftPane
    ? { display: 'none' }
    : layoutMode === 'focus-problem'
      ? { width: '100%', height: '100%' }
      : isStackMode
        ? { height: swappedPanes ? secondSize : firstSize, width: '100%' }
        : { width: swappedPanes ? secondSize : firstSize, height: '100%' };

  const rightPaneStyle = !showRightPane
    ? { display: 'none' }
    : layoutMode === 'focus-code'
      ? { width: '100%', height: '100%' }
      : isStackMode
        ? { height: swappedPanes ? firstSize : secondSize, width: '100%' }
        : { width: swappedPanes ? firstSize : secondSize, height: '100%' };

  const difficultyBadgeClass =
    problem?.difficulty === 'easy'
      ? isDark ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
      : problem?.difficulty === 'medium'
        ? isDark ? 'bg-amber-500/15 border-amber-500/30 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-700'
        : isDark ? 'bg-rose-500/15 border-rose-500/30 text-rose-400' : 'bg-rose-50 border-rose-200 text-rose-700';

  const currentLayoutPreset = LAYOUT_PRESETS.find((p) => p.id === layoutMode) || LAYOUT_PRESETS[0];
  const CurrentLayoutIcon = currentLayoutPreset.icon;

  // ========================================================
  // LEFT CARD: PROBLEM DESCRIPTION / EDITORIAL / SOLUTIONS / SUBMISSIONS / AI
  // ========================================================
  const leftPanelJSX = (
    <section
      style={leftPaneStyle}
      className={`flex flex-col min-w-0 min-h-0 overflow-hidden rounded-xl border ${
        isDark ? 'bg-[#111217] border-white/[0.08]' : 'bg-white border-slate-200 shadow-xs'
      }`}
    >
      {/* Left Tab Strip */}
      <div className={`flex items-center gap-1 px-2.5 py-1.5 border-b shrink-0 overflow-x-auto scrollbar-none ${
        isDark ? 'bg-[#0b0c10] border-white/[0.07]' : 'bg-slate-50 border-slate-200'
      }`}>
        {leftTabs.map((tab) => {
          const isActive = activeLeftTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveLeftTab(tab)}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-3 text-[11px] font-bold uppercase tracking-wider transition-all rounded-lg whitespace-nowrap cursor-pointer border ${
                isActive
                  ? isDark
                    ? 'bg-[#1b1d26] text-cyan-400 border-cyan-500/30 shadow-xs'
                    : 'bg-white text-cyan-700 border-slate-200 shadow-xs'
                  : isDark
                    ? 'text-slate-400 hover:text-slate-100 hover:bg-[#161820] border-transparent'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 border-transparent'
              }`}
            >
              {tab === 'description' && <FileText size={13} />}
              {tab === 'editorial' && <BookOpen size={13} />}
              {tab === 'solutions' && (
                <span className="flex items-center gap-1">
                  <Lightbulb size={13} />
                  {Array.isArray(problem?.referenceSolution) && problem.referenceSolution.length > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                  )}
                </span>
              )}
              {tab === 'submissions' && <History size={13} />}
              {tab === 'ai-help' && <Sparkles size={13} />}
              <span>{tab === 'ai-help' ? 'AI Mentor' : tab}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto custom-scrollbar min-h-0">
        <AnimatePresence mode="wait">
          {/* 1. DESCRIPTION */}
          {activeLeftTab === 'description' && (
            <motion.div key="desc" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="p-6">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <h1 className={`text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {problem?.problemCode ? `${problem.problemCode}. ` : ''}{problem?.title}
                </h1>
                {isSolved && (
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    isDark ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}>
                    <CheckCircle2 size={13} className="text-emerald-500" />
                    <span>Solved</span>
                  </span>
                )}
              </div>

              {/* Badges Bar */}
              <div className="flex flex-wrap items-center gap-2 mb-6">
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${difficultyBadgeClass}`}>
                  {problem?.difficulty}
                </span>

                {problem?.category && (
                  <span className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider border ${
                    isDark ? 'text-indigo-400 bg-indigo-500/15 border-indigo-500/30' : 'text-indigo-700 bg-indigo-50 border-indigo-200'
                  }`}>
                    {problem.category}
                  </span>
                )}

                <button
                  type="button"
                  onClick={handleJumpToTopics}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer select-none active:scale-95 border ${
                    isDark
                      ? 'bg-[#191b22] hover:bg-amber-500/15 border-white/10 hover:border-amber-500/30 text-slate-300 hover:text-amber-400'
                      : 'bg-slate-100 hover:bg-amber-50 border-slate-200 hover:border-amber-300 text-slate-700 hover:text-amber-700'
                  }`}
                >
                  <Tag size={11} className="text-amber-500" />
                  <span>Topics</span>
                  {problem?.tags?.length > 0 && (
                    <span className={`text-[10px] font-mono px-1.5 rounded-full ${
                      isDark ? 'text-slate-300 bg-[#242731]' : 'text-slate-700 bg-slate-200'
                    }`}>
                      {problem.tags.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleJumpToCompanies}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer select-none active:scale-95 border ${
                    isDark
                      ? 'bg-[#191b22] hover:bg-indigo-500/15 border-white/10 hover:border-indigo-500/30 text-slate-300 hover:text-indigo-400'
                      : 'bg-slate-100 hover:bg-indigo-50 border-slate-200 hover:border-indigo-300 text-slate-700 hover:text-indigo-700'
                  }`}
                >
                  <Building2 size={11} className="text-indigo-500" />
                  <span>Companies</span>
                  {problem?.companies?.length > 0 && (
                    <span className={`text-[10px] font-mono px-1.5 rounded-full ${
                      isDark ? 'text-slate-300 bg-[#242731]' : 'text-slate-700 bg-slate-200'
                    }`}>
                      {problem.companies.length}
                    </span>
                  )}
                </button>
              </div>

              {/* Description Text */}
              <div className={`max-w-none leading-relaxed mb-7 whitespace-pre-wrap font-sans text-[14px] ${
                isDark ? 'text-slate-300' : 'text-slate-700'
              }`}>
                {problem?.description}
              </div>

              {/* Visible Examples */}
              <div className="space-y-4 mb-7">
                {problem?.visibleTestCases?.map((tc, i) => (
                  <div
                    key={i}
                    className={`rounded-xl overflow-hidden border ${
                      isDark ? 'bg-[#0b0c10] border-white/10' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className={`px-4 py-2 border-b text-[11px] font-bold uppercase tracking-widest flex items-center justify-between ${
                      isDark ? 'bg-[#15171e] border-white/[0.06] text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}>
                      <span>Example {i + 1}</span>
                    </div>
                    <div className="p-4 space-y-2 font-mono text-xs sm:text-[13px]">
                      <div className="flex gap-2">
                        <span className="text-cyan-600 font-bold shrink-0">Input:</span>
                        <span className={`break-all ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{tc.input}</span>
                      </div>
                      <div className="flex gap-2">
                        <span className="text-emerald-600 font-bold shrink-0">Output:</span>
                        <span className={`break-all ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{tc.output}</span>
                      </div>
                      {tc.explanation && (
                        <div className={`text-xs mt-2.5 pt-2.5 border-t font-sans leading-relaxed ${
                          isDark ? 'text-slate-400 border-white/[0.06]' : 'text-slate-600 border-slate-200'
                        }`}>
                          <span className={`font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Explanation: </span>
                          {tc.explanation}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Constraints */}
              <div className="mb-7">
                <h3 className={`text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2 ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}>
                  <Layers size={14} className="text-cyan-500" /> Constraints:
                </h3>
                <div className={`rounded-xl p-4 space-y-2.5 border ${
                  isDark ? 'bg-[#0b0c10] border-white/10' : 'bg-slate-50 border-slate-200'
                }`}>
                  {Array.isArray(problem?.constraints) && problem.constraints.length > 0 ? (
                    <ul className="space-y-2">
                      {problem.constraints.map((c, i) => (
                        <li key={i} className={`flex items-start gap-2 text-xs font-mono ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                          <span className="text-cyan-500 font-bold">•</span>
                          <span className={`px-2 py-0.5 rounded border ${
                            isDark ? 'bg-[#15171e] border-white/[0.08]' : 'bg-white border-slate-200'
                          }`}>{c}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={`text-xs font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      • Standard algorithmic memory and time boundaries apply.
                    </p>
                  )}

                  <div className={`flex flex-wrap gap-2.5 pt-3 border-t text-[11px] font-mono ${
                    isDark ? 'border-white/[0.07]' : 'border-slate-200'
                  }`}>
                    <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded border ${
                      isDark ? 'bg-[#15171e] border-white/[0.08] text-slate-300' : 'bg-white border-slate-200 text-slate-600'
                    }`}>
                      <Clock size={12} className="text-cyan-500" /> Time Limit: {problem?.timeLimit || 2}s
                    </span>
                    <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded border ${
                      isDark ? 'bg-[#15171e] border-white/[0.08] text-slate-300' : 'bg-white border-slate-200 text-slate-600'
                    }`}>
                      <Database size={12} className="text-emerald-500" /> Memory Limit: {problem?.memoryLimit || 256}MB
                    </span>
                  </div>
                </div>
              </div>

              {/* Accordions */}
              <div className={`space-y-3 pt-4 border-t ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
                {/* Topics */}
                <div ref={topicsRef} className={`border rounded-xl overflow-hidden scroll-mt-6 ${
                  isDark ? 'border-white/10 bg-[#0b0c10]' : 'border-slate-200 bg-slate-50'
                }`}>
                  <button
                    onClick={() => setOpenTopics(!openTopics)}
                    className={`w-full px-4 py-3 flex items-center justify-between text-left transition-colors cursor-pointer ${
                      isDark ? 'hover:bg-[#15171e]' : 'hover:bg-slate-100'
                    }`}
                  >
                    <span className={`text-xs font-bold flex items-center gap-2 uppercase tracking-wider ${
                      isDark ? 'text-white' : 'text-slate-900'
                    }`}>
                      <Tag size={13} className="text-amber-500" />
                      Topics
                    </span>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                        isDark ? 'text-slate-300 bg-[#1a1c24]' : 'text-slate-600 bg-slate-200'
                      }`}>
                        {problem?.tags?.length || 0}
                      </span>
                      {openTopics ? <ChevronUp size={15} className="text-slate-400" /> : <ChevronDown size={15} className="text-slate-400" />}
                    </div>
                  </button>

                  {openTopics && (
                    <div className={`px-4 pb-4 pt-2.5 flex flex-wrap gap-1.5 border-t ${
                      isDark ? 'border-white/[0.06]' : 'border-slate-200'
                    }`}>
                      {problem?.tags && problem.tags.length > 0 ? (
                        problem.tags.map((t) => (
                          <span
                            key={t}
                            className={`text-xs font-medium px-3 py-1 rounded-lg transition-colors cursor-default border ${
                              isDark
                                ? 'bg-[#15171e] hover:bg-amber-500/15 text-slate-300 hover:text-amber-400 border-white/10 hover:border-amber-500/30'
                                : 'bg-white hover:bg-amber-50 text-slate-700 hover:text-amber-700 border-slate-200 hover:border-amber-300'
                            }`}
                          >
                            {t}
                          </span>
                        ))
                      ) : (
                        <span className={`text-xs italic ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>No topic tags assigned.</span>
                      )}
                    </div>
                  )}
                </div>

                {/* Companies */}
                <div ref={companiesRef} className={`border rounded-xl overflow-hidden scroll-mt-6 ${
                  isDark ? 'border-white/10 bg-[#0b0c10]' : 'border-slate-200 bg-slate-50'
                }`}>
                  <button
                    onClick={() => setOpenCompanies(!openCompanies)}
                    className={`w-full px-4 py-3 flex items-center justify-between text-left transition-colors cursor-pointer ${
                      isDark ? 'hover:bg-[#15171e]' : 'hover:bg-slate-100'
                    }`}
                  >
                    <span className={`text-xs font-bold flex items-center gap-2 uppercase tracking-wider ${
                      isDark ? 'text-white' : 'text-slate-900'
                    }`}>
                      <Building2 size={13} className="text-indigo-500" />
                      Companies
                    </span>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                        isDark ? 'text-slate-300 bg-[#1a1c24]' : 'text-slate-600 bg-slate-200'
                      }`}>
                        {problem?.companies?.length || 0}
                      </span>
                      {openCompanies ? <ChevronUp size={15} className="text-slate-400" /> : <ChevronDown size={15} className="text-slate-400" />}
                    </div>
                  </button>

                  {openCompanies && (
                    <div className={`px-4 pb-4 pt-2.5 flex flex-wrap gap-1.5 border-t ${
                      isDark ? 'border-white/[0.06]' : 'border-slate-200'
                    }`}>
                      {problem?.companies && problem.companies.length > 0 ? (
                        problem.companies.map((c) => (
                          <span
                            key={c}
                            className={`text-xs font-medium px-3 py-1 rounded-lg flex items-center gap-1.5 border ${
                              isDark
                                ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/25'
                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            }`}
                          >
                            <Building2 size={11} /> {c}
                          </span>
                        ))
                      ) : (
                        <div className={`w-full py-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          Asked by premier enterprise technology teams across top coding interviews.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* 2. EDITORIAL */}
          {activeLeftTab === 'editorial' && (
            isContestActive ? <RestrictedContent title="Editorial" /> :
            <motion.div
              key="edit"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="h-full flex flex-col items-center justify-center p-12 text-center"
            >
              <div className="relative mb-6">
                <div className="absolute inset-0 bg-cyan-500/10 blur-3xl rounded-full" />
                <div className={`relative p-7 rounded-3xl backdrop-blur-xl border ${
                  isDark ? 'bg-[#0b0c10] border-white/10' : 'bg-cyan-50 border-cyan-200'
                }`}>
                  <BookOpen size={44} className="text-cyan-500" strokeWidth={1.5} />
                </div>
              </div>
              <h2 className={`text-2xl font-bold uppercase tracking-tight mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Editorial Breakdown
              </h2>
              <p className={`text-xs max-w-sm leading-relaxed mb-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                The formal complexity proof and mathematical intuition for this algorithmic challenge are being indexed.
              </p>
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full border ${
                isDark ? 'bg-[#161820] border-white/10' : 'bg-slate-100 border-slate-200'
              }`}>
                <div className="w-2 h-2 rounded-full bg-cyan-500 animate-ping" />
                <span className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  Architect Analysis in Review
                </span>
              </div>
            </motion.div>
          )}

          {/* 3. SOLUTIONS */}
          {activeLeftTab === 'solutions' && (
            isContestActive ? <RestrictedContent title="Solutions" /> :
            <motion.div key="sol" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="p-6 space-y-6">
              <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b ${
                isDark ? 'border-white/10' : 'border-slate-200'
              }`}>
                <div className="flex items-start gap-3">
                  <div className={`p-2.5 rounded-2xl border shrink-0 mt-0.5 ${
                    isDark ? 'bg-amber-500/15 text-amber-400 border-amber-500/25' : 'bg-amber-50 text-amber-600 border-amber-200'
                  }`}>
                    <Lightbulb size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] font-mono font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border ${
                        isDark ? 'bg-cyan-500/15 text-cyan-400 border-cyan-500/25' : 'bg-cyan-50 text-cyan-700 border-cyan-200'
                      }`}>
                        Approach 1
                      </span>
                      <span className={`text-[10px] font-mono font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border ${
                        isDark ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}>
                        Optimal O(N)
                      </span>
                    </div>
                    <h2 className={`text-lg font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      Official Reference Solution & Walkthrough
                    </h2>
                    <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Canonical reference implementations verified against complete hidden test suites.
                    </p>
                  </div>
                </div>
              </div>

              {Array.isArray(problem?.referenceSolution) && problem.referenceSolution.filter((s) => s?.completeCode && s.completeCode.trim().length > 0).length > 0 ? (
                <div className="space-y-6">
                  <div className={`p-5 rounded-xl space-y-3 border ${
                    isDark ? 'bg-[#0b0c10] border-white/10' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <h3 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      <Sparkles size={14} className="text-amber-500" />
                      Intuition & Strategy
                    </h3>
                    <p className={`text-xs leading-relaxed font-sans ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      To solve <strong className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>"{problem?.title}"</strong> optimally, we leverage targeted algorithmic data traversal to prevent redundant recalculation. By maintaining invariant state bounds, we reduce exponential branching into linear or logarithmic complexity.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <div className={`p-3 rounded-xl flex items-start gap-2.5 border ${
                        isDark ? 'bg-[#15171e] border-white/[0.07]' : 'bg-white border-slate-200'
                      }`}>
                        <Clock size={15} className="text-cyan-500 shrink-0 mt-0.5" />
                        <div>
                          <div className={`text-[11px] font-bold uppercase font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>Time Complexity</div>
                          <div className="text-xs text-cyan-600 font-mono font-semibold">O(N) Optimal</div>
                          <div className={`text-[10px] leading-tight mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            Single pass traversal through input with constant operations.
                          </div>
                        </div>
                      </div>

                      <div className={`p-3 rounded-xl flex items-start gap-2.5 border ${
                        isDark ? 'bg-[#15171e] border-white/[0.07]' : 'bg-white border-slate-200'
                      }`}>
                        <Database size={15} className="text-emerald-500 shrink-0 mt-0.5" />
                        <div>
                          <div className={`text-[11px] font-bold uppercase font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>Space Complexity</div>
                          <div className="text-xs text-emerald-600 font-mono font-semibold">O(1) Auxiliary</div>
                          <div className={`text-[10px] leading-tight mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            Memory overhead is bounded to constant auxiliary pointers.
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Language Selector */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                        Select Language:
                      </span>
                      <span className={`text-[11px] font-mono ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                        {problem.referenceSolution.filter((s) => s?.completeCode && s.completeCode.trim().length > 0).length} language(s) available
                      </span>
                    </div>

                    <div className={`flex flex-wrap items-center gap-1.5 p-1 rounded-xl border w-fit ${
                      isDark ? 'bg-[#0b0c10] border-white/10' : 'bg-slate-100 border-slate-200'
                    }`}>
                      {problem.referenceSolution
                        .filter((s) => s?.completeCode && s.completeCode.trim().length > 0)
                        .map((sol) => {
                          const isCurrent = (activeSolutionLang || problem.referenceSolution[0].language) === sol.language;
                          return (
                            <button
                              key={sol.language}
                              onClick={() => setActiveSolutionLang(sol.language)}
                              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 border ${
                                isCurrent
                                  ? isDark
                                    ? 'bg-[#1b1d26] text-cyan-400 border-cyan-500/35 shadow-xs'
                                    : 'bg-white text-cyan-700 border-slate-200 shadow-xs'
                                  : isDark
                                    ? 'text-slate-400 hover:text-white border-transparent'
                                    : 'text-slate-600 hover:text-slate-900 border-transparent'
                              }`}
                            >
                              <Code2 size={13} className={isCurrent ? 'text-cyan-500' : 'text-slate-400'} />
                              <span>{sol.language}</span>
                            </button>
                          );
                        })}
                    </div>
                  </div>

                  {problem.referenceSolution
                    .filter((s) => s?.completeCode && s.completeCode.trim().length > 0)
                    .filter((s) => s.language === (activeSolutionLang || problem.referenceSolution[0].language))
                    .map((sol, idx) => {
                      const lineCount = sol.completeCode ? sol.completeCode.split('\n').length : 0;
                      return (
                        <div key={idx} className={`rounded-xl overflow-hidden shadow-md border ${
                          isDark ? 'bg-[#0b0c10] border-white/10' : 'bg-white border-slate-200'
                        }`}>
                          <div className={`px-4 py-2.5 flex items-center justify-between border-b ${
                            isDark ? 'bg-[#15171e] border-white/[0.07]' : 'bg-slate-50 border-slate-200'
                          }`}>
                            <div className="flex items-center gap-2.5">
                              <span className="text-xs font-bold uppercase text-cyan-600 font-mono tracking-wider flex items-center gap-1.5">
                                <Code2 size={14} />
                                {sol.language}
                              </span>
                              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                                isDark ? 'text-slate-300 bg-[#1e212b] border-white/10' : 'text-slate-600 bg-white border-slate-200'
                              }`}>
                                {lineCount} lines
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => copyToClipboard(sol.completeCode)}
                                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer active:scale-95 border ${
                                  isDark
                                    ? 'bg-[#1b1d26] hover:bg-[#232632] border-white/10 text-slate-300 hover:text-white'
                                    : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-900'
                                }`}
                              >
                                {copied ? <ClipboardCheck size={13} className="text-emerald-500" /> : <Copy size={13} />}
                                <span>{copied ? 'Copied' : 'Copy Code'}</span>
                              </button>

                              <button
                                onClick={() => {
                                  const match = LANGUAGES.find((l) => l.backend === sol.language.toLowerCase());
                                  if (match) setSelectedLang(match);
                                  setCode(sol.completeCode);
                                  if (typeof window !== 'undefined' && problemId) {
                                    localStorage.setItem(getDraftKey((match || selectedLang).id), sol.completeCode);
                                  }
                                  toast.success(`Loaded ${sol.language} reference solution into editor!`, { icon: '⚡' });
                                }}
                                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer active:scale-95 border ${
                                  isDark
                                    ? 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-500/30 text-cyan-300'
                                    : 'bg-cyan-50 hover:bg-cyan-100 border-cyan-300 text-cyan-700'
                                }`}
                              >
                                <ExternalLink size={13} />
                                <span>Load in Editor</span>
                              </button>
                            </div>
                          </div>

                          <div className={isDark ? 'bg-[#1e1e1e]' : 'bg-white'}>
                            <Editor
                              height="360px"
                              theme={isDark ? 'vs-dark' : 'light'}
                              language={sol.language.toLowerCase() === 'c++' ? 'cpp' : sol.language.toLowerCase()}
                              value={sol.completeCode}
                              options={{
                                readOnly: true,
                                minimap: { enabled: false },
                                scrollBeyondLastLine: false,
                                fontSize: 13,
                                lineNumbers: 'on',
                                domReadOnly: true,
                                contextmenu: false,
                                fontFamily: 'JetBrains Mono, Fira Code, monospace',
                                padding: { top: 12, bottom: 12 }
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <div className={`py-20 flex flex-col items-center justify-center text-center border border-dashed rounded-2xl p-8 ${
                  isDark ? 'bg-[#0b0c10] border-white/10' : 'bg-slate-50 border-slate-300'
                }`}>
                  <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mb-4 text-cyan-500 ${
                    isDark ? 'bg-cyan-500/15 border-cyan-500/25' : 'bg-cyan-50 border-cyan-200'
                  }`}>
                    <Lightbulb size={24} />
                  </div>
                  <h4 className={`text-sm font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    No Reference Solutions Published Yet
                  </h4>
                  <p className={`text-xs max-w-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    The reference solutions for this challenge are currently undergoing automated review or protected by contest protocols.
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {/* 4. SUBMISSIONS */}
          {activeLeftTab === 'submissions' && (
            <div key="sub" className="p-6">
              <SubmissionHistory problemId={problemId} refreshKey={submissionVersion} />
            </div>
          )}

          {/* 5. AI MENTOR */}
          {activeLeftTab === 'ai-help' && (
            isContestActive ? <RestrictedContent title="AI Help" /> :
            <ChatAI problem={problem} key="ai" />
          )}
        </AnimatePresence>
      </div>
    </section>
  );

  const visibleCases = Array.isArray(problem?.visibleTestCases) ? problem.visibleTestCases : [];
  const activeRunCase = runResult?.testCases?.[selectedCaseIdx] || runResult?.testCases?.[0];

  // ========================================================
  // RIGHT PANEL: 2 CLEAN CARDS (CODE EDITOR CARD + CONSOLE CARD)
  // ========================================================
  const rightPanelJSX = (
    <section
      ref={rightPaneRef}
      style={rightPaneStyle}
      className="flex flex-col min-w-0 min-h-0 overflow-hidden"
    >
      {/* CARD 1: CODE EDITOR */}
      {!(consoleOpen && consoleMaximized) && (
        <div
          className={`flex-1 min-h-0 flex flex-col rounded-xl border overflow-hidden ${
            isDark ? 'bg-[#111217] border-white/[0.08]' : 'bg-white border-slate-200 shadow-xs'
          }`}
        >
          {/* Clean Single Editor Header */}
          <div className={`h-10 relative z-30 border-b flex items-center justify-between px-3 shrink-0 select-none ${
            isDark ? 'bg-[#0b0c10] border-white/[0.07]' : 'bg-slate-50 border-slate-200'
          }`}>
            <div className="flex items-center gap-2">
              <div className={`flex gap-1 p-0.5 rounded-lg border ${
                isDark ? 'bg-[#15171e] border-white/[0.08]' : 'bg-slate-100 border-slate-200'
              }`}>
                {LANGUAGES.map((lang) => {
                  const active = selectedLang.id === lang.id;
                  return (
                    <button
                      key={lang.id}
                      onClick={() => handleLanguageChange(lang)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wide transition-all cursor-pointer flex items-center gap-1.5 border ${
                        active
                          ? isDark
                            ? 'bg-[#1e222d] text-cyan-300 border-cyan-500/35 shadow-xs'
                            : 'bg-white text-cyan-700 border-slate-200 shadow-xs'
                          : isDark
                            ? 'text-slate-400 hover:text-white border-transparent'
                            : 'text-slate-600 hover:text-slate-900 border-transparent'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${active ? lang.dot : 'bg-slate-400/50'}`} />
                      <span>{lang.label}</span>
                    </button>
                  );
                })}
              </div>

              <span className={`hidden xl:inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded border ${
                isDark ? 'bg-[#15171e] border-white/[0.07] text-slate-400' : 'bg-white border-slate-200 text-slate-500'
              }`}>
                <Code2 size={11} className="text-cyan-500" />
                {selectedLang.file}
              </span>
            </div>

            <div className="flex items-center gap-1 relative" ref={settingsRef}>
              <button
                onClick={handleCopyEditorCode}
                title="Copy editor code"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isDark ? 'text-slate-400 hover:text-white hover:bg-[#1a1c24]' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                {codeCopied ? <ClipboardCheck size={14} className="text-emerald-500" /> : <Copy size={14} />}
              </button>

              <button
                onClick={handleResetCode}
                title="Reset to starter code"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isDark ? 'text-slate-400 hover:text-amber-400 hover:bg-[#1a1c24]' : 'text-slate-500 hover:text-amber-600 hover:bg-slate-200/70'
                }`}
              >
                <RotateCcw size={14} />
              </button>

              <button
                onClick={() => setShowEditorSettings((v) => !v)}
                title="Editor settings"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  showEditorSettings
                    ? isDark ? 'bg-cyan-500/20 text-cyan-400' : 'bg-cyan-50 text-cyan-700'
                    : isDark ? 'text-slate-400 hover:text-white hover:bg-[#1a1c24]' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                <SlidersHorizontal size={14} />
              </button>

              {showEditorSettings && (
                <div className={`absolute right-0 top-9 z-40 w-64 rounded-xl border p-4 shadow-xl space-y-3.5 ${
                  isDark ? 'bg-[#14161d] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
                }`}>
                  <div className={`flex items-center justify-between pb-2 border-b ${
                    isDark ? 'border-white/10' : 'border-slate-200'
                  }`}>
                    <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <Settings size={13} className="text-cyan-500" />
                      Editor Preferences
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">Font Size</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setEditorFontSize((s) => Math.max(11, s - 1))}
                        className={`w-6 h-6 rounded border text-xs font-bold cursor-pointer ${
                          isDark ? 'border-white/10 hover:bg-[#1e222d]' : 'border-slate-200 hover:bg-slate-100'
                        }`}
                      >-</button>
                      <span className="text-xs font-mono w-9 text-center">{editorFontSize}px</span>
                      <button
                        onClick={() => setEditorFontSize((s) => Math.min(20, s + 1))}
                        className={`w-6 h-6 rounded border text-xs font-bold cursor-pointer ${
                          isDark ? 'border-white/10 hover:bg-[#1e222d]' : 'border-slate-200 hover:bg-slate-100'
                        }`}
                      >+</button>
                    </div>
                  </div>

                  <button
                    onClick={() => setEditorWordWrap((v) => !v)}
                    className="w-full flex items-center justify-between text-xs font-medium cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5"><WrapText size={13} /> Word Wrap</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      editorWordWrap
                        ? isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-50 text-emerald-700'
                        : isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-500'
                    }`}>{editorWordWrap ? 'On' : 'Off'}</span>
                  </button>

                  <button
                    onClick={() => setEditorMinimap((v) => !v)}
                    className="w-full flex items-center justify-between text-xs font-medium cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5"><Layers size={13} /> Minimap</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      editorMinimap
                        ? isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-50 text-emerald-700'
                        : isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-500'
                    }`}>{editorMinimap ? 'On' : 'Off'}</span>
                  </button>
                </div>
              )}

              <button
                onClick={() => setLayoutMode(layoutMode === 'focus-code' ? 'split' : 'focus-code')}
                title={layoutMode === 'focus-code' ? 'Restore split view' : 'Expand editor'}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  layoutMode === 'focus-code'
                    ? isDark ? 'bg-cyan-500/20 text-cyan-400' : 'bg-cyan-50 text-cyan-700'
                    : isDark ? 'text-slate-400 hover:text-white hover:bg-[#1a1c24]' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                {layoutMode === 'focus-code' ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
            </div>
          </div>

          {/* Monaco Code Editor */}
          <div
            className={`flex-1 min-h-0 relative z-10 ${isDark ? 'bg-[#1e1e1e]' : 'bg-white'} ${
              isDraggingSplit || isDraggingConsole ? 'pointer-events-none select-none' : ''
            }`}
          >
            <Editor
              height="100%"
              theme={isDark ? 'vs-dark' : 'light'}
              language={selectedLang.monaco}
              value={code}
              onChange={handleCodeChange}
              onMount={handleEditorMount}
              options={{
                minimap: { enabled: editorMinimap },
                fontSize: editorFontSize,
                wordWrap: editorWordWrap ? 'on' : 'off',
                lineNumbers: 'on',
                fontFamily: 'JetBrains Mono, Fira Code, monospace',
                padding: { top: 14, bottom: 14 },
                smoothScrolling: true,
                cursorSmoothCaretAnimation: 'on',
                automaticLayout: true,
                scrollBeyondLastLine: false,
                renderLineHighlight: 'all',
                tabSize: 2
              }}
            />
          </div>

          {/* Slim IDE Status Strip */}
          <div className={`h-6.5 px-3 border-t flex items-center justify-between text-[10px] font-mono shrink-0 select-none ${
            isDark ? 'bg-[#0b0c10] border-white/[0.06] text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'
          }`}>
            <div className="flex items-center gap-2.5">
              <span>Ln {cursorPos.lineNumber}, Col {cursorPos.column}</span>
              <span>•</span>
              <span>{selectedLang.runtimeLabel}</span>
              <span className="hidden md:inline">•</span>
              <span className="hidden md:inline text-emerald-600 font-semibold">Saved locally</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5">
              <Keyboard size={11} />
              <span>Ctrl+Enter Run · Ctrl+Shift+Enter Submit</span>
            </div>
          </div>
        </div>
      )}

      {/* Draggable Console Gap */}
      {consoleOpen && !consoleMaximized && (
        <div
          onMouseDown={() => setIsDraggingConsole(true)}
          onDoubleClick={() => setConsoleRatio(38)}
          title="Drag to resize console (double-click to reset)"
          className="h-2 shrink-0 flex items-center justify-center cursor-row-resize group"
        >
          <div className={`w-10 h-1 rounded-full transition-colors ${
            isDraggingConsole
              ? 'bg-cyan-500'
              : isDark ? 'bg-white/15 group-hover:bg-cyan-500' : 'bg-slate-300 group-hover:bg-cyan-500'
          }`} />
        </div>
      )}

      {/* Spacer when console is collapsed */}
      {!consoleOpen && <div className="h-2 shrink-0" />}

      {/* CARD 2: CONSOLE / TESTCASES / VERDICT */}
      <div
        style={!consoleOpen ? undefined : consoleMaximized ? { flex: '1 1 0%' } : { height: `${consoleRatio}%`, minHeight: '165px' }}
        className={`flex flex-col min-h-0 overflow-hidden rounded-xl border ${
          isDark ? 'bg-[#111217] border-white/[0.08]' : 'bg-white border-slate-200 shadow-xs'
        }`}
      >
        {/* Single Console Header Bar */}
        <div className={`h-10 px-3 flex items-center justify-between shrink-0 select-none ${
          consoleOpen ? 'border-b' : ''
        } ${isDark ? 'bg-[#0b0c10] border-white/[0.07]' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                setConsoleOpen(true);
                setConsoleTab('testcase');
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 border ${
                consoleOpen && consoleTab === 'testcase'
                  ? isDark ? 'bg-[#1b1d26] text-white border-white/15' : 'bg-white text-slate-900 border-slate-200 shadow-xs'
                  : isDark ? 'text-slate-400 hover:text-white border-transparent' : 'text-slate-600 hover:text-slate-900 border-transparent'
              }`}
            >
              <CheckCircle size={12} className="text-emerald-500" />
              <span>Testcase</span>
            </button>

            <button
              onClick={() => {
                setConsoleOpen(true);
                setConsoleTab('result');
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 border ${
                consoleOpen && consoleTab === 'result'
                  ? isDark ? 'bg-[#1b1d26] text-white border-white/15' : 'bg-white text-slate-900 border-slate-200 shadow-xs'
                  : isDark ? 'text-slate-400 hover:text-white border-transparent' : 'text-slate-600 hover:text-slate-900 border-transparent'
              }`}
            >
              <Terminal size={12} className="text-cyan-500" />
              <span>Test Result</span>
              {runResult && (
                <span className={`w-1.5 h-1.5 rounded-full ${runResult.success ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              )}
            </button>

            <button
              onClick={() => {
                setConsoleOpen(true);
                setConsoleTab('submission');
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 border ${
                consoleOpen && consoleTab === 'submission'
                  ? isDark ? 'bg-[#1b1d26] text-white border-white/15' : 'bg-white text-slate-900 border-slate-200 shadow-xs'
                  : isDark ? 'text-slate-400 hover:text-white border-transparent' : 'text-slate-600 hover:text-slate-900 border-transparent'
              }`}
            >
              <Award size={12} className="text-amber-500" />
              <span>Submission</span>
              {submitResult && (
                <span className={`w-1.5 h-1.5 rounded-full ${submitResult.accepted ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              )}
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                setConsoleOpen(true);
                setConsoleTab('testcase');
                setCustomInputMode(true);
              }}
              className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                consoleOpen && consoleTab === 'testcase' && customInputMode
                  ? isDark ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-50 text-amber-700'
                  : isDark ? 'text-slate-400 hover:text-amber-300' : 'text-slate-500 hover:text-amber-700'
              }`}
            >
              Custom Input
            </button>

            {consoleOpen && (
              <button
                onClick={() => setConsoleMaximized((v) => !v)}
                title={consoleMaximized ? 'Restore console size' : 'Maximize console'}
                className={`p-1 rounded-md cursor-pointer transition-colors ${
                  isDark ? 'text-slate-400 hover:text-white hover:bg-[#1a1c24]' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                {consoleMaximized ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              </button>
            )}

            <button
              onClick={() => {
                if (consoleOpen) setConsoleMaximized(false);
                setConsoleOpen((v) => !v);
              }}
              title={consoleOpen ? 'Collapse console' : 'Expand console'}
              className={`p-1 rounded-md cursor-pointer transition-colors ${
                isDark ? 'text-slate-400 hover:text-white hover:bg-[#1a1c24]' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              {consoleOpen ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
            </button>
          </div>
        </div>

        {/* Console Scrollable Body */}
        {consoleOpen && (
          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar min-h-0">
            {/* TAB A: TESTCASE & CUSTOM INPUT */}
            {consoleTab === 'testcase' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {visibleCases.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setCustomInputMode(false);
                        setSelectedCaseIdx(idx);
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                        !customInputMode && selectedCaseIdx === idx
                          ? isDark
                            ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                            : 'bg-cyan-50 border-cyan-300 text-cyan-700'
                          : isDark
                            ? 'bg-[#15171e] border-white/10 text-slate-400 hover:text-white'
                            : 'bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Case {idx + 1}
                    </button>
                  ))}
                  <button
                    onClick={() => setCustomInputMode(true)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer border flex items-center gap-1 ${
                      customInputMode
                        ? isDark
                          ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                          : 'bg-amber-50 border-amber-300 text-amber-700'
                        : isDark
                          ? 'bg-[#15171e] border-white/10 text-slate-400 hover:text-white'
                          : 'bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Terminal size={11} />
                    <span>Custom Input</span>
                  </button>
                </div>

                {customInputMode ? (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <label className={`text-[10px] font-bold uppercase tracking-widest block ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                      }`}>
                        Standard Input (stdin)
                      </label>
                      <textarea
                        rows={4}
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                        placeholder="Enter custom test input..."
                        className={`w-full rounded-xl p-3 font-mono text-xs border focus:outline-none ${
                          isDark
                            ? 'bg-[#0b0c10] border-white/10 text-slate-200 focus:border-cyan-500/50'
                            : 'bg-white border-slate-300 text-slate-900 focus:border-cyan-500'
                        }`}
                      />
                    </div>
                    <button
                      disabled={processing}
                      onClick={handleCustomRun}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border cursor-pointer disabled:opacity-50 ${
                        isDark
                          ? 'bg-cyan-500/20 hover:bg-cyan-500/30 border-cyan-500/35 text-cyan-300'
                          : 'bg-cyan-50 hover:bg-cyan-100 border-cyan-300 text-cyan-700'
                      }`}
                    >
                      <Play size={12} />
                      <span>{processingMode === 'custom' ? 'Running Custom...' : 'Run Custom Input'}</span>
                    </button>
                  </div>
                ) : visibleCases[selectedCaseIdx] ? (
                  <div className="space-y-3 font-mono text-xs">
                    <div className="space-y-1">
                      <div className={`text-[10px] uppercase font-bold tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Input
                      </div>
                      <pre className={`p-3 rounded-xl border whitespace-pre-wrap break-all ${
                        isDark ? 'bg-[#0b0c10] border-white/10 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}>
                        {visibleCases[selectedCaseIdx].input}
                      </pre>
                    </div>
                    <div className="space-y-1">
                      <div className={`text-[10px] uppercase font-bold tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Expected Output
                      </div>
                      <pre className={`p-3 rounded-xl border whitespace-pre-wrap break-all ${
                        isDark ? 'bg-[#0b0c10] border-white/10 text-emerald-300' : 'bg-slate-50 border-slate-200 text-emerald-700'
                      }`}>
                        {visibleCases[selectedCaseIdx].output}
                      </pre>
                    </div>
                  </div>
                ) : (
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No visible test cases configured.</p>
                )}
              </div>
            )}

            {/* TAB B: TEST RESULT */}
            {consoleTab === 'result' && (
              runResult ? (
                <div className="space-y-4">
                  <div className={`p-3.5 rounded-xl border flex items-center justify-between ${
                    runResult.success
                      ? isDark ? 'bg-emerald-500/15 border-emerald-500/30' : 'bg-emerald-50 border-emerald-200'
                      : isDark ? 'bg-rose-500/15 border-rose-500/30' : 'bg-rose-50 border-rose-200'
                  }`}>
                    <div className="flex items-center gap-3">
                      {runResult.success ? <CheckCircle className="text-emerald-500" size={20} /> : <AlertCircle className="text-rose-500" size={20} />}
                      <div>
                        <div className={`font-bold uppercase tracking-wider text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          {runResult.custom
                            ? (runResult.success ? 'Custom Run Complete' : 'Custom Run Error')
                            : (runResult.success ? 'Accepted' : (runResult.compileError ? 'Compilation Error' : 'Wrong Answer'))}
                        </div>
                        <div className={`text-[11px] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                          {runResult.userMessage}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`text-[10px] uppercase font-bold tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Runtime</div>
                      <div className="font-mono text-xs font-bold text-cyan-600">{runResult.runtime}</div>
                    </div>
                  </div>

                  {runResult.compileError && (
                    <div className={`p-3.5 rounded-xl border text-xs font-mono whitespace-pre-wrap ${
                      isDark ? 'border-rose-500/30 bg-rose-500/15 text-rose-300' : 'border-rose-200 bg-rose-50 text-rose-700'
                    }`}>
                      <div className="text-[10px] uppercase font-bold tracking-widest text-rose-600 mb-1">Compiler Diagnostics</div>
                      {runResult.compileError.stderr || runResult.compileError.compileOutput || runResult.compileError.message}
                    </div>
                  )}

                  {!runResult.custom && runResult.testCases.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {runResult.testCases.map((tc, idx) => {
                        const isPassed = tc.passed ?? (tc.statusId === 3 || tc.status_id === 3 || tc.status === 'accepted');
                        return (
                          <button
                            key={idx}
                            onClick={() => setSelectedCaseIdx(idx)}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 border cursor-pointer transition-all ${
                              selectedCaseIdx === idx
                                ? isDark ? 'bg-[#1e222d] border-cyan-500/40 text-white' : 'bg-cyan-50 border-cyan-300 text-cyan-800'
                                : isDark ? 'bg-[#15171e] border-white/10 text-slate-300 hover:bg-[#1b1d26]' : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            <span className={`w-2 h-2 rounded-full ${isPassed ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                            <span>Case {tc.index || idx + 1}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {activeRunCase && (
                    <div className="space-y-3 font-mono text-xs">
                      {(activeRunCase.input ?? activeRunCase.stdin) && (
                        <div className="space-y-1">
                          <div className={`text-[10px] uppercase font-bold tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Input</div>
                          <pre className={`p-3 rounded-xl border whitespace-pre-wrap break-all ${
                            isDark ? 'bg-[#0b0c10] border-white/10 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'
                          }`}>{activeRunCase.input ?? activeRunCase.stdin}</pre>
                        </div>
                      )}

                      <div className={`grid gap-3 ${runResult.custom ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                        {!runResult.custom && (
                          <div className="space-y-1">
                            <div className="text-emerald-600 text-[10px] uppercase font-bold tracking-widest">Expected</div>
                            <pre className={`p-3 rounded-xl border min-h-[42px] whitespace-pre-wrap break-all ${
                              isDark ? 'bg-[#0b0c10] border-white/10 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'
                            }`}>{activeRunCase.expected ?? activeRunCase.expected_output ?? ''}</pre>
                          </div>
                        )}
                        <div className="space-y-1">
                          <div className="text-cyan-600 text-[10px] uppercase font-bold tracking-widest">Output</div>
                          <pre className={`p-3 rounded-xl border min-h-[42px] whitespace-pre-wrap break-all ${
                            isDark ? 'bg-[#0b0c10] border-white/10 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'
                          }`}>{activeRunCase.stdout || activeRunCase.actual || (activeRunCase.stderr ? `Error: ${activeRunCase.stderr}` : '(empty output)')}</pre>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center py-8 text-center">
                  <Terminal size={30} className="mb-2 text-slate-400/60" />
                  <p className="font-bold uppercase tracking-widest text-xs text-slate-400">
                    Click Run in the top bar to see visible test outputs
                  </p>
                </div>
              )
            )}

            {/* TAB C: SUBMISSION VERDICT */}
            {consoleTab === 'submission' && (
              submitResult ? (
                <motion.div initial={{ scale: 0.97, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="max-w-xl mx-auto py-1 space-y-4">
                  <div className="flex items-center gap-4">
                    <div className={`w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 border-2 ${
                      submitResult.accepted
                        ? isDark ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400' : 'bg-emerald-50 border-emerald-300 text-emerald-600'
                        : isDark ? 'bg-rose-500/15 border-rose-500/40 text-rose-400' : 'bg-rose-50 border-rose-300 text-rose-600'
                    }`}>
                      {submitResult.accepted ? <Award size={26} /> : <XCircle size={26} />}
                    </div>
                    <div className="min-w-0">
                      <h2 className={`text-2xl font-black uppercase tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {submitResult.accepted
                          ? 'Accepted'
                          : (submitResult.compileError ? 'Compilation Error' : (submitResult.firstFailure?.statusLabel || 'Rejected'))}
                      </h2>
                      <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                        {submitResult.accepted
                          ? 'Great job! Solution passed all hidden evaluation cases.'
                          : (submitResult.message || submitResult.firstFailure?.message || 'Solution failed on test cases.')}
                      </p>
                    </div>
                  </div>

                  {submitResult.totalTestCases > 0 && (
                    <div className={`p-3.5 rounded-xl border space-y-2 ${
                      isDark ? 'bg-[#0b0c10] border-white/10' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                        <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Hidden Test Cases</span>
                        <span className={`font-mono ${submitResult.accepted ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {submitResult.passedTestCases ?? 0} / {submitResult.totalTestCases} Passed
                        </span>
                      </div>
                      <div className={`w-full h-2 rounded-full overflow-hidden ${isDark ? 'bg-[#1b1d26]' : 'bg-slate-200'}`}>
                        <div
                          className={`h-full transition-all duration-500 rounded-full ${submitResult.accepted ? 'bg-emerald-500' : 'bg-rose-500'}`}
                          style={{ width: `${Math.round(((submitResult.passedTestCases ?? 0) / submitResult.totalTestCases) * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#0b0c10] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                      <div className={`text-[10px] uppercase font-bold tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Runtime</div>
                      <div className="font-mono text-sm font-bold text-cyan-600 mt-0.5">
                        {submitResult.runtime != null ? `${Math.round(submitResult.runtime)} ms` : '0 ms'}
                      </div>
                    </div>
                    <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#0b0c10] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                      <div className={`text-[10px] uppercase font-bold tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Memory</div>
                      <div className="font-mono text-sm font-bold text-emerald-600 mt-0.5">
                        {submitResult.memory ? (submitResult.memory < 1024 ? `${submitResult.memory} KB` : `${(submitResult.memory / 1024).toFixed(2)} MB`) : '0 KB'}
                      </div>
                    </div>
                    <div className={`p-3 rounded-xl border ${isDark ? 'bg-amber-500/15 border-amber-500/25' : 'bg-amber-50 border-amber-200'}`}>
                      <div className="text-[10px] text-amber-600 uppercase font-bold tracking-wider">Points</div>
                      <div className="font-mono text-sm font-bold text-amber-600 mt-0.5">+{submitResult.pointsEarned || 0}</div>
                    </div>
                  </div>

                  {submitResult.compileError && (
                    <div className={`p-3.5 rounded-xl border text-xs font-mono whitespace-pre-wrap ${
                      isDark ? 'border-rose-500/30 bg-rose-500/15 text-rose-300' : 'border-rose-200 bg-rose-50 text-rose-700'
                    }`}>
                      <div className="text-[10px] uppercase font-bold tracking-widest text-rose-600 mb-1">Compiler Diagnostics</div>
                      {submitResult.compileError.stderr || submitResult.compileError.compileOutput || submitResult.compileError.message}
                    </div>
                  )}

                  {submitResult.firstFailure && !submitResult.accepted && !submitResult.compileError && (
                    <div className={`p-3.5 rounded-xl border space-y-2 ${
                      isDark ? 'border-amber-500/30 bg-amber-500/15' : 'border-amber-200 bg-amber-50'
                    }`}>
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-amber-600">
                        <span>Failed at Case #{submitResult.firstFailure.index}</span>
                        <span>{submitResult.firstFailure.statusLabel}</span>
                      </div>
                      {submitResult.firstFailure.message && (
                        <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{submitResult.firstFailure.message}</p>
                      )}
                      {submitResult.firstFailure.stderr && (
                        <pre className={`p-2.5 rounded-lg text-[11px] font-mono whitespace-pre-wrap break-all ${
                          isDark ? 'bg-[#0b0c10] text-amber-200' : 'bg-white border border-amber-200 text-amber-800'
                        }`}>
                          {submitResult.firstFailure.stderr}
                        </pre>
                      )}
                    </div>
                  )}

                  {Array.isArray(submitResult.cases) && submitResult.cases.length > 0 && (
                    <div className={`p-3.5 rounded-xl border space-y-2 ${
                      isDark ? 'bg-[#0b0c10] border-white/10' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Test Suite Breakdown
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {submitResult.cases.map((tc, i) => (
                          <div
                            key={i}
                            className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between text-[11px] font-mono ${
                              tc.passed
                                ? isDark ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : isDark ? 'bg-rose-500/15 border-rose-500/30 text-rose-400' : 'bg-rose-50 border-rose-200 text-rose-700'
                            }`}
                          >
                            <span className="flex items-center gap-1 font-bold">
                              {tc.passed ? <CheckCircle size={11} /> : <XCircle size={11} />}
                              #{tc.index ?? i + 1}
                            </span>
                            <span className="text-[10px] opacity-80">
                              {tc.runtime != null ? `${Math.round(tc.runtime)}ms` : '—'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="text-center pt-1">
                    <button
                      onClick={() => {
                        if (layoutMode === 'focus-code') setLayoutMode('split');
                        setActiveLeftTab('submissions');
                      }}
                      className={`text-xs font-bold uppercase tracking-widest transition-colors cursor-pointer ${
                        isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      View Full Submissions History →
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center py-8 text-center">
                  <Award size={30} className="mb-2 text-slate-400/60" />
                  <p className="font-bold uppercase tracking-widest text-xs text-slate-400">
                    Click Submit in the top bar to evaluate all hidden tests
                  </p>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </section>
  );

  return (
    <div className={`problem-workspace nav-font h-screen flex flex-col transition-colors overflow-hidden ${
      isDark ? 'bg-[#07080b] text-slate-200' : 'bg-[#eef2f6] text-slate-800'
    }`}>
      {/* ========================================================
          TOP NAVIGATION BAR (UNIFIED RUN & SUBMIT + LAYOUT PICKER)
      ======================================================== */}
      <header className={`h-13 relative z-50 border-b flex items-center justify-between px-4 shrink-0 select-none gap-3 ${
        isDark ? 'bg-[#0b0c10] border-white/[0.07]' : 'bg-white border-slate-200 shadow-xs'
      }`}>
        {/* Left: Back, Problem Title, Solved */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            to="/practice"
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all text-xs font-semibold shrink-0 border ${
              isDark
                ? 'bg-[#15171e] hover:bg-[#1c1f29] border-white/10 text-slate-300 hover:text-white'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700 hover:text-slate-900'
            }`}
          >
            <ChevronLeft size={15} />
            <span className="hidden sm:inline">Problems</span>
          </Link>

          <div className={`h-4 w-[1px] shrink-0 ${isDark ? 'bg-white/10' : 'bg-slate-200'}`} />

          <h2 className={`font-bold text-sm sm:text-base tracking-tight truncate max-w-[180px] md:max-w-[260px] ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            {problem?.problemCode ? `${problem.problemCode}. ` : ''}{problem?.title}
          </h2>

          {isSolved && (
            <span className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${
              isDark ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}>
              <CheckCircle2 size={13} className="text-emerald-500" />
              <span>Solved</span>
            </span>
          )}
        </div>

        {/* Center: SINGLE UNIFIED RUN & SUBMIT CONTROL GROUP */}
        <div className={`flex items-center gap-1.5 p-1 rounded-xl border shrink-0 ${
          isDark ? 'bg-[#121319] border-white/[0.08]' : 'bg-slate-100 border-slate-200'
        }`}>
          <button
            disabled={processing}
            onClick={handleRun}
            title="Run visible test cases (Ctrl+Enter)"
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer active:scale-95 ${
              isDark
                ? 'bg-[#1c1e28] hover:bg-[#252836] text-slate-100'
                : 'bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 shadow-xs'
            }`}
          >
            <Play size={12} className={isDark ? 'fill-slate-100' : 'fill-slate-800'} />
            <span>{processingMode === 'run' ? 'Running...' : 'Run'}</span>
          </button>

          <button
            disabled={processing}
            onClick={handleSubmit}
            title="Submit for full evaluation (Ctrl+Shift+Enter)"
            style={{ color: '#ffffff' }}
            className="cta-submit-btn flex items-center gap-1.5 px-4 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 rounded-lg text-xs font-black uppercase tracking-wider transition-all shadow-sm shadow-emerald-600/25 disabled:opacity-50 cursor-pointer active:scale-95"
          >
            <Send size={12} />
            <span>{processingMode === 'submit' ? 'Judging...' : 'Submit'}</span>
          </button>
        </div>

        {/* Right: Timer, Clean Layout Picker & Theme Switcher */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Session Timer */}
          <div className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-mono font-bold ${
            isDark ? 'bg-[#15171e] border-white/10 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'
          }`}>
            <Clock size={12} className={isTimerRunning ? 'text-emerald-500' : 'text-slate-400'} />
            <span>{formatTime(seconds)}</span>
            <button
              onClick={() => setIsTimerRunning(!isTimerRunning)}
              title={isTimerRunning ? 'Pause timer' : 'Resume timer'}
              className={`ml-0.5 cursor-pointer ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
            >
              {isTimerRunning ? <Pause size={11} /> : <Play size={11} />}
            </button>
            <button
              onClick={() => setSeconds(0)}
              title="Reset timer"
              className={`cursor-pointer ${isDark ? 'text-slate-400 hover:text-rose-400' : 'text-slate-500 hover:text-rose-600'}`}
            >
              <RotateCcw size={11} />
            </button>
          </div>

          {/* Layout Selector Dropdown */}
          <div className="relative" ref={layoutMenuRef}>
            <button
              onClick={() => setShowLayoutMenu((v) => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                showLayoutMenu
                  ? isDark ? 'bg-cyan-500/20 border-cyan-500/35 text-cyan-300' : 'bg-cyan-50 border-cyan-300 text-cyan-700'
                  : isDark ? 'bg-[#15171e] hover:bg-[#1c1f29] border-white/10 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
              }`}
              title="Change workspace layout"
            >
              <CurrentLayoutIcon size={14} />
              <span className="hidden lg:inline">{currentLayoutPreset.label}</span>
              <ChevronDown size={12} className={`transition-transform ${showLayoutMenu ? 'rotate-180' : ''}`} />
            </button>

            {showLayoutMenu && (
              <div className={`absolute right-0 top-10 z-50 w-64 rounded-2xl border p-2 shadow-xl space-y-1 ${
                isDark ? 'bg-[#14161d] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
              }`}>
                <div className={`px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  <Layout size={11} />
                  <span>Workspace Layout</span>
                </div>

                {LAYOUT_PRESETS.map((opt) => {
                  const Icon = opt.icon;
                  const active = layoutMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => {
                        setLayoutMode(opt.id);
                        setShowLayoutMenu(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                        active
                          ? isDark ? 'bg-cyan-500/15 text-cyan-300' : 'bg-cyan-50 text-cyan-700'
                          : isDark ? 'hover:bg-[#1b1d26] text-slate-300' : 'hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon size={15} className={active ? 'text-cyan-500' : 'text-slate-400'} />
                        <div>
                          <div className="text-xs font-bold leading-tight">{opt.label}</div>
                          <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{opt.desc}</div>
                        </div>
                      </div>
                      {active && <Check size={14} className="text-cyan-500 shrink-0" />}
                    </button>
                  );
                })}

                <div className={`pt-1.5 mt-1 border-t space-y-1 ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
                  <button
                    onClick={() => {
                      setSwappedPanes((s) => !s);
                      setShowLayoutMenu(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                      isDark ? 'hover:bg-[#1b1d26] text-slate-300' : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-2"><ArrowLeftRight size={13} /> Swap Panes</span>
                    <span className={`text-[10px] font-mono ${swappedPanes ? 'text-cyan-500 font-bold' : 'text-slate-400'}`}>
                      {swappedPanes ? 'Swapped' : 'Standard'}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setLayoutMode('split');
                      setSwappedPanes(false);
                      setSplitRatio(48);
                      setConsoleRatio(38);
                      setConsoleMaximized(false);
                      setConsoleOpen(true);
                      setShowLayoutMenu(false);
                      toast.success('Workspace layout reset');
                    }}
                    className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                      isDark ? 'hover:bg-[#1b1d26] text-slate-300' : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <RotateCcw size={13} /> Reset Proportions
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Theme Switcher */}
          <button
            onClick={() => dispatch(toggleThemeAction())}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
              isDark
                ? 'bg-[#15171e] hover:bg-[#1c1f29] border-white/10 text-amber-400'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
            }`}
          >
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>

      {/* ========================================================
          FLOATING CARD SPLIT WORKSPACE
      ======================================================== */}
      <main
        ref={workspaceRef}
        className={`relative z-10 flex flex-1 min-h-0 overflow-hidden p-2 ${isStackMode ? 'flex-col' : 'flex-row'}`}
      >
        {swappedPanes ? rightPanelJSX : leftPanelJSX}

        {showLeftPane && showRightPane && (
          <div
            onMouseDown={() => setIsDraggingSplit(true)}
            onDoubleClick={() => setSplitRatio(50)}
            title="Drag to resize (double-click for 50/50)"
            className={`shrink-0 flex items-center justify-center group ${
              isStackMode ? 'h-2.5 w-full cursor-row-resize' : 'w-2.5 h-full cursor-col-resize'
            }`}
          >
            <div className={`rounded-full transition-colors ${
              isStackMode ? 'w-12 h-1' : 'h-12 w-1'
            } ${
              isDraggingSplit
                ? 'bg-cyan-500'
                : isDark ? 'bg-white/15 group-hover:bg-cyan-500' : 'bg-slate-300 group-hover:bg-cyan-500'
            }`} />
          </div>
        )}

        {swappedPanes ? leftPanelJSX : rightPanelJSX}
      </main>

      {/* Points Popup */}
      <AnimatePresence>
        {showPointsPopup && (
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 backdrop-blur-md"
            onClick={() => setShowPointsPopup(false)}
          >
            <motion.div
              initial={{ scale: 0, rotate: -15 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: 'spring', damping: 14, stiffness: 220 }}
              className={`border-2 border-amber-500/50 p-8 rounded-3xl shadow-[0_0_50px_rgba(245,158,11,0.3)] flex flex-col items-center gap-4 relative overflow-hidden max-w-sm w-full mx-4 ${
                isDark ? 'bg-[#1a1a1e]' : 'bg-white'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-20 h-20 bg-gradient-to-b from-amber-300 to-amber-600 rounded-full flex items-center justify-center shadow-lg border-4 border-amber-200">
                <Coins size={40} className="text-amber-950" />
              </div>

              <div className="text-center mt-2">
                <h3 className="text-amber-500 font-bold uppercase tracking-widest text-xs">Reward Credited</h3>
                <div className={`text-4xl font-black mt-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  +{submitResult?.pointsEarned} <span className="text-base text-amber-500">Points</span>
                </div>
              </div>

              <button
                onClick={() => setShowPointsPopup(false)}
                className="mt-4 px-8 py-2.5 bg-amber-400 hover:bg-amber-300 text-black font-black uppercase tracking-widest text-xs rounded-full transition-all shadow-lg shadow-amber-400/20 active:scale-95 cursor-pointer"
              >
                Continue
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Judging Overlay */}
      {processing && (
        <div className={`fixed inset-0 backdrop-blur-md z-[100] flex items-center justify-center ${
          isDark ? 'bg-black/75' : 'bg-slate-900/45'
        }`}>
          <div className={`flex flex-col items-center gap-4 px-8 py-6 rounded-3xl border shadow-2xl ${
            isDark ? 'bg-[#121318] border-white/10' : 'bg-white border-slate-200'
          }`}>
            <div className="relative">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                className="w-14 h-14 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <Database size={18} className="text-cyan-500 animate-pulse" />
              </div>
            </div>
            <div className="text-center">
              <span className={`text-xs font-bold tracking-widest uppercase block ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {processingMode === 'submit' ? 'Evaluating Submission' : processingMode === 'custom' ? 'Running Custom Input' : 'Running Test Cases'}
              </span>
              <span className={`text-[10px] uppercase tracking-widest block mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Executing in isolated sandbox...
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProblemPage;
