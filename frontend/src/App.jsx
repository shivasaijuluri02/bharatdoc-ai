import Navbar from './components/layout/Navbar.jsx';
import HomePage from './pages/HomePage.jsx';

export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f9fafc] text-slate-900">
      <Navbar />
      <main className="flex-1">
        <HomePage />
      </main>
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-xs font-bold text-white shadow-sm">
              B
            </span>
            <span className="text-sm font-semibold text-slate-900">BharatDoc AI</span>
          </div>
          <p className="text-xs text-slate-500">
            Understand Every Document in Your Language.
          </p>
          <p className="text-xs text-slate-400">
            Informational aid only &middot; Always verify official documents
          </p>
        </div>
      </footer>
    </div>
  );
}
