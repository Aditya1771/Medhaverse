

🌌 Medhaverse Frontend

React Vite Tailwind Redux Zod

Medhaverse is a high-performance, next-generation competitive coding and
hackathon platform. Built with React 19 and Vite, it offers an aesthetically
pleasing and interactive environment designed for developers to practice,
compete, and grow with the help of integrated AI mentorship.

🚀 Key Features

🖥️ Professional IDE Experience

  - Monaco Editor Integration: Industry-standard coding experience using the
    same core as VS Code, featuring syntax highlighting, smart indentations, and
    multi-language support.
  - Flexible Layouts: Implements react-split and react-resizable-panels allowing
    users to customize their workspace between the problem statement, editor,
    and console.

🧠 AI Mentorship & Discussions

  - Chaitanya AI: A dedicated side-chat assistant (ChatAI.jsx) integrated with
    Redux to provide real-time logic hints and mentorship without spoiling
    solutions.
  - Rich Content Rendering: Full support for Markdown, LaTeX (via KaTeX), and
    Syntax Highlighting for professional-grade problem statements and forum
    posts.

🏆 Contests & Hackathons

  - Dynamic Participation: Real-time browsing and registration for coding
    contests and team-based hackathons.
  - Live Leaderboards: Global and contest-specific standings to foster a
    competitive spirit.

👤 User Analytics & Gamification

  - Contribution Heatmap: A GitHub-inspired activity tracker
    (react-calendar-heatmap) to visualize daily consistency.
  - Smart Profiles: Interactive profiles displaying earned badges, detailed
    submission history, and current streaks.

🛠️ Advanced Tech Stack

🎨 UI & Styling

  - Tailwind CSS + DaisyUI: Utility-first styling combined with DaisyUI for
    beautiful, accessible, and themeable components with zero CSS bloat.
  - Framer Motion: High-quality transitions and micro-interactions.
  - Lucide React: A clean, lightweight icon library.

📋 Form Handling & Validation

  - React-Hook-Form: Optimized form management using the useForm hook to ensure
    minimum re-renders.
  - Zod + Hook Form Resolver: Schema-based validation that provides typed error
    messages (e.g., "firstName should contain at least 3 characters")
    automatically.

⚡ State Management

  - Redux Toolkit: Centralized logic for:
      - authSlice: Global user session and permission management.
      - chatSlice: Persistent AI interaction history.
      - themeSlice: Dark/Light mode preferences.

📁 Project Structure

src/
├── components/
│   ├── admin/      # Management (CreateContest, CreateProblem, etc.)
│   ├── common/     # Reusable UI (Navbar, ChatAI, Leaderboard, History)
├── pages/
│   ├── admin/      # Admin dashboard and control panel
│   ├── auth/       # Landing, Login, and Signup pages
│   ├── contest/    # Contest listing and detail views
│   ├── hackathon/  # Hackathon management and registration
│   ├── profile/    # User settings and notification center
│   └── user/       # Core (Practice, Problem Page, Homepage)
├── store/          # Redux Toolkit logic (Slices & Store)
├── utils/          # Axios instance and API interceptors
└── App.jsx         # Routing and global layout

🛡️ Handling Security (CORS)

During development, you may encounter CORS (Cross-Origin Resource Sharing)
issues:

  - The Cause: Browsers block requests if the Frontend (port 5173) and Backend
    (port 3000) differ.
  - The Solution: Our backend is configured to whitelist specific origins. The
    frontend uses an axiosClient.js configuration with withCredentials: true to
    allow secure cookie/token exchange.

⚙️ Installation & Setup

1. Clone the repository

git clone https://github.com/yourusername/medhaverse-frontend.git
cd medhaverse-frontend

2. Install Dependencies

npm install

3. Environment Configuration

Create a .env file in the root directory:

VITE_BACKEND_URL=http://localhost:3000
VITE_GEMINI_API_KEY=your_key_here

4. Run Development Server

npm run dev

📝 Form Example (RHF + Zod)

We avoid manual state management for forms to improve performance:

// Example implementation in SignUp.jsx
const schema = zod.object({
  firstName: zod.string().min(3, "First name must be at least 3 characters"),
  email: zod.string().email("Invalid email address"),
});

const { register, handleSubmit, formState: { errors } } = useForm({
  resolver: zodResolver(schema)
});

// JSX usage
<input {...register("firstName")} className="input" />
{errors.firstName && <span className="text-red-500">{errors.firstName.message}</span>}

📄 License

This project is licensed under the MIT License.
