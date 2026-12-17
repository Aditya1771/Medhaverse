import React, { useState, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { 
  User, Camera, Save, ArrowLeft, 
  Globe, Link as LinkIcon, Info, Layout, Edit3
} from 'lucide-react';
import { updateUser } from '../../store/authSlice';

const UpdateProfilePage = () => {
  const { user, loading: sliceLoading } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    githubUrl: user?.githubUrl || '',
    linkedinUrl: user?.linkedinUrl || '',
    about: user?.about || ''
  });

  const [previewImage, setPreviewImage] = useState(user?.profilePicture || null);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleFileClick = () => fileInputRef.current.click();

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setPreviewImage(reader.result);
      reader.readAsDataURL(file);
    }
  };

const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Create a plain JSON object
    const payload = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        githubUrl: formData.githubUrl,
        linkedinUrl: formData.linkedinUrl,
        about: formData.about,
        profilePicture: previewImage // This is the Base64 string
    };

    // Dispatch the plain object
    const resultAction = await dispatch(updateUser(payload));
    
    if (updateUser.fulfilled.match(resultAction)) {
      toast.success("Profile updated successfully!");
      navigate('/profile');
    } else {
      toast.error(resultAction.payload || "Failed to update profile");
      console.error("Update failed:", resultAction.payload);
    }
};

  return (
    <div className="nav-font min-h-screen bg-[#030306] text-slate-300 pt-32 pb-16 px-6 lg:px-12 relative selection:bg-cyan-500 selection:text-black overflow-x-hidden">
      {/* Soft Background Glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-cyan-500/5 blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-500/5 blur-[120px]" />
      </div>

      <motion.main 
        initial={{ opacity: 0, y: 10 }} 
        animate={{ opacity: 1, y: 0 }} 
        className="max-w-5xl mx-auto relative z-10"
      >
        {/* Header */}
        <header className="mb-10">
            <motion.button 
                whileHover={{ x: -5 }}
                onClick={() => navigate('/profile')} 
                className="flex items-center gap-2 text-cyan-500/60 hover:text-cyan-400 transition-colors text-xs font-bold uppercase tracking-widest mb-3"
            >
                <ArrowLeft size={16} /> Back to Profile
            </motion.button>
            <h1 className="text-4xl font-bold text-white tracking-tight">Settings</h1>
            <p className="text-white/40 mt-1 text-sm">Update your personal details and how others see you.</p>
        </header>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Profile Photo Card */}
            <div className="lg:col-span-4">
                <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-8 sticky top-32">
                    <div className="relative group mx-auto w-40 h-40 mb-6">
                        <motion.div 
                            whileHover={{ scale: 1.02 }}
                            onClick={handleFileClick}
                            className="relative w-full h-full rounded-full cursor-pointer overflow-hidden ring-2 ring-white/10 ring-offset-4 ring-offset-[#030306] group-hover:ring-cyan-500/50 transition-all"
                        >
                            <img 
                                src={previewImage || `https://cdn.pixabay.com/photo/2024/08/01/18/20/anime-8937914_640.png`} 
                                alt="Profile" 
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                            />
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 backdrop-blur-[2px]">
                                <Camera size={24} className="text-cyan-400" />
                                <span className="text-[10px] font-bold uppercase text-white">Change Photo</span>
                            </div>
                        </motion.div>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
                    </div>
                    <div className="text-center">
                        <h3 className="text-white font-semibold">Your Photo</h3>
                        <p className="text-xs text-white/30 mt-2 leading-relaxed">Square images work best. Max size 2MB.</p>
                    </div>
                </div>
            </div>

            {/* Information Form */}
            <div className="lg:col-span-8 space-y-6">
                <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-8 md:p-10 backdrop-blur-xl">
                    <div className="flex items-center gap-3 mb-8">
                        <Layout size={18} className="text-cyan-500" />
                        <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-white/80">Public Profile</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                        <InputField label="First Name" name="firstName" value={formData.firstName} onChange={handleChange} icon={User} placeholder="John" />
                        <InputField label="Last Name" name="lastName" value={formData.lastName} onChange={handleChange} icon={User} placeholder="Doe" />
                    </div>

                    <div className="space-y-6 mb-10">
                        <div className="flex items-center gap-3 mb-2">
                            <Edit3 size={18} className="text-amber-500" />
                            <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-white/80">Social Links</h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <InputField label="GitHub URL" name="githubUrl" value={formData.githubUrl} onChange={handleChange} icon={Globe} placeholder="github.com/yourname" />
                            <InputField label="LinkedIn URL" name="linkedinUrl" value={formData.linkedinUrl} onChange={handleChange} icon={LinkIcon} placeholder="linkedin.com/in/yourname" />
                        </div>
                        
                        <div className="relative">
                            <label className="text-[11px] font-bold uppercase tracking-widest text-white/30 mb-3 block ml-1">About Me</label>
                            <textarea 
                                name="about" 
                                value={formData.about} 
                                onChange={handleChange} 
                                rows="5" 
                                className="w-full bg-black/40 border border-white/10 rounded-2xl p-5 text-sm focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/5 outline-none transition-all text-white/80 resize-none placeholder:text-white/10" 
                                placeholder="Share a little bit about yourself..." 
                            />
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4">
                        <motion.button 
                            type="submit"
                            whileHover={{ scale: 1.01 }} 
                            whileTap={{ scale: 0.98 }} 
                            disabled={sliceLoading} 
                            className="flex-1 py-4 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-[#030306] font-bold uppercase tracking-widest rounded-2xl flex items-center justify-center gap-3 transition-all"
                        >
                            {sliceLoading ? (
                                <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                            ) : (
                                <>
                                    <Save size={18} />
                                    Save Changes
                                </>
                            )}
                        </motion.button>
                        <button 
                            type="button"
                            onClick={() => navigate('/profile')}
                            className="px-8 py-4 bg-white/5 hover:bg-white/10 text-white font-bold uppercase tracking-widest rounded-2xl transition-all"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </form>
      </motion.main>
    </div>
  );
};

const InputField = ({ label, name, value, onChange, icon: Icon, placeholder }) => (
    <div className="relative group">
        <label className="text-[11px] font-bold uppercase tracking-widest text-white/30 mb-3 block ml-1">{label}</label>
        <div className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-cyan-500 transition-colors">
                <Icon size={18} />
            </div>
            <input 
                type="text" 
                name={name} 
                value={value} 
                onChange={onChange} 
                placeholder={placeholder}
                className="w-full bg-black/40 border border-white/10 rounded-2xl pl-12 pr-6 py-4 text-sm focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/5 outline-none transition-all text-white/80 font-medium placeholder:text-white/10" 
            />
        </div>
    </div>
);

export default UpdateProfilePage;