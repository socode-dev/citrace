const AppHeader = () => (
  <header className="border-b border-slate-200 bg-white">
    <div className="mx-auto flex max-w-screen-2xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
      <a href="/" className="flex items-center gap-3 font-semibold">
        <span className="grid size-9 place-items-center rounded-xl bg-teal-800 text-lg text-white">
          C
        </span>
        <span>Citrace</span>
      </a>
      <span className="text-sm text-slate-600">Public budget evidence</span>
    </div>
  </header>
);

export default AppHeader;
