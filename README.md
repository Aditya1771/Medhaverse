🌌 Medhaverse Frontend
Medhaverse is the client-side application for a next-generation competitive coding and hackathon platform. Built with React 19 and Vite, it provides a high-performance, interactive, and aesthetically pleasing environment for developers to practice, compete, and grow with AI assistance.
🚀 Key Features
🖥️ Professional IDE Experience
Monaco Editor Integration: Uses the same core as VS Code for an industry-standard coding experience, including syntax highlighting and smart indentations.
Flexible Layouts: Implements react-split and react-resizable-panels to allow users to customize their workspace between the problem statement, editor, and console.
🧠 AI Mentorship & Discussions
Chaitanya AI: A dedicated side-chat component (ChatAI.jsx) integrated with Redux to provide real-time hints and mentorship.
Rich Content Rendering: Full support for Markdown, LaTeX (via KaTeX), and Syntax Highlighting for clear, readable problem statements and discussion posts.
🏆 Contests & Hackathons
Dynamic Participation: Dedicated pages for browsing, registering, and competing in real-time coding contests and team-based hackathons.
Leaderboards: Real-time global and contest-specific standings to drive competition.
👤 User Analytics & Gamification
Contribution Heatmap: A GitHub-style activity tracker using react-calendar-heatmap to visualize consistency.
Smart Profiles: Interactive profile pages showing earned badges, submission history, and streak stats.
🛠️ Advanced Tech Stack
🎨 UI & Styling
Tailwind CSS + DaisyUI: Uses Tailwind for utility-first styling combined with DaisyUI for beautiful, themeable components (Buttons, Modals, Drawers) with minimal CSS bloat.
Framer Motion: Smooth transitions and micro-interactions for a premium feel.
Lucide React: A clean and consistent icon library.
📋 Form Handling & Validation
React-Hook-Form: Leverages the useForm hook to handle complex forms (SignUp, Create Problem) with minimal re-renders and clean code.
Zod + Hook Form Resolver:
We use Zod for strict schema-based validation.
Since Zod doesn't talk to React-Hook-Form directly, we use @hookform/resolvers to bridge them.
Benefit: You get typed error messages (e.g., "firstName should contain at least 3 characters") automatically.
⚡ State Management
Redux Toolkit: Centralized store managing:
authSlice: User session and permissions.
chatSlice: AI interaction history.
themeSlice: Dark/Light mode preferences.
📁 Project Structure
code
Text
src/
├── components/
│   ├── admin/      # Management components (CreateContest, UpdateProblem, etc.)
│   ├── common/     # Reusable UI (Navbar, ChatAI, Leaderboard, History)
├── pages/
│   ├── admin/      # Admin dashboard and control panel
│   ├── auth/       # Landing, Login, and Signup pages
│   ├── contest/    # Contest listing and detail views
│   ├── hackathon/  # Hackathon management and registration
│   ├── profile/    # User settings and notification center
│   └── user/       # Core experience (Practice, Problem Page, Homepage)
├── store/          # Redux Toolkit logic (Slices & Store configuration)
├── utils/          # Axios instance and API interceptors
└── App.jsx         # Routing and global layout
🛡️ Handling Security (CORS)
During development, you might encounter CORS (Cross-Origin Resource Sharing) issues.
The Cause: Browser security prevents a frontend on port 5173 from talking to a backend on port 3000 unless specifically allowed.
The Solution: Our backend is configured to accept requests from our specific frontend origin. On the frontend, we use axiosClient.js with withCredentials: true to ensure secure token exchange.
🛠️ Installation & Setup
Clone the repository:
code
Bash
git clone https://github.com/yourusername/medhaverse-frontend.git
cd medhaverse-frontend
Install Dependencies:
code
Bash
npm install
Environment Configuration:
Create a .env file in the root directory:
code
Env
VITE_BACKEND_URL=http://localhost:3000
VITE_GEMINI_API_KEY=your_key_here
Run Development Server:
code
Bash
npm run dev
📝 Form Example (RHF + Zod)
Instead of manual state management:
code
JavaScript
// Example implementation in SignUp.jsx
const schema = zod.object({
  firstName: zod.string().min(3, "Too short!"),
  email: zod.string().email(),
});

const { register, handleSubmit, formState: { errors } } = useForm({
  resolver: zodResolver(schema)
});

// usage
<input {...register("firstName")} />
{errors.firstName && <span>{errors.firstName.message}</span>}
