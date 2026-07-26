import { NavLink, Link, useNavigate } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import { logoutUser, getLeaderboard } from '../../store/authSlice';
import { toggleThemeAction } from '../../store/themeSlice';
import { 
  Bell, BrainCircuit, Trophy, Binary, 
  MessageSquare, Layers, ChevronDown, LogOut, 
  Sun, Moon, Zap, Menu, X, Star, LayoutDashboard,Cpu, List, Settings
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect, useRef, useMemo } from 'react';

const Navbar = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const { isAuthenticated, user, loading, leaderboard } = useSelector((state) => state.auth);
  const isDark = useSelector((state) => state.theme.isDark);
  
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);

  const unreadCount = useMemo(() => {
    return user?.notifications?.filter(n => !n.read).length || 0;
  }, [user?.notifications]);

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(getLeaderboard());
    }
  }, [isAuthenticated, dispatch]);

  const currentUserStats = useMemo(() => {
    const defaultStats = {
      rank: "---",
      points: user?.totalPoints || 0,
      solved: Array.isArray(user?.problemSolved) ? user.problemSolved.length : (user?.problemSolved || 0)
    };

    if (!leaderboard || !user) return defaultStats;

    const index = leaderboard.findIndex(entry => entry._id === user._id);
    const liveData = leaderboard[index];

    if (liveData) {
      return {
        rank: `#${index + 1}`,
        points: liveData.totalPoints || 0,
        solved: Array.isArray(liveData.problemSolved) 
          ? liveData.problemSolved.length 
          : (liveData.problemSolved || 0)
      };
    }

    return defaultStats;
  }, [leaderboard, user]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (open && 
          dropdownRef.current && !dropdownRef.current.contains(event.target) &&
          buttonRef.current && !buttonRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const toggleTheme = () => {
    dispatch(toggleThemeAction());
  };

  const getAvatar = () => {
    if (user?.profilePicture) return user.profilePicture;
    const name = user?.firstName || "User";
    return `https://cdn.pixabay.com/photo/2024/08/01/18/20/anime-8937914_640.png`;
  };

  const handleLogout = () => {
    dispatch(logoutUser());
    setOpen(false);
    navigate("/");
  };

  if (loading) {
    return (
      <div className="fixed top-0 left-0 right-0 z-[100] px-4 py-4 pointer-events-none">
        <nav className="max-w-7xl mx-auto h-16 bg-black/40 backdrop-blur-3xl rounded-full border border-white/10"></nav>
      </div>
    );
  }

  return (
    <motion.div initial={{ y: -100 }} animate={{ y: 0 }} className="fixed top-0 left-0 right-0 z-[100] px-4 py-4 pointer-events-none">
      <nav className={`
        max-w-7xl mx-auto pointer-events-auto transition-all duration-700 ease-in-out 
        flex items-center justify-between px-6 lg:px-10 rounded-full border border-white/10 
        shadow-2xl backdrop-blur-3xl
        ${scrolled ? 'max-w-6xl h-14 bg-black/80 shadow-cyan-900/10' : 'max-w-7xl h-16 bg-black/40'}
      `}>
        
        <Link to={isAuthenticated ? "/home" : "/"} className="flex items-center gap-3 group">
          <div className="relative p-1.5 bg-cyan-500/10 rounded-xl border border-cyan-500/20 group-hover:border-cyan-500/50 transition-all">
            <BrainCircuit className="text-cyan-400" size={18} />
          </div>
          <div className="flex flex-col">
            <span className="logo-font animate-shimmer text-[14px] font-bold tracking-[0.2em] uppercase leading-none text-white">Medhaverse</span>
            <span className="text-[7px] text-red-500/60 tracking-[0.4em] uppercase mt-1 font-black">Neural Core</span>
          </div>
        </Link>

        <div className="hidden lg:flex items-center gap-1">
          <NavEntry to={isAuthenticated ? "/practice" : "/login"} icon={<Layers size={14}/>} label="Problems" />
          <NavEntry to={isAuthenticated ? "/contest" : "/login"} icon={<Trophy size={14}/>} label="Contests" />
          <NavEntry to={isAuthenticated ? "/hackathon" : "/login"} icon={<Binary size={14}/>} label="Hackathons" />
          <NavEntry to={isAuthenticated ? "/discuss" : "/login"} icon={<MessageSquare size={14}/>} label="Discuss" />
        </div>

        <div className="flex items-center gap-2">
          <Link to={isAuthenticated ? "/notifications" : "/login"} className={`p-2 transition-colors relative group ${unreadCount > 0 ? 'text-cyan-400' : 'text-white/30 hover:text-white'}`}>
            <Bell size={18} strokeWidth={1.5} />
            {unreadCount > 0 && <span className="absolute top-2 right-2 w-2 h-2 bg-red-600 rounded-full border border-black animate-pulse" />}
          </Link>

          {/* // Inside Navbar.js */}
        <button onClick={toggleTheme} className="p-2 text-white/30 hover:text-cyan-400 transition-all group mr-2">
           <motion.div 
               animate={{ rotate: isDark ? 0 : 180 }}
               transition={{ duration: 0.5, ease: "easeInOut" }} // Match the CSS duration
             >
                {isDark ? <Moon size={18} /> : <Sun size={18} />}
           </motion.div>
        </button>

          {!isAuthenticated ? (
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Link to="/signup" className="nav-font text-[10px] font-black tracking-[0.2em] uppercase bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white px-6 py-2.5 rounded-full shadow-[0_0_20px_rgba(34,211,238,0.3)] flex items-center gap-2 border border-white/20">
                Enter Nexus <Zap size={11} fill="currentColor" />
              </Link>
            </motion.div>
          ) : (
            <div className="relative">
              <button ref={buttonRef} onClick={() => setOpen(!open)} className="flex items-center gap-2 p-1 pr-3 rounded-full bg-white/5 border border-white/10 hover:border-cyan-500/40 transition-all group">
                <div className="w-8 h-8 rounded-full overflow-hidden border border-white/10 ring-2 ring-cyan-500/20 group-hover:ring-cyan-500/50 transition-all">
                  <img src={getAvatar()} alt="avatar" className="w-full h-full object-cover" />
                </div>
                <ChevronDown size={12} className={`text-white/20 transition-transform duration-500 ${open ? 'rotate-180 text-cyan-400' : ''}`} />
              </button>

              <AnimatePresence>
                {open && (
                  <motion.div ref={dropdownRef} initial={{ opacity: 0, y: 15, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 15, scale: 0.95 }} className="absolute right-0 mt-5 w-80 bg-[#0a0a0c]/95 border border-white/10 backdrop-blur-3xl rounded-2xl shadow-[0_25px_80px_rgba(0,0,0,0.9)] z-[110] overflow-hidden">
                    <div className="p-5 border-b border-white/10 bg-gradient-to-br from-red-500/10 to-transparent">
                      <div className="flex items-center gap-4">
                        <div className="relative">
                          <img src={getAvatar()} className="w-12 h-12 rounded-xl border border-white/10 object-cover" alt="user" />
                          <div className="absolute -bottom-0.5 -right-0.5 bg-cyan-500 w-2.5 h-2.5 rounded-full border-2 border-[#0a0a0c]" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-white font-bold text-[13px] uppercase tracking-tight">{user?.firstName} {user?.lastName}</h3>
                          <p className="text-cyan-400/60 text-[10px] font-mono font-bold tracking-widest uppercase">{user?.role}</p>
                        </div>
                        <div className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded-md border border-white/5">
                          <Star size={10} className="text-amber-500 fill-amber-500" />
                          <span className="text-[11px] text-white/60 font-mono font-black">{currentUserStats.points}</span>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-2 mt-4">
                        <div className="bg-black/40 rounded-lg p-2 text-center border border-white/5">
                          <div className="text-[9px] font-bold text-white/30 uppercase tracking-widest">Solved</div>
                          <div className="text-[11px] font-mono font-black text-cyan-400">{currentUserStats.solved}</div>
                        </div>
                        <div className="bg-black/40 rounded-lg p-2 text-center border border-white/5">
                          <div className="text-[9px] font-bold text-white/30 uppercase tracking-widest">Points</div>
                          <div className="text-[11px] font-mono font-black text-amber-500">{currentUserStats.points}</div>
                        </div>
                        <div className="bg-black/40 rounded-lg p-2 text-center border border-white/5">
                          <div className="text-[9px] font-bold text-white/30 uppercase tracking-widest">Rank</div>
                          <div className="text-[11px] font-mono font-black text-red-500">{currentUserStats.rank}</div>
                        </div>
                      </div>
                    </div>

                    <div className="py-2">
                      <DropdownItem icon={<List size={14} />} label="My List" to="/my-list" onClick={() => setOpen(false)} />
                      <DropdownItem icon={<Trophy size={14} />} label="Leaderboard" to="/leaderboard" onClick={() => setOpen(false)} />
                      <DropdownItem icon={<Settings size={14} />} label="Profile Settings" to="/profile" onClick={() => setOpen(false)} />
                      
                      {user?.role === 'admin' && (
                        <>
                          <div className="border-t border-white/10 my-2" />
                          <DropdownItem icon={<LayoutDashboard size={14} />} label="Admin Dashboard" to="/admin" onClick={() => setOpen(false)} badge="Admin" highlight />
                        </>
                      )}
                      
                      <div className="border-t border-white/10 my-2" />
                      <button onClick={handleLogout} className="w-full flex items-center gap-4 px-5 py-3 text-red-500/80 hover:text-red-400 hover:bg-red-500/10 transition-all group">
                        <LogOut size={16} className="group-hover:rotate-12 transition-transform" />
                        <span className="text-[11px] font-bold uppercase tracking-[0.2em]">Logout System</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <button onClick={() => setMobileMenu(!mobileMenu)} className="lg:hidden text-white/60 p-2 ml-1">
            {mobileMenu ? <X size={20}/> : <Menu size={20}/>}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileMenu && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="lg:hidden mt-4 mx-auto max-w-[95%] bg-black/95 backdrop-blur-3xl rounded-2xl border border-white/10 p-4 shadow-2xl pointer-events-auto">
            <div className="flex flex-col gap-2">
              <MobileNavEntry to={isAuthenticated ? "/practice" : "/"}  label="Problems" onClick={() => setMobileMenu(false)} />
              <MobileNavEntry to={isAuthenticated ? "/contest" : "/"} label="Contests" onClick={() => setMobileMenu(false)} />
              <MobileNavEntry to={isAuthenticated ? "/hackathon" : "/"} label="Hackathons" onClick={() => setMobileMenu(false)} />
              <MobileNavEntry to={isAuthenticated ? "/discuss" : "/"} label="Discuss" onClick={() => setMobileMenu(false)} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

/* HELPER COMPONENTS */
const DropdownItem = ({ icon, label, to, onClick, badge, highlight }) => (
  <NavLink to={to} onClick={onClick} className={({ isActive }) => `flex items-center justify-between gap-3 px-5 py-3 transition-all group ${isActive ? 'bg-cyan-500/10 text-cyan-400' : 'hover:bg-white/5 text-white/60 hover:text-white'} ${highlight ? 'border-l-2 border-red-500' : ''}`}>
    <div className="flex items-center gap-3">
      <span className={`${highlight ? 'text-red-500' : 'text-white/20 group-hover:text-cyan-400'}`}>{icon}</span>
      <span className="text-[11px] font-bold uppercase tracking-widest">{label}</span>
    </div>
    {badge && <span className="text-[8px] px-2 py-0.5 bg-red-500/20 text-red-500 rounded-full font-black uppercase tracking-tighter">{badge}</span>}
  </NavLink>
);

const NavEntry = ({ to, icon, label }) => (
  <NavLink to={to} className={({ isActive }) => `nav-font relative px-5 py-2 flex items-center gap-2.5 text-[10px] font-bold tracking-[0.2em] uppercase transition-all duration-500 ${isActive ? 'text-white' : 'text-white/30 hover:text-white'}`}>
    {({ isActive }) => (
      <>
        <span className={`${isActive ? 'text-cyan-400' : 'text-current'}`}>{icon}</span>
        <span className="relative z-10">{label}</span>
        {isActive && <motion.div layoutId="nav-glow" className="absolute inset-0 bg-cyan-500/10 rounded-full border border-cyan-500/20 shadow-[0_0_20px_rgba(34,211,238,0.2)]" transition={{ type: "spring", bounce: 0.2, duration: 0.6 }} />}
      </>
    )}
  </NavLink>
);

const MobileNavEntry = ({ to, label, onClick }) => (
  <NavLink to={to} onClick={onClick} className={({ isActive }) => `block p-4 rounded-xl text-[10px] font-bold tracking-[0.3em] uppercase transition-all text-center ${isActive ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'text-white/40 hover:bg-white/5 hover:text-white'}`}>
    {label}
  </NavLink>
);

export default Navbar;