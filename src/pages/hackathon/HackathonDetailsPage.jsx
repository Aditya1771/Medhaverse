import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router';
import { useSelector, useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import toast, { Toaster } from 'react-hot-toast';
import { 
  Rocket, Users, ShieldCheck, Send, Info, 
  Plus, UserPlus, AlertTriangle, LogOut, 
  Trophy, Cpu, Globe, GitBranch, Terminal,
  ExternalLink, CheckCircle2, Star, Clock,
  ChevronLeft, Award, Crown, Medal, Flame,
  Copy, Check, Sparkles, RefreshCw, Layers
} from 'lucide-react';
import axiosClient from "../../utils/axiosClient";

const HackathonDetailsPage = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';
  const setActiveTab = (tab) => setSearchParams({ tab });

  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);
  const isAdmin = user?.role === 'admin' || user?.role === 'organizer';

  // Main Data States
  const [hack, setHack] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRegistered, setIsRegistered] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [myTeam, setMyTeam] = useState(null);
  const [mySubmission, setMySubmission] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [serverDrift, setServerDrift] = useState(0);

  // UI Interactive States
  const [teamAction, setTeamAction] = useState('select'); // 'select' | 'create' | 'join'
  const [teamNameInput, setTeamNameInput] = useState('');
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [judgingSubmission, setJudgingSubmission] = useState(null);
  const [isEditingSubmission, setIsEditingSubmission] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Forms
  const submissionForm = useForm();
  const scoreForm = useForm();

  // 1. Fetch Main Hackathon Data
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const hackRes = await axiosClient.get(`/hackathon/get/${id}`);
      
      const serverTime = hackRes.headers?.['x-server-time'] || hackRes.data?.serverTime;
      if (serverTime) {
        setServerDrift(new Date(serverTime).getTime() - Date.now());
      }

      const hackData = hackRes.data?.hackathon || hackRes.data;
      setHack(hackData);

      const userIdStr = user?._id?.toString();
      const registered = hackData.isRegistered ?? (
        Array.isArray(hackData.participants)
          ? hackData.participants.some(p => (p._id || p)?.toString() === userIdStr)
          : false
      );
      setIsRegistered(registered);

      // Fetch squad data if registered
      if (registered) {
        try {
          const teamRes = await axiosClient.get(`/hackathon/team/my-team/${id}`);
          const teamData = teamRes.data?.team || teamRes.data;
          if (teamData) {
            setMyTeam(teamData);
            try {
              const subRes = await axiosClient.get(`/hackathon/my-submission/${id}`);
              const subData = subRes.data?.submission || subRes.data;
              if (subData) {
                setMySubmission(subData);
                setIsEditingSubmission(false);
                submissionForm.reset({
                  projectName: subData.projectName || '',
                  projectDescription: subData.projectDescription || '',
                  githubLink: subData.githubLink || '',
                  demoLink: subData.demoLink || '',
                  videoLink: subData.videoLink || '',
                  techStack: Array.isArray(subData.techStack) 
                    ? subData.techStack.join(', ') 
                    : (subData.techStack || '')
                });
              } else {
                setIsEditingSubmission(true);
              }
            } catch {
              setIsEditingSubmission(true);
            }
          }
        } catch {
          setMyTeam(null);
        }
      }

      // Fetch Leaderboard Standings
      try {
        const lbRes = await axiosClient.get(`/hackathon/leaderboard/${id}`);
        const lbData = Array.isArray(lbRes.data) ? lbRes.data : (lbRes.data?.leaderboard || []);
        setLeaderboard(lbData);
      } catch {
        setLeaderboard([]);
      }

    } catch (err) {
      console.error("HACKATHON_FETCH_ERROR:", err);
      toast.error("Failed to synchronize hackathon mission data");
    } finally {
      setLoading(false);
    }
  }, [id, user?._id, submissionForm]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // 2. Derive Hackathon Status with Server Drift
  const status = useMemo(() => {
    if (!hack) return 'upcoming';
    const now = Date.now() + serverDrift;
    const start = new Date(hack.startTime).getTime();
    const end = new Date(hack.endTime).getTime();
    if (now < start) return 'upcoming';
    if (now >= end) return 'ended';
    return 'live';
  }, [hack, serverDrift]);

  // 3. Countdown & Progress Computation
  const countdown = useMemo(() => {
    if (!hack) return { days: '00', hours: '00', minutes: '00', seconds: '00', progressPercent: 0, label: '' };
    const now = Date.now() + serverDrift;
    const start = new Date(hack.startTime).getTime();
    const end = new Date(hack.endTime).getTime();

    if (now < start) {
      const diff = Math.max(0, start - now);
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diff % (1000 * 60)) / 1000);
      return {
        days: d.toString().padStart(2, '0'),
        hours: h.toString().padStart(2, '0'),
        minutes: m.toString().padStart(2, '0'),
        seconds: s.toString().padStart(2, '0'),
        progressPercent: 0,
        label: 'Mission Starts In'
      };
    }

    if (now < end) {
      const totalDuration = end - start;
      const elapsed = now - start;
      const progressPercent = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));

      const diff = Math.max(0, end - now);
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diff % (1000 * 60)) / 1000);
      return {
        days: d.toString().padStart(2, '0'),
        hours: h.toString().padStart(2, '0'),
        minutes: m.toString().padStart(2, '0'),
        seconds: s.toString().padStart(2, '0'),
        progressPercent,
        label: 'Submission Window Open'
      };
    }

    return {
      days: '00',
      hours: '00',
      minutes: '00',
      seconds: '00',
      progressPercent: 100,
      label: 'Mission Concluded'
    };
  }, [hack, serverDrift]);

  // Periodic Clock Tick
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // 4. Permissions
  const canJudge = useMemo(() => {
    if (!hack || !user) return false;
    const userIdStr = user._id?.toString();
    const isJudge = Array.isArray(hack.judges) && hack.judges.some(j => (j._id || j)?.toString() === userIdStr);
    const isOrganizer = String(hack.organizer?._id || hack.organizer) === userIdStr;
    return isAdmin || isJudge || isOrganizer || hack.isJudge || hack.isOrganizer;
  }, [hack, user, isAdmin]);

  // --- ACTIONS ---

  const handleRegister = async () => {
    setRegistering(true);
    const tid = toast.loading("Verifying registration protocol...");
    try {
      const res = await axiosClient.post(`/hackathon/register/${id}`);
      toast.success(res.data?.message || "Registration Confirmed!", { id: tid });
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.message || e.response?.data || "Registration failed", { id: tid });
    } finally {
      setRegistering(false);
    }
  };

  const onCreateTeam = async () => {
    if (!teamNameInput.trim()) {
      toast.error("Please enter a squad name");
      return;
    }
    const tid = toast.loading("Forming Squad...");
    try {
      const res = await axiosClient.post(`/hackathon/team/create/${id}`, { teamName: teamNameInput.trim() });
      toast.success(res.data?.message || "Squad created successfully!", { id: tid });
      setTeamNameInput('');
      setTeamAction('select');
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.message || e.response?.data || "Squad creation failed", { id: tid });
    }
  };

  const onJoinTeam = async () => {
    if (!inviteCodeInput.trim()) {
      toast.error("Please enter an invite code");
      return;
    }
    const tid = toast.loading("Connecting to squad...");
    try {
      const res = await axiosClient.post(`/hackathon/team/join`, { inviteCode: inviteCodeInput.trim().toUpperCase() });
      toast.success(res.data?.message || "Joined squad successfully!", { id: tid });
      setInviteCodeInput('');
      setTeamAction('select');
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.message || e.response?.data || "Invalid invite code", { id: tid });
    }
  };

  const handleLeaveTeam = async () => {
    if (!myTeam) return;
    if (!window.confirm("Are you sure you want to leave this squad?")) return;
    const tid = toast.loading("Departing squad...");
    try {
      const res = await axiosClient.post(`/hackathon/team/leave/${myTeam._id}`);
      toast.success(res.data?.message || "Left squad successfully", { id: tid });
      setMyTeam(null);
      setMySubmission(null);
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.message || e.response?.data || "Unable to leave squad", { id: tid });
    }
  };

  const onSubmitProject = async (data) => {
    const tid = toast.loading("Transmitting Project Payload...");
    try {
      const payload = {
        ...data,
        techStack: data.techStack ? data.techStack.split(',').map(s => s.trim()).filter(Boolean) : []
      };
      const res = await axiosClient.post(`/hackathon/submit/${id}`, payload);
      toast.success(res.data?.message || "Project submitted successfully!", { id: tid });
      setIsEditingSubmission(false);
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.message || e.response?.data || "Submission upload failed", { id: tid });
    }
  };

  const onScoreProject = async (data) => {
    if (!judgingSubmission) return;
    const tid = toast.loading("Recording Scorecard Evaluation...");
    try {
      const res = await axiosClient.post(`/hackathon/score/${judgingSubmission._id}`, {
        innovation: Number(data.innovation),
        technicalComplexity: Number(data.technicalComplexity),
        presentation: Number(data.presentation),
        feedback: data.feedback?.trim() || ''
      });
      toast.success(res.data?.message || "Evaluation recorded successfully!", { id: tid });
      setJudgingSubmission(null);
      scoreForm.reset();
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.message || e.response?.data || "Scoring evaluation failed", { id: tid });
    }
  };

  const copyInviteCode = () => {
    if (!myTeam?.inviteCode) return;
    navigator.clipboard.writeText(myTeam.inviteCode);
    setCopiedCode(true);
    toast.success("Invite Code copied to clipboard!");
    setTimeout(() => setCopiedCode(false), 2000);
  };

  if (loading && !hack) return <LoadingScreen />;

  const isLive = status === 'live';
  const isUpcoming = status === 'upcoming';
  const isEnded = status === 'ended';

  return (
    <div className="nav-font min-h-screen bg-[#030306] text-slate-300 pt-28 sm:pt-32 pb-24 px-4 sm:px-6 lg:px-12 relative selection:bg-cyan-500 selection:text-black">
      <Toaster position="bottom-right" />
      
      {/* Background Cosmic Glows */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-10 right-10 w-[600px] h-[600px] bg-cyan-500/5 blur-[140px] rounded-full" />
        <div className="absolute bottom-10 left-10 w-[700px] h-[700px] bg-indigo-600/5 blur-[160px] rounded-full" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-purple-500/[0.02] blur-[180px] rounded-full" />
      </div>

      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-7xl mx-auto relative z-10">
        
        {/* --- NAVIGATION BREADCRUMB --- */}
        <div className="flex items-center justify-between mb-8">
          <Link
            to="/hackathon"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/40 hover:text-white transition-colors cursor-pointer"
          >
            <ChevronLeft size={16} /> Back to Missions
          </Link>

          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${
              isLive 
                ? 'bg-rose-500/10 border-rose-500/40 text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.2)] animate-pulse' 
                : isUpcoming 
                  ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400' 
                  : 'bg-white/5 border-white/10 text-white/40'
            }`}>
              {isLive ? 'Live Arena Active' : isUpcoming ? 'Upcoming Mission' : 'Mission Concluded'}
            </span>

            {isRegistered && (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20">
                <ShieldCheck size={12} /> Registered Builder
              </span>
            )}
          </div>
        </div>

        {/* --- DIGITAL CLOCK HUD HEADER --- */}
        <div className="bg-[#09090e] border border-white/10 rounded-3xl p-6 sm:p-10 mb-10 shadow-2xl relative overflow-hidden">
          <div className={`absolute -right-24 -top-24 w-80 h-80 rounded-full blur-[100px] pointer-events-none ${
            isLive ? 'bg-rose-500/10' : 'bg-cyan-500/10'
          }`} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            {/* Left Column: Title and Mission Meta */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-white/50">
                  ID: {hack._id?.substring(0, 8)}...
                </span>
                <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2.5 py-1 rounded-md flex items-center gap-1">
                  <Users size={11} /> {hack.minTeamSize}-{hack.maxTeamSize} Squad Limits
                </span>
                <span className="text-[10px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-md flex items-center gap-1">
                  <Clock size={11} /> Cutoff: {new Date(hack.registrationDeadline).toLocaleDateString()}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-white uppercase tracking-tight leading-tight">
                {hack.title}
              </h1>

              <p className="text-xs sm:text-sm text-white/50 leading-relaxed font-normal max-w-2xl line-clamp-2">
                {hack.description}
              </p>

              {/* Organizers / Evaluators Info Strip */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-white/30 text-[10px] uppercase font-bold tracking-wider">Organizer:</span>
                  <span className="text-white font-medium uppercase text-[11px] font-mono">
                    {hack.organizer?.firstName} {hack.organizer?.lastName}
                  </span>
                </div>
                {Array.isArray(hack.judges) && hack.judges.length > 0 && (
                  <div className="flex items-center gap-2 text-xs border-l border-white/10 pl-4">
                    <span className="text-white/30 text-[10px] uppercase font-bold tracking-wider">Evaluators:</span>
                    <span className="text-cyan-300 font-medium text-[11px] font-mono">
                      {hack.judges.length} Authorized Judges
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: HUD Digital Timer Box */}
            <div className="lg:col-span-5 bg-[#0a0a0f] border border-white/10 rounded-2xl p-6 sm:p-7 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black uppercase tracking-[0.25em] text-cyan-400 flex items-center gap-1.5">
                  <Clock size={12} /> {countdown.label}
                </span>
                {isLive && (
                  <span className="flex items-center gap-1.5 text-[9px] font-black uppercase px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" /> Synchronized
                  </span>
                )}
              </div>

              {/* Digital Monospace Flip Clock */}
              <div className="grid grid-cols-4 gap-2 sm:gap-3 mb-5">
                <ClockBox unit="DAYS" value={countdown.days} isLive={isLive} />
                <ClockBox unit="HOURS" value={countdown.hours} isLive={isLive} />
                <ClockBox unit="MINS" value={countdown.minutes} isLive={isLive} />
                <ClockBox unit="SECS" value={countdown.seconds} isLive={isLive} />
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[9px] font-mono text-white/30">
                  <span>TIMELINE PROGRESS</span>
                  <span>{Math.round(countdown.progressPercent)}%</span>
                </div>
                <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden border border-white/5">
                  <div 
                    className="h-full bg-gradient-to-r from-cyan-500 via-teal-400 to-indigo-500 transition-all duration-1000"
                    style={{ width: `${countdown.progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Action Button inside HUD */}
              {!isRegistered ? (
                <button
                  onClick={handleRegister}
                  disabled={registering || isEnded}
                  className="w-full mt-5 py-3.5 bg-gradient-to-r from-cyan-500 via-teal-400 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-black text-xs font-black uppercase tracking-[0.25em] rounded-xl shadow-lg shadow-cyan-500/20 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {registering ? (
                    <>
                      <Loader2 className="animate-spin" size={16} />
                      <span>Initializing Identity...</span>
                    </>
                  ) : (
                    <>
                      <Rocket size={16} />
                      <span>{isEnded ? 'Registration Concluded' : 'Register for Hackathon'}</span>
                    </>
                  )}
                </button>
              ) : (
                <div className="mt-5 py-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-center flex items-center justify-center gap-2 text-emerald-400 text-xs font-black uppercase tracking-wider">
                  <CheckCircle2 size={15} /> Access Confirmed // Registered
                </div>
              )}
            </div>
          </div>
        </div>

        {/* --- NAVIGATION TABS --- */}
        <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2 custom-scrollbar">
          <TabButton 
            active={activeTab === 'overview'} 
            onClick={() => setActiveTab('overview')} 
            icon={<Info size={14} />} 
            label="Directives & Tracks" 
          />
          <TabButton 
            active={activeTab === 'team'} 
            onClick={() => setActiveTab('team')} 
            icon={<Users size={14} />} 
            label="Squad Hub" 
            badge={myTeam ? myTeam.name : (isRegistered ? "Squad Needed" : undefined)}
          />
          <TabButton 
            active={activeTab === 'submission'} 
            onClick={() => setActiveTab('submission')} 
            icon={<Rocket size={14} />} 
            label="Project Submission" 
            badge={mySubmission ? "Submitted" : undefined}
          />
          <TabButton 
            active={activeTab === 'leaderboard'} 
            onClick={() => setActiveTab('leaderboard')} 
            icon={<Trophy size={14} />} 
            label="Standings" 
            badge={leaderboard.length > 0 ? leaderboard.length : undefined}
          />
          {canJudge && (
            <TabButton 
              active={activeTab === 'judging'} 
              onClick={() => setActiveTab('judging')} 
              icon={<Cpu size={14} className="text-rose-400" />} 
              label="Evaluator Portal" 
              badge="Judge"
            />
          )}
        </div>

        {/* --- TAB PANELS --- */}
        <AnimatePresence mode="wait">
          
          {/* TAB 1: OVERVIEW & TRACKS */}
          {activeTab === 'overview' && (
            <motion.div 
              key="overview"
              initial={{ opacity: 0, y: 15 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -15 }}
              className="space-y-8"
            >
              {/* Event Directives Card */}
              <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xl">
                <h3 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center gap-2">
                  <Info size={14} className="text-cyan-400" /> Mission Directives & Briefing
                </h3>
                <p className="text-sm sm:text-base text-white/70 leading-relaxed font-normal whitespace-pre-line">
                  {hack.description}
                </p>

                {hack.rules && (
                  <div className="mt-6 pt-6 border-t border-white/5 space-y-2">
                    <h4 className="text-[10px] font-black text-cyan-400 uppercase tracking-wider">Evaluation Rules & Guidelines</h4>
                    <p className="text-xs text-white/60 leading-relaxed font-mono whitespace-pre-line">
                      {hack.rules}
                    </p>
                  </div>
                )}
              </div>

              {/* Tracks Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-white/[0.05]">
                  <h3 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center gap-2">
                    <Layers size={14} className="text-cyan-400" /> Innovation Tracks & Prize Allocation
                  </h3>
                  <span className="text-[10px] font-mono text-cyan-400 font-bold">{hack.tracks?.length || 0} TRACKS CONFIGURED</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {Array.isArray(hack.tracks) && hack.tracks.length > 0 ? (
                    hack.tracks.map((track, i) => (
                      <div 
                        key={i} 
                        className="group bg-[#0a0a0f] border border-white/10 hover:border-cyan-500/40 rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 hover:shadow-[0_0_25px_rgba(6,182,212,0.1)]"
                      >
                        <div>
                          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-sm mb-4">
                            0{i + 1}
                          </div>
                          <h4 className="text-base font-bold text-white uppercase tracking-tight mb-2 group-hover:text-cyan-300 transition-colors">
                            {typeof track === 'object' ? track.title : track}
                          </h4>
                          {typeof track === 'object' && track.description && (
                            <p className="text-xs text-white/40 leading-relaxed font-normal mb-4">
                              {track.description}
                            </p>
                          )}
                        </div>

                        {typeof track === 'object' && track.prizes && (
                          <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                            <span className="text-[9px] uppercase font-bold text-white/30 tracking-widest">Incentive:</span>
                            <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
                              {track.prizes}
                            </span>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="col-span-full py-12 text-center text-white/40 text-xs border border-dashed border-white/10 rounded-2xl">
                      No specialized tracks specified for this mission. Open innovation across all domains.
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 2: MY SQUAD */}
          {activeTab === 'team' && (
            <motion.div 
              key="team"
              initial={{ opacity: 0, y: 15 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -15 }}
              className="max-w-4xl mx-auto space-y-6"
            >
              {!isRegistered ? (
                <div className="py-20 px-6 text-center bg-[#0a0a0f] border border-white/10 rounded-3xl space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center mx-auto">
                    <Rocket size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-white uppercase tracking-wider">Mission Registration Required</h3>
                  <p className="text-xs text-white/40 max-w-md mx-auto">
                    You must initialize access for this hackathon before creating or joining a collaborative squad.
                  </p>
                  <button
                    onClick={handleRegister}
                    disabled={registering || isEnded}
                    className="px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer"
                  >
                    Register Now
                  </button>
                </div>
              ) : !myTeam ? (
                /* No squad yet: Create or Join */
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <button
                      onClick={() => setTeamAction('create')}
                      className={`p-6 sm:p-8 rounded-3xl border text-left transition-all cursor-pointer ${
                        teamAction === 'create'
                          ? 'bg-cyan-500/10 border-cyan-500/50 shadow-[0_0_25px_rgba(6,182,212,0.15)]'
                          : 'bg-[#0a0a0f] border-white/10 hover:border-white/20'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center mb-4">
                        <Plus size={22} />
                      </div>
                      <h4 className="text-base font-bold text-white uppercase mb-1">Create New Squad</h4>
                      <p className="text-xs text-white/40">Register a team as Squad Leader and generate invite keys for members</p>
                    </button>

                    <button
                      onClick={() => setTeamAction('join')}
                      className={`p-6 sm:p-8 rounded-3xl border text-left transition-all cursor-pointer ${
                        teamAction === 'join'
                          ? 'bg-amber-500/10 border-amber-500/50 shadow-[0_0_25px_rgba(245,158,11,0.15)]'
                          : 'bg-[#0a0a0f] border-white/10 hover:border-white/20'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center mb-4">
                        <UserPlus size={22} />
                      </div>
                      <h4 className="text-base font-bold text-white uppercase mb-1">Join Existing Squad</h4>
                      <p className="text-xs text-white/40">Enter the 6-character cryptographic invite code shared by your squad leader</p>
                    </button>
                  </div>

                  {teamAction === 'create' && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }} 
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-[#0a0a0f] border border-cyan-500/30 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xl"
                    >
                      <h4 className="text-xs font-black text-cyan-400 uppercase tracking-widest flex items-center gap-2">
                        <Plus size={14} /> Initialize Squad Directives
                      </h4>
                      <div>
                        <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                          Squad Identifier / Name
                        </label>
                        <input
                          type="text"
                          value={teamNameInput}
                          onChange={(e) => setTeamNameInput(e.target.value)}
                          placeholder="e.g. CyberVanguard Syndicate"
                          className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50 uppercase font-mono font-bold"
                        />
                      </div>
                      <button
                        onClick={onCreateTeam}
                        className="w-full py-4 bg-gradient-to-r from-cyan-500 via-teal-400 to-indigo-500 text-black text-xs font-black uppercase tracking-[0.25em] rounded-xl shadow-lg shadow-cyan-500/20 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                      >
                        Confirm Squad Genesis
                      </button>
                    </motion.div>
                  )}

                  {teamAction === 'join' && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }} 
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-[#0a0a0f] border border-amber-500/30 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xl text-center"
                    >
                      <h4 className="text-xs font-black text-amber-400 uppercase tracking-widest flex items-center justify-center gap-2">
                        <KeyRound size={14} /> Enter Cryptographic Access Key
                      </h4>
                      <input
                        type="text"
                        maxLength={8}
                        value={inviteCodeInput}
                        onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                        placeholder="XXXXXX"
                        className="w-full max-w-xs mx-auto py-4 text-center text-3xl font-mono font-black tracking-[0.3em] bg-white/[0.03] border border-amber-500/30 rounded-2xl text-amber-400 outline-none focus:border-amber-400"
                      />
                      <button
                        onClick={onJoinTeam}
                        className="w-full max-w-xs mx-auto py-4 bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-[0.25em] rounded-xl shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
                      >
                        Authorize & Join Squad
                      </button>
                    </motion.div>
                  )}
                </div>
              ) : (
                /* Confirmed Squad Details Card */
                <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-8 shadow-xl">
                  {/* Top Bar with Squad Name and Invite Code */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-white/5">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-widest">Confirmed Squad</span>
                      <h3 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight mt-1">
                        {myTeam.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-3 flex items-center gap-3">
                        <div>
                          <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest">Invite Key</p>
                          <p className="text-base font-mono font-black text-amber-400 tracking-wider">{myTeam.inviteCode}</p>
                        </div>
                        <button
                          onClick={copyInviteCode}
                          title="Copy invite code"
                          className="p-2 rounded-xl bg-amber-500/10 text-amber-400 hover:bg-amber-500 hover:text-black border border-amber-500/20 transition-all cursor-pointer"
                        >
                          {copiedCode ? <Check size={14} /> : <Copy size={14} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Members Roster */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center justify-between">
                      <span>Squad Operatives ({myTeam.members?.length || 1} / {hack.maxTeamSize})</span>
                      <span className="text-[10px] font-mono text-cyan-400">Min: {hack.minTeamSize} nodes</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {Array.isArray(myTeam.members) && myTeam.members.map((member) => {
                        const isLead = (member._id || member)?.toString() === (myTeam.leader?._id || myTeam.leader)?.toString();
                        return (
                          <div 
                            key={member._id || member}
                            className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center font-bold text-white text-xs uppercase overflow-hidden shrink-0">
                                {member.avatar ? (
                                  <img src={member.avatar} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  member.firstName?.[0] || 'U'
                                )}
                              </div>
                              <div>
                                <p className="text-xs font-bold text-white uppercase">{member.firstName} {member.lastName}</p>
                                <p className="text-[10px] text-white/30 font-mono">{member.emailId || 'Squad Member'}</p>
                              </div>
                            </div>

                            {isLead ? (
                              <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-400">
                                Leader
                              </span>
                            ) : (
                              <span className="text-[9px] font-mono text-white/30">Node</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Leave Team Button */}
                  <div className="pt-4 border-t border-white/5 flex justify-end">
                    <button
                      onClick={handleLeaveTeam}
                      className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-400/60 hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <LogOut size={14} /> Leave Squad
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* TAB 3: PROJECT SUBMISSION */}
          {activeTab === 'submission' && (
            <motion.div 
              key="submission"
              initial={{ opacity: 0, y: 15 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -15 }}
              className="max-w-4xl mx-auto space-y-6"
            >
              {!myTeam ? (
                <div className="py-20 px-6 text-center bg-[#0a0a0f] border border-white/10 rounded-3xl space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center mx-auto">
                    <Users size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-white uppercase tracking-wider">Squad Membership Required</h3>
                  <p className="text-xs text-white/40 max-w-md mx-auto">
                    You must form or join a squad before deploying project submissions to this hackathon.
                  </p>
                  <button 
                    onClick={() => setActiveTab('team')}
                    className="mt-4 px-6 py-2.5 bg-cyan-500 text-black text-xs font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer"
                  >
                    Open Squad Hub
                  </button>
                </div>
              ) : !isLive && !mySubmission ? (
                <div className="py-20 px-6 text-center bg-[#0a0a0f] border border-white/10 rounded-3xl space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 text-white/30 flex items-center justify-center mx-auto">
                    <Clock size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-white uppercase tracking-wider">Submissions Not Active</h3>
                  <p className="text-xs text-white/40 max-w-md mx-auto">
                    The project submission portal activates once the hackathon moves into the LIVE phase.
                  </p>
                </div>
              ) : mySubmission && !isEditingSubmission ? (
                /* Submitted Project Summary Card */
                <div className="bg-[#0a0a0f] border border-emerald-500/30 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
                  <div className="flex items-center justify-between pb-6 border-b border-white/5">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                        <CheckCircle2 size={24} />
                      </div>
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Submission Confirmed</span>
                        <h3 className="text-2xl font-black text-white uppercase tracking-tight">{mySubmission.projectName}</h3>
                      </div>
                    </div>

                    {isLive && (
                      <button
                        onClick={() => setIsEditingSubmission(true)}
                        className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white text-xs font-bold uppercase rounded-xl border border-white/10 transition-all cursor-pointer"
                      >
                        Modify Project
                      </button>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Project Description</p>
                      <p className="text-sm text-white/70 leading-relaxed font-normal whitespace-pre-line">{mySubmission.projectDescription}</p>
                    </div>

                    <div className="flex flex-wrap gap-4 pt-2">
                      <a 
                        href={mySubmission.githubLink} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="flex items-center gap-2 px-4 py-2 bg-white/[0.03] hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold text-white uppercase transition-all"
                      >
                        <GitBranch size={14} className="text-cyan-400" /> Source Code
                      </a>
                      {mySubmission.demoLink && (
                        <a 
                          href={mySubmission.demoLink} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="flex items-center gap-2 px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 rounded-xl text-xs font-bold text-cyan-300 uppercase transition-all"
                        >
                          <Globe size={14} /> Live Deployment
                        </a>
                      )}
                    </div>

                    {Array.isArray(mySubmission.techStack) && mySubmission.techStack.length > 0 && (
                      <div className="pt-2">
                        <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">Tech Stack</p>
                        <div className="flex flex-wrap gap-1.5">
                          {mySubmission.techStack.map((tech, i) => (
                            <span key={i} className="text-[10px] font-mono text-cyan-300 bg-cyan-500/5 border border-cyan-500/20 px-2.5 py-1 rounded-lg">
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Submission Input Form */
                <form onSubmit={submissionForm.handleSubmit(onSubmitProject)} className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
                  <div className="flex items-center justify-between pb-4 border-b border-white/5">
                    <h3 className="text-xs font-black text-white/80 uppercase tracking-widest flex items-center gap-2">
                      <Rocket size={14} className="text-cyan-400" /> Project Submission Directives
                    </h3>
                    {mySubmission && (
                      <button 
                        type="button" 
                        onClick={() => setIsEditingSubmission(false)}
                        className="text-xs text-white/40 hover:text-white"
                      >
                        Cancel Modification
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                        Project Name / Title *
                      </label>
                      <input
                        {...submissionForm.register('projectName', { required: true })}
                        placeholder="e.g. NeuroSync Neural Pipeline"
                        className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                        Tech Stack (Comma Separated)
                      </label>
                      <input
                        {...submissionForm.register('techStack')}
                        placeholder="e.g. React, Python, Fastify, PyTorch"
                        className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                        GitHub / GitLab Repository URL *
                      </label>
                      <input
                        {...submissionForm.register('githubLink', { required: true })}
                        placeholder="https://github.com/organization/repo"
                        className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50 font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                        Live Demo URL (Vercel, Netlify, etc.)
                      </label>
                      <input
                        {...submissionForm.register('demoLink')}
                        placeholder="https://my-project.vercel.app"
                        className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50 font-mono"
                      />
                    </div>

                    <div className="col-span-full">
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1.5">
                        Project Architecture Summary & Overview
                      </label>
                      <textarea
                        {...submissionForm.register('projectDescription')}
                        rows={4}
                        placeholder="Detail the problem tackled, architectural blueprint, and future roadmap..."
                        className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-white text-xs placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50 leading-relaxed"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-4 bg-gradient-to-r from-cyan-500 via-teal-400 to-indigo-500 text-black text-xs font-black uppercase tracking-[0.25em] rounded-xl shadow-lg shadow-cyan-500/20 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Send size={15} /> Confirm & Transmit Project
                  </button>
                </form>
              )}
            </motion.div>
          )}

          {/* TAB 4: STANDINGS & LEADERBOARD */}
          {activeTab === 'leaderboard' && (
            <motion.div 
              key="leaderboard"
              initial={{ opacity: 0, y: 15 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -15 }}
              className="space-y-8"
            >
              {leaderboard.length === 0 ? (
                <div className="py-24 text-center bg-[#0a0a0f] border border-white/10 rounded-3xl space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 text-white/30 flex items-center justify-center mx-auto">
                    <Trophy size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-white uppercase tracking-wider">Standings Pending Evaluation</h3>
                  <p className="text-xs text-white/40 max-w-md mx-auto">
                    Evaluation scorecards will be published once project submissions are reviewed by judges.
                  </p>
                </div>
              ) : (
                <>
                  {/* Top 3 3D Podium */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end max-w-4xl mx-auto pt-6">
                    {/* Rank #2: Silver */}
                    {leaderboard[1] ? (
                      <HackPodiumCard 
                        entry={leaderboard[1]} 
                        rank={2} 
                        type="silver" 
                        myTeamId={myTeam?._id}
                      />
                    ) : <div />}

                    {/* Rank #1: Gold */}
                    {leaderboard[0] ? (
                      <HackPodiumCard 
                        entry={leaderboard[0]} 
                        rank={1} 
                        type="gold" 
                        myTeamId={myTeam?._id}
                        isCenter
                      />
                    ) : <div />}

                    {/* Rank #3: Bronze */}
                    {leaderboard[2] ? (
                      <HackPodiumCard 
                        entry={leaderboard[2]} 
                        rank={3} 
                        type="bronze" 
                        myTeamId={myTeam?._id}
                      />
                    ) : <div />}
                  </div>

                  {/* Leaderboard Table */}
                  <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl overflow-hidden shadow-xl">
                    <div className="p-5 border-b border-white/5 flex items-center justify-between">
                      <h4 className="text-xs font-black text-white uppercase tracking-widest flex items-center gap-2">
                        <Trophy size={14} className="text-cyan-400" /> Full Evaluated Standings
                      </h4>
                      <span className="text-[10px] font-mono text-white/40 font-bold">{leaderboard.length} TEAMS SCORED</span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-white/[0.02] border-b border-white/5 text-[9px] font-black uppercase text-white/30 tracking-wider">
                          <tr>
                            <th className="px-6 py-4">Rank</th>
                            <th className="px-6 py-4">Squad Name</th>
                            <th className="px-6 py-4">Project</th>
                            <th className="px-6 py-4 text-center">Innovation</th>
                            <th className="px-6 py-4 text-center">Complexity</th>
                            <th className="px-6 py-4 text-center">Presentation</th>
                            <th className="px-6 py-4 text-right">Composite Score</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-xs">
                          {leaderboard.map((sub, i) => {
                            const isMySquad = myTeam && String(sub.teamId?._id || sub.teamId) === String(myTeam._id);
                            return (
                              <tr 
                                key={sub._id || i}
                                className={`transition-all ${
                                  isMySquad 
                                    ? 'bg-cyan-500/10 border-l-2 border-cyan-400' 
                                    : 'hover:bg-white/[0.02]'
                                }`}
                              >
                                <td className="px-6 py-4 font-mono font-bold text-white">
                                  #{i + 1}
                                </td>
                                <td className="px-6 py-4 font-bold text-white uppercase">
                                  <div className="flex items-center gap-2">
                                    <span>{sub.teamId?.name || 'Squad'}</span>
                                    {isMySquad && (
                                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">YOUR SQUAD</span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-white/60 font-mono text-[11px]">
                                  {sub.projectName}
                                </td>
                                <td className="px-6 py-4 text-center font-mono text-cyan-400">
                                  {sub.averageInnovation ?? '-'}
                                </td>
                                <td className="px-6 py-4 text-center font-mono text-indigo-300">
                                  {sub.averageComplexity ?? '-'}
                                </td>
                                <td className="px-6 py-4 text-center font-mono text-teal-300">
                                  {sub.averagePresentation ?? '-'}
                                </td>
                                <td className="px-6 py-4 text-right font-mono font-black text-emerald-400 text-sm">
                                  {sub.totalScore ?? '0.00'} / 10
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* TAB 5: EVALUATOR PORTAL */}
          {activeTab === 'judging' && canJudge && (
            <motion.div 
              key="judging"
              initial={{ opacity: 0, y: 15 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -15 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              {/* Queue List on the Left */}
              <div className="lg:col-span-4 bg-[#0a0a0f] border border-white/10 rounded-3xl p-5 space-y-3 h-[650px] flex flex-col">
                <div className="pb-3 border-b border-white/5 flex items-center justify-between">
                  <h4 className="text-xs font-black text-rose-400 uppercase tracking-widest flex items-center gap-2">
                    <Cpu size={14} /> Submissions Queue
                  </h4>
                  <span className="text-[10px] font-mono text-white/40">{leaderboard.length} Entries</span>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                  {leaderboard.length > 0 ? (
                    leaderboard.map((sub, idx) => {
                      const isSelected = judgingSubmission?._id === sub._id;
                      const hasScored = Array.isArray(sub.scores) && sub.scores.some(s => (s.judgeId?._id || s.judgeId)?.toString() === user?._id?.toString());
                      return (
                        <div
                          key={sub._id || idx}
                          onClick={() => setJudgingSubmission(sub)}
                          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-rose-500/10 border-rose-500/50 shadow-[0_0_15px_rgba(244,63,94,0.15)]'
                              : 'bg-white/[0.02] border-white/5 hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[9px] font-mono font-bold text-white/30 uppercase">ENTRY #{idx + 1}</span>
                            {hasScored && (
                              <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                                <CheckCircle2 size={10} /> Evaluated
                              </span>
                            )}
                          </div>
                          <h5 className="text-xs font-bold text-white uppercase truncate">{sub.projectName}</h5>
                          <p className="text-[10px] text-white/40 font-mono mt-0.5">{sub.teamId?.name}</p>
                        </div>
                      );
                    })
                  ) : (
                    <div className="py-20 text-center text-xs text-white/30">
                      No project submissions uploaded yet.
                    </div>
                  )}
                </div>
              </div>

              {/* Scorecard on the Right */}
              <div className="lg:col-span-8">
                {judgingSubmission ? (
                  <div className="bg-[#0a0a0f] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/5">
                      <div>
                        <span className="text-[10px] font-black text-rose-400 uppercase tracking-widest">Evaluating Project</span>
                        <h3 className="text-2xl font-black text-white uppercase">{judgingSubmission.projectName}</h3>
                        <p className="text-xs text-white/40 font-mono mt-0.5">By Squad: {judgingSubmission.teamId?.name}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={judgingSubmission.githubLink}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold text-white uppercase flex items-center gap-1.5 transition-all"
                        >
                          <GitBranch size={13} /> Repo
                        </a>
                        {judgingSubmission.demoLink && (
                          <a
                            href={judgingSubmission.demoLink}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 rounded-xl text-xs font-bold text-cyan-300 uppercase flex items-center gap-1.5 transition-all"
                          >
                            <Globe size={13} /> Demo
                          </a>
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Architecture Summary</p>
                      <p className="text-xs text-white/70 leading-relaxed font-normal whitespace-pre-line bg-black/40 p-4 rounded-xl border border-white/5">
                        {judgingSubmission.projectDescription || 'No description provided.'}
                      </p>
                    </div>

                    <form onSubmit={scoreForm.handleSubmit(onScoreProject)} className="space-y-5 pt-2">
                      <h4 className="text-xs font-black text-white uppercase tracking-widest flex items-center gap-2 border-l-2 border-rose-500 pl-3">
                        Official Evaluation Scorecard (1 to 10 Scale)
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1">Innovation & Novelty (1-10)</label>
                          <input
                            type="number"
                            min="1"
                            max="10"
                            defaultValue="8"
                            {...scoreForm.register('innovation', { required: true, min: 1, max: 10 })}
                            className="w-full px-4 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white font-mono text-center text-lg font-bold focus:border-rose-500 outline-none"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1">Technical Skill & Arch (1-10)</label>
                          <input
                            type="number"
                            min="1"
                            max="10"
                            defaultValue="8"
                            {...scoreForm.register('technicalComplexity', { required: true, min: 1, max: 10 })}
                            className="w-full px-4 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white font-mono text-center text-lg font-bold focus:border-rose-500 outline-none"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1">Presentation & Polish (1-10)</label>
                          <input
                            type="number"
                            min="1"
                            max="10"
                            defaultValue="8"
                            {...scoreForm.register('presentation', { required: true, min: 1, max: 10 })}
                            className="w-full px-4 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white font-mono text-center text-lg font-bold focus:border-rose-500 outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1">Evaluator Feedback</label>
                        <textarea
                          {...scoreForm.register('feedback')}
                          rows={3}
                          placeholder="Provide constructive evaluation comments for the builders..."
                          className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-white text-xs outline-none focus:border-rose-500"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-4 bg-rose-600 hover:bg-rose-500 text-white text-xs font-black uppercase tracking-[0.25em] rounded-xl shadow-lg shadow-rose-500/20 transition-all cursor-pointer"
                      >
                        Submit Scorecard Verification
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="h-[650px] flex flex-col items-center justify-center bg-[#0a0a0f] border border-dashed border-white/10 rounded-3xl p-8 text-center">
                    <Terminal size={40} className="text-white/20 mb-3" />
                    <h4 className="text-sm font-bold text-white uppercase tracking-wider">Select Project to Evaluate</h4>
                    <p className="text-xs text-white/40 max-w-sm mt-1">
                      Choose an uploaded project submission from the queue on the left to review architecture and submit scorecard evaluations.
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </motion.main>
    </div>
  );
};

/* --- SUB-COMPONENTS --- */

const ClockBox = ({ unit, value, isLive }) => (
  <div className={`p-3 rounded-2xl border text-center transition-all ${
    isLive 
      ? 'bg-rose-500/[0.04] border-rose-500/20 shadow-[0_0_15px_rgba(244,63,94,0.08)]' 
      : 'bg-white/[0.02] border-white/10'
  }`}>
    <div className={`text-2xl sm:text-3xl font-mono font-black tracking-tight ${
      isLive ? 'text-white' : 'text-cyan-300'
    }`}>
      {value}
    </div>
    <div className="text-[8px] font-bold text-white/30 uppercase tracking-[0.2em] mt-1">
      {unit}
    </div>
  </div>
);

const TabButton = ({ active, onClick, icon, label, badge }) => (
  <button 
    onClick={onClick} 
    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 ${
      active 
        ? 'bg-white/10 text-white border border-white/15 shadow-xl font-black' 
        : 'text-white/40 hover:text-white hover:bg-white/[0.04]'
    }`}
  >
    {icon} 
    <span>{label}</span>
    {badge !== undefined && (
      <span className={`text-[9px] px-1.5 py-0.5 rounded-md ${
        active ? 'bg-cyan-500 text-black font-black' : 'bg-white/5 text-white/30'
      }`}>
        {badge}
      </span>
    )}
  </button>
);

const HackPodiumCard = ({ entry, rank, type, myTeamId, isCenter = false }) => {
  const isMySquad = myTeamId && String(entry.teamId?._id || entry.teamId) === String(myTeamId);

  const styling = {
    gold: {
      bg: 'bg-gradient-to-b from-amber-500/15 via-[#0c0a06] to-[#080705]',
      border: 'border-amber-400/50 shadow-[0_0_35px_rgba(251,191,36,0.18)]',
      badge: 'bg-amber-400 text-black',
      label: 'Champion // 1st Place',
      height: 'h-[300px]'
    },
    silver: {
      bg: 'bg-gradient-to-b from-slate-300/15 via-[#0a0a0e] to-[#07070a]',
      border: 'border-slate-300/40 shadow-[0_0_30px_rgba(226,232,240,0.12)]',
      badge: 'bg-slate-200 text-black',
      label: 'Runner-up // 2nd Place',
      height: 'h-[270px]'
    },
    bronze: {
      bg: 'bg-gradient-to-b from-amber-700/15 via-[#0b0805] to-[#080604]',
      border: 'border-amber-700/40 shadow-[0_0_25px_rgba(180,83,9,0.12)]',
      badge: 'bg-amber-600 text-black',
      label: '3rd Place',
      height: 'h-[250px]'
    }
  }[type];

  return (
    <div className={`relative rounded-3xl border p-6 flex flex-col items-center justify-between text-center backdrop-blur-xl ${styling.bg} ${styling.border} ${styling.height}`}>
      <div className="absolute -top-4">
        <div className={`w-9 h-9 rounded-2xl flex items-center justify-center font-bold text-base shadow-lg ${styling.badge}`}>
          {rank === 1 ? '👑' : rank === 2 ? '🥈' : '🥉'}
        </div>
      </div>

      <div className="w-full flex flex-col items-center pt-4">
        <h4 className="text-base font-bold text-white uppercase tracking-tight line-clamp-1">
          {entry.teamId?.name || 'Squad'}
        </h4>
        <p className="text-[10px] text-white/40 font-mono tracking-wider line-clamp-1 mt-0.5">
          {entry.projectName}
        </p>

        {isMySquad && (
          <span className="mt-1.5 px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-mono text-[9px] font-bold">
            YOUR SQUAD
          </span>
        )}
      </div>

      <div className="w-full pt-3 border-t border-white/5">
        <div className="text-xl font-mono font-black text-amber-400">
          {entry.totalScore ?? '0.00'} / 10
        </div>
        <div className="text-[9px] font-bold text-white/40 uppercase tracking-widest mt-0.5">
          Composite Evaluation
        </div>
      </div>
    </div>
  );
};

const LoadingScreen = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-[#030306] gap-4">
    <div className="relative">
      <div className="w-16 h-16 rounded-3xl bg-cyan-500/10 border border-cyan-500/20 animate-pulse flex items-center justify-center">
        <Rocket className="text-cyan-400 animate-bounce" size={28} />
      </div>
    </div>
    <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/40">Synchronizing Mission Data...</p>
  </div>
);

export default HackathonDetailsPage;
