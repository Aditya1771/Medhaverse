import { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router';
import { useSelector, useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Lock, ChevronLeft, CheckCircle, BarChart3, ArrowRight, 
  Loader2, ListOrdered, History, ShieldCheck, AlertCircle, 
  Zap, Clock, ShieldAlert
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
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [timeLeft, setTimeLeft] = useState('');

  // 1. Fetch Contest, Leaderboard, and Submissions
  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get(`/contest/getContestById/${id}`);
      setContest(res.data);
      
      const isUserRegistered = res.data.participants.some(p => (p._id || p) === user?._id);
      
      if (isUserRegistered) {
        // Fetch Leaderboard and My Submissions separately to avoid one failing the other
        try {
          const subRes = await axiosClient.get(`/contest/my-submissions/${id}`);
          setMySubmissions(subRes.data);
        } catch (e) { console.error("Logs fetch error", e); }

        try {
          const lbRes = await axiosClient.get(`/contest/leaderboard/${id}`);
          setLeaderboard(lbRes.data);
        } catch (e) { 
          console.warn("Leaderboard is likely hidden/live");
          setLeaderboard([]); 
        }
      }
    } catch (err) {
      console.error("Main Fetch Error", err);
      navigate('/contest');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [id, user?._id]);

  // 2. Derive Contest Status
  const status = useMemo(() => {
    if (!contest) return null;
    const now = new Date();
    const start = new Date(contest.startTime);
    const end = new Date(contest.endTime);
    if (now < start) return 'upcoming';
    if (now > end) return 'ended';
    return 'live';
  }, [contest]);

  // 3. IDENTIFY SOLVED PROBLEMS (For Green Tick)
  const solvedProblemIds = useMemo(() => {
    return new Set(
      mySubmissions
        .filter(sub => sub.status === 'accepted')
        .map(sub => {
            // Extract ID whether problemId is populated or just a string
            const pid = sub.problemId?._id || sub.problemId;
            return pid?.toString();
        })
    );
  }, [mySubmissions]);

  // 4. Timer Logic
  useEffect(() => {
    if (!contest) return;
    const timer = setInterval(() => {
      const now = new Date().getTime();
      const target = status === 'upcoming' ? new Date(contest.startTime).getTime() : new Date(contest.endTime).getTime();
      let diff = target - now;
      if (diff <= 0) {
        setTimeLeft('00:00:00');
        if (status === 'upcoming' || status === 'live') fetchData();
        return;
      }
      const h = Math.floor(diff / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
    }, 1000);
    return () => clearInterval(timer);
  }, [contest, status]);

  const handleRegister = async () => {
    setRegistering(true);
    try {
      await axiosClient.post(`/contest/register/${id}`);
      fetchData();
      dispatch(checkAuth());
    } catch (err) {
      alert(err.response?.data || "Registration failed");
    } finally {
      setRegistering(false);
    }
  };

  if (loading) return <div className="h-screen w-full bg-black flex items-center justify-center"><Loader2 className="text-cyan-500 animate-spin" size={40} /></div>;

  const isRegistered = contest?.participants?.some(p => (p._id || p) === user?._id);

  return (
    <div className="nav-font min-h-screen bg-black text-slate-300 pt-32 pb-20 px-6 lg:px-12 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-cyan-500/5 blur-[120px] -z-10" />
      
      <div className="max-w-7xl mx-auto relative z-10">
        <Link to="/contest" className="inline-flex items-center gap-2 text-white/30 hover:text-white transition-colors mb-8 text-[10px] font-bold uppercase tracking-widest group">
          <ChevronLeft size={14} className="group-hover:-translate-x-1 transition-transform" /> Back to Terminal
        </Link>

        {/* Contest Header */}
        <div className="grid lg:grid-cols-12 gap-12 mb-16">
          <div className="lg:col-span-8">
            <div className="flex items-center gap-3 mb-6">
              <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${status === 'live' ? 'bg-red-500/10 border-red-500/20 text-red-500 animate-pulse' : status === 'upcoming' ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' : 'bg-white/5 border-white/10 text-white/20'}`}>
                {status} Protocol
              </span>
              {isRegistered && <span className="flex items-center gap-2 text-[10px] font-black text-emerald-500 uppercase tracking-widest bg-emerald-500/5 px-3 py-1 rounded-full border border-emerald-500/20"><ShieldCheck size={12} /> Authorized</span>}
            </div>
            <h1 className="text-6xl font-black text-white tracking-tighter uppercase italic mb-6 leading-none">{contest.title}</h1>
            <p className="text-xl text-white/40 leading-relaxed font-sans max-w-3xl">{contest.description}</p>
          </div>

          <div className="lg:col-span-4">
            <div className="bg-[#0a0a0c] border border-white/10 rounded-[2.5rem] p-10 text-center relative overflow-hidden shadow-2xl">
               <p className="text-[10px] font-bold text-white/20 uppercase tracking-[0.4em] mb-4">{status === 'upcoming' ? 'Starts In' : status === 'live' ? 'Time Remaining' : 'Ended'}</p>
               <h2 className="text-6xl font-mono font-black text-white tracking-tighter mb-10">{status === 'ended' ? '00:00:00' : timeLeft}</h2>
               {!isRegistered ? (
                 <button onClick={handleRegister} disabled={registering || status === 'ended'} className="w-full py-5 bg-gradient-to-r from-indigo-600 to-cyan-500 text-white text-[12px] font-black tracking-[0.3em] uppercase rounded-2xl shadow-2xl shadow-cyan-500/20 hover:scale-[1.02] transition-all disabled:opacity-50">{registering ? 'Encrypting...' : 'Initialize Access'}</button>
               ) : (
                 <div className="text-emerald-500 font-black text-[11px] uppercase tracking-widest bg-emerald-500/5 py-4 border border-emerald-500/20 rounded-2xl">Access Granted</div>
               )}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 mb-10 border-b border-white/5 pb-4">
          <TabButton active={activeTab === 'problems'} onClick={() => setSearchParams({ tab: 'problems' })} icon={<Zap size={16}/>} label="Challenges" />
          <TabButton active={activeTab === 'leaderboard'} onClick={() => setSearchParams({ tab: 'leaderboard' })} icon={<ListOrdered size={16}/>} label="Standings" />
          <TabButton active={activeTab === 'submissions'} onClick={() => setSearchParams({ tab: 'submissions' })} icon={<History size={16}/>} label="My Logs" />
        </div>

        {/* Tab Content */}
        <div className="min-h-[400px]">
          <AnimatePresence mode="wait">
            {!isRegistered && activeTab !== 'leaderboard' ? (
              <LockedState message="Registration required to view this sector" />
            ) : (
              <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                
                {/* Problems View */}
                {activeTab === 'problems' && (
                   status === 'upcoming' ? <LockedState icon={<Clock size={48}/>} message="Challenge set is currently encrypted" /> :
                   <div className="grid gap-4">
                     {contest.problems?.map((p, idx) => (
                       <ProblemCard 
                        key={p.problemId._id} 
                        p={p} 
                        idx={idx} 
                        contestId={contest._id} 
                        isSolved={solvedProblemIds.has(p.problemId._id.toString())} 
                       />
                     ))}
                   </div>
                )}

                {/* Leaderboard View (Hidden while live) */}
                {activeTab === 'leaderboard' && (
                   status !== 'ended' ? (
                    <LockedState icon={<ShieldAlert size={48} className="text-amber-500/40" />} message="Standings revealed after sequence conclusion" />
                   ) : (
                    <div className="bg-[#0a0a0c] border border-white/10 rounded-[2rem] overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead><tr className="bg-white/5 text-[10px] font-black uppercase tracking-widest text-white/40"><th className="px-8 py-5">Rank</th><th className="px-8 py-5">Competitor</th><th className="px-8 py-5 text-right">Points</th></tr></thead>
                        <tbody className="divide-y divide-white/5">
                          {leaderboard.map((entry, i) => (
                            <tr key={i} className={`hover:bg-white/[0.02] transition-colors ${entry._id === user?._id ? 'bg-cyan-500/5' : ''}`}>
                              <td className="px-8 py-5 font-mono text-cyan-400 font-bold">#{i + 1}</td>
                              <td className="px-8 py-5 font-bold text-white uppercase text-xs">{entry.userDetails?.firstName} {entry.userDetails?.lastName}</td>
                              <td className="px-8 py-5 text-right font-mono text-amber-500 font-black">{entry.totalPoints}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                   )
                )}

                {/* Submissions Log View */}
                {activeTab === 'submissions' && (
                  <div className="space-y-3">
                    {mySubmissions.length === 0 ? (
                        <div className="py-20 text-center text-white/10 uppercase text-[10px] font-bold tracking-[0.3em]">No activity detected in local logs</div>
                    ) : (
                        mySubmissions.map((sub, i) => (
                        <div key={i} className="bg-[#0a0a0c] border border-white/5 rounded-2xl p-5 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                            <div className={`p-2 rounded-lg ${sub.status === 'accepted' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                                {sub.status === 'accepted' ? <CheckCircle size={18}/> : <AlertCircle size={18}/>}
                            </div>
                            <div>
                                <div className="text-xs font-bold text-white uppercase">{sub.problemId?.title || "Problem"}</div>
                                <div className="text-[9px] text-white/20 uppercase font-bold tracking-tighter">{new Date(sub.createdAt).toLocaleString()}</div>
                            </div>
                            </div>
                            <div className="text-right">
                            <div className="text-xs font-mono text-white/60">{sub.runtime}ms</div>
                            <div className={`text-[10px] font-black ${sub.status === 'accepted' ? 'text-amber-500' : 'text-white/20'}`}>
                                {sub.status === 'accepted' ? `+${sub.pointsAwarded || 0} PTS` : '0 PTS'}
                            </div>
                            </div>
                        </div>
                        ))
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

// UI COMPONENT: TAB BUTTON
const TabButton = ({ active, onClick, icon, label }) => (
  <button onClick={onClick} className={`flex items-center gap-3 px-8 py-3 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all ${active ? 'bg-white/10 text-white shadow-xl border border-white/10' : 'text-white/20 hover:text-white/40'}`}>
    {icon} {label}
  </button>
);

// UI COMPONENT: PROBLEM CARD (With Green Tick logic)
const ProblemCard = ({ p, idx, contestId, isSolved }) => (
  <Link 
    to={`/problem/${p.problemId._id}?contestId=${contestId}`} 
    className={`group bg-[#0a0a0c] border rounded-[2rem] p-8 flex items-center justify-between hover:border-cyan-500/40 transition-all ${isSolved ? 'border-emerald-500/30 bg-emerald-500/[0.01]' : 'border-white/10'}`}
  >
    <div className="flex items-center gap-8">
      {/* Index Icon - Becomes Green Tick if Solved */}
      <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center transition-all font-mono text-xl font-black ${isSolved ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.2)]' : 'bg-white/5 border-white/10 text-white/20 group-hover:text-cyan-400'}`}>
        {isSolved ? <CheckCircle size={24} strokeWidth={3} /> : String.fromCharCode(65 + idx)}
      </div>
      
      <div>
        <h4 className={`text-xl font-bold uppercase tracking-tight transition-colors ${isSolved ? 'text-emerald-400' : 'text-white group-hover:text-cyan-400'}`}>
            {p.problemId.title}
        </h4>
        <div className="flex gap-6 mt-2">
          <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest flex items-center gap-2"><BarChart3 size={12} /> {p.problemId.difficulty}</span>
          <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest flex items-center gap-2"><Zap size={12} /> {p.points} Points</span>
        </div>
      </div>
    </div>

    {/* Right Side status */}
    {isSolved ? (
        <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 rounded-full border border-emerald-500/20">
            <CheckCircle size={14} className="text-emerald-500" />
            <span className="text-emerald-500 font-black text-[10px] uppercase tracking-widest">Accepted</span>
        </div>
    ) : (
        <ArrowRight size={20} className="text-white/10 group-hover:text-cyan-400 group-hover:translate-x-2 transition-all" />
    )}
  </Link>
);

// UI COMPONENT: LOCKED STATE
const LockedState = ({ icon = <Lock size={48}/>, message }) => (
  <div className="py-32 text-center bg-white/[0.01] border border-white/5 rounded-[3rem] backdrop-blur-sm">
    <div className="text-white/10 mb-6 flex justify-center">{icon}</div>
    <p className="text-[11px] font-bold text-white/20 uppercase tracking-[0.5em]">{message}</p>
  </div>
);

export default ContestDetailsPage;