import { useState } from 'react'
import { Bookmark, Trash2, RefreshCw } from 'lucide-react'
import { useSavedPlans } from '../hooks/useSavedPlans'

export function MyPlans() {
  const { savedPlans, loading, error, refresh, removePlan } = useSavedPlans()
  const [removing, setRemoving] = useState<string | null>(null)
  async function remove(id: string) { setRemoving(id); await removePlan(id); setRemoving(null) }
  return <section id="my-plans" className="bg-zinc-950 px-5 py-20"><div className="mx-auto max-w-6xl">
    <div className="mb-8 flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-3 font-oswald text-4xl font-bold uppercase"><Bookmark className="text-neon-green"/> My Saved Plans</h2><button aria-label="Refresh saved plans" disabled={loading} onClick={() => void refresh()} className="flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 disabled:opacity-50"><RefreshCw size={16} className={loading ? 'animate-spin' : ''}/> Refresh</button></div>
    {error && <p role="alert" className="mb-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
    {loading && <p role="status" className="mb-4 text-sm text-zinc-400">Loading saved plans…</p>}
    {!loading && !error && savedPlans.length === 0 && <p className="text-zinc-400">You haven't saved a plan yet. Choose a workout, nutrition or recovery plan to get started.</p>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{savedPlans.map(plan => <article key={plan.id} className="rounded-xl border border-zinc-800 p-5"><p className="text-xs uppercase tracking-widest text-neon-green">{plan.plan_type}</p><h3 className="my-2 font-oswald text-2xl">{plan.title}</h3><div className="mt-4 flex flex-wrap items-center gap-4"><a href={`#plan-${plan.plan_type}-${plan.plan_id}`} className="text-sm font-semibold text-neon-green">View plan</a><button disabled={removing !== null} onClick={() => void remove(plan.id)} className="inline-flex items-center gap-2 text-sm text-red-400 disabled:opacity-50"><Trash2 size={16}/>{removing === plan.id ? 'Removing…' : 'Remove'}</button></div></article>)}</div>
  </div></section>
}
