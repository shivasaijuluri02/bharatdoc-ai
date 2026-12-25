export default function Navbar() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
            BD
          </div>
          <div>
            <p className="text-sm font-bold leading-tight text-slate-900">BharatDoc AI</p>
            <p className="text-xs text-slate-500">Multilingual Document Assistant</p>
          </div>
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
          React &bull; Express &bull; SQLite
        </span>
      </div>
    </header>
  );
}
