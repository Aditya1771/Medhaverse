import React, { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, useNavigate } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Database } from "lucide-react"; 
import { registerUser,clearError } from "../../store/authSlice";

const signupSchema = z.object({
  firstName: z.string().min(3, "First name must be at least 3 characters"),
  emailId: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters")
});

const SignUp = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  // UPDATED: Destructured error from auth state
  const { isAuthenticated, loading, error } = useSelector((state) => state.auth);

  const dateInfo = useMemo(() => {
    const now = new Date();
    const dayName = now.toLocaleDateString("en-US", { weekday: "short" });
    const dayNum = now.getDate();
    const getSuffix = (n) => {
      if (n > 3 && n < 21) return "th";
      switch (n % 10) {
        case 1: return "st"; case 2: return "nd"; case 3: return "rd"; default: return "th";
      }
    };
    return { dayName, dayNum: `${dayNum}${getSuffix(dayNum)}`, month: now.toLocaleDateString("en-US", { month: "long" }) };
  }, []);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(signupSchema),
    mode: "onBlur",
  });
  

  
  useEffect(() => {
    if (isAuthenticated) navigate("/");
  }, [isAuthenticated, navigate]);

  const onSubmit = (data) => {
    dispatch(registerUser(data));
  };

  const containerVars = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.4 } }
  };

  const itemVars = {
    hidden: { y: 10, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.4 } }
  };

  return (
    <div 
      className="bg-grain relative min-h-screen w-full flex items-center justify-center p-4 md:p-10 font-sans overflow-hidden bg-cover bg-center"
      style={{ backgroundImage: `url('/background.jpeg')` }}
    >
      <motion.div 
        className="absolute inset-0 bg-black/60 backdrop-blur-[4px] pointer-events-none theme-overlay" 
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl w-full items-stretch mt-20">
        
        <motion.div 
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: "spring", stiffness: 50, damping: 20 }}
          className="flex flex-col justify-center"
        >
          <div className="backdrop-blur-[20px] bg-black/40 border border-white/10 rounded-[35px] p-8 md:p-10 shadow-2xl">
            <motion.div variants={containerVars} initial="hidden" animate="visible">
              <motion.div variants={itemVars} className="mb-8">
                <h2 className="text-3xl font-bold mt-2 logo-font tracking-tight text-white">
                  Create Account
                </h2>
              </motion.div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <motion.div variants={itemVars}>
                  <input
                    {...register("firstName")}
                    placeholder="first name"
                    className="auth-input w-full px-5 py-4 rounded-xl border border-white/10 bg-white/5 text-white placeholder:text-white/20 outline-none text-sm nav-font focus:border-cyan-500/50 transition-all"
                  />
                  {errors.firstName && <p className="text-[10px] text-red-500 font-bold ml-2 mt-1">{errors.firstName.message}</p>}
                </motion.div>

                <motion.div variants={itemVars}>
                  <input
                    type="email"
                    {...register("emailId")}
                    placeholder="e-mail address"
                    className="auth-input w-full px-5 py-4 rounded-xl border border-white/10 bg-white/5 text-white placeholder:text-white/20 outline-none text-sm nav-font focus:border-cyan-500/50 transition-all"
                  />
                  {errors.emailId && <p className="text-[10px] text-red-500 font-bold ml-2 mt-1">{errors.emailId.message}</p>}
                </motion.div>

                <motion.div variants={itemVars}>
                  <input
                    type="password"
                    {...register("password")}
                    placeholder="password"
                    className="auth-input w-full px-5 py-4 rounded-xl border border-white/10 bg-white/5 text-white placeholder:text-white/20 outline-none text-sm nav-font focus:border-cyan-500/50 transition-all"
                  />
                  {errors.password && <p className="text-[10px] text-red-500 font-bold ml-2 mt-1">{errors.password.message}</p>}
                </motion.div>

                {/* NEW ERROR DISPLAY BLOCK */}
                <AnimatePresence>
                  {error && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-red-500/10 border border-red-500/50 rounded-lg p-3"
                    >
                      <p className="text-[11px] text-red-500 font-bold uppercase tracking-wider text-center italic">
                        {error}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.div variants={itemVars} className="pt-2">
                  <button 
                    disabled={loading}
                    type="submit" 
                    className="group relative px-10 py-4 overflow-hidden rounded-full transition-all duration-300 hover:scale-105 active:scale-95 shadow-xl"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500" />
                    <span className="relative flex items-center gap-3 text-white font-black uppercase text-[10px] tracking-[0.2em]">
                      {loading ? "Initializing..." : <>Join Now <Zap size={14} fill="currentColor" /></>}
                    </span>
                  </button>
                </motion.div>
              </form>

              <motion.div variants={itemVars} className="mt-8 pt-6 border-t border-white/10">
                <p className="text-xs font-medium nav-font text-white/40">
                  Already have an account? 
                  <NavLink to="/login" 
                      onClick={() => dispatch(clearError())}
                  className="ml-2 font-black text-cyan-400 hover:underline">
                    Log in
                  </NavLink>
                </p>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>

        {/* RIGHT SECTION: Holographic Core Animation */}
        <motion.div 
           initial={{ opacity: 0, scale: 0.95 }}
           animate={{ opacity: 1, scale: 1 }}
           transition={{ duration: 1.2, ease: "easeOut" }}
           className="hidden lg:flex rounded-[35px] overflow-hidden relative border border-white/10 bg-white/5 backdrop-blur-md shadow-xl"
        >
          <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
             <motion.div 
                animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }}
                transition={{ duration: 8, repeat: Infinity }}
                className="absolute w-full h-full rounded-full blur-[120px] bg-cyan-500/20"
             />

             {[...Array(3)].map((_, i) => (
                <motion.div
                  key={i}
                  animate={{ rotateX: [0, 360], rotateY: [0, 360], rotateZ: [0, 360] }}
                  transition={{ duration: 10 + (i * 5), repeat: Infinity, ease: "linear" }}
                  className="absolute rounded-full border border-cyan-400 opacity-20"
                  style={{ width: `${200 + (i * 60)}px`, height: `${200 + (i * 60)}px`, borderWidth: '1.5px' }}
                />
             ))}

             <motion.div 
               animate={{ 
                 scale: [0.8, 1.1, 0.8],
                 boxShadow: ["0 0 20px #22d3ee", "0 0 60px #22d3ee", "0 0 20px #22d3ee"]
               }}
               transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
               className="w-16 h-16 rounded-full z-20 bg-cyan-400"
             />

             {[...Array(12)].map((_, i) => (
                <motion.div
                    key={`bit-${i}`}
                    initial={{ y: 100, x: (i - 6) * 30, opacity: 0 }}
                    animate={{ y: [-100, -250], opacity: [0, 0.8, 0], scale: [0, 1, 0] }}
                    transition={{ duration: 3 + Math.random() * 4, repeat: Infinity, delay: i * 0.5 }}
                    className="absolute w-1.5 h-1.5 rounded-full bg-cyan-300"
                />
             ))}
          </div>

          <div className="flex w-full h-full min-h-[500px] relative z-10">
             <div className="w-[50%] h-full p-10 flex flex-col justify-between border-r border-white/10">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
                  <h3 className="text-5xl font-thin leading-tight logo-font text-white">
                    {dateInfo.dayName}<br/>
                    <span className="text-cyan-400 font-bold">{dateInfo.dayNum}</span>
                  </h3>
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] mt-2 nav-font text-white/40">
                    {dateInfo.month}
                  </p>
                </motion.div>
             </div>

             <div className="w-[50%] h-full p-10 flex flex-col justify-between items-end text-right">
                <div className="p-3 rounded-xl border border-white/10 bg-black/20 backdrop-blur-lg">
                  <p className="text-[9px] uppercase font-black tracking-widest logo-font text-cyan-500">Network v2.4</p>
                  <p className="text-[8px] nav-font text-white/40">Status: Ready to Sync</p>
                </div>

                <div className="p-5 rounded-[25px] border border-white/10 bg-black/40 backdrop-blur-md max-w-[180px] shadow-2xl">
                  <p className="text-[10px] font-bold italic nav-font leading-relaxed text-white">
                    "Begin your journey into the Medhaverse. Security is our priority."
                  </p>
                </div>
             </div>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {loading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center"
          >
            <div className="flex flex-col items-center gap-6">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Database size={20} className="text-cyan-500 animate-pulse" />
                </div>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs font-bold tracking-[0.3em] text-white uppercase">Syncing Neural Core</span>
                <span className="text-[10px] text-white/30 uppercase mt-2 tracking-widest text-center">Establishing secure uplink...</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SignUp;