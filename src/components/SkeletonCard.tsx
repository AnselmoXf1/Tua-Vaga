export function SkeletonCard() {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white overflow-hidden animate-pulse">
      <div>
        <div className="aspect-[16/9] w-full bg-slate-200" />
        <div className="p-5 space-y-3">
          <div className="h-3 w-2/5 rounded bg-slate-200" />
          <div className="h-5 w-4/5 rounded bg-slate-200" />
          <div className="h-4 w-1/2 rounded bg-slate-200" />
          <div className="h-3 w-3/5 rounded bg-slate-200" />
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 bg-slate-50">
        <div className="h-3 w-16 rounded bg-slate-200" />
        <div className="h-3 w-24 rounded bg-slate-200" />
      </div>
    </div>
  );
}
