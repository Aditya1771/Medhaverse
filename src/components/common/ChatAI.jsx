import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { Send, Sparkles, Loader2, Copy, Check, Terminal } from 'lucide-react';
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

// Separated Code Block to keep main render clean
const SyntaxBlock = ({ language, value }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-4 rounded-xl overflow-hidden border border-white/10 bg-[#0d0d0f] max-w-full">
      <div className="flex items-center justify-between px-4 py-2 bg-white/5 border-b border-white/5">
        <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">{language || 'code'}</span>
        <button 
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-[10px] text-zinc-400 hover:text-cyan-400 transition-colors"
        >
          {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <div className="overflow-x-auto w-full custom-scrollbar">
        <SyntaxHighlighter
          style={vscDarkPlus}
          language={language || 'text'}
          PreTag="div"
          customStyle={{
            margin: 0,
            padding: '1.25rem',
            fontSize: '13px',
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

  // --- DATA FETCHING (UNTOUCHED) ---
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
    } catch (err) {
      dispatch(setTyping({ chatKey, value: false }));
      dispatch(updateLastAssistantMessage({ chatKey, text: '⚠️ System offline.' }));
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0a0a0c] overflow-hidden text-zinc-300">
      {/* Header */}
      <div className="px-6 py-4 border-b border-white/5 bg-[#0f0f12]/80 backdrop-blur-md flex items-center gap-3">
        <div className="p-2 bg-cyan-500/10 rounded-lg">
          <Sparkles size={18} className="text-cyan-400" />
        </div>
        <h3 className="text-sm font-bold text-white tracking-tight">Chaitanya AI</h3>
      </div>

      {/* Message Area */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-8 custom-scrollbar overflow-x-hidden">
        {aiMessages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center opacity-20">
            <Terminal size={40} />
            <p className="mt-2 text-xs font-mono uppercase tracking-widest">Awaiting Input...</p>
          </div>
        )}

        {aiMessages.map((msg, idx) => {
          const isModel = msg.role === 'model';
          return (
            <motion.div 
              initial={{ opacity: 0, y: 5 }} 
              animate={{ opacity: 1, y: 0 }} 
              key={idx} 
              className={`flex flex-col ${isModel ? 'items-start' : 'items-end'}`}
            >
              <div className={`flex gap-3 max-w-[98%] sm:max-w-[85%] ${isModel ? 'flex-row' : 'flex-row-reverse'}`}>
                {/* Avatar */}
                <div className="flex-shrink-0">
                  <div className={`w-8 h-8 rounded-lg border overflow-hidden ${isModel ? 'border-cyan-500/20' : 'border-white/10'}`}>
                    <img 
                      src={isModel ? "https://i.pinimg.com/736x/cf/6c/bd/cf6cbdfef030a8ce03702818d36ece19.jpg" : user?.profilePicture || "https://cdn.pixabay.com/photo/2024/08/01/18/20/anime-8937914_640.png"} 
                      className="w-full h-full object-cover" alt="" 
                    />
                  </div>
                </div>

                {/* Content */}
                <div className={`flex flex-col min-w-0 ${isModel ? 'items-start' : 'items-end'}`}>
                  <div className={`px-4 py-3 rounded-2xl text-[14px] leading-relaxed break-words w-full
                    ${isModel ? 'bg-[#16161a] border border-white/5' : 'bg-cyan-600 text-white shadow-lg shadow-cyan-900/20'}`}
                  >
                    <div className="markdown-container">
                      <ReactMarkdown 
                        remarkPlugins={[remarkGfm]}
                        components={{
                          // FIX: Use div instead of p to avoid "div inside p" hydration error
                          p: ({children}) => <div className="mb-3 last:mb-0 whitespace-pre-wrap">{children}</div>,
                          code({node, inline, className, children, ...props}) {
                            const match = /language-(\w+)/.exec(className || '');
                            const codeValue = String(children).replace(/\n$/, '');
                            return !inline ? (
                              <SyntaxBlock language={match ? match[1] : ''} value={codeValue} />
                            ) : (
                              <code className="px-1.5 py-0.5 rounded bg-white/10 text-cyan-400 font-mono text-[12px]" {...props}>
                                {children}
                              </code>
                            );
                          },
                          ul: ({children}) => <ul className="list-disc ml-4 mb-3 space-y-1">{children}</ul>,
                          ol: ({children}) => <ol className="list-decimal ml-4 mb-3 space-y-1">{children}</ol>,
                        }}
                      >
                        {msg.parts[0].text}
                      </ReactMarkdown>
                    </div>
                  </div>
                  <span className="text-[10px] mt-1.5 font-bold text-white/20 uppercase tracking-tighter">
                    {isModel ? 'Chaitanya' : (user?.firstName || 'User')} • {msg.time}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}

        {isTyping && (
          <div className="flex items-center gap-3 animate-pulse">
            <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-cyan-500/20 flex items-center justify-center">
              <Loader2 size={14} className="text-cyan-400 animate-spin" />
            </div>
            <span className="text-[10px] font-bold text-cyan-400/60 uppercase tracking-widest">Thinking...</span>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-[#0f0f12] border-t border-white/5">
        <form onSubmit={handleSubmit(onAiSubmit)} className="relative max-w-4xl mx-auto">
          <input 
            {...register("aiInput", { required: true })}
            type="text" autoComplete="off"
            placeholder={isTyping ? "Generating..." : "Ask Chaitanya AI..."}
            disabled={isTyping}
            className="w-full bg-[#16161a] border border-white/10 rounded-xl pl-5 pr-14 py-4 text-sm text-white focus:outline-none focus:border-cyan-500/50 transition-all disabled:opacity-50"
          />
          <button 
            type="submit" disabled={isTyping} 
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 bg-cyan-500 hover:bg-cyan-400 text-black rounded-lg transition-all active:scale-95 disabled:opacity-0"
          >
            <Send size={18} />
          </button>
        </form>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.1); border-radius: 10px; }
        .markdown-container pre { background: transparent !important; margin: 0 !important; }
        .markdown-container code { font-family: 'Fira Code', monospace !important; }
      `}} />
    </div>
  );
};

export default ChatAI;