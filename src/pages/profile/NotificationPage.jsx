import React, { useMemo, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bell, Trophy, Flame, Zap, CheckCheck, 
  Clock, ArrowLeft, Trash2, ShieldAlert, Sparkles, Filter 
} from 'lucide-react';
import { Link } from 'react-router';
import toast from 'react-hot-toast';
import { clearNotifications, deleteNotificationThunk } from '../../store/authSlice';

const NotificationPage = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState('all');

  const sortedNotifications = useMemo(() => {
    return [...(user?.notifications || [])].sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );
  }, [user?.notifications]);

  const unreadCount = sortedNotifications.filter(n => !n.read).length;
  const badgeCount = sortedNotifications.filter(n => n.type === 'badge').length;
  const streakCount = sortedNotifications.filter(n => n.type === 'streak').length;
  const systemCount = sortedNotifications.filter(n => n.type === 'system').length;

  const filteredNotifications = useMemo(() => {
    switch (activeTab) {
      case 'unread':
        return sortedNotifications.filter(n => !n.read);
      case 'badge':
        return sortedNotifications.filter(n => n.type === 'badge');
      case 'streak':
        return sortedNotifications.filter(n => n.type === 'streak');
      case 'system':
        return sortedNotifications.filter(n => n.type === 'system');
      default:
        return sortedNotifications;
    }
  }, [sortedNotifications, activeTab]);

  const handleMarkAllRead = async () => {
    try {
      await dispatch(clearNotifications()).unwrap();
      toast.success("All transmissions marked as read", { icon: "⚡" });
    } catch {
      toast.error("Failed to mark all as read");
    }
  };

  const handleDeleteNotification = (notif, index) => {
    const id = notif._id || notif.id || index;
    dispatch(deleteNotificationThunk(id));
    toast.success("Transmission dismissed", { icon: "🗑️" });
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

  const tabs = [
    { id: 'all', label: 'All Logs', count: sortedNotifications.length },
    { id: 'unread', label: 'Unread', count: unreadCount },
    { id: 'badge', label: 'Badges', count: badgeCount },
    { id: 'streak', label: 'Streaks', count: streakCount },
    { id: 'system', label: 'System', count: systemCount },
  ];

  return (
    <div className="min-h-screen bg-[#020204] dark:bg-[#020204] text-slate-800 dark:text-slate-300 pt-32 pb-20 px-6 nav-font selection:bg-cyan-500/30 transition-colors duration-300">
      {/* Background ambient glows */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-96 bg-cyan-500/5 blur-[120px] opacity-50 dark:opacity-50" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-500/5 blur-[120px] opacity-30 dark:opacity-30" />
      </div>

      <main className="max-w-3xl mx-auto relative z-10">
        
        {/* NEURAL HEADER */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="flex items-center gap-5">
            <Link 
              to="/home" 
              className="p-3 bg-white/5 dark:bg-white/5 border border-slate-200/50 dark:border-white/5 rounded-2xl text-slate-600 dark:text-white/40 hover:text-cyan-500 dark:hover:text-cyan-400 hover:border-cyan-500/30 transition-all group"
            >
              <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
            </Link>
            <div>
              <h1 className="text-3xl font-semibold text-slate-900 dark:text-white tracking-tight italic">
                Neural Inbox
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <div className={`w-2 h-2 rounded-full ${unreadCount > 0 ? 'bg-cyan-500 animate-pulse' : 'bg-slate-300 dark:bg-white/20'}`} />
                <p className="text-[10px] font-mono font-bold text-cyan-600 dark:text-cyan-400/80 uppercase tracking-[0.3em]">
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
              ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/20 shadow-cyan-900/10 cursor-pointer active:scale-95' 
              : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/5 text-slate-400 dark:text-white/20 cursor-not-allowed opacity-50'
            }`}
          >
            <CheckCheck size={14} />
            Mark All Read
          </button>
        </div>

        {/* CATEGORY FILTER TABS */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-8 scrollbar-none">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-cyan-500 text-black font-black shadow-lg shadow-cyan-500/20'
                    : 'bg-white/5 dark:bg-white/5 border border-slate-200 dark:border-white/5 text-slate-600 dark:text-slate-400 hover:border-cyan-500/30 hover:text-cyan-500 dark:hover:text-cyan-400'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.5 text-[9px] rounded-full font-mono font-bold ${
                  isActive 
                    ? 'bg-black/20 text-black' 
                    : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-400'
                }`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* TRANSMISSION FEED */}
        <div className="space-y-4">
          <AnimatePresence mode='popLayout'>
            {filteredNotifications.length > 0 ? (
              filteredNotifications.map((notif, index) => (
                <motion.div
                  key={notif._id || index}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3, delay: index * 0.04 }}
                  className={`relative group overflow-hidden border rounded-2xl p-6 backdrop-blur-3xl transition-all ${
                    notif.read 
                      ? 'bg-white/60 dark:bg-white/[0.02] border-slate-200 dark:border-white/5 hover:bg-white/80 dark:hover:bg-white/[0.04]' 
                      : 'bg-white dark:bg-white/[0.035] border-cyan-500/30 dark:border-white/15 shadow-md shadow-cyan-500/5 hover:border-cyan-500/50'
                  }`}
                >
                  {!notif.read && (
                    <div className="absolute top-0 bottom-0 left-0 w-1 bg-gradient-to-b from-cyan-400 to-blue-600 shadow-[0_0_15px_rgba(6,182,212,0.5)]" />
                  )}

                  <div className="flex items-start gap-5">
                    {/* Icon container */}
                    <div className={`p-3.5 rounded-xl border transition-all duration-300 shrink-0 ${
                      notif.read 
                        ? 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/5 grayscale opacity-50' 
                        : 'bg-cyan-500/10 dark:bg-white/5 border-cyan-500/20 dark:border-white/10 shadow-[0_0_20px_rgba(6,182,212,0.15)]'
                    }`}>
                      {getIcon(notif.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-1.5 gap-2">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h3 className={`text-[13px] font-bold uppercase tracking-tight ${
                            notif.read 
                              ? 'text-slate-600 dark:text-white/40' 
                              : 'text-slate-900 dark:text-white font-extrabold'
                          }`}>
                            {notif.title}
                          </h3>
                          {!notif.read && (
                            <span className="flex items-center gap-1 px-1.5 py-0.5 bg-cyan-500 text-[8px] font-black text-black rounded tracking-tighter">
                              <Sparkles size={8} /> NEW
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-slate-400 dark:text-white/30 uppercase tracking-widest whitespace-nowrap">
                          <Clock size={10} />
                          {formatTime(notif.createdAt)}
                        </div>
                      </div>
                      <p className={`text-[12px] leading-relaxed font-medium transition-colors ${
                        notif.read 
                          ? 'text-slate-500 dark:text-white/30' 
                          : 'text-slate-700 dark:text-white/70 group-hover:text-slate-900 dark:group-hover:text-white'
                      }`}>
                        {notif.message}
                      </p>
                    </div>

                    <button 
                      onClick={() => handleDeleteNotification(notif, index)}
                      title="Dismiss Transmission"
                      className="opacity-0 group-hover:opacity-100 p-2 text-slate-400 hover:text-rose-500 dark:text-white/20 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </motion.div>
              ))
            ) : (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }}
                className="py-28 flex flex-col items-center justify-center text-center bg-white/30 dark:bg-white/[0.01] border border-dashed border-slate-300 dark:border-white/5 rounded-3xl"
              >
                <div className="w-16 h-16 bg-slate-100 dark:bg-white/5 rounded-full flex items-center justify-center mb-5 border border-slate-200 dark:border-white/5">
                  <Bell size={24} className="text-slate-400 dark:text-white/20" />
                </div>
                <h2 className="text-[12px] font-bold text-slate-700 dark:text-white/40 uppercase tracking-[0.3em]">
                  {activeTab === 'all' ? 'Matrix Silence' : `No ${activeTab.toUpperCase()} Transmissions`}
                </h2>
                <p className="text-[10px] text-slate-400 dark:text-white/20 uppercase font-bold mt-2">
                  No transmissions detected for this category
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* FEED METRICS */}
        <div className="mt-16 flex justify-center items-center gap-16 border-t border-slate-200 dark:border-white/5 pt-12">
            <div className="text-center group cursor-default">
                <p className="text-4xl font-semibold text-slate-900 dark:text-white tracking-tighter italic leading-none group-hover:text-cyan-500 dark:group-hover:text-cyan-400 transition-colors">
                  {sortedNotifications.length}
                </p>
                <p className="text-[10px] font-bold text-slate-400 dark:text-white/30 uppercase tracking-[0.3em] mt-3">Total Logs</p>
            </div>
            <div className="w-px h-10 bg-slate-200 dark:bg-white/10" />
            <div className="text-center group cursor-default">
                <p className="text-4xl font-semibold text-cyan-600 dark:text-cyan-400 tracking-tighter italic leading-none group-hover:scale-110 transition-transform">
                  {unreadCount}
                </p>
                <p className="text-[10px] font-bold text-slate-400 dark:text-white/30 uppercase tracking-[0.3em] mt-3">Neural Links</p>
            </div>
        </div>
      </main>
    </div>
  );
};

export default NotificationPage;
