import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import toast, { Toaster } from 'react-hot-toast';
import { 
  Rocket, Users, ShieldCheck, Send, Info, 
  Plus, UserPlus, AlertTriangle, LogOut, 
  Trophy, Cpu, Globe, GitBranch, Terminal,
  ExternalLink, CheckCircle2, Star
} from 'lucide-react';
import axiosClient from "../../utils/axiosClient";

const HackathonDetailsPage = () => {
    const { id } = useParams();
    const { user } = useSelector(state => state.auth);
    const isAdmin = user?.role === 'admin' || user?.role === 'organizer';

    // Data States
    const [hack, setHack] = useState(null);
    const [activeTab, setActiveTab] = useState('overview');
    const [loading, setLoading] = useState(true);
    const [isRegistered, setIsRegistered] = useState(false);
    const [registering, setRegistering] = useState(false);
    const [myTeam, setMyTeam] = useState(null);
    const [mySubmission, setMySubmission] = useState(null);
    const [leaderboard, setLeaderboard] = useState([]);
    
    // UI Logic States
    const [teamAction, setTeamAction] = useState('select');
    const [inviteCode, setInviteCode] = useState('');
    const [judgingSubmission, setJudgingSubmission] = useState(null);
    const [isEditingSubmission, setIsEditingSubmission] = useState(false);

    // Timer States
    const [timeLeft, setTimeLeft] = useState('00:00:00');
    
    const submissionForm = useForm();
    const scoreForm = useForm();

    // Calculate Status
    const getStatus = () => {
        if (!hack) return 'upcoming';
        const now = new Date().getTime();
        const start = new Date(hack.startTime).getTime();
        const end = new Date(hack.endTime).getTime();
        if (now < start) return 'upcoming';
        if (now < end) return 'live';
        return 'ended';
    };
    const status = getStatus();

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const hackRes = await axiosClient.get(`/hackathon/get/${id}`);
            setHack(hackRes.data);

            const registered = hackRes.data.participants?.some(p => (p._id || p) === user?._id);
            setIsRegistered(registered);

            if (registered) {
                const teamRes = await axiosClient.get(`/hackathon/team/my-team/${id}`);
                if (teamRes.data) {
                    setMyTeam(teamRes.data);
                    try {
                        const subRes = await axiosClient.get(`/hackathon/my-submission/${id}`);
                        if (subRes.data) {
                            setMySubmission(subRes.data);
                            setIsEditingSubmission(false);
                            submissionForm.reset({
                                ...subRes.data,
                                techStack: subRes.data.techStack?.join(', ')
                            });
                        } else {
                            setIsEditingSubmission(true);
                        }
                    } catch (e) { setIsEditingSubmission(true); }
                }
            }
            const lbRes = await axiosClient.get(`/hackathon/leaderboard/${id}`);
            setLeaderboard(lbRes.data || []);
        } catch (e) {
            toast.error("Failed to sync project data");
        } finally {
            setLoading(false);
        }
    }, [id, user, submissionForm]);

    useEffect(() => { fetchData(); }, [fetchData]);

    // 4. Timer Logic
    useEffect(() => {
        if (!hack) return;
        const timer = setInterval(() => {
            const now = new Date().getTime();
            const target = status === 'upcoming' ? new Date(hack.startTime).getTime() : new Date(hack.endTime).getTime();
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
    }, [hack, status, fetchData]);

    // --- ACTIONS ---
    const handleRegister = async () => {
        setRegistering(true);
        const tid = toast.loading("Verifying Identity...");
        try {
            await axiosClient.post(`/hackathon/register/${id}`);
            toast.success("Registration Confirmed", { id: tid });
            fetchData();
        } catch (e) { toast.error(e.response?.data || "Access Denied", { id: tid }); }
        finally { setRegistering(false); }
    };

    const onCreateTeam = async (name) => {
        const tid = toast.loading("Creating Team...");
        try {
            await axiosClient.post(`/hackathon/team/create/${id}`, { teamName: name });
            toast.success("Team Created", { id: tid });
            fetchData();
        } catch (e) { toast.error(e.response?.data || "Creation Failed", { id: tid }); }
    };

    const onJoinTeam = async () => {
        const tid = toast.loading("Connecting...");
        try {
            await axiosClient.post(`/hackathon/team/join`, { inviteCode: inviteCode.trim().toUpperCase() });
            toast.success("Joined Team", { id: tid });
            fetchData();
        } catch (e) { toast.error(e.response?.data || "Invalid Invite Code", { id: tid }); }
    };

    const onSubmitProject = async (data) => {
        const tid = toast.loading("Uploading Submission...");
        try {
            const payload = { ...data, techStack: data.techStack.split(',').map(s => s.trim()) };
            await axiosClient.post(`/hackathon/submit/${id}`, payload);
            toast.success("Submission Successful", { id: tid });
            setIsEditingSubmission(false);
            fetchData();
        } catch (e) { toast.error("Upload Failed", { id: tid }); }
    };

    const onScoreProject = async (data) => {
        const tid = toast.loading("Logging Evaluation...");
        try {
            await axiosClient.post(`/hackathon/score/${judgingSubmission._id}`, data);
            toast.success("Score Submitted", { id: tid });
            setJudgingSubmission(null);
            fetchData();
        } catch (e) { toast.error("Submission Error", { id: tid }); }
    };

    if (loading) return <LoadingScreen />;

    return (
        <div className="nav-font min-h-screen bg-[#030306] text-slate-300 pt-32 pb-16 px-6 lg:px-12 relative selection:bg-cyan-500 selection:text-black">
            <Toaster position="bottom-right" />
            
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-cyan-500/5 blur-[120px]" />
                <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-500/5 blur-[120px]" />
            </div>

            <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-7xl mx-auto relative z-10">
                
                <header className="flex flex-col lg:flex-row justify-between items-end gap-8 mb-12 border-b border-white/5 pb-10">
                    <div className="max-w-3xl">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
                            <span className="text-[10px] font-black text-red-500 uppercase tracking-[0.4em]">Active_Event_Protocol</span>
                        </div>
                        <h1 className="text-5xl font-black text-white uppercase italic tracking-tighter leading-none">{hack.title}</h1>
                        <div className="flex gap-4 mt-6">
                            <StatusBadge label={isRegistered ? "Registered" : "Guest"} active={isRegistered} />
                            {myTeam && <StatusBadge label={`Team: ${myTeam.name}`} active color="text-amber-500" />}
                        </div>
                    </div>
                    
                    {/* 4. Timer Layout Style */}
                    <div className="lg:col-span-4 w-full lg:w-96">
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
                </header>

                <div className="grid grid-cols-12 gap-8">
                    <div className="col-span-12 lg:col-span-9 space-y-8">
                        <div className="flex gap-2 p-1.5 bg-white/[0.02] border border-white/10 rounded-2xl w-fit">
                            <TabBtn active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} label="Details" icon={<Info size={14}/>} />
                            <TabBtn active={activeTab === 'team'} onClick={() => setActiveTab('team')} label="My Team" icon={<Users size={14}/>} />
                            <TabBtn active={activeTab === 'submission'} onClick={() => setActiveTab('submission')} label="Submission" icon={<Rocket size={14}/>} />
                            <TabBtn active={activeTab === 'leaderboard'} onClick={() => setActiveTab('leaderboard')} label="Standings" icon={<Trophy size={14}/>} />
                            {isAdmin && <TabBtn active={activeTab === 'judging'} onClick={() => setActiveTab('judging')} label="Review" icon={<Cpu size={14}/>} color="text-rose-500" />}
                        </div>

                        <div className="min-h-[500px]">
                            <AnimatePresence mode="wait">
                                {activeTab === 'overview' && (
                                    <motion.div key="ov" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-8">
                                        <div className="bg-white/[0.02] border border-white/10 p-10 rounded-[3rem]">
                                            <h3 className="text-xs font-black text-cyan-500 uppercase tracking-widest mb-4">Event Description</h3>
                                            <p className="text-xl text-white/60 leading-relaxed italic">"{hack.description}"</p>
                                        </div>
                                        <div className="grid md:grid-cols-2 gap-6">
                                            {hack.tracks?.map((t, i) => (
                                                <div key={i} className="bg-black/40 border border-white/5 p-8 rounded-[2rem] hover:border-cyan-500/30 transition-all">
                                                    <h4 className="text-white font-black uppercase italic mb-2">{t.title}</h4>
                                                    <p className="text-xs text-white/30 leading-relaxed uppercase mb-4">{t.description}</p>
                                                    <span className="text-[10px] font-black text-emerald-500 bg-emerald-500/5 px-3 py-1 rounded-lg border border-emerald-500/10 uppercase">Prize Pool: {t.prizes}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}

                                {activeTab === 'team' && (
                                    <motion.div key="tm" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="max-w-4xl">
                                        {!isRegistered ? <LockedState msg="Registration required to access team hub" /> : 
                                        !myTeam ? (
                                            <div className="grid md:grid-cols-2 gap-6">
                                                <ActionCard title="Create Team" desc="Start a new squad" icon={<Plus/>} onClick={() => setTeamAction('create')} />
                                                <ActionCard title="Join Team" desc="Enter invite code" icon={<UserPlus/>} onClick={() => setTeamAction('join')} />
                                                {teamAction === 'create' && (
                                                    <div className="col-span-full mt-6 bg-white/[0.02] border border-white/10 p-10 rounded-3xl">
                                                        <input id="tn" placeholder="TEAM_NAME" className="w-full bg-black border border-white/10 p-5 rounded-xl text-white outline-none focus:border-cyan-500 mb-4 font-black uppercase italic" />
                                                        <button onClick={() => onCreateTeam(document.getElementById('tn').value)} className="w-full py-4 bg-cyan-500 text-black font-black uppercase text-xs rounded-xl">Initialize Team</button>
                                                    </div>
                                                )}
                                                {teamAction === 'join' && (
                                                    <div className="col-span-full mt-6 bg-white/[0.02] border border-white/10 p-10 rounded-3xl text-center">
                                                        <input value={inviteCode} onChange={e => setInviteCode(e.target.value.toUpperCase())} placeholder="XXXXXX" className="w-full bg-black border border-white/10 p-6 rounded-xl text-center text-4xl font-mono text-cyan-400 outline-none mb-4" />
                                                        <button onClick={onJoinTeam} className="w-full py-4 bg-white/10 text-white font-black uppercase text-xs rounded-xl hover:bg-white hover:text-black">Request Entry</button>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="bg-white/[0.02] border border-white/10 p-12 rounded-[3rem]">
                                                <div className="flex flex-col md:flex-row justify-between items-start gap-8 mb-12 border-b border-white/5 pb-10">
                                                    <div>
                                                        <p className="text-cyan-500 font-black text-[10px] tracking-[0.4em] uppercase mb-2">Team Portal</p>
                                                        <h2 className="text-4xl font-black text-white uppercase italic tracking-tighter">{myTeam.name}</h2>
                                                    </div>
                                                    <div className="bg-amber-500/10 border border-amber-500/20 px-9 rounded-2xl text-center">
                                                        <p className="text-[10px] font-black text-amber-500/60 uppercase mb-1">Invite Code</p>
                                                        <p className="text-2xl font-mono font-black text-amber-500 tracking-tighter">{myTeam.inviteCode}</p>
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                                    {myTeam.members?.map(m => (
                                                        <div key={m._id} className="bg-black/40 border border-white/5 p-5 rounded-2xl flex items-center gap-4 relative">
                                                            <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center font-black text-white/20 uppercase">{m.firstName?.[0]}</div>
                                                            <div>
                                                                <p className="text-xs font-black text-white uppercase">{m.firstName} {m.lastName}</p>
                                                                <p className="text-[9px] text-white/20 uppercase font-mono">{m._id === (myTeam.leader?._id || myTeam.leader) ? 'Lead' : 'Member'}</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                                <button onClick={() => window.confirm("Leave Team?") && axiosClient.post(`/hackathon/team/leave/${myTeam._id}`).then(fetchData)} className="mt-12 flex items-center gap-2 text-[10px] font-black text-red-500/40 hover:text-red-500 transition-all uppercase"><LogOut size={14}/> Leave Team</button>
                                            </div>
                                        )}
                                    </motion.div>
                                )}

                                {activeTab === 'submission' && (
                                    <motion.div key="sub" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="max-w-4xl">
                                        {status !== 'live' ? (
                                            <LockedState msg="Submission portal will initialize once event protocol goes live" />
                                        ) : !myTeam ? (
                                            <LockedState msg="Must be in a team to submit project" />
                                        ) : (
                                            <div className="space-y-6">
                                                <div className="bg-white/[0.02] border border-white/10 p-8 rounded-[2.5rem] flex items-center justify-between">
                                                    <div className="flex items-center gap-6">
                                                        <div className={`p-4 rounded-2xl ${mySubmission ? 'bg-emerald-500/20 text-emerald-500' : 'bg-rose-500/20 text-rose-500 animate-pulse'}`}>
                                                            {mySubmission ? <CheckCircle2 size={32} /> : <AlertTriangle size={32} />}
                                                        </div>
                                                        <div>
                                                            <h3 className="text-xl font-black text-white uppercase italic leading-none">{mySubmission ? "Project Submitted" : "Pending Submission"}</h3>
                                                            <p className="text-[10px] text-white/30 uppercase mt-2 tracking-widest">{mySubmission ? `Last updated ${new Date(mySubmission.submittedAt).toLocaleTimeString()}` : "Form incomplete"}</p>
                                                        </div>
                                                    </div>
                                                    {mySubmission && !isEditingSubmission && (
                                                        <button onClick={() => setIsEditingSubmission(true)} className="px-6 py-2 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black uppercase hover:bg-cyan-500 hover:text-black transition-all">Edit Project</button>
                                                    )}
                                                </div>

                                                {!isEditingSubmission ? (
                                                    <div className="grid grid-cols-12 gap-6 bg-white/[0.02] border border-white/10 p-10 rounded-[3rem]">
                                                        <div className="col-span-12 lg:col-span-7 space-y-6">
                                                            <div><p className="text-[9px] font-black text-cyan-500 uppercase mb-2">Project Title</p><p className="text-3xl font-black text-white uppercase italic">{mySubmission.projectName}</p></div>
                                                            <div><p className="text-[9px] font-black text-white/20 uppercase mb-2">Description</p><p className="text-sm text-white/60 leading-relaxed italic">"{mySubmission.projectDescription}"</p></div>
                                                            <div className="flex gap-4">
                                                                <a href={mySubmission.githubLink} target="_blank" className="flex items-center gap-2 px-4 py-2 bg-black border border-white/10 rounded-xl text-[10px] font-black uppercase text-white hover:border-cyan-500 transition-all"><GitBranch size={16}/> Repository</a>
                                                                {mySubmission.demoLink && <a href={mySubmission.demoLink} target="_blank" className="flex items-center gap-2 px-4 py-2 bg-cyan-500 border border-transparent rounded-xl text-[10px] font-black uppercase text-black hover:bg-white transition-all"><Globe size={16}/> View Demo</a>}
                                                            </div>
                                                        </div>
                                                        <div className="col-span-12 lg:col-span-5 border-l border-white/5 pl-10">
                                                            <p className="text-[9px] font-black text-white/20 uppercase mb-4 tracking-widest">Tech Stack</p>
                                                            <div className="flex flex-wrap gap-2">
                                                                {mySubmission.techStack?.map((tag, i) => <span key={i} className="px-2 py-1 bg-white/5 border border-white/10 rounded text-[9px] font-mono text-cyan-400 uppercase">{tag}</span>)}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <form onSubmit={submissionForm.handleSubmit(onSubmitProject)} className="bg-white/[0.02] border border-white/10 p-10 rounded-[3rem] space-y-8">
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                            <InputBlock label="Project Name" reg={submissionForm.register('projectName')} />
                                                            <InputBlock label="Stack (Comma Separated)" reg={submissionForm.register('techStack')} />
                                                            <InputBlock label="GitHub Link" reg={submissionForm.register('githubLink')} icon={<GitBranch size={14}/>} />
                                                            <InputBlock label="Live Demo Link" reg={submissionForm.register('demoLink')} icon={<Globe size={14}/>} />
                                                            <div className="col-span-full">
                                                                <label className="text-[10px] font-black text-white/20 uppercase block mb-2">Project Summary</label>
                                                                <textarea {...submissionForm.register('projectDescription')} rows={5} className="w-full bg-black border border-white/10 p-5 rounded-2xl text-sm text-white outline-none focus:border-cyan-500 transition-all italic" placeholder="What problem did you solve?" />
                                                            </div>
                                                        </div>
                                                        <div className="flex gap-4">
                                                            <button type="submit" className="flex-1 py-5 bg-cyan-500 hover:bg-white text-black font-black uppercase text-xs rounded-2xl transition-all flex items-center justify-center gap-3"><Send size={18}/> Submit Project</button>
                                                            {mySubmission && <button type="button" onClick={() => setIsEditingSubmission(false)} className="px-10 py-5 bg-white/5 border border-white/10 rounded-2xl font-black text-xs uppercase">Cancel</button>}
                                                        </div>
                                                    </form>
                                                )}
                                            </div>
                                        )}
                                    </motion.div>
                                )}

                                {activeTab === 'leaderboard' && (
                                    <motion.div key="lb" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="bg-[#0a0a0c] border border-white/10 rounded-[2.5rem] overflow-hidden">
                                        {status !== 'ended' ? (
                                            <LockedState msg="Standings will be broadcasted after event termination" />
                                        ) : (
                                            <table className="w-full text-left">
                                                <thead className="bg-white/5 text-[10px] font-black uppercase text-white/20">
                                                    <tr><th className="px-10 py-6">Rank</th><th className="px-10 py-6">Team Name</th><th className="px-10 py-6">Project</th><th className="px-10 py-6 text-right">Total Score</th></tr>
                                                </thead>
                                                <tbody className="divide-y divide-white/5">
                                                    {leaderboard.map((sub, i) => (
                                                        <tr key={i} className={`group transition-all ${sub.teamId?._id === myTeam?._id ? 'bg-cyan-500/5' : 'hover:bg-white/[0.01]'}`}>
                                                            <td className="px-10 py-6 font-mono text-cyan-500 font-black">#{i+1}</td>
                                                            <td className="px-10 py-6 text-sm font-bold text-white uppercase italic">{sub.teamId?.name}</td>
                                                            <td className="px-10 py-6 text-[10px] text-white/30 uppercase font-mono">{sub.projectName}</td>
                                                            <td className="px-10 py-6 text-right text-emerald-500 font-black tracking-tighter">{sub.totalScore || '---'}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        )}
                                    </motion.div>
                                )}

                                {activeTab === 'judging' && (
                                    <motion.div key="rev" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid grid-cols-12 gap-6 h-[700px]">
                                        <div className="col-span-12 lg:col-span-3 bg-white/[0.01] border border-white/5 rounded-3xl flex flex-col overflow-hidden">
                                            <div className="p-4 bg-white/5 border-b border-white/5 font-black text-[9px] uppercase text-white/40 tracking-widest">Submissions Queue</div>
                                            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2">
                                                {leaderboard.map((sub, i) => (
                                                    <div key={i} onClick={() => setJudgingSubmission(sub)} className={`p-4 rounded-xl border transition-all cursor-pointer ${judgingSubmission?._id === sub._id ? 'bg-rose-500/10 border-rose-500' : 'bg-black/40 border-white/5 hover:border-white/20'}`}>
                                                        <div className="flex justify-between items-center mb-1">
                                                            <span className="text-[10px] font-black text-rose-500/60 uppercase">Entry #{i+1}</span>
                                                            {sub.scores?.length > 0 && <CheckCircle2 size={12} className="text-emerald-500" />}
                                                        </div>
                                                        <h4 className="text-xs font-black text-white uppercase truncate">{sub.teamId?.name}</h4>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                        {judgingSubmission ? (
                                            <>
                                                <div className="col-span-12 lg:col-span-5 bg-white/[0.02] border border-white/10 rounded-[2.5rem] p-8 overflow-y-auto custom-scrollbar space-y-8">
                                                    <div><p className="text-rose-500 font-black text-[9px] tracking-[0.4em] mb-2 uppercase">Reviewing Project</p><h3 className="text-3xl font-black text-white uppercase italic">{judgingSubmission.projectName}</h3></div>
                                                    <div className="flex gap-3"><a href={judgingSubmission.githubLink} target="_blank" className="flex-1 flex items-center justify-center gap-2 py-3 bg-black border border-white/10 rounded-xl text-[10px] font-black text-white uppercase"><GitBranch size={16}/> Repository</a>{judgingSubmission.demoLink && <a href={judgingSubmission.demoLink} target="_blank" className="flex-1 flex items-center justify-center gap-2 py-3 bg-cyan-500 rounded-xl text-[10px] font-black text-black uppercase"><Globe size={16}/> Demo</a>}</div>
                                                    <div><p className="text-[10px] font-black text-white/20 uppercase tracking-widest border-b border-white/5 pb-2 mb-3">Project Summary</p><p className="text-sm text-white/60 italic leading-relaxed">"{judgingSubmission.projectDescription}"</p></div>
                                                </div>
                                                <form onSubmit={scoreForm.handleSubmit(onScoreProject)} className="col-span-12 lg:col-span-4 bg-white/[0.03] border border-white/10 rounded-[2.5rem] p-8 flex flex-col justify-between">
                                                    <div className="space-y-6">
                                                        <h3 className="text-xs font-black text-white uppercase border-l-2 border-rose-500 pl-4 mb-8">Scorecard</h3>
                                                        <ScoreField label="Innovation" reg={scoreForm.register('innovation')} />
                                                        <ScoreField label="Technical Skill" reg={scoreForm.register('technicalComplexity')} />
                                                        <ScoreField label="Presentation" reg={scoreForm.register('presentation')} />
                                                        <textarea {...scoreForm.register('feedback')} className="w-full bg-black border border-white/10 p-4 rounded-xl text-xs text-white outline-none focus:border-rose-500 italic" placeholder="Enter review feedback..." rows={4} />
                                                    </div>
                                                    <button type="submit" className="w-full py-4 bg-rose-600 text-white font-black uppercase text-xs rounded-xl hover:bg-rose-500 transition-all">Submit Evaluation</button>
                                                </form>
                                            </>
                                        ) : (
                                            <div className="col-span-12 lg:col-span-9 flex flex-col items-center justify-center border border-dashed border-white/10 rounded-[2.5rem] opacity-20"><Terminal size={64} className="mb-4"/><p className="text-xs font-black uppercase tracking-[0.5em]">Select a submission to review</p></div>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>

                    <aside className="col-span-12 lg:col-span-3 space-y-6">
                        <SidebarBlock title="Timeline" items={[{l: 'Start', v: new Date(hack.startTime).toLocaleDateString()}, {l: 'End', v: new Date(hack.endTime).toLocaleDateString()}]} />
                        <SidebarBlock title="Rules" items={[{l: 'Min Team', v: hack.minTeamSize}, {l: 'Max Team', v: hack.maxTeamSize}, {l: 'Status', v: status.toUpperCase()}]} />
                        
                        {/* Judges Section Added Here */}
                        {hack.judges?.length > 0 && (
                            <SidebarBlock 
                                title="Judges" 
                                items={hack.judges.map(j => ({
                                    l: 'Authorized', 
                                    v: `${j.firstName} ${j.lastName || ""}`
                                }))} 
                            />
                        )}

                        <div className="p-8 bg-cyan-500/5 border border-cyan-500/10 rounded-[2rem]">
                            <h4 className="text-[10px] font-black text-cyan-500 uppercase tracking-widest mb-4">Organizer</h4>
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-cyan-500/10 rounded-lg flex items-center justify-center font-black text-cyan-500">{hack.organizer?.firstName?.[0]}</div>
                                <span className="text-xs font-bold text-white uppercase italic">{hack.organizer?.firstName} {hack.organizer?.lastName}</span>
                            </div>
                        </div>
                    </aside>
                </div>
            </motion.main>
        </div>
    );
};

const TabBtn = ({ active, onClick, label, icon, color = "text-white/40" }) => (
    <button onClick={onClick} className={`flex items-center gap-2.5 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all ${active ? 'bg-cyan-500 text-black shadow-[0_0_20px_rgba(6,182,212,0.3)]' : `${color} hover:text-white`}`}>{icon} {label}</button>
);

const StatusBadge = ({ label, active, color = "text-cyan-500" }) => (
    <div className={`px-4 py-1.5 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black uppercase italic tracking-widest ${active ? color : 'text-white/10'}`}>{label}</div>
);

const ActionCard = ({ title, desc, icon, onClick }) => (
    <button onClick={onClick} className="bg-white/[0.02] border border-white/10 p-10 rounded-[2.5rem] text-center hover:border-cyan-500/50 transition-all group">
        <div className="flex justify-center text-cyan-500 mb-4 group-hover:scale-110 transition-transform">{icon}</div>
        <h4 className="text-lg font-black text-white uppercase italic mb-1">{title}</h4>
        <p className="text-[10px] text-white/20 uppercase font-bold tracking-widest">{desc}</p>
    </button>
);

const SidebarBlock = ({ title, items }) => (
    <div className="bg-white/[0.02] border border-white/10 p-8 rounded-[2rem]">
        <h4 className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] mb-6 border-b border-white/5 pb-4">{title}</h4>
        <div className="space-y-4">
            {items.map((it, i) => (
                <div key={i} className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-white/20 uppercase">{it.l}</span>
                    <span className="text-xs text-white font-mono">{it.v}</span>
                </div>
            ))}
        </div>
    </div>
);

const InputBlock = ({ label, reg, icon }) => (
    <div className="space-y-2">
        <label className="text-[10px] font-black text-white/20 uppercase tracking-widest">{label}</label>
        <div className="relative">
            {icon && <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20">{icon}</div>}
            <input {...reg} className={`w-full bg-black border border-white/10 p-4 rounded-xl text-white text-xs outline-none focus:border-cyan-500 transition-all ${icon ? 'pl-11' : ''}`} />
        </div>
    </div>
);

const ScoreField = ({ label, reg }) => (
    <div className="space-y-2">
        <div className="flex justify-between"><label className="text-[10px] font-black text-white/40 uppercase">{label}</label><span className="text-[9px] font-mono text-rose-500">Max 10</span></div>
        <input type="number" min="1" max="10" {...reg} className="w-full bg-black border border-white/10 p-3 rounded-xl text-center text-xl font-mono text-white focus:border-rose-500 outline-none" />
    </div>
);

const LockedState = ({ msg }) => (
    <div className="h-[400px] flex flex-col items-center justify-center bg-white/[0.01] border border-dashed border-white/10 rounded-[3rem] p-10">
        <AlertTriangle size={48} className="text-white/10 mb-6" />
        <p className="text-sm font-black text-white/20 uppercase tracking-[0.5em] text-center">{msg}</p>
    </div>
);

const LoadingScreen = () => (
    <div className="min-h-screen bg-[#030306] flex flex-col items-center justify-center gap-4 text-cyan-500">
        <div className="w-10 h-10 border-2 border-white/5 border-t-cyan-500 rounded-full animate-spin" />
    </div>
);

export default HackathonDetailsPage;