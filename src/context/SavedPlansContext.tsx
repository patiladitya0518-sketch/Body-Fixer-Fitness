import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

export type SavedPlan = { id: string; plan_type: 'workout' | 'diet' | 'remedy'; plan_id: number; title: string; created_at: string }
export type PlanInput = Pick<SavedPlan, 'plan_type' | 'plan_id' | 'title'>
type PlanState = { userId: string | null; plans: SavedPlan[]; loading: boolean; error: string }
type Context = {
  savedPlans: SavedPlan[]; loading: boolean; error: string; pending: PlanInput | null;
  requestSave: (plan: PlanInput) => Promise<boolean>; cancelPending: () => void;
  removePlan: (id: string) => Promise<boolean>; refresh: () => Promise<void>
}
const Context = createContext<Context | null>(null)
const key = 'bodyfixer.pending-plan'
function initialPending(): PlanInput | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || 'null') as PlanInput | null
    return value && ['workout', 'diet', 'remedy'].includes(value.plan_type) && Number.isInteger(value.plan_id) && typeof value.title === 'string' ? value : null
  } catch { return null }
}
function remember(plan: PlanInput | null) {
  try { if (plan) sessionStorage.setItem(key, JSON.stringify(plan)); else sessionStorage.removeItem(key) } catch { /* session storage may be disabled */ }
}

export function SavedPlansProvider({ children }: { children: ReactNode }) {
  const { user, requestSignIn } = useAuth()
  const userId = user?.id ?? null
  const current = useRef(userId)
  current.current = userId
  const revision = useRef(0)
  const [state, setState] = useState<PlanState>({ userId: null, plans: [], loading: false, error: '' })
  const [pending, setPending] = useState<PlanInput | null>(initialPending)
  const inFlight = useRef(false)

  const refresh = useCallback(async () => {
    const version = ++revision.current
    if (!userId) { setState({ userId: null, plans: [], loading: false, error: '' }); return }
    setState(prev => ({ userId, plans: prev.userId === userId ? prev.plans : [], loading: true, error: '' }))
    try {
      const { data, error } = await supabase.from('saved_plans').select('id,plan_type,plan_id,title,created_at').eq('user_id', userId).order('created_at', { ascending: false })
      if (error) throw error
      if (current.current === userId && revision.current === version) setState({ userId, plans: data as SavedPlan[], loading: false, error: '' })
    } catch {
      if (current.current === userId && revision.current === version) setState(prev => ({ ...prev, loading: false, error: 'Could not load saved plans. Check your connection and retry.' }))
    }
  }, [userId])

  useEffect(() => { void refresh() }, [refresh])

  const savePlan = useCallback(async (plan: PlanInput) => {
    if (!userId) return false
    try {
      const { data, error } = await supabase.from('saved_plans').upsert({ user_id: userId, plan_type: plan.plan_type, plan_id: plan.plan_id, title: plan.title }, { onConflict: 'user_id,plan_type,plan_id' }).select('id,plan_type,plan_id,title,created_at').single()
      if (error || !data) throw error ?? new Error('Plan not saved')
      if (current.current !== userId) return false
      const saved = data as SavedPlan
      setState(prev => ({ userId, loading: false, error: '', plans: [saved, ...(prev.userId === userId ? prev.plans.filter(p => p.id !== saved.id && (p.plan_type !== saved.plan_type || p.plan_id !== saved.plan_id)) : [])] }))
      // Refresh from the database, superseding older in-flight loads.
      void refresh()
      return true
    } catch {
      if (current.current === userId) setState(prev => ({ ...prev, userId, error: 'Plan could not be saved. Please try again.' }))
      return false
    }
  }, [userId, refresh])

  const requestSave = useCallback(async (plan: PlanInput) => {
    if (userId) return savePlan(plan)
    setPending(plan); remember(plan); requestSignIn()
    return false
  }, [userId, savePlan, requestSignIn])

  const cancelPending = useCallback(() => { setPending(null); remember(null) }, [])
  useEffect(() => {
    if (!userId || !pending || inFlight.current) return
    inFlight.current = true
    // Consume the intent before saving so auth refresh/StrictMode cannot duplicate the request.
    cancelPending()
    void savePlan(pending).then(ok => {
      if (ok && current.current === userId) window.location.hash = '#my-plans'
    }).finally(() => { inFlight.current = false })
  }, [userId, pending, savePlan, cancelPending])

  const removePlan = useCallback(async (id: string) => {
    if (!userId) return false
    try {
      const { error } = await supabase.from('saved_plans').delete().eq('id', id).eq('user_id', userId).select('id').single()
      if (error) throw error
      if (current.current !== userId) return false
      setState(prev => ({ ...prev, plans: prev.plans.filter(p => p.id !== id), error: '' }))
      void refresh()
      return true
    } catch {
      if (current.current === userId) setState(prev => ({ ...prev, error: 'Plan could not be removed. Please try again.' }))
      return false
    }
  }, [userId, refresh])

  const value = { savedPlans: state.userId === userId ? state.plans : [], loading: !!userId && (state.userId !== userId || state.loading), error: state.userId === userId ? state.error : '', pending, requestSave, cancelPending, removePlan, refresh }
  return <Context.Provider value={value}>{children}</Context.Provider>
}

export function useSavedPlans() {
  const value = useContext(Context)
  if (!value) throw new Error('SavedPlansProvider missing')
  return value
}
