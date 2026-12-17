import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare, Plus, Search, Trophy, Terminal,
  ChevronRight, ArrowUpRight, MessageCircle, X, Send,
  Tag, Clock, Bookmark, Copy, Check, Code2, Flame,
  ShieldCheck, ThumbsUp, Rocket, Layers, ArrowUp, Briefcase
} from 'lucide-react';
import { Link, NavLink } from 'react-router';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'medhaverse_discuss_threads_v1';

const LIGHT_THEMES = new Set([
  'light', 'cupcake', 'bumblebee', 'emerald', 'corporate',
  'retro', 'valentine', 'garden', 'lofi', 'pastel', 'fantasy',
  'wireframe', 'cmyk', 'autumn', 'acid', 'lemonade', 'winter', 'nord', 'silk'
]);

const detectLightTheme = () => {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement;
  const body = document.body;
  if (
    root.classList.contains('light-theme') ||
    body?.classList.contains('light-theme') ||
    root.classList.contains('light') ||
    body?.classList.contains('light')
  ) {
    return true;
  }
  const theme = root.getAttribute('data-theme') || body?.getAttribute('data-theme');
  if (theme && LIGHT_THEMES.has(theme.toLowerCase())) return true;
  return false;
};

const useIsLightTheme = () => {
  const [isLight, setIsLight] = useState(detectLightTheme);

  useEffect(() => {
    const update = () => setIsLight(detectLightTheme());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class']
    });
    if (document.body) {
      observer.observe(document.body, {
        attributes: true,
        attributeFilter: ['data-theme', 'class']
      });
    }
    return () => observer.disconnect();
  }, []);

  return isLight;
};

const findScrollableElements = (node) => {
  if (typeof window === 'undefined') return [];
  const list = [];
  let el = node;
  while (el && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    const oy = style.overflowY;
    if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && el.scrollHeight > el.clientHeight) {
      list.push(el);
    }
    el = el.parentElement;
  }
  const sc = document.querySelector('.scroll-container');
  if (sc && !list.includes(sc)) list.push(sc);
  return list;
};

const INITIAL_THREADS = [
  {
    id: 'thread-1',
    channel: 'DSA & Solutions',
    title: 'How to optimize Matrix Spiral traversal from O(N×M) space to O(1) space',
    content:
      'If you are getting Memory Limit Exceeded on large grids using a 2D visited matrix, track four boundary pointers (top, bottom, left, right) instead. After traversing each edge, shrink the corresponding boundary inward until top > bottom or left > right.',
    language: 'cpp',
    codeSnippet: `vector<int> spiralOrder(vector<vector<int>>& mat) {
  int top = 0, bottom = mat.size() - 1;
  int left = 0, right = mat[0].size() - 1;
  vector<int> ans;
  while (top <= bottom && left <= right) {
    for (int c = left; c <= right; c++) ans.push_back(mat[top][c]);
    top++;
    for (int r = top; r <= bottom; r++) ans.push_back(mat[r][right]);
    right--;
    if (top <= bottom) {
      for (int c = right; c >= left; c--) ans.push_back(mat[bottom][c]);
      bottom--;
    }
    if (left <= right) {
      for (int r = bottom; r >= top; r--) ans.push_back(mat[r][left]);
      left++;
    }
  }
  return ans;
}`,
    author: 'Aarav_Sharma',
    authorRole: 'Top Contributor',
    isVerified: true,
    likes: 148,
    hasLiked: false,
    isBookmarked: false,
    comments: [
      {
        id: 'c1',
        author: 'Priya_K',
        text: 'Checking `if (top <= bottom)` and `if (left <= right)` before the reverse loops saved me from duplicate elements on 1×N matrices!',
        time: '2h ago',
        likes: 12,
        hasLiked: false
      },
      {
        id: 'c2',
        author: 'RohanDev',
        text: 'Clean O(1) auxiliary space solution. Works on all rectangular grids.',
        time: '1h ago',
        likes: 5,
        hasLiked: false
      }
    ],
    tags: ['Arrays', 'Matrix', 'TwoPointers', 'SpaceOptimization'],
    createdAt: '3 hours ago',
    createdTs: Date.now() - 3 * 3600 * 1000
  },
  {
    id: 'thread-2',
    channel: 'Interview Prep',
    title: 'SDE-1 Interview Experience: DSA Rounds, Sliding Window & System Basics',
    content:
      'Just wrapped up my SDE-1 loop! Round 1 focused on Sliding Window + HashMap (Longest Substring with K Distinct Characters) and Binary Search on Answer. Round 2 covered API rate limiting (Token Bucket) and SQL indexing. Key takeaway: always dry-run edge cases before hitting Run.',
    language: 'python',
    codeSnippet: `def longest_k_distinct(s: str, k: int) -> int:
    freq = {}
    left = best = 0
    for right, ch in enumerate(s):
        freq[ch] = freq.get(ch, 0) + 1
        while len(freq) > k:
            freq[s[left]] -= 1
            if freq[s[left]] == 0:
                del freq[s[left]]
            left += 1
        best = max(best, right - left + 1)
    return best`,
    author: 'Neha_Verma',
    authorRole: 'SDE-1',
    isVerified: true,
    likes: 312,
    hasLiked: false,
    isBookmarked: false,
    comments: [
      {
        id: 'c3',
        author: 'Vikram_J',
        text: 'Congrats! Did they ask you to optimize space or handle Unicode characters in Round 1?',
        time: '4h ago',
        likes: 8,
        hasLiked: false
      }
    ],
    tags: ['InterviewExperience', 'SlidingWindow', 'HashMap', 'SDE'],
    createdAt: '6 hours ago',
    createdTs: Date.now() - 6 * 3600 * 1000
  },
  {
    id: 'thread-3',
    channel: 'Contests',
    title: 'Weekly Contest Editorial: Prefix Maximums + DP State Compression',
    content:
      'In Problem D, many tried a Segment Tree for range updates which caused TLE on tight constraints. Because query ranges only expand monotonically, you can precompute prefix maximums in O(N) time and answer every transition in O(1).',
    language: 'javascript',
    codeSnippet: `// O(N) prefix max precomputation instead of O(N log N) Segment Tree
const prefMax = new Array(n).fill(0);
prefMax[0] = dp[0];
for (let i = 1; i < n; i++) {
  prefMax[i] = Math.max(prefMax[i - 1], dp[i]);
}`,
    author: 'Kabir_Algo',
    authorRole: 'Contest Finalist',
    isVerified: true,
    likes: 205,
    hasLiked: false,
    isBookmarked: false,
    comments: [
      {
        id: 'c4',
        author: 'Ananya_M',
        text: 'This editorial made Problem D crystal clear. Thank you for the prefix max breakdown!',
        time: '5h ago',
        likes: 9,
        hasLiked: false
      }
    ],
    tags: ['ContestEditorial', 'DynamicProgramming', 'PrefixSums'],
    createdAt: '1 day ago',
    createdTs: Date.now() - 24 * 3600 * 1000
  },
  {
    id: 'thread-4',
    channel: 'Hackathons',
    title: 'Looking for Frontend / UI Teammate for Upcoming Medhaverse Hackathon',
    content:
      'We have two backend developers building a real-time collaborative code review tool with WebSockets. Looking for a React + Tailwind developer to help design the live diff viewer and submission dashboard. Drop your GitHub or message if interested!',
    language: '',
    codeSnippet: '',
    author: 'Siddharth_R',
    authorRole: 'Full-Stack Builder',
    isVerified: false,
    likes: 64,
    hasLiked: false,
    isBookmarked: false,
    comments: [],
    tags: ['Hackathon', 'TeamUp', 'React', 'WebSockets'],
    createdAt: '2 days ago',
    createdTs: Date.now() - 48 * 3600 * 1000
  },
  {
    id: 'thread-5',
    channel: 'Study & Career',
    title: '60-Day DSA Roadmap: How I went from struggling on Mediums to solving Hards',
    content:
      'Don’t jump randomly between topics. Spend Week 1–2 on Arrays & Hashing, Week 3 on Two Pointers & Sliding Window, Week 4 on Binary Search, Week 5–6 on Trees & Graphs (BFS/DFS), and Week 7–8 on Dynamic Programming. Re-solve missed problems after 3 days.',
    language: '',
    codeSnippet: '',
    author: 'Meera_Code',
    authorRole: 'Mentor',
    isVerified: true,
    likes: 418,
    hasLiked: false,
    isBookmarked: false,
    comments: [
      {
        id: 'c5',
        author: 'Dev_K',
        text: 'Spaced repetition after 3 days really works—saved this plan!',
        time: '12h ago',
        likes: 14,
        hasLiked: false
      }
    ],
    tags: ['StudyPlan', 'DSA', 'Roadmap', 'Beginners'],
    createdAt: '3 days ago',
    createdTs: Date.now() - 72 * 3600 * 1000
  }
];

const CHANNELS = [
  { name: 'All Posts', icon: Layers },
  { name: 'DSA & Solutions', icon: Code2 },
  { name: 'Interview Prep', icon: Briefcase },
  { name: 'Contests', icon: Trophy },
  { name: 'Hackathons', icon: Rocket },
  { name: 'Study & Career', icon: Flame }
];

const SORT_OPTIONS = [
  { id: 'trending', label: 'Top Voted' },
  { id: 'newest', label: 'Newest' },
  { id: 'discussed', label: 'Most Replies' },
  { id: 'unanswered', label: 'Unanswered' }
];

const LANGUAGES = [
  { value: '', label: 'No Code Snippet' },
  { value: 'cpp', label: 'C++' },
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'java', label: 'Java' }
];

const DiscussPage = () => {
  const { user } = useSelector((state) => state.auth);
  const isAdmin = user?.role === 'admin';
  const isLight = useIsLightTheme();
  const pageRef = useRef(null);
  const activeScrollElRef = useRef(null);

  const [threads, setThreads] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_THREADS;
  });

  const [activeChannel, setActiveChannel] = useState('All Posts');
  const [sortBy, setSortBy] = useState('trending');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState(null);

  // Modal States
  const [isNewThreadOpen, setIsNewThreadOpen] = useState(false);
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  // New Thread Form State
  const [newTitle, setNewTitle] = useState('');
  const [newChannel, setNewChannel] = useState('DSA & Solutions');
  const [newContent, setNewContent] = useState('');
  const [newLanguage, setNewLanguage] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newTags, setNewTags] = useState('');

  // Comment input state
  const [commentText, setCommentText] = useState('');

  // Scroll-to-top visibility
  const [showScrollTop, setShowScrollTop] = useState(false);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
    } catch {
      // ignore quota errors
    }
  }, [threads]);

  // Theme tokens matching HomePage & LandingPage (Dark + .light-theme)
  const t = useMemo(() => ({
    page: isLight ? 'bg-[#f1f5f9] text-[#334155]' : 'bg-[#030306] text-slate-300',
    heading: isLight ? 'text-[#0f172a]' : 'text-white',
    muted: isLight ? 'text-[#475569]' : 'text-slate-400',
    subtle: isLight ? 'text-[#64748b]' : 'text-white/45',
    faint: isLight ? 'text-[#94a3b8]' : 'text-white/25',
    border: isLight ? 'border-slate-300/70' : 'border-white/10',
    borderSoft: isLight ? 'border-slate-200' : 'border-white/5',
    card: isLight
      ? 'bg-white/95 backdrop-blur-xl border-slate-200/90 shadow-sm hover:shadow-md'
      : 'bg-black/55 backdrop-blur-xl border-white/10',
    modalCard: isLight
      ? 'bg-[#ffffff] border-slate-200 text-[#0f172a]'
      : 'bg-[#0c0d14] border-white/10 text-slate-200',
    subCard: isLight
      ? 'bg-[#f8fafc] border-slate-200'
      : 'bg-white/[0.03] border-white/10',
    input: isLight
      ? 'bg-[#ffffff] border-slate-300 text-[#0f172a] placeholder:text-slate-400'
      : 'bg-white/5 border-white/10 text-white placeholder:text-white/30',
    primaryBtn: isLight
      ? 'bg-[#0f172a] text-[#ffffff] hover:bg-cyan-700 shadow-md'
      : 'bg-white text-black hover:bg-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.22)]',
    pillBg: isLight ? 'bg-[#f8fafc] border-slate-200 text-[#334155]' : 'bg-white/5 border-white/10 text-slate-300',
    accentText: isLight ? 'text-cyan-700' : 'text-cyan-400',
    indigoText: isLight ? 'text-indigo-700' : 'text-indigo-400',
    amberText: isLight ? 'text-amber-700' : 'text-amber-400',
    roseText: isLight ? 'text-rose-600' : 'text-rose-400'
  }), [isLight]);

  // Capture-phase scroll detection for Scroll-to-Top button
  useEffect(() => {
    const checkAllScrollers = (eventTarget) => {
      let bestTop = 0;
      const consider = (el) => {
        if (!el || el === document || el === window) return;
        const top = el.scrollTop || 0;
        if (top > bestTop) {
          bestTop = top;
          activeScrollElRef.current = el;
        }
      };

      if (eventTarget && eventTarget !== document && eventTarget !== window) {
        consider(eventTarget);
      }
      findScrollableElements(pageRef.current).forEach(consider);

      const winTop = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
      if (winTop > bestTop) bestTop = winTop;

      setShowScrollTop(bestTop > 160);
    };

    const handleScroll = (e) => checkAllScrollers(e?.target);
    checkAllScrollers();
    document.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      document.removeEventListener('scroll', handleScroll, { capture: true });
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const scrollToTop = useCallback(() => {
    const targets = [
      activeScrollElRef.current,
      ...findScrollableElements(pageRef.current),
      document.scrollingElement,
      document.documentElement,
      document.body
    ].filter(Boolean);
    targets.forEach((el) => {
      try {
        el.scrollTo({ top: 0, behavior: 'smooth' });
      } catch {
        el.scrollTop = 0;
      }
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const activeThreadModal = useMemo(
    () => threads.find((item) => item.id === activeThreadId) || null,
    [threads, activeThreadId]
  );

  // Dynamic Popular Tags computed from real posts
  const trendingTags = useMemo(() => {
    const counts = {};
    threads.forEach((th) => {
      (th.tags || []).forEach((tg) => {
        counts[tg] = (counts[tg] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([tag]) => tag);
  }, [threads]);

  // Real Community Totals
  const stats = useMemo(() => {
    const totalReplies = threads.reduce((sum, th) => sum + (th.comments?.length || 0), 0);
    const totalUpvotes = threads.reduce((sum, th) => sum + (th.likes || 0), 0);
    const savedCount = threads.filter((th) => th.isBookmarked).length;
    return {
      totalPosts: threads.length,
      totalReplies,
      totalUpvotes,
      savedCount
    };
  }, [threads]);

  // Filtering + Sorting Logic
  const filteredThreads = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const result = threads.filter((thread) => {
      const matchesChannel = activeChannel === 'All Posts' || thread.channel === activeChannel;
      const matchesBookmark = !onlyBookmarked || thread.isBookmarked;
      const matchesTag = !selectedTag || (thread.tags || []).some((tg) => tg.toLowerCase() === selectedTag.toLowerCase());
      const matchesUnanswered = sortBy !== 'unanswered' || (thread.comments?.length || 0) === 0;
      const matchesSearch =
        !query ||
        thread.title.toLowerCase().includes(query) ||
        thread.content.toLowerCase().includes(query) ||
        thread.author.toLowerCase().includes(query) ||
        (thread.tags || []).some((tg) => tg.toLowerCase().includes(query));

      return matchesChannel && matchesBookmark && matchesTag && matchesUnanswered && matchesSearch;
    });

    return [...result].sort((a, b) => {
      if (sortBy === 'newest') return (b.createdTs || 0) - (a.createdTs || 0);
      if (sortBy === 'discussed') return (b.comments?.length || 0) - (a.comments?.length || 0);
      return (b.likes || 0) - (a.likes || 0);
    });
  }, [threads, activeChannel, onlyBookmarked, selectedTag, searchQuery, sortBy]);

  // Toggle Like
  const handleToggleLike = (threadId, e) => {
    e?.stopPropagation();
    setThreads((prev) =>
      prev.map((item) => {
        if (item.id !== threadId) return item;
        const nextLiked = !item.hasLiked;
        return {
          ...item,
          hasLiked: nextLiked,
          likes: nextLiked ? item.likes + 1 : Math.max(0, item.likes - 1)
        };
      })
    );
  };

  // Toggle Bookmark
  const handleToggleBookmark = (threadId, e) => {
    e?.stopPropagation();
    setThreads((prev) =>
      prev.map((item) => {
        if (item.id !== threadId) return item;
        const nextSaved = !item.isBookmarked;
        toast.success(nextSaved ? 'Saved to bookmarks' : 'Removed from bookmarks');
        return { ...item, isBookmarked: nextSaved };
      })
    );
  };

  // Toggle Comment Like
  const handleToggleCommentLike = (threadId, commentId) => {
    setThreads((prev) =>
      prev.map((item) => {
        if (item.id !== threadId) return item;
        return {
          ...item,
          comments: (item.comments || []).map((c) => {
            if (c.id !== commentId) return c;
            const nextLiked = !c.hasLiked;
            return {
              ...c,
              hasLiked: nextLiked,
              likes: nextLiked ? (c.likes || 0) + 1 : Math.max(0, (c.likes || 0) - 1)
            };
          })
        };
      })
    );
  };

  // Copy Code Snippet
  const handleCopyCode = (code, id, e) => {
    e?.stopPropagation();
    navigator.clipboard?.writeText(code);
    setCopiedId(id);
    toast.success('Code copied to clipboard');
    setTimeout(() => setCopiedId(null), 1600);
  };

  // Create New Thread
  const handleCreateThread = (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) {
      toast.error('Please enter a title and description');
      return;
    }

    const tagList = newTags
      .split(',')
      .map((tg) => tg.trim().replace(/^#/, ''))
      .filter(Boolean);

    const authorName = user
      ? `${user.firstName || 'Coder'}${user.lastName ? `_${user.lastName}` : ''}`
      : 'Guest_Coder';

    const createdThread = {
      id: `thread-${Date.now()}`,
      channel: newChannel,
      title: newTitle.trim(),
      content: newContent.trim(),
      language: newLanguage,
      codeSnippet: newLanguage ? newCode.trim() : '',
      author: authorName,
      authorRole: user?.role === 'admin' ? 'Admin' : 'Member',
      isVerified: user?.role === 'admin',
      likes: 1,
      hasLiked: true,
      isBookmarked: false,
      comments: [],
      tags: tagList.length > 0 ? tagList : [newChannel.replace(/[^a-zA-Z0-9]/g, '')],
      createdAt: 'Just now',
      createdTs: Date.now()
    };

    setThreads((prev) => [createdThread, ...prev]);
    setNewTitle('');
    setNewContent('');
    setNewLanguage('');
    setNewCode('');
    setNewTags('');
    setIsNewThreadOpen(false);
    toast.success('Post published to Discuss!');
  };

  // Add Reply
  const handleAddComment = (e) => {
    e.preventDefault();
    if (!commentText.trim() || !activeThreadModal) return;

    const authorName = user ? (user.firstName || 'Coder') : 'Guest_Coder';
    const newComment = {
      id: `c-${Date.now()}`,
      author: authorName,
      text: commentText.trim(),
      time: 'Just now',
      likes: 0,
      hasLiked: false
    };

    setThreads((prev) =>
      prev.map((item) =>
        item.id === activeThreadModal.id
          ? { ...item, comments: [...(item.comments || []), newComment] }
          : item
      )
    );

    setCommentText('');
    toast.success('Reply added!');
  };

  return (
    <div
      ref={pageRef}
      className={`nav-font min-h-screen pt-28 sm:pt-32 pb-24 px-6 lg:px-12 relative overflow-x-hidden transition-colors duration-300 ${t.page}`}
    >
      {/* Subtle Ambient Background Matching Home & Landing */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className={`absolute -top-24 -left-24 w-[460px] h-[460px] rounded-full blur-[140px] ${
          isLight ? 'bg-sky-400/15' : 'bg-cyan-500/8'
        }`} />
        <div className={`absolute -bottom-24 -right-24 w-[460px] h-[460px] rounded-full blur-[140px] ${
          isLight ? 'bg-indigo-400/15' : 'bg-indigo-600/8'
        }`} />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">

        {/* --- HEADER & SEARCH BAR --- */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 pb-8 border-b border-white/10">
          <div className="space-y-2">
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border ${
              isLight ? 'bg-sky-50 border-sky-200' : 'bg-cyan-500/10 border-cyan-500/25'
            }`}>
              <MessageSquare size={12} className={t.accentText} />
              <span className={`text-[10px] font-mono font-bold uppercase tracking-widest ${t.accentText}`}>
                Community Forum
              </span>
            </div>
            <h1 className={`text-4xl md:text-5xl font-black tracking-tight uppercase italic leading-none logo-font ${t.heading}`}>
              Medhaverse{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 to-indigo-500">
                Discuss
              </span>
            </h1>
            <p className={`text-xs sm:text-sm max-w-xl ${t.muted}`}>
              Share algorithm solutions, interview experiences, contest editorials, and find hackathon teammates.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap md:flex-nowrap">
            <div className="relative group flex-1 md:flex-initial">
              <Search
                className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${t.subtle}`}
                size={17}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search solutions, interviews, tags..."
                className={`border rounded-2xl py-3 pl-11 pr-9 w-full md:w-80 text-xs focus:outline-none focus:border-cyan-500 transition-all backdrop-blur-xl ${t.input}`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 ${t.subtle} hover:text-cyan-500`}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <motion.button
              type="button"
              onClick={() => setIsNewThreadOpen(true)}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer shrink-0 transition-all ${t.primaryBtn}`}
            >
              <Plus size={16} /> New Post
            </motion.button>
          </div>
        </div>

        {/* --- SORTING & ACTIVE TAG BAR --- */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-2">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`px-3.5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                  sortBy === opt.id
                    ? isLight
                      ? 'bg-[#0f172a] text-[#ffffff] border-[#0f172a]'
                      : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                    : `${t.card} ${t.subtle} hover:border-cyan-500/30`
                }`}
              >
                {opt.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setOnlyBookmarked((b) => !b)}
              className={`px-3.5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider border transition-all flex items-center gap-1.5 cursor-pointer ${
                onlyBookmarked
                  ? 'bg-amber-500/15 text-amber-500 border-amber-500/40'
                  : `${t.card} ${t.subtle} hover:border-amber-500/30`
              }`}
            >
              <Bookmark size={12} className={onlyBookmarked ? 'fill-amber-500' : ''} />
              Saved ({stats.savedCount})
            </button>
          </div>

          {selectedTag && (
            <div className="flex items-center gap-2 bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-1.5 rounded-xl">
              <Tag size={13} className={t.accentText} />
              <span className={`text-xs font-mono font-bold ${t.accentText}`}>#{selectedTag}</span>
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className={`${t.accentText} hover:opacity-75 cursor-pointer ml-1`}
              >
                <X size={13} />
              </button>
            </div>
          )}
        </div>

        {/* --- MAIN 3-COLUMN LAYOUT --- */}
        <div className="grid lg:grid-cols-12 gap-8">

          {/* LEFT: TOPIC CHANNELS */}
          <div className="lg:col-span-3 space-y-6">
            <div className={`border rounded-3xl p-5 ${t.card}`}>
              <p className={`text-[10px] font-black uppercase tracking-widest mb-3 px-2 ${t.subtle}`}>
                Categories
              </p>
              <div className="space-y-1.5">
                {CHANNELS.map(({ name, icon: Icon }) => {
                  const active = activeChannel === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        setActiveChannel(name);
                        setSelectedTag(null);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-2.5 cursor-pointer ${
                        active
                          ? isLight
                            ? 'bg-sky-50 text-cyan-800 border-sky-200'
                            : 'bg-cyan-500/15 text-cyan-400 border-cyan-500/35'
                          : `border-transparent ${t.muted} hover:border-cyan-500/20`
                      }`}
                    >
                      <Icon size={15} className={active ? t.accentText : t.subtle} />
                      {name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Practice CTA Card */}
            <div className={`p-6 rounded-3xl border ${
              isLight
                ? 'bg-gradient-to-br from-sky-50 to-indigo-50 border-sky-200'
                : 'bg-gradient-to-br from-cyan-500/10 to-indigo-500/5 border-cyan-500/25'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                <Terminal size={16} className={t.accentText} />
                <h3 className={`text-xs font-black uppercase tracking-widest ${t.accentText}`}>
                  Ready to Practice?
                </h3>
              </div>
              <p className={`text-xs leading-relaxed mb-4 ${t.muted}`}>
                Put these approaches into action in our browser code editor and test your solutions live.
              </p>
              <NavLink
                to="/practice"
                className={`text-xs font-bold flex items-center gap-1.5 ${t.accentText}`}
              >
                Open Problem Set <ArrowUpRight size={14} />
              </NavLink>
            </div>

            {/* Admin Quick Links */}
            {isAdmin && (
              <div className="p-5 rounded-3xl border border-rose-500/25 bg-rose-500/5 backdrop-blur-md">
                <div className="flex items-center gap-2 mb-3">
                  <ShieldCheck className="text-rose-500" size={16} />
                  <span className={`text-xs font-black uppercase tracking-widest ${t.heading}`}>
                    Admin Controls
                  </span>
                </div>
                <div className="space-y-1.5">
                  <AdminLink to="/admin/problem" label="Add Problem" t={t} />
                  <AdminLink to="/admin/contest" label="Create Contest" t={t} />
                  <AdminLink to="/admin/hackathon" label="Create Hackathon" t={t} />
                </div>
              </div>
            )}
          </div>

          {/* MIDDLE: DISCUSSION FEED */}
          <div className="lg:col-span-6 space-y-5">
            <AnimatePresence mode="popLayout">
              {filteredThreads.length > 0 ? (
                filteredThreads.map((thread) => (
                  <motion.div
                    key={thread.id}
                    layout
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.25 }}
                    onClick={() => setActiveThreadId(thread.id)}
                    className={`p-6 rounded-3xl border cursor-pointer transition-all group hover:border-cyan-500/45 ${t.card}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                          isLight
                            ? 'bg-sky-50 border-sky-200 text-cyan-700'
                            : 'bg-cyan-500/10 border-cyan-500/25 text-cyan-400'
                        }`}>
                          {thread.channel}
                        </span>
                        {thread.language && (
                          <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${t.pillBg}`}>
                            {thread.language}
                          </span>
                        )}
                      </div>
                      <span className={`text-[10px] font-mono flex items-center gap-1 ${t.subtle}`}>
                        <Clock size={10} /> {thread.createdAt}
                      </span>
                    </div>

                    <h2 className={`text-lg font-bold mb-2.5 leading-snug transition-colors group-hover:text-cyan-600 ${t.heading}`}>
                      {thread.title}
                    </h2>

                    <p className={`text-xs line-clamp-2 mb-4 leading-relaxed ${t.muted}`}>
                      {thread.content}
                    </p>

                    {/* Code Preview Indicator if thread has code */}
                    {thread.codeSnippet && (
                      <div className={`mb-4 px-3.5 py-2.5 rounded-xl border font-mono text-[11px] flex items-center justify-between ${t.subCard}`}>
                        <span className={`truncate max-w-[82%] ${t.subtle}`}>
                          {thread.codeSnippet.split('\n')[0]}
                        </span>
                        <span className={`text-[9px] font-bold uppercase shrink-0 ${t.accentText}`}>
                          View Code
                        </span>
                      </div>
                    )}

                    {/* Tags */}
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {(thread.tags || []).map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTag(tag);
                          }}
                          className={`text-[10px] font-mono px-2 py-0.5 rounded border transition-colors cursor-pointer hover:border-cyan-500/40 ${t.pillBg}`}
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>

                    {/* Footer Row */}
                    <div className={`flex items-center justify-between pt-4 border-t ${t.borderSoft}`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-xl border flex items-center justify-center font-bold text-xs ${
                          isLight
                            ? 'bg-sky-50 border-sky-200 text-cyan-700'
                            : 'bg-cyan-500/10 border-white/10 text-cyan-400'
                        }`}>
                          {thread.author[0]}
                        </div>
                        <div>
                          <span className={`text-xs font-bold flex items-center gap-1 ${t.heading}`}>
                            {thread.author}
                            {thread.isVerified && <ShieldCheck size={12} className="text-cyan-500" />}
                          </span>
                          <span className={`text-[9px] uppercase tracking-wider font-mono block ${t.subtle}`}>
                            {thread.authorRole}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={(e) => handleToggleLike(thread.id, e)}
                          className={`flex items-center gap-1.5 text-xs font-mono px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
                            thread.hasLiked
                              ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-500 font-bold'
                              : `${t.borderSoft} ${t.subtle} hover:text-cyan-500`
                          }`}
                        >
                          <ThumbsUp size={13} className={thread.hasLiked ? 'fill-cyan-500' : ''} />
                          <span>{thread.likes}</span>
                        </button>

                        <div className={`flex items-center gap-1.5 text-xs font-mono px-2 py-1.5 ${t.subtle}`}>
                          <MessageCircle size={14} />
                          <span>{thread.comments?.length || 0}</span>
                        </div>

                        <button
                          type="button"
                          aria-label="Bookmark post"
                          onClick={(e) => handleToggleBookmark(thread.id, e)}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            thread.isBookmarked ? 'text-amber-500' : `${t.subtle} hover:text-amber-500`
                          }`}
                        >
                          <Bookmark size={14} className={thread.isBookmarked ? 'fill-amber-500' : ''} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className={`py-20 text-center border border-dashed rounded-3xl p-8 ${t.card}`}>
                  <MessageSquare size={34} className={`mx-auto mb-3 ${t.faint}`} />
                  <h3 className={`text-sm font-bold uppercase tracking-wider mb-1 ${t.heading}`}>
                    No Discussions Found
                  </h3>
                  <p className={`text-xs max-w-sm mx-auto mb-5 ${t.muted}`}>
                    No posts match your current filters. Start a new discussion or reset filters.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedTag(null);
                      setActiveChannel('All Posts');
                      setOnlyBookmarked(false);
                      setSortBy('trending');
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${t.primaryBtn}`}
                  >
                    Reset Filters
                  </button>
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* RIGHT: REAL COMMUNITY STATS & TRENDING TAGS */}
          <div className="lg:col-span-3 space-y-6">
            <div className={`border rounded-3xl p-6 ${t.card}`}>
              <h4 className={`text-[10px] font-black uppercase tracking-[0.2em] mb-4 flex items-center gap-2 ${t.subtle}`}>
                <MessageSquare size={14} className={t.accentText} /> Forum Overview
              </h4>
              <div className="space-y-3.5">
                <StatRow label="Total Posts" val={stats.totalPosts} t={t} />
                <StatRow label="Total Replies" val={stats.totalReplies} t={t} />
                <StatRow label="Total Upvotes" val={stats.totalUpvotes} t={t} />
                <StatRow label="Saved by You" val={stats.savedCount} t={t} />
              </div>
            </div>

            <div className={`border rounded-3xl p-6 ${t.card}`}>
              <h4 className={`text-[10px] font-black uppercase tracking-[0.2em] mb-4 flex items-center gap-2 ${t.subtle}`}>
                <Tag size={14} className={t.indigoText} /> Popular Topics
              </h4>
              <div className="flex flex-wrap gap-2">
                {trendingTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                    className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                      selectedTag === tag
                        ? isLight
                          ? 'bg-[#0f172a] text-[#ffffff] border-[#0f172a]'
                          : 'bg-cyan-500 text-black border-cyan-400 font-bold'
                        : `${t.pillBg} hover:border-cyan-500/40`
                    }`}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>

            <div className={`border rounded-3xl p-6 ${t.card}`}>
              <h4 className={`text-[10px] font-black uppercase tracking-[0.2em] mb-3 ${t.subtle}`}>
                Quick Links
              </h4>
              <div className="space-y-2 text-xs">
                <NavLink to="/practice" className={`flex items-center justify-between py-1.5 font-semibold ${t.muted} hover:text-cyan-500`}>
                  <span>Practice Problems</span> <ChevronRight size={14} />
                </NavLink>
                <NavLink to="/contest" className={`flex items-center justify-between py-1.5 font-semibold ${t.muted} hover:text-cyan-500`}>
                  <span>Weekly Contests</span> <ChevronRight size={14} />
                </NavLink>
                <NavLink to="/leaderboard" className={`flex items-center justify-between py-1.5 font-semibold ${t.muted} hover:text-cyan-500`}>
                  <span>Global Leaderboard</span> <ChevronRight size={14} />
                </NavLink>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* --- NEW POST MODAL --- */}
      <AnimatePresence>
        {isNewThreadOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className={`border rounded-3xl p-6 md:p-8 max-w-xl w-full shadow-2xl max-h-[92vh] overflow-y-auto relative ${t.modalCard}`}
            >
              <div className={`flex items-center justify-between mb-6 pb-4 border-b ${t.borderSoft}`}>
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-cyan-500/10 text-cyan-500 rounded-xl">
                    <Plus size={20} />
                  </div>
                  <div>
                    <h2 className={`text-lg font-bold uppercase tracking-tight ${t.heading}`}>
                      Create New Post
                    </h2>
                    <p className={`text-[11px] ${t.subtle}`}>
                      Ask a question, share a solution, or post an interview experience
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsNewThreadOpen(false)}
                  className={`p-2 rounded-lg transition-colors cursor-pointer ${t.subtle}`}
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateThread} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${t.subtle}`}>
                      Category
                    </label>
                    <select
                      value={newChannel}
                      onChange={(e) => setNewChannel(e.target.value)}
                      className={`w-full border rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-cyan-500 ${t.input}`}
                    >
                      {CHANNELS.filter((c) => c.name !== 'All Posts').map((c) => (
                        <option key={c.name} value={c.name} className={isLight ? 'bg-white text-slate-900' : 'bg-[#12131a] text-white'}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${t.subtle}`}>
                      Code Language (Optional)
                    </label>
                    <select
                      value={newLanguage}
                      onChange={(e) => setNewLanguage(e.target.value)}
                      className={`w-full border rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-cyan-500 ${t.input}`}
                    >
                      {LANGUAGES.map((lang) => (
                        <option key={lang.value} value={lang.value} className={isLight ? 'bg-white text-slate-900' : 'bg-[#12131a] text-white'}>
                          {lang.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${t.subtle}`}>
                    Title
                  </label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. O(N) Sliding Window approach for Subarray Sum"
                    className={`w-full border rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-cyan-500 ${t.input}`}
                    required
                  />
                </div>

                <div>
                  <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${t.subtle}`}>
                    Description / Approach
                  </label>
                  <textarea
                    rows={4}
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    placeholder="Explain your intuition, time & space complexity, or question..."
                    className={`w-full border rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-cyan-500 resize-none ${t.input}`}
                    required
                  />
                </div>

                {newLanguage && (
                  <div>
                    <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${t.subtle}`}>
                      Code Snippet ({newLanguage.toUpperCase()})
                    </label>
                    <textarea
                      rows={5}
                      value={newCode}
                      onChange={(e) => setNewCode(e.target.value)}
                      placeholder="Paste your code here..."
                      className={`w-full border rounded-xl px-4 py-3 text-xs font-mono focus:outline-none focus:border-cyan-500 resize-y ${t.input}`}
                    />
                  </div>
                )}

                <div>
                  <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${t.subtle}`}>
                    Tags (Comma separated)
                  </label>
                  <input
                    type="text"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    placeholder="e.g. DynamicProgramming, Arrays, InterviewPrep"
                    className={`w-full border rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-cyan-500 ${t.input}`}
                  />
                </div>

                <div className={`flex justify-end gap-3 pt-4 border-t ${t.borderSoft}`}>
                  <button
                    type="button"
                    onClick={() => setIsNewThreadOpen(false)}
                    className={`px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${t.subtle}`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider active:scale-95 transition-all cursor-pointer ${t.primaryBtn}`}
                  >
                    Publish Post
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- THREAD DETAIL & REPLIES MODAL --- */}
      <AnimatePresence>
        {activeThreadModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className={`border rounded-3xl p-6 md:p-8 max-w-2xl w-full shadow-2xl max-h-[90vh] flex flex-col relative ${t.modalCard}`}
            >
              {/* Header */}
              <div className={`flex items-start justify-between gap-4 pb-4 border-b ${t.borderSoft}`}>
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                      isLight
                        ? 'bg-sky-50 border-sky-200 text-cyan-700'
                        : 'bg-cyan-500/10 border-cyan-500/25 text-cyan-400'
                    }`}>
                      {activeThreadModal.channel}
                    </span>
                    <span className={`text-[10px] font-mono ${t.subtle}`}>
                      {activeThreadModal.createdAt}
                    </span>
                  </div>
                  <h2 className={`text-xl font-bold leading-tight ${t.heading}`}>
                    {activeThreadModal.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveThreadId(null)}
                  className={`p-2 rounded-lg transition-colors shrink-0 cursor-pointer ${t.subtle}`}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto py-5 space-y-5 pr-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl border flex items-center justify-center font-bold text-sm ${
                      isLight
                        ? 'bg-sky-50 border-sky-200 text-cyan-700'
                        : 'bg-cyan-500/10 border-white/10 text-cyan-400'
                    }`}>
                      {activeThreadModal.author[0]}
                    </div>
                    <div>
                      <p className={`text-xs font-bold flex items-center gap-1.5 ${t.heading}`}>
                        {activeThreadModal.author}
                        {activeThreadModal.isVerified && <ShieldCheck size={12} className="text-cyan-500" />}
                      </p>
                      <p className={`text-[10px] uppercase font-mono ${t.subtle}`}>
                        {activeThreadModal.authorRole}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => handleToggleBookmark(activeThreadModal.id, e)}
                      className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                        activeThreadModal.isBookmarked
                          ? 'border-amber-500/40 bg-amber-500/10 text-amber-500'
                          : `${t.borderSoft} ${t.subtle}`
                      }`}
                    >
                      <Bookmark size={14} className={activeThreadModal.isBookmarked ? 'fill-amber-500' : ''} />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleToggleLike(activeThreadModal.id, e)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-mono transition-all cursor-pointer ${
                        activeThreadModal.hasLiked
                          ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-500 font-bold'
                          : `${t.borderSoft} ${t.subtle} hover:border-cyan-500/30`
                      }`}
                    >
                      <ThumbsUp size={14} className={activeThreadModal.hasLiked ? 'fill-cyan-500' : ''} />
                      <span>{activeThreadModal.likes}</span>
                    </button>
                  </div>
                </div>

                <p className={`text-sm leading-relaxed whitespace-pre-line ${t.muted}`}>
                  {activeThreadModal.content}
                </p>

                {/* Formatted Code Snippet Block */}
                {activeThreadModal.codeSnippet && (
                  <div className="rounded-2xl overflow-hidden border border-slate-700/40 bg-[#0f172a] text-slate-100">
                    <div className="flex items-center justify-between px-4 py-2 bg-black/30 border-b border-white/10 text-[10px] font-mono uppercase">
                      <span className="text-cyan-400 font-bold">
                        {activeThreadModal.language || 'code'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleCopyCode(activeThreadModal.codeSnippet, activeThreadModal.id, e)}
                        className="flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
                      >
                        {copiedId === activeThreadModal.id ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                        {copiedId === activeThreadModal.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <pre className="p-4 text-xs font-mono overflow-x-auto leading-relaxed text-cyan-100">
                      <code>{activeThreadModal.codeSnippet}</code>
                    </pre>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {(activeThreadModal.tags || []).map((tag) => (
                    <span key={tag} className={`text-[10px] font-mono px-2.5 py-1 rounded-md border ${t.pillBg}`}>
                      #{tag}
                    </span>
                  ))}
                </div>

                {/* Replies Section */}
                <div className={`border-t pt-5 space-y-4 ${t.borderSoft}`}>
                  <h3 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-2 ${t.subtle}`}>
                    <MessageCircle size={14} className={t.accentText} />
                    Replies ({activeThreadModal.comments?.length || 0})
                  </h3>

                  {activeThreadModal.comments && activeThreadModal.comments.length > 0 ? (
                    <div className="space-y-3">
                      {activeThreadModal.comments.map((comment) => (
                        <div key={comment.id} className={`p-3.5 rounded-2xl border ${t.subCard}`}>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className={`text-xs font-bold ${t.heading}`}>{comment.author}</span>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => handleToggleCommentLike(activeThreadModal.id, comment.id)}
                                className={`flex items-center gap-1 text-[10px] font-mono cursor-pointer ${
                                  comment.hasLiked ? 'text-cyan-500 font-bold' : t.subtle
                                }`}
                              >
                                <ThumbsUp size={11} /> {comment.likes || 0}
                              </button>
                              <span className={`text-[10px] font-mono ${t.subtle}`}>{comment.time}</span>
                            </div>
                          </div>
                          <p className={`text-xs leading-relaxed ${t.muted}`}>{comment.text}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className={`text-xs italic ${t.subtle}`}>
                      No replies yet. Be the first to share your thoughts!
                    </p>
                  )}
                </div>
              </div>

              {/* Reply Input */}
              <form onSubmit={handleAddComment} className={`pt-4 border-t flex gap-2 ${t.borderSoft}`}>
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a helpful reply..."
                  className={`flex-1 border rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-cyan-500 ${t.input}`}
                />
                <button
                  type="submit"
                  disabled={!commentText.trim()}
                  className={`px-5 py-3 font-black text-xs rounded-xl flex items-center gap-1.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 cursor-pointer ${t.primaryBtn}`}
                >
                  <Send size={14} /> Reply
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- CENTERED FLOATING SCROLL-TO-TOP BUTTON --- */}
      {typeof document !== 'undefined' && createPortal(
        <aside
          style={{
            position: 'fixed',
            bottom: '24px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 99999,
            pointerEvents: showScrollTop ? 'auto' : 'none'
          }}
        >
          <AnimatePresence>
            {showScrollTop && (
              <motion.button
                type="button"
                aria-label="Scroll to top"
                title="Back to top"
                initial={{ opacity: 0, y: 20, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.85 }}
                whileHover={{ y: -3, scale: 1.08 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                onClick={scrollToTop}
                className={`w-12 h-12 rounded-full border backdrop-blur-xl flex items-center justify-center cursor-pointer transition-colors ${
                  isLight
                    ? 'bg-[#0f172a] border-slate-300 text-[#ffffff] shadow-xl hover:bg-cyan-700 hover:border-cyan-700'
                    : 'bg-[#090d16]/90 border-cyan-500/50 text-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.3)] hover:bg-cyan-400 hover:text-black'
                }`}
              >
                <ArrowUp size={20} strokeWidth={2.5} />
              </motion.button>
            )}
          </AnimatePresence>
        </aside>,
        document.body
      )}
    </div>
  );
};

/* --- HELPER COMPONENTS --- */

const AdminLink = ({ to, label, t }) => (
  <Link to={to} className="flex items-center justify-between group p-2.5 hover:bg-rose-500/10 rounded-xl transition-all">
    <span className={`text-[11px] font-bold group-hover:text-rose-500 ${t.muted}`}>{label}</span>
    <Plus size={14} className={`${t.subtle} group-hover:text-rose-500`} />
  </Link>
);

const StatRow = ({ label, val, t }) => (
  <div className="flex justify-between items-center">
    <span className={`text-[11px] font-semibold ${t.subtle}`}>{label}</span>
    <span className={`text-sm font-black font-mono ${t.accentText}`}>{val}</span>
  </div>
);

export default DiscussPage;