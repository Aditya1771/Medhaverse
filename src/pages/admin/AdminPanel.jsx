import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  PlusCircle, Edit, Trash2, Trophy, Code2, 
  Zap, ChevronRight, ChevronLeft,
  LayoutDashboard, Settings, BrainCircuit
} from 'lucide-react';

import CreateProblem from '../../components/admin/CreateProblem';
import UpdateProblem from '../../components/admin/UpdateProblem';
import DeleteProblem from '../../components/admin/DeleteProblem';
import CreateContest from '../../components/admin/CreateContest';
import UpdateContest from '../../components/admin/UpdateContest';
import DeleteContest from '../../components/admin/DeleteContest';
import CreateHackathon from '../../components/admin/CreateHackathon';
import UpdateHackathon from '../../components/admin/UpdateHackathon';
import DeleteHackathon from '../../components/admin/DeleteHackathon';

const Placeholder = ({ title, action }) => (
  <div className="flex flex-col items-center justify-center h-full min-h-[500px] border border-white/10 rounded-3xl bg-white/[0.02] backdrop-blur-md">
    <div className="p-4 bg-cyan-500/10 rounded-2xl mb-4">
      <Settings className="text-cyan-400/50" size={32} />
    </div>
    <h2 className="text-lg font-bold text-white/90 tracking-tight">{title} Section</h2>
    <p className="text-white/30 text-[10px] uppercase tracking-widest mb-6 italic">Action: {action}</p>
  </div>
);


const AdminPanel = () => {
  const [activeSection, setActiveSection] = useState('problems');
  const [activeAction, setActiveAction] = useState('create');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const menuItems = [
    { id: 'problems', label: 'Problems', icon: <Code2 size={20} />, actions: ['create', 'update', 'delete'] },
    { id: 'contests', label: 'Contests', icon: <Trophy size={20} />, actions: ['create', 'update', 'delete'] },
    { id: 'hackathons', label: 'Hackathons', icon: <Zap size={20} />, actions: ['create', 'update', 'delete'] }
  ];

  const sidebarVariants = {
    open: { width: '280px', transition: { type: 'spring', stiffness: 300, damping: 30 } },
    closed: { width: '80px', transition: { type: 'spring', stiffness: 300, damping: 30 } }
  };

  const textVariants = {
    open: { opacity: 1, x: 0, display: "block", transition: { delay: 0.1 } },
    closed: { opacity: 0, x: -10, transitionEnd: { display: "none" } }
  };

  const renderContent = () => {
    const components = {
      problems: { create: <CreateProblem />, update: <UpdateProblem />, delete: <DeleteProblem /> },
      contests: { create: <CreateContest />, update: <UpdateContest />, delete: <DeleteContest /> },
      hackathons: { create: <CreateHackathon />, update: <UpdateHackathon />, delete: <DeleteHackathon /> }
    };
    return components[activeSection][activeAction] || <CreateProblem />;
  };

  return (
    <div className="nav-font flex h-screen pt-20 bg-[#050505] text-slate-200 overflow-hidden">
      
      <motion.aside 
        initial="open"
        animate={sidebarOpen ? "open" : "closed"}
        variants={sidebarVariants}
        className="relative z-50 bg-[#080808] border-r border-white/10 flex flex-col overflow-visible"
      >
        <button 
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="absolute -right-3 top-10 w-6 h-6 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 rounded-full flex items-center justify-center border border-white/20 text-white hover:shadow-[0_0_15px_rgba(34,211,238,0.4)] transition-all z-[60]"
        >
          {sidebarOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>

        <div className="p-8 mb-4 flex items-center gap-3 overflow-hidden whitespace-nowrap">
          <div className="relative p-1.5 bg-cyan-500/10 rounded-xl border border-cyan-500/20 shrink-0">
            <BrainCircuit className="text-cyan-400" size={22} />
          </div>
          <motion.div variants={textVariants} className="flex flex-col">
            <span className="text-[13px] font-bold tracking-[0.2em] text-white uppercase">ADMIN PANEL</span>
          </motion.div>
        </div>

        <nav className="flex-1 px-4 space-y-2 overflow-y-auto custom-scrollbar overflow-x-hidden">
          {menuItems.map((item) => (
            <div key={item.id} className="space-y-1">
              <button
                onClick={() => { setActiveSection(item.id); setActiveAction('create'); }}
                className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all duration-300 ${activeSection === item.id ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'hover:bg-white/5 text-slate-500'}`}
              >
                <span className="shrink-0">{item.icon}</span>
                <motion.span variants={textVariants} className="font-bold text-[11px] tracking-[0.15em] uppercase whitespace-nowrap">
                  {item.label}
                </motion.span>
              </button>
              
              <AnimatePresence>
                {activeSection === item.id && sidebarOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden ml-10 space-y-1 border-l border-white/5"
                  >
                    {item.actions.map((action) => (
                      <button
                        key={action}
                        onClick={() => setActiveAction(action)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-[10px] font-bold tracking-widest transition-all ${activeAction === action ? 'text-white' : 'text-slate-600 hover:text-slate-400'}`}
                      >
                        {action === 'create' && <PlusCircle size={12} className="text-cyan-500 shrink-0" />}
                        {action === 'update' && <Edit size={12} className="text-amber-500 shrink-0" />}
                        {action === 'delete' && <Trash2 size={12} className="text-red-500 shrink-0" />}
                        <span className="capitalize">{action}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </nav>
      </motion.aside>

      <main className="flex-1 flex flex-col relative h-full">
        <header className="h-16 flex items-center justify-between px-10 border-b border-white/10 bg-black/40 backdrop-blur-3xl">
          <div className="flex items-center gap-3 text-[10px] text-slate-500 uppercase tracking-[0.2em] font-bold">
            <LayoutDashboard size={14} className="text-slate-600" />
            <span>Console</span>
            <ChevronRight size={10} />
            <span className="text-slate-300">{activeSection}</span>
            <ChevronRight size={10} />
            <span className="text-cyan-400">{activeAction}</span>
          </div>   
        </header>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-10">
          <div className="max-w-5xl mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeSection}-${activeAction}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
              >
                <div className="mb-10">
                  <h2 className="text-3xl font-black text-white tracking-tight capitalize italic">
                    {activeAction} <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-cyan-400">{activeSection}</span>
                  </h2>
                </div>

                <div className="bg-[#0A0A0C] border border-white/10 rounded-[2.5rem] p-10 shadow-[0_25px_80px_rgba(0,0,0,0.5)] relative overflow-hidden min-h-[600px]">
                   <div className="absolute -top-24 -right-24 w-64 h-64 bg-cyan-500/5 blur-[100px] rounded-full" />
                   <div className="relative z-10 h-full">
                      {renderContent()}
                   </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </main>

     
    </div>
  );
};

export default AdminPanel;