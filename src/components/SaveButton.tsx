import { useState } from 'react'
import { Bookmark, Check } from 'lucide-react'
import { useSavedPlans, type PlanInput } from '../hooks/useSavedPlans'
import { useAuth } from '../context/AuthContext'

export function SaveButton({ plan }: { plan: PlanInput }) {
  const { user } = useAuth()
  const { savedPlans, requestSave, pending } = useSavedPlans()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const saved = savedPlans.some(p => p.plan_type === plan.plan_type && p.plan_id === plan.plan_id)
  const queued = !user && pending?.plan_type === plan.plan_type && pending.plan_id === plan.plan_id
  async function click() {
    setMessage('')
    if (!user) { await requestSave(plan); return }
    setBusy(true)
    const ok = await requestSave(plan)
    if (!ok) setMessage('Unable to save plan. Please retry.')
    setBusy(false)
  }
  return <div className="mt-4">
    {saved ? <a href="#my-plans" className="inline-flex items-center gap-2 rounded-lg border border-neon-green/60 px-3 py-2 text-sm text-neon-green"><Check size={16}/> Saved · View my plans</a> : <button type="button" disabled={busy} onClick={() => void click()} className="inline-flex items-center gap-2 rounded-lg border border-neon-green/60 px-3 py-2 text-sm text-neon-green disabled:opacity-50"><Bookmark size={16}/>{busy ? 'Saving…' : queued ? 'Sign in to finish saving' : 'Save plan'}</button>}
    {message && <p role="alert" className="mt-2 text-xs text-red-300">{message}</p>}
  </div>
}
