import React, { useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bell, Trophy, Flame, Zap, CheckCheck, 
  Clock, ArrowLeft, Trash2, ShieldAlert, Sparkles 
} from 'lucide-react';
import { Link } from 'react-router';
import { clearNotifications } from '../../store/authSlice';

const NotificationPage = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const sortedNotifications = useMemo(() => {
    return [...(user?.notifications || [])].sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );
  }, [user?.notifications]);

  const unreadCount = sortedNotifications.filter(n => !n.read).length;

  const handleMarkAllRead = () => {
    dispatch(clearNotifications());
  };

  const getIcon = (type) => {
    switch (type) {
      case 'badge': return <Trophy className="text-amber-500" size={18} />;
      case 'streak': return <Flame className="text-orange-500" size={18} />;
      case 'system': return <ShieldAlert className="text-rose-500" size={18} />;
      default: return <Zap className="text-cyan-400" size={18} />;
    }
  };

  const formatTime = (date) => {
    if (!date) return 'Just now';
    const now = new Date();
    const past = new Date(date);
    const diffInMs = now - past;
    const diffInMins = Math.floor(diffInMs / 60000);
    const diffInHours = Math.floor(diffInMins / 60);
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInMins < 1) return 'JUST NOW';
    if (diffInMins < 60) return `${diffInMins}M AGO`;
    if (diffInHours < 24) return `${diffInHours}H AGO`;
    if (diffInDays < 7) return `${diffInDays}D AGO`;
    return past.toLocaleDateString().toUpperCase();
  };

  return (
    <div className="min-h-screen bg-[#020204] text-slate-300 pt-32 pb-20 px-6 nav-font selection:bg-cyan-500/30">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-96 bg-cyan-500/5 blur-[120px] opacity-50" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-500/5 blur-[120px] opacity-30" />
      </div>

      <main className="max-w-3xl mx-auto relative z-10">
        
        {/* NEURAL HEADER - Font adjusted to match Profile Hero headers */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="flex items-center gap-5">
            <Link to="/home" className="p-3 bg-white/5 hover:bg-cyan-500/10 rounded-2xl border border-white/5 text-white/20 hover:text-cyan-400 transition-all group">
              <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
            </Link>
            <div>
              <h1 className="text-3xl font-semibold text-white tracking-tight italic">Neural Inbox</h1>
              <div className="flex items-center gap-2 mt-1">
                <div className={`w-1.5 h-1.5 rounded-full ${unreadCount > 0 ? 'bg-cyan-500 animate-pulse' : 'bg-white/20'}`} />
                <p className="text-[10px] font-mono font-bold text-cyan-400/60 uppercase tracking-[0.3em]">
                  {unreadCount} UNREAD TRANSMISSIONS
                </p>
              </div>
            </div>
          </div>

          <button 
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl border font-black uppercase text-[10px] tracking-widest transition-all shadow-xl ${
              unreadCount > 0 
              ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400 hover:bg-cyan-500/20 shadow-cyan-900/10' 
              : 'bg-white/5 border-white/5 text-white/10 cursor-not-allowed opacity-50'
            }`}
          >
            <CheckCheck size={14} />
            Mark All Read
          </button>
        </div>

        {/* TRANSMISSION FEED */}
        <div className="space-y-4">
          <AnimatePresence mode='popLayout'>
            {sortedNotifications.length > 0 ? (
              sortedNotifications.map((notif, index) => (
                <motion.div
                  key={notif._id || index}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.4, delay: index * 0.05 }}
                  className={`relative group overflow-hidden bg-white/[0.02] border rounded-2xl p-6 backdrop-blur-3xl transition-all hover:bg-white/[0.04] ${
                    notif.read ? 'border-white/5' : 'border-white/10 bg-white/[0.03]'
                  }`}
                >
                  {!notif.read && (
                    <div className="absolute top-0 bottom-0 left-0 w-1 bg-gradient-to-b from-cyan-400 to-blue-600 shadow-[0_0_15px_rgba(6,182,212,0.5)]" />
                  )}

                  <div className="flex items-start gap-6">
                    {/* Icon adjusted to match small badge style */}
                    <div className={`p-3.5 rounded-xl border transition-all duration-500 ${
                      notif.read ? 'bg-white/5 border-white/5 grayscale opacity-30' : 'bg-white/5 border-white/10 shadow-[0_0_20px_rgba(255,255,255,0.05)]'
                    }`}>
                      {getIcon(notif.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-1.5">
                        <div className="flex items-center gap-3">
                          <h3 className={`text-[13px] font-bold uppercase tracking-tight ${notif.read ? 'text-white/30' : 'text-white'}`}>
                            {notif.title}
                          </h3>
                          {!notif.read && (
                            <span className="flex items-center gap-1 px-1.5 py-0.5 bg-cyan-500 text-[8px] font-black text-black rounded tracking-tighter">
                              <Sparkles size={8} /> NEW
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-white/20 uppercase tracking-widest whitespace-nowrap ml-4">
                          <Clock size={10} />
                          {formatTime(notif.createdAt)}
                        </div>
                      </div>
                      <p className={`text-[11px] leading-relaxed font-medium transition-colors ${notif.read ? 'text-white/10' : 'text-white/50 group-hover:text-white/80'}`}>
                        {notif.message}
                      </p>
                    </div>

                    <button className="opacity-0 group-hover:opacity-100 p-2 text-white/10 hover:text-rose-500 transition-all">
                        <Trash2 size={14} />
                    </button>
                  </div>
                </motion.div>
              ))
            ) : (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }}
                className="py-32 flex flex-col items-center justify-center text-center bg-white/[0.01] border border-dashed border-white/5 rounded-3xl"
              >
                <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-6 border border-white/5">
                  <Bell size={24} className="text-white/10" />
                </div>
                <h2 className="text-[11px] font-bold text-white/20 uppercase tracking-[0.4em]">Matrix Silence</h2>
                <p className="text-[9px] text-white/10 uppercase font-bold mt-2">No active transmissions detected</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* FEED ANALYTICS - Fonts adjusted to match HeroMetric style */}
        <div className="mt-16 flex justify-center items-center gap-16 border-t border-white/5 pt-16">
            <div className="text-center group cursor-default">
                <p className="text-4xl font-medium text-white tracking-tighter italic leading-none group-hover:text-cyan-400 transition-colors">
                  {sortedNotifications.length}
                </p>
                <p className="text-[10px] font-bold text-white/20 uppercase tracking-[0.3em] mt-4">Total Logs</p>
            </div>
            <div className="w-px h-10 bg-white/10" />
            <div className="text-center group cursor-default">
                <p className="text-4xl font-medium text-cyan-400 tracking-tighter italic leading-none group-hover:scale-110 transition-transform">
                  {unreadCount}
                </p>
                <p className="text-[10px] font-bold text-white/20 uppercase tracking-[0.3em] mt-4">Neural Links</p>
            </div>
        </div>
      </main>
    </div>
  );
};

const LoadingSpinner = () => (
    <div className="min-h-screen flex items-center justify-center bg-[#020204]">
        <div className="w-10 h-10 border-2 border-white/5 border-t-cyan-500 rounded-full animate-spin" />
    </div>
);

export default NotificationPage;