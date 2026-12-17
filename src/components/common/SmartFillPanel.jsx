import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, ChevronDown, ChevronUp,
  AlertTriangle, CheckCircle, Loader2
} from 'lucide-react';
import { parseProblemText } from '../../utils/problemParser';

const SmartFillPanel = ({ onApply }) => {
  const [rawText, setRawText] = useState('');
  const [preview, setPreview] = useState(null);
  const [open, setOpen] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleParse = () => {
    setError('');
    if (!rawText.trim()) {
      setError('Paste problem text first.');
      return;
    }
    setLoading(true);
    setTimeout(() => {
      try {
        const parsed = parseProblemText(rawText);
        setPreview(parsed);
      } catch (e) {
        setError('Parse error: ' + e.message);
      } finally {
        setLoading(false);
      }
    }, 50);
  };

  const handleApply = () => {
    if (!preview) return;
    onApply(preview);
    setPreview(null);
    setRawText('');
    setOpen(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-cyan-500/5 via-indigo-500/5 to-purple-500/5 backdrop-blur-xl rounded-2xl border border-cyan-500/20 p-6 space-y-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/30">
            <Sparkles className="text-cyan-400" size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Smart Fill <span className="text-cyan-400">(auto-populate)</span>
            </h3>
            <p className="text-[10px] text-white/40 uppercase tracking-widest mt-0.5">
              Paste a problem block → auto-fill every field
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="p-2 hover:bg-white/5 rounded-lg text-white/40 transition-colors"
        >
          {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-4 overflow-hidden"
          >
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              rows={10}
              placeholder={`Paste the full problem here. Example:

Title
Add Two Numbers
Problem Code
Description
Given two integers a and b, return their sum.
Difficulty
Easy
Category
DSA
Companies (comma separated)
Amazon, Google
Selected Tags: math, array
Constraints (one per line)
-10^9 <= a, b <= 10^9
Time Limit (sec)
2
Memory Limit (MB)
256

Visible Test Cases
2 3
5
2 + 3 = 5

...
`}
              className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-lg text-white font-mono text-xs focus:outline-none focus:border-cyan-500/50 transition-all"
            />

            {error && (
              <div className="flex items-center gap-2 text-red-400 text-xs">
                <AlertTriangle size={14} /> {error}
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleParse}
                disabled={loading}
                className="flex-1 py-2.5 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-[11px] font-black uppercase tracking-[0.2em] rounded-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : null}
                {loading ? 'Parsing...' : 'Parse Preview'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRawText('');
                  setPreview(null);
                  setError('');
                }}
                className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white/40 text-[11px] font-bold uppercase tracking-widest rounded-lg transition-all"
              >
                Clear
              </button>
            </div>

            {preview && (
              <div className="space-y-3 border-t border-white/10 pt-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/60">
                    Preview
                  </h4>
                  {preview.warnings.length > 0 ? (
                    <div className="flex items-center gap-1 text-amber-400 text-[10px] font-bold uppercase">
                      <AlertTriangle size={12} /> {preview.warnings.length} warning(s)
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 text-emerald-400 text-[10px] font-bold uppercase">
                      <CheckCircle size={12} /> All fields detected
                    </div>
                  )}
                </div>

                {preview.warnings.length > 0 && (
                  <ul className="text-[10px] text-amber-400/80 bg-amber-500/5 border border-amber-500/20 rounded-lg p-3 space-y-1">
                    {preview.warnings.map((w, i) => (
                      <li key={i}>• {w}</li>
                    ))}
                  </ul>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <PreviewRow label="Title" value={preview.title} />
                  <PreviewRow label="Code" value={preview.problemCode || '(blank)'} />
                  <PreviewRow label="Difficulty" value={preview.difficulty} />
                  <PreviewRow label="Category" value={preview.category} />
                  <PreviewRow label="Companies" value={preview.companies.join(', ') || '(none)'} />
                  <PreviewRow label="Tags" value={preview.tags.join(', ') || '(none)'} />
                  <PreviewRow label="Time Limit" value={`${preview.timeLimit}s`} />
                  <PreviewRow label="Memory Limit" value={`${preview.memoryLimit} MB`} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <PreviewRow
                    label="Constraints"
                    value={preview.constraints.length ? `${preview.constraints.length} line(s)` : '(none)'}
                  />
                  <PreviewRow
                    label="Visible Tests"
                    value={`${preview.visibleTestCases.length} case(s)`}
                  />
                  <PreviewRow
                    label="Hidden Tests"
                    value={`${preview.hiddenTestCases.length} case(s)`}
                  />
                  <PreviewRow
                    label="Code Templates"
                    value={`${preview.startCode.filter(c => c.initialCode).length} / 3 languages`}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleApply}
                  className="w-full py-3 bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500 text-white text-[11px] font-black uppercase tracking-[0.2em] rounded-lg shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 transition-all"
                >
                  Apply to Form
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const PreviewRow = ({ label, value }) => (
  <div className="bg-black/40 border border-white/5 rounded-lg px-3 py-2">
    <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-0.5">{label}</p>
    <p className="text-[11px] text-white/80 font-mono truncate">{value || '—'}</p>
  </div>
);

export default SmartFillPanel;