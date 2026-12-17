import { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router';
import { useSelector, useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Lock, ChevronLeft, CheckCircle, BarChart3, ArrowRight, 
  Loader2, ListOrdered, History, ShieldCheck, AlertCircle, 
  Zap, Clock, ShieldAlert, Trophy, Award, Crown, Medal,
  Users, CheckCircle2, XCircle, Search, Flame, ExternalLink,
  KeyRound, Sparkles, RefreshCw, Activity, Terminal, Calendar
} from 'lucide-react';
import axiosClient from "../../utils/axiosClient";
import { checkAuth } from '../../store/authSlice';

const ContestDetailsPage = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'problems';
  
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const [contest, setContest] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [mySubmissions, setMySubmissions] = useState([]);
  const [contestStats, setContestStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [standingsSearch, setStandingsSearch] = useState('');
  const [serverDrift, setServerDrift] = useState(0);

  // Time Units State
  const [countdown, setCountdown] = useState({
    days: '00',
    hours: '00',
    minutes: '00',
    seconds: '00',
    totalSeconds: 0,
    progressPercent: 0,
    label: ''
  });

  // 1. Fetch Main Contest Data
  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get(`/contest/getContestById/${id}`);
      
      // Compute server time drift
      const serverTime = res.headers?.['x-server-time'] || res.data?.serverTime;
      if (serverTime) {
        setServerDrift(new Date(serverTime).getTime() - Date.now());
      }

      // Robust data normalization
      const contestData = res.data?.contest || res.data;
      setContest(contestData);

      // Check registration status
      const userIdStr = user?._id?.toString();
      const isUserRegistered = contestData?.isRegistered || (
        Array.isArray(contestData?.participants) &&
        contestData.participants.some(p => (p._id || p)?.toString() === userIdStr)
      );

      // Fetch Submissions & Leaderboard
      if (isUserRegistered || user?.role === 'admin') {
        try {
          const subRes = await axiosClient.get(`/contest/my-submissions/${id}`);
          setMySubmissions(Array.isArray(subRes.data) ? subRes.data : (subRes.data?.submissions || []));
        } catch {
          // No submissions yet
        }
      }

      // Fetch Leaderboard (will succeed if ended or admin)
      try {
        const lbRes = await axiosClient.get(`/contest/leaderboard/${id}`);
        setLeaderboard(Array.isArray(lbRes.data) ? lbRes.data : (lbRes.data?.leaderboard || []));
      } catch {
        // Leaderboard encrypted while live/upcoming
        setLeaderboard([]);
      }

      // Fetch Stats HUD
      try {
        const statsRes = await axiosClient.get(`/contest/stats/${id}`);
        setContestStats(statsRes.data);
      } catch {
        // Stats optional
      }

    } catch (err) {
      console.error("Main Fetch Error", err);
      navigate('/contest');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    fetchData(); 
  }, [id, user?._id]);

  // 2. Derive Contest Status with Server Drift
  const status = useMemo(() => {
    if (!contest) return null;
    const now = Date.now() + serverDrift;
    const start = new Date(contest.startTime).getTime();
    const end = new Date(contest.endTime).getTime();
    if (now < start) return 'upcoming';
    if (now >= end) return 'ended';
    return 'live';
  }, [contest, serverDrift]);

  // 3. Solved Problems Set for Green Ticks
  const solvedProblemIds = useMemo(() => {
    return new Set(
      mySubmissions
        .filter(sub => sub.status === 'accepted')
        .map(sub => {
          const pid = sub.problemId?._id || sub.problemId;
          return pid?.toString();
        })
    );
  }, [mySubmissions]);

  // 4. Real-time Countdown Timer Logic
  useEffect(() => {
    if (!contest) return;

    const calculateTimer = () => {
      const now = Date.now() + serverDrift;
      const start = new Date(contest.startTime).getTime();
      const end = new Date(contest.endTime).getTime();

      let target = end;
      let label = 'Ends In';
      let progress = 100;

      if (now < start) {
        target = start;
        label = 'Starts In';
        progress = 0;
      } else if (now >= start && now < end) {
        target = end;
        label = 'Time Remaining';
        const totalDuration = end - start;
        const elapsed = now - start;
        progress = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
      } else {
        label = 'Arena Concluded';
        setCountdown({
          days: '00',
          hours: '00',
          minutes: '00',
          seconds: '00',
          totalSeconds: 0,
          progressPercent: 100,
          label
        });
        return;
      }

      const diff = Math.max(0, target - now);
      const totalSeconds = Math.floor(diff / 1000);
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diff % (1000 * 60)) / 1000);

      setCountdown({
        days: d.toString().padStart(2, '0'),
        hours: h.toString().padStart(2, '0'),
        minutes: m.toString().padStart(2, '0'),
        seconds: s.toString().padStart(2, '0'),
        totalSeconds,
        progressPercent: progress,
        label
      });
    };

    calculateTimer();
    const interval = setInterval(calculateTimer, 1000);
    return () => clearInterval(interval);
  }, [contest, serverDrift]);

  // 5. Handle Contest Registration
  const handleRegister = async (e) => {
    if (e) e.preventDefault();
    if (contest?.isPrivate && !passwordInput && !showPasswordModal) {
      setShowPasswordModal(true);
      return;
    }

    setRegistering(true);
    try {
      const payload = contest?.isPrivate ? { password: passwordInput } : {};
      await axiosClient.post(`/contest/register/${id}`, payload);
      setShowPasswordModal(false);
      setPasswordInput('');
      await fetchData();
      dispatch(checkAuth());
    } catch (err) {
      alert(err.response?.data?.message || err.response?.data || "Registration failed");
    } finally {
      setRegistering(false);
    }
  };

  // Check Registration Status
  const userIdStr = user?._id?.toString();
  const isRegistered = contest?.isRegistered || (
    Array.isArray(contest?.participants) &&
    contest.participants.some(p => (p._id || p)?.toString() === userIdStr)
  );

  // Leaderboard Top 3 Podium vs Rest
  const { topThree, restStandings } = useMemo(() => {
    const filtered = standingsSearch.trim()
      ? leaderboard.filter(e => {
          const name = `${e.userDetails?.firstName || ''} ${e.userDetails?.lastName || ''}`.toLowerCase();
          const username = (e.userDetails?.username || '').toLowerCase();
          return name.includes(standingsSearch.toLowerCase()) || username.includes(standingsSearch.toLowerCase());
        })
      : leaderboard;

    return {
      topThree: filtered.slice(0, 3),
      restStandings: filtered.slice(3)
    };
  }, [leaderboard, standingsSearch]);

  if (loading) return <LoadingScreen />;

  const isLive = status === 'live';
  const isUpcoming = status === 'upcoming';
  const isEnded = status === 'ended';

  return (
    <div className="nav-font min-h-screen bg-[#030306] text-slate-300 pt-32 pb-24 px-4 sm:px-6 lg:px-12 relative overflow-hidden selection:bg-cyan-500 selection:text-black">
      {/* Background Cosmic Atmosphere */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-cyan-500/5 blur-[150px] rounded-full" />
        <div className="absolute bottom-10 left-10 w-[700px] h-[700px] bg-indigo-600/5 blur-[180px] rounded-full" />
        {isLive && <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[900px] h-[400px] bg-rose-500/[0.04] blur-[160px] rounded-full" />}
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        
        {/* Navigation Breadcrumb */}
        <Link 
          to="/contest" 
          className="inline-flex items-center gap-2 text-white/40 hover:text-white transition-colors mb-8 text-[11px] font-bold uppercase tracking-widest group cursor-pointer"
        >
          <ChevronLeft size={15} className="group-hover:-translate-x-1 transition-transform" /> 
          <span>Return to All Arenas</span>
        </Link>

        {/* --- CONTEST HERO HUD BANNER --- */}
        <div className="grid lg:grid-cols-12 gap-8 items-start mb-12">
          
          {/* Main Info (Left 7 cols) */}
          <div className="lg:col-span-7">
            
            {/* Status Strip */}
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <span className={`px-3.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border ${
                isLive 
                  ? 'bg-rose-500/10 border-rose-500/40 text-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.2)] animate-pulse' 
                  : isUpcoming 
                    ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.15)]' 
                    : 'bg-white/5 border-white/10 text-white/40'
              }`}>
                {isLive ? '⚡ Live Arena Protocol' : isUpcoming ? '📅 Standby Protocol' : '🏁 Concluded Protocol'}
              </span>

              {contest.isPrivate && (
                <span className="flex items-center gap-1.5 text-[10px] font-bold text-amber-400 uppercase tracking-wider bg-amber-500/10 px-3 py-1 rounded-xl border border-amber-500/20">
                  <Lock size={11} /> Private Sector
                </span>
              )}

              {isRegistered && (
                <span className="flex items-center gap-1.5 text-[10px] font-black text-emerald-400 uppercase tracking-wider bg-emerald-500/10 px-3 py-1 rounded-xl border border-emerald-500/20">
                  <ShieldCheck size={13} /> Authorized Competitor
                </span>
              )}
            </div>

            {/* Title */}
            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight uppercase leading-tight mb-4">
              {contest.title}
            </h1>

            {/* Description */}
            <p className="text-sm sm:text-base text-white/50 leading-relaxed font-normal max-w-2xl mb-6">
              {contest.description || "Solve problems in optimal time, earn points, and climb the leaderboard."}
            </p>

            {/* Metadata Chips */}
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-white/40">
              <span className="flex items-center gap-1.5 bg-[#0a0a0f] border border-white/5 px-3 py-1.5 rounded-xl">
                <Calendar size={13} className="text-cyan-400" />
                <span>{new Date(contest.startTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              </span>

              <span className="flex items-center gap-1.5 bg-[#0a0a0f] border border-white/5 px-3 py-1.5 rounded-xl">
                <Users size={13} className="text-indigo-400" />
                <span>{contest.participantCount ?? contest.participants?.length ?? 0} Competitors</span>
              </span>

              <span className="flex items-center gap-1.5 bg-[#0a0a0f] border border-white/5 px-3 py-1.5 rounded-xl">
                <Zap size={13} className="text-amber-400" />
                <span>{contest.problems?.length || 0} Challenges</span>
              </span>
            </div>
          </div>

          {/* Countdown & Action Card (Right 5 cols) */}
          <div className="lg:col-span-5">
            <div className={`bg-[#0a0a10] border rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-2xl ${
              isLive ? 'border-rose-500/30' : 'border-white/10'
            }`}>
              
              {/* Countdown Label */}
              <div className="flex items-center justify-between mb-5">
                <span className="text-[10px] font-bold text-white/30 uppercase tracking-[0.25em] flex items-center gap-2">
                  <Clock size={13} className={isLive ? 'text-rose-400 animate-spin' : 'text-cyan-400'} style={{ animationDuration: '8s' }} />
                  {countdown.label}
                </span>

                {isLive && (
                  <span className="text-[10px] font-mono font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/20">
                    {Math.round(countdown.progressPercent)}% Elapsed
                  </span>
                )}
              </div>

              {/* 4-Box Digital Clock Display */}
              <div className="grid grid-cols-4 gap-2.5 sm:gap-3 mb-6">
                <ClockBox unit="DAYS" value={countdown.days} isLive={isLive} />
                <ClockBox unit="HOURS" value={countdown.hours} isLive={isLive} />
                <ClockBox unit="MINS" value={countdown.minutes} isLive={isLive} />
                <ClockBox unit="SECS" value={countdown.seconds} isLive={isLive} />
              </div>

              {/* Live Elapsed Progress Bar */}
              {isLive && (
                <div className="mb-6">
                  <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full bg-gradient-to-r from-cyan-500 via-amber-400 to-rose-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${countdown.progressPercent}%` }}
                      transition={{ duration: 0.5 }}
                    />
                  </div>
                </div>
              )}

              {/* Registration & Action Buttons */}
              {!isRegistered ? (
                isEnded ? (
                  <div className="w-full py-4 text-center text-white/40 font-bold text-xs uppercase tracking-widest bg-white/[0.02] border border-white/5 rounded-2xl">
                    Registration Closed
                  </div>
                ) : (
                  <button 
                    onClick={handleRegister} 
                    disabled={registering} 
                    className="w-full py-4 bg-gradient-to-r from-cyan-500 via-teal-400 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-black font-black text-xs tracking-[0.2em] uppercase rounded-2xl shadow-xl shadow-cyan-500/20 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    {registering ? (
                      <>
                        <Loader2 className="animate-spin" size={16} />
                        <span>Authorizing...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck size={16} />
                        <span>Initialize Access // Register</span>
                      </>
                    )}
                  </button>
                )
              ) : (
                <div className="flex items-center justify-between p-4 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                      <ShieldCheck size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-black uppercase tracking-wider text-emerald-400">Access Granted</p>
                      <p className="text-[10px] text-emerald-400/70 font-medium">Clearance Verified for this Sector</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/20 px-2.5 py-1 rounded-lg">ACTIVE</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* --- NAVIGATION TABS --- */}
        <div className="flex flex-wrap items-center gap-2 mb-8 border-b border-white/[0.06] pb-4">
          <TabButton 
            active={activeTab === 'problems'} 
            onClick={() => setSearchParams({ tab: 'problems' })} 
            icon={<Zap size={15}/>} 
            label="Challenges" 
            badge={contest.problems?.length}
          />
          <TabButton 
            active={activeTab === 'leaderboard'} 
            onClick={() => setSearchParams({ tab: 'leaderboard' })} 
            icon={<Trophy size={15}/>} 
            label="Standings & Podium" 
            badge={leaderboard.length > 0 ? leaderboard.length : undefined}
          />
          <TabButton 
            active={activeTab === 'submissions'} 
            onClick={() => setSearchParams({ tab: 'submissions' })} 
            icon={<History size={15}/>} 
            label="My Logs" 
            badge={mySubmissions.length}
          />
          {contestStats && (
            <TabButton 
              active={activeTab === 'stats'} 
              onClick={() => setSearchParams({ tab: 'stats' })} 
              icon={<Activity size={15}/>} 
              label="Arena Stats" 
            />
          )}
        </div>

        {/* --- TAB CONTENT AREA --- */}
        <div className="min-h-[450px]">
          <AnimatePresence mode="wait">
            {!isRegistered && activeTab !== 'leaderboard' && user?.role !== 'admin' ? (
              <LockedNotice 
                icon={<Lock size={44} className="text-cyan-400/40" />}
                title="Registration Clearance Required"
                subtitle="Please register for this arena using the authorization panel above to access challenge directives."
                onAction={handleRegister}
                actionLabel="Authorize Registration"
              />
            ) : (
              <motion.div 
                key={activeTab} 
                initial={{ opacity: 0, y: 12 }} 
                animate={{ opacity: 1, y: 0 }} 
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.2 }}
              >
                
                {/* --- 1. CHALLENGES VIEW --- */}
                {activeTab === 'problems' && (
                  isUpcoming && user?.role !== 'admin' ? (
                    <LockedNotice 
                      icon={<Clock size={44} className="text-cyan-400/40" />}
                      title="Challenge Directives Encrypted"
                      subtitle={`The problem set will decrypt automatically once the arena activates at ${new Date(contest.startTime).toLocaleTimeString()}.`}
                    />
                  ) : (
                    <div className="grid gap-4">
                      {contest.problems?.length > 0 ? (
                        contest.problems.map((p, idx) => (
                          <ProblemCard 
                            key={p._id || idx} 
                            p={p} 
                            idx={idx} 
                            contestId={contest._id} 
                            isSolved={solvedProblemIds.has((p.problemId?._id || p.problemId)?.toString())} 
                          />
                        ))
                      ) : (
                        <div className="py-24 text-center bg-[#0a0a0f] border border-white/5 rounded-3xl">
                          <p className="text-xs uppercase font-bold text-white/30 tracking-widest">No challenges assigned to this arena</p>
                        </div>
                      )}
                    </div>
                  )
                )}

                {/* --- 2. LEADERBOARD VIEW --- */}
                {activeTab === 'leaderboard' && (
                  !isEnded && user?.role !== 'admin' && (contest.contestCreator?.toString() !== userIdStr) ? (
                    <LockedNotice 
                      icon={<ShieldAlert size={48} className="text-amber-400/50" />}
                      title="Standings Cryptographically Sealed"
                      subtitle="To maintain competitive integrity and prevent copy-paste exploits, official standings remain encrypted until the arena concludes."
                      extra={
                        <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-300 text-xs font-mono">
                          <Clock size={14} /> Standings Reveal: {new Date(contest.endTime).toLocaleTimeString()}
                        </div>
                      }
                    />
                  ) : leaderboard.length === 0 ? (
                    <div className="py-24 text-center bg-[#0a0a0f] border border-white/5 rounded-3xl">
                      <Trophy size={40} className="text-white/10 mx-auto mb-3" />
                      <p className="text-xs uppercase font-bold text-white/30 tracking-widest">No verified accepted submissions yet</p>
                      <p className="text-[11px] text-white/20 mt-1">Be the first to solve a challenge and claim the top of the podium.</p>
                    </div>
                  ) : (
                    <div className="space-y-10">
                      
                      {/* Top 3 Winner Podium */}
                      <div className="pt-8 pb-4">
                        <div className="text-center mb-8">
                          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-cyan-400 mb-1 flex items-center justify-center gap-2">
                            <Sparkles size={13} /> Arena Champions Podium
                          </p>
                          <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight">
                            Hall of <span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent">Triumph</span>
                          </h2>
                        </div>

                        {/* Podium Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto items-end">
                          
                          {/* 2nd Place (Silver) */}
                          <div className="order-2 md:order-1">
                            {topThree[1] ? (
                              <PodiumCard entry={topThree[1]} rank={2} type="silver" currentUserId={user?._id} />
                            ) : (
                              <EmptyPodium rank={2} label="Silver Standby" />
                            )}
                          </div>

                          {/* 1st Place (Gold) - Elevated */}
                          <div className="order-1 md:order-2">
                            {topThree[0] ? (
                              <PodiumCard entry={topThree[0]} rank={1} type="gold" currentUserId={user?._id} isCenter />
                            ) : (
                              <EmptyPodium rank={1} label="Gold Standby" isCenter />
                            )}
                          </div>

                          {/* 3rd Place (Bronze) */}
                          <div className="order-3">
                            {topThree[2] ? (
                              <PodiumCard entry={topThree[2]} rank={3} type="bronze" currentUserId={user?._id} />
                            ) : (
                              <EmptyPodium rank={3} label="Bronze Standby" />
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Rank 4+ Standings Table */}
                      <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
                        
                        {/* Table Header & Search */}
                        <div className="p-6 border-b border-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                          <div>
                            <h3 className="text-base font-bold text-white uppercase tracking-wider flex items-center gap-2">
                              <ListOrdered size={16} className="text-cyan-400" />
                              Competitor Rankings
                            </h3>
                            <p className="text-[11px] text-white/40">Sorted by highest points and earliest finish timestamp.</p>
                          </div>

                          <div className="relative w-full sm:w-64">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                            <input 
                              type="text" 
                              placeholder="Search competitors..." 
                              value={standingsSearch}
                              onChange={(e) => setStandingsSearch(e.target.value)}
                              className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-2 pl-9 pr-3 text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-cyan-500/40"
                            />
                          </div>
                        </div>

                        {/* Table */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-white/[0.02] text-[10px] font-black uppercase tracking-widest text-white/40 border-b border-white/5">
                                <th className="px-6 py-4">Rank</th>
                                <th className="px-6 py-4">Competitor</th>
                                <th className="px-6 py-4 text-center">Problems Solved</th>
                                <th className="px-6 py-4 text-right">Points</th>
                                <th className="px-6 py-4 text-right">Last Solve</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {leaderboard.map((entry, i) => {
                                const isCurrentUser = entry._id?.toString() === userIdStr;
                                const rank = entry.rank || i + 1;

                                return (
                                  <tr 
                                    key={entry._id || i} 
                                    className={`transition-colors ${
                                      isCurrentUser 
                                        ? 'bg-cyan-500/[0.08] border-l-2 border-cyan-400 hover:bg-cyan-500/[0.12]' 
                                        : 'hover:bg-white/[0.02]'
                                    }`}
                                  >
                                    {/* Rank */}
                                    <td className="px-6 py-4">
                                      <div className="flex items-center gap-2">
                                        {rank === 1 ? (
                                          <span className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center font-bold text-xs">👑 1</span>
                                        ) : rank === 2 ? (
                                          <span className="w-7 h-7 rounded-lg bg-slate-300/20 text-slate-200 border border-slate-300/40 flex items-center justify-center font-bold text-xs">🥈 2</span>
                                        ) : rank === 3 ? (
                                          <span className="w-7 h-7 rounded-lg bg-amber-700/20 text-amber-500 border border-amber-700/40 flex items-center justify-center font-bold text-xs">🥉 3</span>
                                        ) : (
                                          <span className="font-mono text-xs font-bold text-white/60 pl-2">#{rank}</span>
                                        )}
                                      </div>
                                    </td>

                                    {/* Competitor */}
                                    <td className="px-6 py-4">
                                      <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xs uppercase overflow-hidden shrink-0 border border-white/10">
                                          {entry.userDetails?.profilePicture ? (
                                            <img src={entry.userDetails.profilePicture} alt="" className="w-full h-full object-cover" />
                                          ) : (
                                            entry.userDetails?.firstName?.[0] || 'U'
                                          )}
                                        </div>
                                        <div>
                                          <div className="text-xs font-bold text-white uppercase flex items-center gap-2">
                                            <span>{entry.userDetails?.firstName} {entry.userDetails?.lastName}</span>
                                            {isCurrentUser && (
                                              <span className="text-[9px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 px-1.5 py-0.2 rounded font-mono font-bold">YOU</span>
                                            )}
                                          </div>
                                          {entry.userDetails?.username && (
                                            <div className="text-[10px] text-white/30 font-mono">@{entry.userDetails.username}</div>
                                          )}
                                        </div>
                                      </div>
                                    </td>

                                    {/* Problems Solved */}
                                    <td className="px-6 py-4 text-center">
                                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-xs font-bold">
                                        <CheckCircle2 size={12} />
                                        <span>{entry.problemsSolved || 1} Solved</span>
                                      </span>
                                    </td>

                                    {/* Total Points */}
                                    <td className="px-6 py-4 text-right">
                                      <span className="font-mono text-sm font-black text-amber-400">
                                        {entry.totalPoints} PTS
                                      </span>
                                    </td>

                                    {/* Last Submission */}
                                    <td className="px-6 py-4 text-right font-mono text-[11px] text-white/40">
                                      {entry.lastSubmission ? new Date(entry.lastSubmission).toLocaleTimeString() : '—'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )
                )}

                {/* --- 3. SUBMISSIONS LOG VIEW --- */}
                {activeTab === 'submissions' && (
                  <div className="space-y-4">
                    {mySubmissions.length === 0 ? (
                      <div className="py-24 text-center bg-[#0a0a0f] border border-white/5 rounded-3xl">
                        <History size={40} className="text-white/10 mx-auto mb-3" />
                        <p className="text-xs uppercase font-bold text-white/30 tracking-widest">No transmissions recorded</p>
                        <p className="text-[11px] text-white/20 mt-1">Select a challenge from the directives tab to submit your solution.</p>
                      </div>
                    ) : (
                      mySubmissions.map((sub, i) => {
                        const isAccepted = sub.status === 'accepted';
                        return (
                          <div 
                            key={sub._id || i} 
                            className={`bg-[#0a0a0f] border rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all ${
                              isAccepted ? 'border-emerald-500/20 bg-emerald-500/[0.01]' : 'border-white/5'
                            }`}
                          >
                            <div className="flex items-center gap-4">
                              <div className={`p-2.5 rounded-xl ${
                                isAccepted 
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                                  : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              }`}>
                                {isAccepted ? <CheckCircle size={20}/> : <XCircle size={20}/>}
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-white uppercase">
                                  {sub.problemId?.title || "Algorithmic Challenge"}
                                </h4>
                                <div className="flex items-center gap-3 text-[10px] text-white/40 font-mono mt-0.5">
                                  <span>{new Date(sub.createdAt).toLocaleString()}</span>
                                  <span>•</span>
                                  <span className="uppercase text-cyan-400/80">{sub.language || 'Code'}</span>
                                  {sub.testCasesTotal > 0 && (
                                    <>
                                      <span>•</span>
                                      <span>{sub.testCasesPassed}/{sub.testCasesTotal} Cases Passed</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-6 self-end sm:self-center">
                              <div className="text-right">
                                <div className="text-xs font-mono text-white/70">{sub.runtime || 0} ms</div>
                                <div className="text-[10px] font-mono text-white/30">{sub.memory || 0} KB</div>
                              </div>
                              <div className={`text-sm font-mono font-black px-3 py-1 rounded-xl border ${
                                isAccepted 
                                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' 
                                  : 'bg-white/5 border-white/10 text-white/30'
                              }`}>
                                {isAccepted ? `+${sub.pointsAwarded || 100} PTS` : '0 PTS'}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* --- 4. ARENA STATS VIEW --- */}
                {activeTab === 'stats' && contestStats && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatBox label="Total Competitors" val={contestStats.totalParticipants} icon={<Users size={18} className="text-cyan-400"/>} />
                    <StatBox label="Total Submissions" val={contestStats.totalSubmissions} icon={<Terminal size={18} className="text-indigo-400"/>} />
                    <StatBox label="Accepted Solutions" val={contestStats.acceptedSubmissions} icon={<CheckCircle2 size={18} className="text-emerald-400"/>} />
                    <StatBox 
                      label="Arena Accuracy" 
                      val={contestStats.totalSubmissions > 0 
                        ? `${Math.round((contestStats.acceptedSubmissions / contestStats.totalSubmissions) * 100)}%` 
                        : '0%'} 
                      icon={<Activity size={18} className="text-amber-400"/>} 
                    />
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* --- PRIVATE CONTEST PASSWORD MODAL --- */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md bg-[#0a0a10] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl relative"
          >
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-4">
              <KeyRound size={22} />
            </div>

            <h3 className="text-xl font-bold text-white uppercase tracking-tight mb-1">Sector Clearance Required</h3>
            <p className="text-xs text-white/50 mb-6">This arena is marked as a private sector. Enter the authorized access key to initialize registration.</p>

            <form onSubmit={handleRegister}>
              <input 
                type="password" 
                placeholder="Enter Access Key..."
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                autoFocus
                className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-cyan-500/50 mb-4 font-mono"
              />

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={registering || !passwordInput}
                  className="flex-1 py-3 bg-cyan-500 hover:bg-cyan-400 text-black font-black rounded-xl text-xs uppercase tracking-wider transition-all disabled:opacity-50"
                >
                  {registering ? 'Verifying...' : 'Authenticate'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

/* --- SUB-COMPONENTS --- */

// Clock HUD Unit Box
const ClockBox = ({ unit, value, isLive }) => (
  <div className={`p-3 sm:p-4 rounded-2xl border text-center transition-all ${
    isLive 
      ? 'bg-rose-500/[0.04] border-rose-500/20 shadow-[0_0_15px_rgba(244,63,94,0.08)]' 
      : 'bg-white/[0.02] border-white/10'
  }`}>
    <div className={`text-2xl sm:text-4xl font-mono font-black tracking-tight ${
      isLive ? 'text-white' : 'text-cyan-300'
    }`}>
      {value}
    </div>
    <div className="text-[9px] font-bold text-white/30 uppercase tracking-[0.2em] mt-1">
      {unit}
    </div>
  </div>
);

// Tab Button
const TabButton = ({ active, onClick, icon, label, badge }) => (
  <button 
    onClick={onClick} 
    className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
      active 
        ? 'bg-white/10 text-white border border-white/15 shadow-xl font-black' 
        : 'text-white/40 hover:text-white hover:bg-white/[0.04]'
    }`}
  >
    {icon} 
    <span>{label}</span>
    {badge !== undefined && (
      <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${
        active ? 'bg-cyan-500 text-black font-black' : 'bg-white/5 text-white/30'
      }`}>
        {badge}
      </span>
    )}
  </button>
);

// Problem Directive Card
const ProblemCard = ({ p, idx, contestId, isSolved }) => {
  const problem = p.problemId || {};
  const letter = String.fromCharCode(65 + idx);

  const difficultyColor = 
    problem.difficulty?.toLowerCase() === 'easy' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' :
    problem.difficulty?.toLowerCase() === 'medium' ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' :
    'text-rose-400 bg-rose-500/10 border-rose-500/20';

  return (
    <Link 
      to={`/problem/${problem._id}?contestId=${contestId}`} 
      className={`group bg-[#0a0a0f] border rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 transition-all duration-300 hover:border-cyan-500/40 cursor-pointer shadow-lg ${
        isSolved ? 'border-emerald-500/30 bg-emerald-500/[0.015]' : 'border-white/10'
      }`}
    >
      <div className="flex items-center gap-5 sm:gap-6">
        
        {/* Letter Badge or Green Tick */}
        <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center transition-all font-mono text-lg font-black shrink-0 ${
          isSolved 
            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.25)]' 
            : 'bg-white/[0.02] border-white/10 text-white/40 group-hover:text-cyan-400 group-hover:border-cyan-500/30'
        }`}>
          {isSolved ? <CheckCircle size={22} strokeWidth={2.5} /> : letter}
        </div>
        
        <div>
          <h4 className={`text-lg sm:text-xl font-bold uppercase tracking-tight transition-colors ${
            isSolved ? 'text-emerald-400' : 'text-white group-hover:text-cyan-400'
          }`}>
            {problem.title || `Challenge ${letter}`}
          </h4>

          <div className="flex flex-wrap items-center gap-3 mt-2">
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-lg border ${difficultyColor}`}>
              {problem.difficulty || 'Normal'}
            </span>

            <span className="text-[11px] font-mono font-bold text-amber-400 flex items-center gap-1.5 bg-amber-500/5 px-2.5 py-0.5 rounded-lg border border-amber-500/15">
              <Zap size={11} /> {p.points || 100} PTS
            </span>

            {Array.isArray(problem.tags) && problem.tags.slice(0, 2).map((t, ti) => (
              <span key={ti} className="text-[10px] text-white/30 font-medium uppercase tracking-wider">
                #{t}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 self-end sm:self-center">
        {isSolved ? (
          <div className="flex items-center gap-2 px-3.5 py-1.5 bg-emerald-500/10 rounded-xl border border-emerald-500/30 text-emerald-400 text-xs font-black uppercase tracking-wider">
            <CheckCircle size={14} />
            <span>Accepted</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/30 group-hover:text-cyan-400 transition-colors">
            <span>Solve Challenge</span>
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </div>
        )}
      </div>
    </Link>
  );
};

// 3D Glass Winner Podium Card
const PodiumCard = ({ entry, rank, type, currentUserId, isCenter = false }) => {
  const isUser = entry._id?.toString() === currentUserId?.toString();

  const styling = {
    gold: {
      bg: 'bg-gradient-to-b from-amber-500/15 via-[#0c0a06] to-[#080705]',
      border: 'border-amber-400/50 shadow-[0_0_35px_rgba(251,191,36,0.18)]',
      crownColor: 'text-amber-400',
      badge: 'bg-amber-400 text-black',
      avatarRing: 'border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.4)]',
      label: 'Champion // 1st Place',
      height: 'h-[340px]'
    },
    silver: {
      bg: 'bg-gradient-to-b from-slate-300/15 via-[#0a0a0e] to-[#07070a]',
      border: 'border-slate-300/40 shadow-[0_0_30px_rgba(226,232,240,0.12)]',
      crownColor: 'text-slate-200',
      badge: 'bg-slate-200 text-black',
      avatarRing: 'border-slate-300 shadow-[0_0_15px_rgba(226,232,240,0.3)]',
      label: 'Runner-up // 2nd Place',
      height: 'h-[300px]'
    },
    bronze: {
      bg: 'bg-gradient-to-b from-amber-700/15 via-[#0b0805] to-[#080604]',
      border: 'border-amber-700/40 shadow-[0_0_25px_rgba(180,83,9,0.12)]',
      crownColor: 'text-amber-600',
      badge: 'bg-amber-600 text-black',
      avatarRing: 'border-amber-600 shadow-[0_0_15px_rgba(180,83,9,0.3)]',
      label: '3rd Place',
      height: 'h-[280px]'
    }
  }[type];

  return (
    <div className={`relative rounded-3xl border p-6 flex flex-col items-center justify-between text-center backdrop-blur-xl ${styling.bg} ${styling.border} ${styling.height}`}>
      
      {/* Crown / Medal Top */}
      <div className="absolute -top-5">
        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-lg shadow-lg ${styling.badge}`}>
          {rank === 1 ? '👑' : rank === 2 ? '🥈' : '🥉'}
        </div>
      </div>

      <div className="w-full flex flex-col items-center pt-5">
        {/* Avatar with Glow Ring */}
        <div className={`w-20 h-20 rounded-full border-2 p-1 mb-3 relative ${styling.avatarRing}`}>
          <div className="w-full h-full rounded-full bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center text-white font-black text-xl uppercase overflow-hidden">
            {entry.userDetails?.profilePicture ? (
              <img src={entry.userDetails.profilePicture} alt="" className="w-full h-full object-cover" />
            ) : (
              entry.userDetails?.firstName?.[0] || 'U'
            )}
          </div>
        </div>

        {/* Competitor Name */}
        <h4 className="text-base font-bold text-white uppercase tracking-tight line-clamp-1">
          {entry.userDetails?.firstName} {entry.userDetails?.lastName}
        </h4>
        <p className="text-[10px] text-white/40 font-mono tracking-wider">
          @{entry.userDetails?.username || 'competitor'}
        </p>

        {isUser && (
          <span className="mt-1.5 px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-mono text-[9px] font-bold">
            YOU
          </span>
        )}
      </div>

      {/* Score Box */}
      <div className="w-full pt-3 border-t border-white/5">
        <div className="text-xl font-mono font-black text-amber-400">
          {entry.totalPoints} PTS
        </div>
        <div className="text-[10px] font-bold text-white/40 uppercase tracking-widest mt-0.5">
          {entry.problemsSolved || 1} Problems Solved
        </div>
      </div>
    </div>
  );
};

// Empty Podium Pillar
const EmptyPodium = ({ rank, label, isCenter = false }) => (
  <div className={`rounded-3xl border border-dashed border-white/10 p-6 flex flex-col items-center justify-center text-center bg-white/[0.01] ${isCenter ? 'h-[340px]' : 'h-[280px]'}`}>
    <div className="w-10 h-10 rounded-2xl bg-white/5 text-white/20 flex items-center justify-center font-bold text-xs mb-3">
      #{rank}
    </div>
    <p className="text-xs font-bold text-white/30 uppercase tracking-wider">{label}</p>
    <p className="text-[10px] text-white/20 mt-1">Awaiting contenders</p>
  </div>
);

// Stat Box
const StatBox = ({ label, val, icon }) => (
  <div className="bg-[#0a0a0f] border border-white/10 p-6 rounded-2xl flex items-center justify-between">
    <div>
      <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1">{label}</p>
      <p className="text-2xl font-mono font-black text-white">{val}</p>
    </div>
    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
      {icon}
    </div>
  </div>
);

// High-Tech Locked State Card
const LockedNotice = ({ icon, title, subtitle, onAction, actionLabel, extra }) => (
  <div className="py-24 px-6 text-center bg-[#0a0a0f] border border-white/5 rounded-3xl backdrop-blur-sm max-w-2xl mx-auto">
    <div className="mb-4 flex justify-center">{icon}</div>
    <h3 className="text-lg font-bold text-white uppercase tracking-wider mb-2">{title}</h3>
    <p className="text-xs text-white/40 max-w-md mx-auto leading-relaxed">{subtitle}</p>
    {extra}
    {onAction && (
      <button 
        onClick={onAction}
        className="mt-6 px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer"
      >
        {actionLabel || 'Authorize Access'}
      </button>
    )}
  </div>
);

const LoadingScreen = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-[#030306] gap-4">
    <motion.div 
      animate={{ rotate: 360 }} 
      transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }} 
      className="w-12 h-12 border-2 border-white/5 border-t-cyan-500 rounded-full" 
    />
    <p className="text-cyan-400/70 font-black text-[11px] uppercase tracking-[0.3em]">
      Loading Arena Directives...
    </p>
  </div>
);

export default ContestDetailsPage;
