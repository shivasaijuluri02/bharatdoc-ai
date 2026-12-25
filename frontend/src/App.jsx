import Navbar from './components/layout/Navbar.jsx';
import HomePage from './pages/HomePage.jsx';

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <main className="flex-1">
        <HomePage />
      </main>
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        BharatDoc AI &middot; Hackathon Scaffold &middot; Powered by Sarvam AI (Planned)
      </footer>
    </div>
  );
}
