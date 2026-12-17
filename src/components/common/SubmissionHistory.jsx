import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import Editor from '@monaco-editor/react';
import {
  CheckCircle, XCircle, AlertCircle, Clock, HardDrive,
  Code2, Zap, X, ChevronDown, History, Terminal,
  Layers, ShieldAlert, TrendingUp, Trophy, Activity, Copy, Check
} from 'lucide-react';
import axiosClient from '../../utils/axiosClient';

/* ---------- STATUS META ---------- */
const STATUS_META = {
  accepted:               { label: 'Accepted',      color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', icon: CheckCircle },
  wrong:                  { label: 'Wrong Answer',  color: 'text-rose-500',    bg: 'bg-rose-500/10',    border: 'border-rose-500/30',    icon: XCircle },
  'wrong answer':         { label: 'Wrong Answer',  color: 'text-rose-500',    bg: 'bg-rose-500/10',    border: 'border-rose-500/30',    icon: XCircle },
  error:                  { label: 'Error',         color: 'text-orange-500',  bg: 'bg-orange-500/10',  border: 'border-orange-500/30',  icon: AlertCircle },
  'runtime error':        { label: 'Runtime Error', color: 'text-orange-500',  bg: 'bg-orange-500/10',  border: 'border-orange-500/30',  icon: AlertCircle },
  'time limit exceeded':  { label: 'Time Limit',    color: 'text-amber-500',   bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   icon: Clock },
  'memory limit exceeded':{ label: 'Memory Limit',  color: 'text-fuchsia-500', bg: 'bg-fuchsia-500/10', border: 'border-fuchsia-500/30', icon: HardDrive },
  pending:                { label: 'Pending',       color: 'text-indigo-500',  bg: 'bg-indigo-500/10',  border: 'border-indigo-500/30',  icon: Clock },
};
const getMeta = (status, isDark = true) => {
  const key = (status || '').toLowerCase().trim();
  return STATUS_META[key] || {
    label: status || 'Unknown',
    color: isDark ? 'text-white/40' : 'text-slate-500',
    bg: isDark ? 'bg-white/5' : 'bg-slate-100',
    border: isDark ? 'border-white/10' : 'border-slate-200',
    icon: AlertCircle
  };
};

/* ---------- HELPERS ---------- */
const formatMemory  = (kb) => !kb || kb <= 0 ? '—' : kb < 1024 ? `${kb} KB` : `${(kb / 1024).toFixed(2)} MB`;
const formatRuntime = (ms) => ms == null || ms <= 0 ? '—' : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`;
const formatDate    = (d) => !d ? '—' : new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const getLanguageForMonaco = (lang) => ({ javascript: 'javascript', 'c++': 'cpp', cpp: 'cpp', java: 'java' }[(lang || '').toLowerCase()] || 'plaintext');

/* ---------- MAIN ---------- */
const SubmissionHistory = ({ problemId, refreshKey = 0 }) => {
  const isDark = useSelector((state) => state.theme?.isDark ?? true);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!problemId) return;
    (async () => {
      try {
        setLoading(true); setError(null);
        const res = await axiosClient.get(`/problem/submittedProblem/${problemId}`);
        const raw = res.data;
        let list = [];
        if (Array.isArray(raw)) list = raw;
        else if (raw && Array.isArray(raw.submissions)) list = raw.submissions;
        else if (raw && Array.isArray(raw.data)) list = raw.data;
        setSubmissions(list);
      } catch (err) {
        console.error(err);
        setError('Failed to load submission history');
        setSubmissions([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [problemId, refreshKey]);

  const totalSubs = submissions.length;
  const acceptedSubs = submissions.filter(s => (s.status || '').toLowerCase() === 'accepted').length;
  const successRate = totalSubs > 0 ? Math.round((acceptedSubs / totalSubs) * 100) : 0;
  const bestRuntime = submissions.reduce((best, s) => {
    if ((s.status || '').toLowerCase() === 'accepted' && s.runtime > 0) {
      return best === null ? s.runtime : Math.min(best, s.runtime);
    }
    return best;
  }, null);

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
        className={`w-10 h-10 border-2 rounded-full ${isDark ? 'border-cyan-500/20 border-t-cyan-500' : 'border-cyan-200 border-t-cyan-600'}`} />
      <p className={`text-[10px] font-bold uppercase tracking-[0.3em] ${isDark ? 'text-white/30' : 'text-slate-400'}`}>Loading Submissions...</p>
    </div>
  );

  if (error) return (
    <div className={`rounded-2xl p-6 flex items-center gap-3 border ${isDark ? 'bg-rose-500/5 border-rose-500/20' : 'bg-rose-50 border-rose-200'}`}>
      <AlertCircle size={20} className="text-rose-500 shrink-0" />
      <div>
        <p className="text-xs font-bold text-rose-500 uppercase tracking-widest">Sync Failed</p>
        <p className={`text-[11px] mt-1 ${isDark ? 'text-white/50' : 'text-slate-600'}`}>{error}</p>
      </div>
    </div>
  );

  if (!submissions.length) return (
    <div className={`border border-dashed rounded-2xl p-16 text-center ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-slate-50 border-slate-300'}`}>
      <History size={40} className={`mx-auto mb-4 ${isDark ? 'text-white/10' : 'text-slate-300'}`} />
      <p className={`text-xs font-black uppercase tracking-[0.3em] ${isDark ? 'text-white/30' : 'text-slate-500'}`}>No Submissions Yet</p>
      <p className={`text-[10px] uppercase tracking-widest mt-2 ${isDark ? 'text-white/20' : 'text-slate-400'}`}>Your attempt history will appear here</p>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Stats Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard isDark={isDark} icon={Activity} label="Total" value={totalSubs} accent="cyan" />
        <StatCard isDark={isDark} icon={Trophy} label="Accepted" value={acceptedSubs} accent="emerald" />
        <StatCard isDark={isDark} icon={TrendingUp} label="Success Rate" value={`${successRate}%`} accent="amber" />
        <StatCard isDark={isDark} icon={Zap} label="Best Runtime" value={bestRuntime ? formatRuntime(bestRuntime) : '—'} accent="violet" />
      </div>

      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <History size={14} className="text-cyan-500" />
          <h3 className={`text-[10px] font-black uppercase tracking-[0.3em] ${isDark ? 'text-white/60' : 'text-slate-500'}`}>Submission History</h3>
        </div>
        <span className={`text-[10px] font-mono uppercase tracking-widest ${isDark ? 'text-white/30' : 'text-slate-400'}`}>
          {submissions.length} {submissions.length === 1 ? 'Entry' : 'Entries'}
        </span>
      </div>

      {/* Table */}
      <div className={`rounded-2xl overflow-hidden border ${isDark ? 'bg-black/30 border-white/10' : 'bg-white border-slate-200 shadow-xs'}`}>
        <div className={`hidden md:grid grid-cols-12 gap-3 px-5 py-3 border-b text-[9px] font-black uppercase tracking-[0.2em] ${
          isDark ? 'bg-white/5 border-white/5 text-white/30' : 'bg-slate-50 border-slate-200 text-slate-400'
        }`}>
          <div className="col-span-1">#</div>
          <div className="col-span-2">Language</div>
          <div className="col-span-3">Status</div>
          <div className="col-span-2">Runtime</div>
          <div className="col-span-2">Memory</div>
          <div className="col-span-1 text-center">Tests</div>
          <div className="col-span-1 text-right">View</div>
        </div>

        <div className={`divide-y ${isDark ? 'divide-white/5' : 'divide-slate-100'}`}>
          {submissions.map((sub, i) => {
            const meta = getMeta(sub.status, isDark);
            const Icon = meta.icon;
            return (
              <motion.div key={sub._id || i}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                whileHover={{ backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(15,23,42,0.02)' }}
                className="grid grid-cols-12 gap-3 px-5 py-3 items-center text-xs cursor-pointer"
                onClick={() => setSelected(sub)}>
                <div className={`col-span-3 md:col-span-1 font-mono ${isDark ? 'text-white/30' : 'text-slate-400'}`}>#{submissions.length - i}</div>
                <div className={`col-span-5 md:col-span-2 font-mono uppercase text-[10px] tracking-wider ${isDark ? 'text-white/70' : 'text-slate-700'}`}>{sub.language}</div>
                <div className="col-span-4 md:col-span-3">
                  <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border ${meta.bg} ${meta.border} ${meta.color} text-[9px] font-black uppercase tracking-widest`}>
                    <Icon size={10} /> {meta.label}
                  </span>
                </div>
                <div className={`hidden md:block col-span-2 font-mono text-[11px] ${isDark ? 'text-white/60' : 'text-slate-600'}`}>{formatRuntime(sub.runtime)}</div>
                <div className={`hidden md:block col-span-2 font-mono text-[11px] ${isDark ? 'text-white/60' : 'text-slate-600'}`}>{formatMemory(sub.memory)}</div>
                <div className={`hidden md:block col-span-1 text-center font-mono text-[11px] ${isDark ? 'text-white/60' : 'text-slate-600'}`}>{sub.testCasesPassed ?? 0}/{sub.testCasesTotal ?? 0}</div>
                <div className="col-span-2 md:col-span-1 text-right">
                  <button onClick={(e) => { e.stopPropagation(); setSelected(sub); }}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      isDark ? 'hover:bg-cyan-500/10 text-white/40 hover:text-cyan-400' : 'hover:bg-cyan-50 text-slate-400 hover:text-cyan-600'
                    }`}>
                    <Code2 size={14} />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Modal rendered via portal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selected && (
              <SubmissionDetailModal isDark={isDark} submission={selected} onClose={() => setSelected(null)} />
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};

/* ---------- STAT CARD ---------- */
const StatCard = ({ isDark, icon: Icon, label, value, accent }) => {
  const accents = {
    cyan:    { iconBg: isDark ? 'bg-cyan-500/10'    : 'bg-cyan-50',    iconText: 'text-cyan-500',    valueText: 'text-cyan-500' },
    emerald: { iconBg: isDark ? 'bg-emerald-500/10' : 'bg-emerald-50', iconText: 'text-emerald-500', valueText: 'text-emerald-500' },
    amber:   { iconBg: isDark ? 'bg-amber-500/10'   : 'bg-amber-50',   iconText: 'text-amber-500',   valueText: 'text-amber-500' },
    violet:  { iconBg: isDark ? 'bg-violet-500/10'  : 'bg-violet-50',  iconText: 'text-violet-500',  valueText: 'text-violet-500' },
  };
  const a = accents[accent] || accents.cyan;

  return (
    <div className={`p-3.5 rounded-xl border flex items-center gap-3 ${isDark ? 'bg-white/[0.02] border-white/10' : 'bg-white border-slate-200 shadow-xs'}`}>
      <div className={`p-2 rounded-lg ${a.iconBg}`}>
        <Icon size={15} className={a.iconText} />
      </div>
      <div className="min-w-0">
        <div className={`text-[9px] font-black uppercase tracking-widest truncate ${isDark ? 'text-white/40' : 'text-slate-400'}`}>{label}</div>
        <div className={`text-sm font-bold font-mono truncate ${a.valueText}`}>{value}</div>
      </div>
    </div>
  );
};

/* ---------- MODAL ---------- */
const SubmissionDetailModal = ({ isDark, submission, onClose }) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const meta = getMeta(submission.status, isDark);
  const Icon = meta.icon;
  const isCompileError = !!submission.compileError?.stderr;
  const firstFailure = submission.firstFailure;
  const caseResults = Array.isArray(submission.caseResults) ? submission.caseResults : [];

  const handleCopySubmissionCode = () => {
    if (!submission.code) return;
    navigator.clipboard.writeText(submission.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="submission-modal-portal fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />

      <motion.div
        initial={{ scale: 0.92, y: 30, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.92, y: 30, opacity: 0 }}
        transition={{ type: 'spring', damping: 26, stiffness: 260 }}
        onClick={(e) => e.stopPropagation()}
        style={{ transformOrigin: 'center center' }}
        className={`relative rounded-3xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border ${
          isDark ? 'bg-[#0a0a0c] border-white/10' : 'bg-white border-slate-200'
        }`}>

        <div className={`flex items-center justify-between px-6 py-4 border-b shrink-0 ${
          isDark ? 'border-white/5 bg-white/[0.02]' : 'border-slate-200 bg-slate-50'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl border ${meta.bg} ${meta.border}`}>
              <Icon size={16} className={meta.color} />
            </div>
            <div>
              <h3 className={`text-xs font-black uppercase tracking-widest ${isDark ? 'text-white' : 'text-slate-900'}`}>Submission Detail</h3>
              <p className={`text-[9px] font-mono mt-0.5 ${isDark ? 'text-white/30' : 'text-slate-400'}`}>
                {submission._id?.slice(-8).toUpperCase() || '—'} · {formatDate(submission.createdAt)}
              </p>
            </div>
          </div>
          <button onClick={onClose} className={`p-2 rounded-lg transition-colors cursor-pointer ${
            isDark ? 'text-white/40 hover:text-white hover:bg-white/5' : 'text-slate-400 hover:text-slate-900 hover:bg-slate-200'
          }`}>
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-5">
          <div className="flex flex-wrap gap-2">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border ${meta.bg} ${meta.border} ${meta.color} text-[10px] font-black uppercase tracking-widest`}>
              <Icon size={11} /> {meta.label}
            </span>
            <Pill isDark={isDark} label="Runtime" value={formatRuntime(submission.runtime)} icon={Zap} />
            <Pill isDark={isDark} label="Memory" value={formatMemory(submission.memory)} icon={HardDrive} />
            <Pill isDark={isDark} label="Tests" value={`${submission.testCasesPassed ?? 0} / ${submission.testCasesTotal ?? 0}`} icon={Layers} />
          </div>

          {isCompileError && (
            <div className={`rounded-2xl overflow-hidden border ${isDark ? 'bg-rose-950/30 border-rose-500/30' : 'bg-rose-50 border-rose-200'}`}>
              <div className={`flex items-center gap-2 px-4 py-2.5 border-b ${isDark ? 'bg-rose-500/10 border-rose-500/20' : 'bg-rose-100 border-rose-200'}`}>
                <XCircle size={13} className="text-rose-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-rose-500">Compilation Error</span>
              </div>
              <pre className={`p-4 text-xs whitespace-pre-wrap font-mono break-all overflow-x-auto ${isDark ? 'text-rose-200' : 'text-rose-700'}`}>
                {submission.compileError.stderr}
              </pre>
            </div>
          )}

          {firstFailure && !isCompileError && (
            <div className={`rounded-2xl overflow-hidden border ${isDark ? 'bg-amber-950/20 border-amber-500/30' : 'bg-amber-50 border-amber-200'}`}>
              <div className={`flex items-center gap-2 px-4 py-2.5 border-b ${isDark ? 'bg-amber-500/10 border-amber-500/20' : 'bg-amber-100 border-amber-200'}`}>
                <ShieldAlert size={13} className="text-amber-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-500">
                  Failed at Case #{firstFailure.index ?? '?'}
                </span>
                {firstFailure.statusLabel && (
                  <span className={`ml-auto text-[9px] font-mono uppercase ${isDark ? 'text-amber-400/80' : 'text-amber-700'}`}>{firstFailure.statusLabel}</span>
                )}
              </div>
              <div className="p-4 space-y-3">
                {firstFailure.message && <p className={`text-[11px] leading-relaxed ${isDark ? 'text-white/60' : 'text-slate-700'}`}>{firstFailure.message}</p>}
                {firstFailure.stderr && (
                  <pre className={`text-xs rounded-lg p-3 whitespace-pre-wrap font-mono break-all ${isDark ? 'text-amber-200 bg-black/40' : 'text-amber-800 bg-white border border-amber-200'}`}>
                    {firstFailure.stderr}
                  </pre>
                )}
              </div>
            </div>
          )}

          {caseResults.length > 0 && (
            <details className={`rounded-2xl overflow-hidden group border ${isDark ? 'bg-black/30 border-white/10' : 'bg-white border-slate-200'}`}>
              <summary className={`cursor-pointer px-4 py-3 flex items-center justify-between text-[10px] font-black uppercase tracking-widest transition-colors ${
                isDark ? 'bg-white/[0.02] text-white/50 hover:text-white/80' : 'bg-slate-50 text-slate-500 hover:text-slate-800'
              }`}>
                <span className="flex items-center gap-2">
                  <ChevronDown size={12} className="transition-transform group-open:rotate-180" />
                  All {caseResults.length} Test Cases
                </span>
                <span className="text-emerald-500">{caseResults.filter((c) => c.passed).length} Passed</span>
              </summary>
              <div className={`divide-y max-h-64 overflow-y-auto custom-scrollbar ${isDark ? 'divide-white/5' : 'divide-slate-100'}`}>
                {caseResults.map((c, i) => (
                  <div key={i} className="flex items-center justify-between px-4 py-2 text-[11px] font-mono">
                    <span className={isDark ? 'text-white/40' : 'text-slate-500'}>Case {c.index ?? i + 1}</span>
                    <span className={c.passed ? 'text-emerald-500' : c.status === 'wrong' ? 'text-rose-500' : 'text-orange-500'}>
                      {c.passed ? 'Passed' : c.status || 'Failed'}
                    </span>
                    <span className={isDark ? 'text-white/30' : 'text-slate-400'}>{formatRuntime(c.runtime)}</span>
                  </div>
                ))}
              </div>
            </details>
          )}

          <div className={`rounded-2xl overflow-hidden border ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
            <div className={`flex items-center justify-between px-4 py-2.5 border-b ${
              isDark ? 'bg-white/[0.03] border-white/5' : 'bg-slate-50 border-slate-200'
            }`}>
              <span className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-white/50' : 'text-slate-500'}`}>
                <Terminal size={12} /> Source Code
              </span>
              <div className="flex items-center gap-3">
                <span className={`text-[9px] font-mono uppercase tracking-widest ${isDark ? 'text-white/30' : 'text-slate-400'}`}>{submission.language}</span>
                {submission.code && (
                  <button
                    onClick={handleCopySubmissionCode}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                      isDark ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {copiedCode ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
                    <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>
            </div>
            <Editor height="320px" theme={isDark ? "vs-dark" : "light"} language={getLanguageForMonaco(submission.language)}
              value={submission.code || '// No code stored'}
              options={{ readOnly: true, minimap: { enabled: false }, fontSize: 12, lineNumbers: 'on', scrollBeyondLastLine: false, contextmenu: false, padding: { top: 12, bottom: 12 }, fontFamily: 'JetBrains Mono, Fira Code, monospace' }} />
          </div>

          {submission.errorMessage && !isCompileError && !firstFailure && (
            <div className={`rounded-xl p-3 border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
              <p className={`text-[9px] font-black uppercase tracking-widest mb-1 ${isDark ? 'text-white/30' : 'text-slate-400'}`}>Error Message</p>
              <pre className={`text-[11px] font-mono whitespace-pre-wrap break-all ${isDark ? 'text-white/60' : 'text-slate-600'}`}>{submission.errorMessage}</pre>
            </div>
          )}
        </div>

        <div className={`px-6 py-4 border-t flex justify-end shrink-0 ${
          isDark ? 'border-white/5 bg-white/[0.01]' : 'border-slate-200 bg-slate-50'
        }`}>
          <button onClick={onClose} className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border cursor-pointer ${
            isDark ? 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 shadow-xs'
          }`}>
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

/* ---------- SMALL PILL ---------- */
const Pill = ({ isDark, label, value, icon: Icon }) => (
  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-mono uppercase tracking-widest border ${
    isDark ? 'bg-white/5 border-white/10 text-white/60' : 'bg-slate-50 border-slate-200 text-slate-600'
  }`}>
    {Icon && <Icon size={11} className={isDark ? 'text-white/30' : 'text-slate-400'} />}
    <span className={isDark ? 'text-white/30' : 'text-slate-400'}>{label}:</span>
    <span className={`font-bold ${isDark ? 'text-white/80' : 'text-slate-800'}`}>{value}</span>
  </span>
);

export default SubmissionHistory;
