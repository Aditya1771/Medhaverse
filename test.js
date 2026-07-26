import React, { useState, useEffect, useRef } from 'react';
import { useParams, useLocation } from 'react-router'; // Added useLocation
import Editor from '@monaco-editor/react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux'; // Added useSelector
import { useForm } from 'react-hook-form'; // Added react-hook-form
import { checkAuth } from '../authSlice';
import {
  Play, Send, Code2, FileText, BookOpen, Lightbulb,
  History, CheckCircle, XCircle, Clock, Database,
  ChevronDown, ChevronUp, Copy, Terminal, RefreshCw,
  Maximize2, Layout, Pause, RotateCcw, Award, AlertCircle,
  ExternalLink, ClipboardCheck, Coins, Tag, Sparkles, MessageSquare, Bot 
} from 'lucide-react';
import axiosClient from "../utils/axiosClient";
import SubmissionHistory from "../components/submissionHistory";

const LANGUAGES = [
  { id: 'javascript', label: 'JavaScript', backend: 'javascript', monaco: 'javascript' },
  { id: 'cpp', label: 'C++', backend: 'c++', monaco: 'cpp' },
  { id: 'java', label: 'Java', backend: 'java', monaco: 'java' }
];

const ProblemPage = () => {
  const { problemId } = useParams();
  const location = useLocation(); // To get query params
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth); // Added to get user profile image
  
  // React Hook Form Initialization
  const { register, handleSubmit: handleAiFormSubmit, reset } = useForm();

  // Get contestId from URL query string (?contestId=...)
  const queryParams = new URLSearchParams(location.search);
  const contestId = queryParams.get('contestId');

  const [problem, setProblem] = useState(null);
  const [contest, setContest] = useState(null); // Added contest state
  const [selectedLang, setSelectedLang] = useState(LANGUAGES[0]);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [activeLeftTab, setActiveLeftTab] = useState('description');
  const [activeRightTab, setActiveRightTab] = useState('code');
  const [isSplitLayout, setIsSplitLayout] = useState(true);
  const [runResult, setRunResult] = useState(null);
  const [submitResult, setSubmitResult] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showPointsPopup, setShowPointsPopup] = useState(false);

  // AI Chat States
  const [aiMessages, setAiMessages] = useState([
    { role: 'ai', text: "Greetings, Architect. I am Chaitanya. How can I assist your synthesis of this solution?", time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
  ]);
  const chatEndRef = useRef(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [aiMessages]);

  const onAiSubmit = (data) => {
    if (!data.aiInput.trim()) return;
    const newMessage = { 
      role: 'user', 
      text: data.aiInput, 
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
    };
    setAiMessages([...aiMessages, newMessage]);
    reset(); // Clear the form input
    // Logic for AI response would go here
  };

  const editorRef = useRef(null);

  useEffect(() => {
    let interval = null;
    if (isTimerRunning) {
      interval = setInterval(() => setSeconds(s => s + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const fetchProblem = async () => {
    try {
      setLoading(true);
      const response = await axiosClient.get(`/problem/problemById/${problemId}`);
      const data = response.data;
      setProblem(data);

      // Fetch contest details if contestId is present
      if (contestId) {
        const contestRes = await axiosClient.get(`/contest/getContestById/${contestId}`);
        setContest(contestRes.data);
      }

      if (data.startCode) {
        const initial = data.startCode.find(sc =>
          sc.language.toLowerCase() === selectedLang.backend.toLowerCase()
        );
        setCode(initial?.initialCode || '// Start coding...');
      }
    } catch (error) {
      console.error('Error fetching problem:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (problemId) fetchProblem();
  }, [problemId, contestId]);

  // Logic: Hide solutions if contest is currently active (before endTime)
  const isContestActive = contest && new Date() < new Date(contest.endTime);
  const leftTabs = ['description', 'editorial', 'solutions', 'submissions', 'ai-help'].filter(tab => {
    if (tab === 'solutions' && isContestActive) return false;
    return true;
  });

  const handleLanguageChange = (langObj) => {
    setSelectedLang(langObj);
    if (problem?.startCode) {
      const initial = problem?.startCode.find(sc =>
        sc.language.toLowerCase() === langObj.backend.toLowerCase()
      );
      setCode(initial?.initialCode || '// Start coding...');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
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
    setProcessing(true);
    try {
      const response = await axiosClient.post(`/submission/run/${problemId}`, {
        code,
        language: selectedLang.backend
      });
      setRunResult({ success: response.data.every(t => t.status_id === 3), testCases: response.data });
      setActiveRightTab('testcase');
    } catch (error) {
      console.error(error);
    } finally {
      setProcessing(false);
    }
  };

  const handleSubmit = async () => {
    setProcessing(true);
    setIsTimerRunning(false);
    try {
      const response = await axiosClient.post(`/submission/submit/${problemId}`, {
        code,
        language: selectedLang.backend,
        contestId: contestId // Pass contestId to backend
      });
      
      setSubmitResult(response.data);
      setActiveRightTab('result');

      if (response.data.accepted) {
        dispatch(checkAuth());
        if (response.data.pointsEarned > 0 && !contestId) {
          setShowPointsPopup(true);
        }
      }
    } catch (error) {
      console.error(error);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return (
    <div className="h-screen w-full bg-[#0a0a0c] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <motion.div 
          animate={{ rotate: 360 }} 
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full" 
        />
        <p className="text-cyan-400 font-bold uppercase tracking-[0.3em] text-[10px] animate-pulse">Initializing Workspace...</p>
      </div>
    </div>
  );

  return (
    <div className="nav-font h-screen flex flex-col bg-[#0a0a0c] text-slate-200 overflow-hidden">
      <header className="h-14 border-b border-white/5 bg-[#0f0f12] flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-4">
          <div className="bg-cyan-500/10 p-1.5 rounded-lg border border-cyan-500/20">
            <Code2 size={20} className="text-cyan-400" />
          </div>
          <h2 className="font-bold tracking-tight text-white text-lg uppercase">Medha<span className="text-cyan-400">verse</span></h2>
          <div className="h-4 w-[1px] bg-white/10 mx-2" />
          <span className="text-sm font-bold text-white/40 uppercase tracking-widest truncate max-w-[200px]">{problem?.title}</span>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3 bg-black/40 px-4 py-1.5 rounded-full border border-white/5 shadow-inner">
            <Clock size={15} className={isTimerRunning ? "text-green-700" : "text-white/20"} />
            <span className="font-mono text-sm font-bold w-16 text-center">{formatTime(seconds)}</span>
            <div className="flex gap-2 ml-2 border-l border-white/10 pl-2">
              <button onClick={() => setIsTimerRunning(!isTimerRunning)} className="text-white/40 hover:text-green-700 transition-colors">
                {isTimerRunning ? <Pause size={14} /> : <Play size={14} />}
              </button>
              <button onClick={() => setSeconds(0)} className="text-white/40 hover:text-red-500 transition-colors">
                <RotateCcw size={14} />
              </button>
            </div>
          </div>

          <button
            onClick={() => setIsSplitLayout(!isSplitLayout)}
            className="p-2 hover:bg-white/5 rounded-lg transition-colors text-white/40"
          >
            {isSplitLayout ? <Maximize2 size={18} /> : <Layout size={18} />}
          </button>
        </div>
      </header>

      <main className={`flex flex-1 overflow-hidden ${isSplitLayout ? 'flex-row' : 'flex-col'}`}>

        <div className={`${isSplitLayout ? 'w-1/2' : 'h-1/2'} border-r border-white/5 flex flex-col bg-[#0f0f12]/50`}>
          <div className="flex bg-[#0a0a0c] p-1 border-b border-white/5">
            {leftTabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveLeftTab(tab)}
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold uppercase tracking-widest transition-all rounded-md
              ${activeLeftTab === tab ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'text-white/20 hover:text-white/50'}`}
              >
                {tab === 'description' && <FileText size={14} />}
                {tab === 'editorial' && <BookOpen size={14} />}
                {tab === 'solutions' && <Lightbulb size={14} />}
                {tab === 'submissions' && <History size={14} />}
                {tab === 'ai-help' && <Sparkles size={14} />}
                {tab === 'ai-help' ? 'AI Help' : tab}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <AnimatePresence mode="wait">
              {activeLeftTab === 'description' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-8">
                  <div className="flex items-center gap-3 mb-4">
                    <span className={`px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border 
                  ${problem?.difficulty === 'easy' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' :
                        problem?.difficulty === 'medium' ? 'bg-amber-500/10 border-amber-500/20 text-amber-500' :
                          'bg-rose-500/10 border-rose-500/20 text-rose-500'}`}>
                      {problem?.difficulty}
                    </span>
                    {problem?.tags.map(tag => (
                      <span key={tag} className="text-[10px] font-bold text-amber-500/60 bg-amber-500/5 px-2 py-0.5 rounded uppercase border border-amber-500/10 flex items-center gap-1">
                        <Tag size={10} /> {tag}
                      </span>
                    ))}
                  </div>
                  <h1 className="text-2xl font-bold text-white mb-6 uppercase tracking-tight">{problem?.title}</h1>
                  <div className="prose prose-invert max-w-none text-slate-300 leading-relaxed mb-10 whitespace-pre-wrap font-sans">
                    {problem?.description}
                  </div>

                  <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2 border-l-2 border-cyan-500 pl-3">
                    <Database size={14} /> Examples
                  </h3>
                  <div className="space-y-4">
                    {problem?.visibleTestCases.map((tc, i) => (
                      <div key={i} className="bg-black/30 border border-white/10 rounded-xl overflow-hidden shadow-inner">
                        <div className="px-4 py-2 bg-white/5 border-b border-white/5 text-[10px] font-bold text-white/30 uppercase tracking-widest">Example {i + 1}</div>
                        <div className="p-4 space-y-3 font-mono text-sm">
                          <div className="flex gap-2"><span className="text-cyan-400/80 shrink-0 font-bold">Input:</span> <span className="text-slate-300 break-all">{tc.input}</span></div>
                          <div className="flex gap-2"><span className="text-emerald-400/80 shrink-0 font-bold">Output:</span> <span className="text-slate-300 break-all">{tc.output}</span></div>
                          {tc.explanation && (
                            <div className="text-white/20 text-xs mt-3 pl-3 border-l border-white/5 py-1">
                              {tc.explanation}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
               {activeLeftTab === 'editorial' && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.98 }} 
                  animate={{ opacity: 1, scale: 1 }} 
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="h-full flex flex-col items-center justify-center p-12 text-center"
                >
                  <div className="relative mb-8">
                    <div className="absolute inset-0 bg-cyan-500/10 blur-3xl rounded-full" />
                    <div className="relative bg-black/40 border border-white/5 p-8 rounded-3xl backdrop-blur-xl">
                      <BookOpen size={48} className="text-cyan-500/40" strokeWidth={1} />
                    </div>
                    <div className="absolute -bottom-2 -right-2 bg-amber-500/20 border border-amber-500/40 p-2 rounded-lg">
                      <Clock size={16} className="text-amber-500 animate-pulse" />
                    </div>
                  </div>
                  
                  <h2 className="text-2xl font-bold text-white uppercase tracking-tighter mb-3">
                    Protocol <span className="text-cyan-400">Restricted</span>
                  </h2>
                  <p className="text-white/30 text-[10px] uppercase tracking-[0.3em] max-w-[300px] leading-relaxed">
                    The detailed editorial and approach breakdown for this challenge is currently being synthesized by our architects.
                  </p>
                  
                  <div className="mt-10 flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-full">
                    <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
                    <span className="text-[9px] font-bold text-white/40 uppercase tracking-widest">System Update in Progress</span>
                  </div>
                </motion.div>
              )}


              {activeLeftTab === 'solutions' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-6">
                  <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-2 border-l-2 border-cyan-500 pl-3">
                    <Lightbulb size={14} /> Reference Solutions
                  </h3>
                  <div className="space-y-6">
                    {problem?.referenceSolution?.map((sol, idx) => (
                      <div key={idx} className="bg-[#0a0a0c] border border-white/10 rounded-xl overflow-hidden group">
                        <div className="px-4 py-3 bg-white/5 flex items-center justify-between border-b border-white/5">
                          <span className="text-xs font-bold uppercase text-cyan-400 tracking-widest">{sol.language}</span>
                          <div className="flex gap-2">
                            <button
                              onClick={() => copyToClipboard(sol.completeCode)}
                              className="p-1.5 hover:bg-white/10 rounded text-white/30 transition-colors"
                            >
                              {copied ? <ClipboardCheck size={14} className="text-emerald-500" /> : <Copy size={14} />}
                            </button>
                            <button
                              onClick={() => {
                                setCode(sol.completeCode);
                                const match = LANGUAGES.find(l => l.backend === sol.language.toLowerCase());
                                if (match) setSelectedLang(match);
                              }}
                              className="p-1.5 hover:bg-white/10 rounded text-white/30 transition-colors"
                            >
                              <ExternalLink size={14} />
                            </button>
                          </div>
                        </div>
                        <div className="p-0 bg-[#1e1e1e]">
                          <Editor
                            height="200px"
                            theme="vs-dark"
                            language={sol.language.toLowerCase() === 'c++' ? 'cpp' : sol.language.toLowerCase()}
                            value={sol.completeCode}
                            options={{
                              readOnly: true,
                              minimap: { enabled: false },
                              scrollBeyondLastLine: false,
                              fontSize: 12,
                              domReadOnly: true,
                              contextmenu: false
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeLeftTab === 'submissions' && (
                <div className="p-4">
                  <SubmissionHistory problemId={problemId} />
                </div>
              )}

              {activeLeftTab === 'ai-help' && (
                <motion.div 
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }} 
                  className="h-full flex flex-col bg-[#0a0a0c]/50"
                >
                  <div className="p-4 border-b border-white/5 flex items-center justify-between bg-[#0f0f12]">
                    <div className="flex items-center gap-2">
                      <Sparkles size={16} className="text-cyan-400" />
                      <span className="text-[15px] font-bold uppercase tracking-widest text-white/70">Chaitanya AI</span>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                    {aiMessages.map((msg, idx) => (
                      <div key={idx} className={`chat ${msg.role === 'ai' ? 'chat-start' : 'chat-end'}`}>
                        <div className="chat-image avatar">
                          <div className="w-8 rounded-full border border-white/10 bg-black">
                            <img 
                              src={msg.role === 'ai' 
                                ? "https://i.pinimg.com/736x/cf/6c/bd/cf6cbdfef030a8ce03702818d36ece19.jpg" 
                                : user?.profilePicture || "https://cdn.pixabay.com/photo/2024/08/01/18/20/anime-8937914_640.png"} 
                              alt="Avatar" 
                            />
                          </div>
                        </div>
                        <div className="chat-header text-[9px] font-bold uppercase tracking-tighter opacity-40 mb-1">
                          {msg.role === 'ai' ? 'ChaitanyaAI' : (user?.firstName || 'User')}
                        </div>
                        <div className={`chat-bubble min-h-0 py-2.5 px-4 text-xs font-medium leading-relaxed
                          ${msg.role === 'ai' 
                            ? 'bg-[#1e1e1e] text-cyan-50 border border-cyan-500/10' 
                            : 'bg-cyan-600 text-white border border-white/10'}`}>
                          {msg.text}
                        </div>
                        <div className="chat-footer text-[8px] uppercase tracking-widest opacity-20 mt-1">
                          {msg.time}
                          </div>
                      </div>
                    ))}
                    <div ref={chatEndRef} />
                  </div>

                  <div className="p-4 bg-[#0f0f12] border-t border-white/5">
                    <form onSubmit={handleAiFormSubmit(onAiSubmit)} className="relative">
                      <input 
                        {...register("aiInput", { required: true })}
                        type="text" 
                        autoComplete="off"
                        placeholder="Ask anything..."
                        className="w-full bg-black/40 border border-white/10 rounded-xl pl-4 pr-12 py-3 text-xs font-bold tracking-widest text-cyan-400 placeholder:text-white/10 focus:outline-none focus:border-cyan-500/40 transition-all"
                      />
                      <button 
                        type="submit"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 hover:bg-cyan-500/10 text-cyan-500 rounded-lg transition-colors"
                      >
                        <Send size={16} />
                      </button>
                    </form>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className={`${isSplitLayout ? 'w-1/2' : 'h-1/2'} flex flex-col relative bg-[#1e1e1e]`}>
          <div className="h-12 bg-[#0f0f12] border-b border-white/5 flex items-center justify-between px-4 shrink-0">
            <div className="flex gap-1 bg-black/40 p-1 rounded-lg border border-white/5">
              {LANGUAGES.map(lang => (
                <button
                  key={lang.id}
                  onClick={() => handleLanguageChange(lang)}
                  className={`px-3 py-1 rounded text-[10px] font-bold uppercase transition-all 
                ${selectedLang.id === lang.id ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'text-white/20 hover:text-white/50'}`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              {rightTabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveRightTab(tab.id)}
                  className={`p-2 rounded-lg transition-colors ${activeRightTab === tab.id ? 'text-cyan-400 bg-cyan-400/10' : 'text-white/20 hover:bg-white/5'}`}
                >
                  {tab.icon}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 relative">
            <Editor
              height="100%"
              theme="vs-dark"
              language={selectedLang.monaco}
              value={code}
              onChange={(val) => setCode(val)}
              onMount={(editor) => (editorRef.current = editor)}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                lineNumbers: 'on',
                fontFamily: 'JetBrains Mono, Fira Code, monospace',
                padding: { top: 20 },
                smoothScrolling: true,
                cursorSmoothCaretAnimation: "on"
              }}
            />
          </div>

          <div className="h-16 bg-[#0f0f12] border-t border-white/5 flex items-center justify-between px-6 shrink-0">
            <button
              onClick={() => setActiveRightTab(activeRightTab === 'testcase' ? 'code' : 'testcase')}
              className="flex items-center gap-2 text-white/30 hover:text-white transition-colors text-xs font-bold uppercase tracking-widest"
            >
              <Terminal size={14} /> Console
            </button>
            <div className="flex items-center gap-3">
              <button
                disabled={processing}
                onClick={handleRun}
                className="px-5 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs font-bold uppercase tracking-widest transition-all border border-white/10 disabled:opacity-50"
              >
                Run Code
              </button>
              <button
                disabled={processing}
                onClick={handleSubmit}
                className="px-6 py-2 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white text-xs font-black uppercase tracking-widest rounded-lg transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50 flex items-center gap-2 border border-white/10"
              >
                <Send size={14} /> Submit
              </button>
            </div>
          </div>

          <AnimatePresence>
            {(activeRightTab === 'testcase' || activeRightTab === 'result') && (
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="absolute inset-0 bg-[#0a0a0c] z-20 flex flex-col"
              >
                <div className="flex items-center justify-between p-4 border-b border-white/5 bg-[#0f0f12]">
                  <h3 className="font-bold flex items-center gap-2 uppercase tracking-widest text-[10px] text-cyan-400">
                    {activeRightTab === 'testcase' ? <Terminal size={12} /> : <Award size={12} />}
                    {activeRightTab === 'testcase' ? 'Execution Results' : 'Final Submission'}
                  </h3>
                  <button onClick={() => setActiveRightTab('code')} className="p-1.5 hover:bg-white/5 rounded-full text-white/20">
                    <ChevronDown size={20} />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                  {activeRightTab === 'testcase' && (
                    runResult ? (
                      <div className="space-y-4">
                        <div className={`p-4 rounded-xl border flex items-center justify-between ${runResult.success ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-rose-500/5 border-rose-500/20'}`}>
                          <div className="flex items-center gap-4">
                            {runResult.success ? <CheckCircle className="text-emerald-500" /> : <AlertCircle className="text-rose-500" />}
                            <div>
                              <div className="font-bold uppercase tracking-widest text-sm">{runResult.success ? 'Accepted' : 'Failed'}</div>
                              <div className="text-[10px] text-white/20 font-bold uppercase tracking-tighter">ALL VISIBLE TEST CASES PASSED</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] text-white/30 uppercase font-bold tracking-widest">Runtime</div>
                            <div className="font-mono text-sm">{runResult.testCases[0]?.time || 0}s</div>
                          </div>
                        </div>
                        {runResult.testCases.map((tc, idx) => (
                          <div key={idx} className="bg-black/40 rounded-xl border border-white/10 overflow-hidden">
                            <div className="px-4 py-2 bg-white/5 flex justify-between items-center border-b border-white/5">
                              <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Case {idx + 1}</span>
                              <span className={`text-[10px] font-bold uppercase ${tc.status_id === 3 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                {tc.status_id === 3 ? 'Passed' : 'Wrong Answer'}
                              </span>
                            </div>
                            <div className="p-4 grid grid-cols-2 gap-4 text-xs font-mono">
                              <div className="space-y-1">
                                <div className="text-cyan-400 text-[10px] uppercase font-bold tracking-widest">Expected</div>
                                <div className="bg-black/40 p-2 rounded border border-white/5 min-h-[40px] break-all">{tc.expected_output}</div>
                              </div>
                              <div className="space-y-1">
                                <div className="text-cyan-400 text-[10px] uppercase font-bold tracking-widest">Actual</div>
                                <div className="bg-black/40 p-2 rounded border border-white/5 min-h-[40px] break-all">{tc.stdout || 'N/A'}</div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center opacity-20">
                        <Terminal size={48} className="mb-4 text-white/20" />
                        <p className="font-bold uppercase tracking-[0.2em] text-xs">No execution data</p>
                      </div>
                    )
                  )}

                  {activeRightTab === 'result' && submitResult && (
                    <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="max-w-md mx-auto text-center py-10 px-4">
                      <div className={`w-24 h-24 mx-auto rounded-full flex items-center justify-center mb-8 border-2 ${submitResult?.accepted ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-rose-500/10 border-rose-500/50 text-rose-500'}`}>
                        {submitResult?.accepted ? <Award size={48} /> : <XCircle size={48} />}
                      </div>
                      <h2 className="text-4xl font-bold mb-2 uppercase tracking-tight">{submitResult?.accepted ? 'Accepted' : 'Rejected'}</h2>

                      <div className="flex flex-col gap-3">
                        <div className="bg-white/5 p-4 rounded-2xl border border-white/5 text-left w-full">
                          <div className="text-[10px] text-white/30 uppercase font-bold tracking-widest mb-1">Runtime</div>
                          <div className="text-xl font-mono text-cyan-400 break-all">
                            {submitResult?.runtime} <span className="text-xs text-white/30 ml-1">ms</span>
                          </div>
                        </div>

                        <div className="flex gap-3">
                          <div className="bg-white/5 p-4 rounded-2xl border border-white/5 text-left flex-1 min-w-0">
                            <div className="text-[10px] text-white/30 uppercase font-bold tracking-widest mb-1">Memory</div>
                            <div className="text-xl font-mono text-emerald-400 truncate">
                              {submitResult?.memory} <span className="text-xs text-white/30">KB</span>
                            </div>
                          </div>

                          <div className="bg-amber-500/5 p-4 rounded-2xl border border-amber-500/20 text-left flex-1 min-w-0">
                            <div className="text-[10px] text-amber-600 uppercase font-bold tracking-widest mb-1">Points</div>
                            <div className="text-xl font-mono text-amber-500">
                              +{submitResult?.pointsEarned || 0}
                            </div>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => setActiveLeftTab('submissions')}
                        className="mt-8 text-xs font-bold uppercase tracking-widest text-white/30 hover:text-white transition-colors"
                      >
                        View Detailed History →
                      </button>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <AnimatePresence>
        {showPointsPopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm"
            onClick={() => setShowPointsPopup(false)}
          >
            <motion.div
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: "spring", damping: 12, stiffness: 200 }}
              className="bg-[#1a1a1e] border-2 border-amber-500/50 p-8 rounded-3xl shadow-[0_0_50px_rgba(245,158,11,0.3)] flex flex-col items-center gap-4 relative overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative">
                <div className="w-24 h-24 bg-gradient-to-b from-amber-300 to-amber-600 rounded-full flex items-center justify-center shadow-lg border-4 border-amber-200">
                  <Coins size={48} className="text-amber-900" />
                </div>
              </div>

              <div className="text-center mt-4">
                <h3 className="text-amber-500 font-bold uppercase tracking-[0.2em] text-sm">Reward Earned</h3>
                <div className="text-5xl font-black text-white mt-1">+{submitResult?.pointsEarned} <span className="text-lg text-amber-500">Points</span></div>
              </div>

              <button
                onClick={() => setShowPointsPopup(false)}
                className="mt-4 px-8 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold uppercase tracking-widest text-xs rounded-full transition-all"
              >
                Awesome!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {processing && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center">
          <div className="flex flex-col items-center gap-6">
            <div className="relative">
              <motion.div 
                animate={{ rotate: 360 }} 
                transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                className="w-16 h-16 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full" 
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <Database size={20} className="text-cyan-500 animate-pulse" />
              </div>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-xs font-bold tracking-[0.3em] text-white uppercase">Judging Solution</span>
              <span className="text-[10px] text-white/30 uppercase mt-2 tracking-widest">Check test cases...</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const rightTabs = [
  { id: 'code', icon: <Code2 size={16} /> },
  { id: 'testcase', icon: <Terminal size={16} /> },
  { id: 'result', icon: <Award size={16} /> }
];

export default ProblemPage;