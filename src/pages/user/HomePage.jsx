import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { NavLink } from 'react-router';
import { 
  Cpu, Zap, Shield, Target, 
  ArrowRight, Sparkles, Terminal, 
  Trophy, Flame, Award, Code, Activity,Users,
  ChevronRight, Globe, Layers
} from 'lucide-react';
import axiosClient from '../../utils/axiosClient';
import { useSelector } from 'react-redux';

// --- REUSED COMPONENTS FROM YOUR THEME ---

const TiltCard = ({ children, className }) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mouseXSpring = useSpring(x);
  const mouseYSpring = useSpring(y);
  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["7deg", "-7deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-7deg", "7deg"]);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  return (
    <div style={{ perspective: "1200px" }} className={className}> 
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseLeave={() => { x.set(0); y.set(0); }}
        style={{ rotateY, rotateX, transformStyle: "preserve-3d" }}
        className="w-full h-full"
      >
        <div style={{ transform: "translateZ(30px)" }}>{children}</div>
      </motion.div>
    </div>
  );
};

const HomePage = () => {
  const [stats, setStats] = useState({ problems: 0, users: 0, hackathons: 0 });

   const { isAuthenticated, loading } = useSelector((state) => state.auth);

  useEffect(() => {
    const fetchGlobalStats = async () => {
      // ONLY fetch if we are logged in and not currently checking auth
      if (!loading && isAuthenticated) {
        try {
          const [prob, hack] = await Promise.all([
            axiosClient.get('/problem/getAllProblems'),
            axiosClient.get('/hackathon/all')
          ]);
          setStats({
            problems: prob.data.length,
            hackathons: hack.data.length,
            users: 1024 
          });
        } catch (e) { 
          console.error("Fetch Error:", e); 
        }
      }
    };

    fetchGlobalStats();
  }, [isAuthenticated, loading]); // Add dependencies here

  // Prevent UI flickering or unauthorized calls while loading auth
  if (loading) return null; 
  return (
    <div className="nav-font min-h-screen bg-[#030306] text-slate-300 pt-20 selection:bg-cyan-500 selection:text-black overflow-x-hidden">
      
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-cyan-500/5 blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-500/5 blur-[120px]" />
      </div>

      <main className="relative z-10">
        
        {/* 1. HERO SECTION */}
        <section className="max-w-7xl mx-auto px-6 pt-24 pb-32 text-center lg:text-left grid lg:grid-cols-2 gap-12 items-center">
          <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 mb-8">
              <Terminal size={14} className="text-cyan-400" />
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-cyan-400">System_Protocol_v4.0</span>
            </div>

            <h1 className="text-6xl md:text-8xl font-black tracking-tighter mb-8 leading-[0.9] text-white uppercase italic">
              Deploy Your <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-600">Codebase</span>
            </h1>

            <p className="text-white/40 text-lg md:text-xl max-w-xl mb-10 leading-relaxed uppercase font-medium">
                The ultimate tactical environment for competitive programming and technical disruption.
            </p>

            <div className="flex flex-wrap gap-5 justify-center lg:justify-start">
              <NavLink to="/practice" className="px-10 py-4 bg-cyan-500 text-black font-black uppercase text-xs rounded-2xl hover:bg-white transition-all shadow-[0_0_30px_rgba(6,182,212,0.3)]">
                Initialize Practice
              </NavLink>
              <NavLink to="/hackathon" className="px-10 py-4 bg-white/5 border border-white/10 text-white font-black uppercase text-xs rounded-2xl hover:bg-white/10 transition-all">
                View Missions
              </NavLink>
            </div>
          </motion.div>

          <div className="hidden lg:block">
            <TiltCard>
               <div className="bg-black/40 border border-white/10 p-2 rounded-[2.5rem] backdrop-blur-3xl shadow-2xl">
                  <div className="bg-[#050505] rounded-[2.2rem] overflow-hidden border border-white/5 aspect-video relative group">
                      <img 
                        src="https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=2070&auto=format&fit=crop" 
                        className="w-full h-full object-cover opacity-20 group-hover:scale-105 transition-transform duration-1000"
                        alt="Terminal"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#030306] via-transparent to-transparent" />
                      <div className="absolute inset-0 flex flex-col justify-center px-12">
                          <Terminal className="text-cyan-500 mb-4" size={40} />
                          <div className="space-y-2">
                             <div className="h-2 w-48 bg-cyan-500/20 rounded animate-pulse" />
                             <div className="h-2 w-64 bg-white/10 rounded animate-pulse" />
                             <div className="h-2 w-32 bg-white/5 rounded animate-pulse" />
                          </div>
                      </div>
                  </div>
               </div>
            </TiltCard>
          </div>
        </section>

        {/* 2. GLOBAL HUD METRICS */}
        <section className="max-w-7xl mx-auto px-6 mb-32">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <MetricHUD label="Active Operatives" val={stats.users} symbol="+" icon={<Users size={16}/>} />
                <MetricHUD label="Missions Deployed" val={stats.hackathons} symbol="Σ" icon={<Trophy size={16}/>} />
                <MetricHUD label="Logic Challenges" val={stats.problems} symbol="Ω" icon={<Code size={16}/>} />
                <MetricHUD label="System Uptime" val="99.9" symbol="%" icon={<Activity size={16}/>} />
            </div>
        </section>

        {/* 3. CORE PROTOCOLS (Bento Grid) */}
        <section className="max-w-7xl mx-auto px-6 py-24 border-t border-white/5">
            <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-6">
                <div>
                    <div className="text-cyan-500 font-black text-[11px] uppercase tracking-[0.4em] mb-4">Core_Protocols</div>
                    <h2 className="text-4xl md:text-5xl font-black text-white uppercase italic tracking-tighter">Engineered for Disruption</h2>
                </div>
                <p className="text-white/30 text-sm max-w-sm uppercase font-bold tracking-tight">Access high-performance tools designed to push your technical limits to the edge.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <FeatureCard 
                    title="Algorithm Arena" 
                    desc="Combat-tested logic problems ranging from standard to extreme difficulty." 
                    icon={<Cpu />} 
                    span="md:col-span-2"
                />
                <FeatureCard 
                    title="Squad Hackathons" 
                    desc="Assemble your strike team and deploy real-world solutions in high-pressure environments." 
                    icon={<Layers />} 
                />
                <FeatureCard 
                    title="Tactical Analytics" 
                    desc="Real-time submission heatmaps and streak monitoring for performance auditing." 
                    icon={<Zap />} 
                />
                <FeatureCard 
                    title="Honor Registry" 
                    desc="Climb the global standings and earn cryptographically verified badge crests." 
                    icon={<Award />} 
                    span="md:col-span-2"
                    accent="amber"
                />
            </div>
        </section>

        {/* 4. MISSION WORKFLOW */}
        <section className="max-w-7xl mx-auto px-6 py-32">
            <div className="bg-white/[0.02] border border-white/10 rounded-[3rem] p-12 lg:p-20 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 blur-[100px] -z-10" />
                <div className="grid lg:grid-cols-2 gap-16 items-center">
                    <div>
                        <h2 className="text-5xl font-black text-white uppercase italic tracking-tighter mb-8 leading-none">The Deployment <br/> Pipeline</h2>
                        <div className="space-y-10 relative">
                            <div className="absolute left-[23px] top-4 bottom-4 w-[2px] bg-gradient-to-b from-cyan-500 via-white/5 to-transparent" />
                            <WorkflowStep step="01" title="Initialize Registry" desc="Authenticate your profile and establish your technical identity." />
                            <WorkflowStep step="02" title="Select Mission" desc="Browse active hackathons or algorithm sets in the mission deck." />
                            <WorkflowStep step="03" title="Final Deployment" desc="Commit your codebase to the main registry and await audit." />
                        </div>
                    </div>
                    <div className="bg-black/60 border border-white/10 p-10 rounded-[2.5rem] backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-8">
                            <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">System_Console</span>
                            <div className="flex gap-1.5">
                                <div className="w-2 h-2 rounded-full bg-red-500/50" />
                                <div className="w-2 h-2 rounded-full bg-amber-500/50" />
                                <div className="w-2 h-2 rounded-full bg-emerald-500/50" />
                            </div>
                        </div>
                        <div className="font-mono text-xs space-y-3">
                            <p className="text-cyan-500 tracking-tighter">&gt; git push origin main</p>
                            <p className="text-white/40 tracking-tighter">Enumerating objects: 104, done.</p>
                            <p className="text-white/40 tracking-tighter">Counting objects: 100% (104/104), done.</p>
                            <p className="text-emerald-500 tracking-tighter">remote: Mission_Deployment_Successful [Verified]</p>
                            <p className="text-white/40 tracking-tighter">To neurova.deployment.node/registry.git</p>
                            <div className="w-full h-1 bg-white/5 mt-4 rounded-full overflow-hidden">
                                <motion.div 
                                    initial={{ width: 0 }} whileInView={{ width: '100%' }} transition={{ duration: 2 }}
                                    className="h-full bg-cyan-500" 
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        {/* 5. FINAL CALL TO ACTION */}
        <section className="max-w-7xl mx-auto px-6 py-32">
            <div className="bg-gradient-to-b from-white/[0.05] to-transparent border border-white/10 rounded-[4rem] p-12 lg:p-24 text-center relative overflow-hidden">
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20 pointer-events-none" />
                <h2 className="text-5xl md:text-7xl font-black text-white uppercase italic tracking-tighter mb-8">Ready for <br/> Mobilization?</h2>
                <div className="flex flex-wrap justify-center gap-6">
                    <NavLink to="/register" className="h-16 px-12 flex items-center bg-cyan-500 text-black font-black uppercase text-xs rounded-2xl hover:scale-105 transition-transform shadow-xl shadow-cyan-500/20">
                        Join the Network
                    </NavLink>
                    <NavLink to="/community" className="h-16 px-12 flex items-center bg-white/5 border border-white/10 text-white font-black uppercase text-xs rounded-2xl hover:bg-white/10 transition-all">
                        Uplink Community
                    </NavLink>
                </div>
            </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="py-20 border-t border-white/5 bg-black/40">
          <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-start gap-16">
            <div>
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 rounded bg-cyan-500 flex items-center justify-center">
                        <Terminal size={18} className="text-black" />
                    </div>
                    <span className="text-xl font-black uppercase italic tracking-tighter text-white">Neurova</span>
                </div>
                <p className="text-white/20 text-[11px] font-bold uppercase max-w-xs leading-relaxed tracking-widest">
                    High-performance logic challenges and mission-based deployments. Built for the elite developer.
                </p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-16">
                {['Missions', 'Registry', 'Network'].map(cat => (
                    <div key={cat}>
                        <h5 className="font-black text-[10px] mb-6 uppercase tracking-[0.3em] text-cyan-500">{cat}</h5>
                        <ul className="space-y-4 text-[11px] font-bold text-white/40 uppercase tracking-widest">
                            <li className="hover:text-white cursor-pointer transition-colors">Overview</li>
                            <li className="hover:text-white cursor-pointer transition-colors">Audit Log</li>
                            <li className="hover:text-white cursor-pointer transition-colors">Core_API</li>
                        </ul>
                    </div>
                ))}
            </div>
          </div>
          <div className="max-w-7xl mx-auto px-6 mt-20 pt-8 border-t border-white/5 flex justify-between items-center text-[9px] font-black text-white/10 uppercase tracking-widest">
            <span>© {new Date().getFullYear()} Neurova System Protocols</span>
            <div className="flex gap-6">
                <span>Privacy_Layer</span>
                <span>Terms_of_Uplink</span>
            </div>
          </div>
      </footer>
    </div>
  );
};

// --- HELPER COMPONENTS ---

const MetricHUD = ({ label, val, symbol, icon }) => (
    <div className="bg-white/[0.02] border border-white/10 p-8 rounded-[2rem] flex flex-col items-center justify-center text-center group hover:border-cyan-500/40 transition-all">
        <div className="text-white/20 mb-3 group-hover:text-cyan-500 transition-colors">{icon}</div>
        <p className="text-[9px] font-black text-white/20 uppercase tracking-[0.2em] mb-1">{label}</p>
        <div className="flex items-baseline justify-center gap-1">
            <span className="text-3xl font-medium text-white tracking-tighter italic leading-none">{val}</span>
            <span className="text-cyan-500 font-black text-xs">{symbol}</span>
        </div>
    </div>
);

const FeatureCard = ({ title, desc, icon, span = "", accent = "cyan" }) => (
    <div className={`bg-white/[0.02] border border-white/10 p-10 rounded-[2.5rem] hover:border-${accent}-500/30 transition-all group ${span}`}>
        <div className={`w-12 h-12 ${accent === 'cyan' ? 'bg-cyan-500/10 text-cyan-500' : 'bg-amber-500/10 text-amber-500'} rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform`}>
            {React.cloneElement(icon, { size: 24 })}
        </div>
        <h3 className="text-xl font-bold text-white uppercase italic mb-4">{title}</h3>
        <p className="text-white/40 text-[11px] font-bold uppercase leading-relaxed tracking-widest">{desc}</p>
    </div>
);

const WorkflowStep = ({ step, title, desc }) => (
    <motion.div 
      whileInView={{ opacity: 1, x: 0 }} initial={{ opacity: 0, x: -20 }}
      className="flex gap-10 relative group"
    >
        <div className="w-12 h-12 rounded-xl bg-black border border-cyan-500/40 flex items-center justify-center font-black text-cyan-500 text-xs shrink-0 z-10 group-hover:bg-cyan-500 group-hover:text-black transition-all">
            {step}
        </div>
        <div>
            <h4 className="text-xl font-black text-white mb-2 uppercase italic leading-none tracking-tight">{title}</h4>
            <p className="text-white/30 text-[10px] font-bold uppercase tracking-widest leading-relaxed">{desc}</p>
        </div>
    </motion.div>
);

export default HomePage;