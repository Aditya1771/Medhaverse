import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { Send, Sparkles, Loader2, Copy, Check, Terminal, Bot, User as UserIcon } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import {
  initializeChat,
  addUserMessage,
  addAssistantPlaceholder,
  setTyping,
  updateLastAssistantMessage,
} from '../../store/chatSlice';

// Separated Code Block with crisp contrast in both themes
const SyntaxBlock = ({ language, value, isDark }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`my-3 rounded-xl overflow-hidden border max-w-full shadow-md ${
      isDark ? 'border-white/10 bg-[#0d0d11]' : 'border-slate-300 bg-[#181824]'
    }`}>
      <div className={`flex items-center justify-between px-3.5 py-1.5 border-b ${
        isDark ? 'bg-white/5 border-white/5' : 'bg-black/30 border-white/10'
      }`}>
        <span className="text-[10px] font-mono text-cyan-400 font-bold uppercase tracking-widest">{language || 'code'}</span>
        <button 
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <div className="overflow-x-auto w-full custom-scrollbar">
        <SyntaxHighlighter
          style={vscDarkPlus}
          language={language || 'text'}
          PreTag="div"
          customStyle={{
            margin: 0,
            padding: '1rem',
            fontSize: '12.5px',
            lineHeight: '1.5',
            background: 'transparent',
          }}
        >
          {value}
        </SyntaxHighlighter>
      </div>
    </div>
  );
};

const ChatAI = ({ problem }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const chatState = useSelector((state) => state.chat);
  const isDark = useSelector((state) => state.theme?.isDark ?? true);
  const { register, handleSubmit, reset } = useForm();

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  const chatKey = problem?._id || problem?.id || problem?.title || 'default-chat';
  const chatData = chatState.chatsByProblem[chatKey];
  const aiMessages = chatData?.messages || [];
  const isTyping = chatData?.isTyping || false;

  useEffect(() => {
    if (chatKey) {
      dispatch(initializeChat({
        chatKey,
        userName: user?.firstName || user?.name || 'Coder',
        problemTitle: problem?.title || 'this problem',
      }));
    }
  }, [chatKey, dispatch, problem?.title, user?.firstName, user?.name]);

  const chatEndRef = useRef(null);
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiMessages, isTyping]);

  const onAiSubmit = async (data) => {
    const userText = data.aiInput;
    if (!userText.trim()) return;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newUserMessage = { role: 'user', parts: [{ text: userText }], time };
    const historyBeforeReply = [...(chatState.chatsByProblem[chatKey]?.messages || []), newUserMessage];
    dispatch(addUserMessage({ chatKey, message: newUserMessage }));
    reset();
    dispatch(setTyping({ chatKey, value: true }));
    try {
      const cleanedHistory = historyBeforeReply.map((msg) => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: msg.parts.map((part) => ({ text: part.text })),
      }));
      const response = await fetch(`${API_BASE_URL}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          messages: cleanedHistory,
          title: problem?.title,
          description: problem?.description,
          startCode: problem?.startCode,
          testCases: problem?.visibleTestCases,
        }),
      });
      if (!response.ok) throw new Error('Backend unreachable');
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let accumulatedResponse = '';
      dispatch(addAssistantPlaceholder({ chatKey, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }));
      dispatch(setTyping({ chatKey, value: false }));
      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        const chunk = decoder.decode(value);
        accumulatedResponse += chunk;
        dispatch(updateLastAssistantMessage({ chatKey, text: accumulatedResponse }));
      }
    } catch {
      dispatch(setTyping({ chatKey, value: false }));
    }
  };

  return (
    <div className={`flex flex-col h-full overflow-hidden transition-colors ${
      isDark ? 'bg-[#0a0a0c] text-slate-200' : 'bg-slate-50 text-slate-800'
    }`}>
      {/* Header */}
      <div className={`px-5 py-3.5 border-b backdrop-blur-md flex items-center justify-between shrink-0 ${
        isDark ? 'bg-[#0f0f12]/90 border-white/5' : 'bg-white/90 border-slate-200 shadow-xs'
      }`}>
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 bg-cyan-500/10 text-cyan-400 rounded-lg border border-cyan-500/20">
            <Sparkles size={16} />
          </div>
          <div>
            <h3 className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Chaitanya AI Mentor
            </h3>
            <p className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Algorithmic coaching & intuitive hints
            </p>
          </div>
        </div>
        <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
          isDark ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400' : 'bg-cyan-50 border-cyan-200 text-cyan-700'
        }`}>
          Active
        </span>
      </div>

      {/* Message Area */}
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6 custom-scrollbar overflow-x-hidden">
        {aiMessages.length === 0 && (
          <div className={`h-full flex flex-col items-center justify-center p-8 text-center ${
            isDark ? 'text-slate-500' : 'text-slate-400'
          }`}>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-3 ${
              isDark ? 'bg-white/5 border border-white/10' : 'bg-white border border-slate-200 shadow-sm'
            }`}>
              <Bot size={24} className="text-cyan-500" />
            </div>
            <p className="text-xs font-bold uppercase tracking-wider mb-1 text-slate-600 dark:text-slate-400">
              Need assistance with this challenge?
            </p>
            <p className="text-[11px] max-w-xs leading-relaxed">
              Ask for edge-case hints, time complexity guidance, or conceptual explanations without spoiling the solution.
            </p>
          </div>
        )}

        {aiMessages.map((msg, idx) => {
          const isModel = msg.role === 'model';
          return (
            <motion.div 
              initial={{ opacity: 0, y: 6 }} 
              animate={{ opacity: 1, y: 0 }} 
              key={idx} 
              className={`flex flex-col ${isModel ? 'items-start' : 'items-end'}`}
            >
              <div className={`flex gap-3 max-w-[96%] sm:max-w-[88%] ${isModel ? 'flex-row' : 'flex-row-reverse'}`}>
                {/* Avatar */}
                <div className="flex-shrink-0 mt-0.5">
                  <div className={`w-8 h-8 rounded-xl border flex items-center justify-center overflow-hidden shadow-xs ${
                    isModel 
                      ? 'border-cyan-500/30 bg-cyan-500/10' 
                      : (isDark ? 'border-white/10 bg-white/5' : 'border-slate-300 bg-slate-200')
                  }`}>
                    {isModel ? (
                      <Bot size={18} className="text-cyan-400" />
                    ) : user?.profilePicture ? (
                      <img src={user.profilePicture} className="w-full h-full object-cover" alt="" />
                    ) : (
                      <UserIcon size={16} className={isDark ? "text-slate-300" : "text-slate-600"} />
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className={`flex flex-col min-w-0 ${isModel ? 'items-start' : 'items-end'}`}>
                  <div className={`px-4 py-3 rounded-2xl text-[13.5px] leading-relaxed break-words w-full transition-colors ${
                    isModel 
                      ? (isDark 
                          ? 'bg-[#15151a] border border-white/10 text-slate-200 shadow-sm' 
                          : 'bg-white border border-slate-200 text-slate-800 shadow-sm shadow-slate-200/50')
                      : 'bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-md shadow-cyan-900/20'
                  }`}>
                    <div className="markdown-container">
                      <ReactMarkdown 
                        remarkPlugins={[remarkGfm]}
                        components={{
                          p: ({children}) => <div className="mb-2.5 last:mb-0 whitespace-pre-wrap">{children}</div>,
                          code({ inline, className, children, ...props }) {
                            const match = /language-(\w+)/.exec(className || '');
                            const codeValue = String(children).replace(/\n$/, '');
                            return !inline ? (
                              <SyntaxBlock language={match ? match[1] : ''} value={codeValue} isDark={isDark} />
                            ) : (
                              <code className={`px-1.5 py-0.5 rounded font-mono text-[12px] ${
                                isDark 
                                  ? 'bg-white/10 text-cyan-300 border border-white/10' 
                                  : 'bg-slate-100 text-cyan-700 border border-slate-200 font-semibold'
                              }`} {...props}>
                                {children}
                              </code>
                            );
                          },
                          ul: ({children}) => <ul className="list-disc ml-4 mb-2.5 space-y-1">{children}</ul>,
                          ol: ({children}) => <ol className="list-decimal ml-4 mb-2.5 space-y-1">{children}</ol>,
                        }}
                      >
                        {msg.parts[0]?.text || ''}
                      </ReactMarkdown>
                    </div>
                  </div>
                  <span className={`text-[10px] mt-1 font-mono font-bold tracking-tight ${
                    isDark ? 'text-slate-500' : 'text-slate-400'
                  }`}>
                    {isModel ? 'Chaitanya' : (user?.firstName || 'You')} • {msg.time}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}

        {isTyping && (
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${
              isDark ? 'bg-cyan-500/10 border-cyan-500/20' : 'bg-cyan-50 border-cyan-200'
            }`}>
              <Loader2 size={15} className="text-cyan-500 animate-spin" />
            </div>
            <span className={`text-xs font-mono font-semibold animate-pulse ${
              isDark ? 'text-cyan-400' : 'text-cyan-700'
            }`}>
              Chaitanya is analyzing the code...
            </span>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input */}
      <div className={`p-3.5 border-t shrink-0 ${
        isDark ? 'bg-[#0f0f12] border-white/5' : 'bg-white border-slate-200'
      }`}>
        <form onSubmit={handleSubmit(onAiSubmit)} className="relative max-w-4xl mx-auto">
          <input 
            {...register("aiInput", { required: true })}
            type="text" 
            autoComplete="off"
            placeholder={isTyping ? "Generating guidance..." : "Ask Chaitanya for hints, edge cases, complexity..."}
            disabled={isTyping}
            className={`w-full rounded-xl pl-4 pr-12 py-3 text-xs sm:text-sm transition-all disabled:opacity-50 focus:outline-none ${
              isDark 
                ? 'bg-[#15151a] border border-white/10 text-white placeholder-slate-500 focus:border-cyan-500/60' 
                : 'bg-slate-100 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-cyan-500 shadow-inner'
            }`}
          />
          <button 
            type="submit" 
            disabled={isTyping} 
            className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 font-bold rounded-lg transition-all active:scale-95 disabled:opacity-0 cursor-pointer shadow-sm"
          >
            <Send size={15} />
          </button>
        </form>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.25); border-radius: 10px; }
        .markdown-container pre { background: transparent !important; margin: 0 !important; }
        .markdown-container code { font-family: 'JetBrains Mono', 'Fira Code', monospace !important; }
      `}} />
    </div>
  );
};

export default ChatAI;
