import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Droplets, Plus, Target, Loader2 } from 'lucide-react';
import { indiaDate } from '../lib/gym';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

type WaterRow = { id: string; amount_ml: number; logged_at: string };
const quickAmounts = [150, 250, 350, 500];

export function WaterTracker() {
  const { user, requestSignIn } = useAuth();
  const userId = user?.id;
  const activeUser = useRef(userId); activeUser.current = userId;
  const [rows, setRows] = useState<WaterRow[]>([]);
  const [goal, setGoal] = useState(2500);
  const [busy, setBusy] = useState(false);
  const [goalDraft, setGoalDraft] = useState(2500);
  const [status, setStatus] = useState('');
  const [custom, setCustom] = useState(250);
  const today = indiaDate();
  const total = useMemo(() => rows.filter(r => r.logged_at === today).reduce((sum, r) => sum + r.amount_ml, 0), [rows, today]);

  const load = useCallback(async () => {
    if (!userId) { setRows([]); setGoal(2500); setGoalDraft(2500); return; }
    try {
      const [intake, profile] = await Promise.all([
        supabase.from('water_intake').select('id,amount_ml,logged_at').eq('user_id', userId).eq('logged_at', today).order('created_at', { ascending: false }),
        supabase.from('profiles').select('water_goal_ml').eq('id', userId).maybeSingle(),
      ]);
      if (intake.error || profile.error) throw new Error('Unable to load tracker');
      if (activeUser.current !== userId) return;
      setRows((intake.data ?? []) as WaterRow[]);
      const value = profile.data?.water_goal_ml ?? 2500;
      setGoal(value); setGoalDraft(value);
    } catch { if (activeUser.current === userId) setStatus('Unable to load your water data. Please refresh and try again.'); }
  }, [userId, today]);
  useEffect(() => { setRows([]); setGoal(2500); setGoalDraft(2500); setStatus(''); void load(); }, [load]);

  async function add(amount: number) {
    if (!userId) { requestSignIn(); return; }
    if (!Number.isInteger(amount) || amount <= 0) { setStatus('Enter a positive whole number of millilitres.'); return; }
    setBusy(true); setStatus('');
    try {
      const { error } = await supabase.from('water_intake').insert({ user_id: userId, amount_ml: amount, logged_at: today });
      if (error) throw error;
      if (activeUser.current === userId) { setStatus('Water intake saved.'); await load(); }
    } catch { if (activeUser.current === userId) setStatus('Could not save your intake. Please try again.'); } finally { setBusy(false); }
  }

  async function setDailyGoal(value: number) {
    if (!userId) { requestSignIn(); return; }
    if (!Number.isInteger(value) || value <= 0) { setStatus('Enter a positive whole-number goal.'); return; }
    setBusy(true); setStatus('');
    try {
      const { error } = await supabase.from('profiles').upsert({ id: userId, water_goal_ml: value }, { onConflict: 'id' });
      if (error) throw error;
      if (activeUser.current === userId) { setGoal(value); setStatus('Daily goal saved.'); }
    } catch { if (activeUser.current === userId) setStatus('Could not save your goal. Please try again.'); } finally { setBusy(false); }
  }

  const percent = Math.min(100, Math.round(total / goal * 100));
  return <section id="water" className="px-5 py-20"><div className="mx-auto max-w-5xl"><p className="mb-3 text-sm font-bold uppercase tracking-[.25em] text-neon-green">Build daily consistency</p><h2 className="mb-10 font-oswald text-4xl font-bold uppercase md:text-6xl">Water <span className="text-neon-green">Tracker</span></h2><div className="grid gap-8 rounded-2xl border border-zinc-800 bg-zinc-950 p-6 md:grid-cols-2 md:p-10"><div className="flex flex-col items-center justify-center"><div className="relative flex h-52 w-52 items-center justify-center rounded-full border-[10px] border-zinc-800" style={{ background: `conic-gradient(#00ff41 ${percent}%, #27272a 0)` }}><div className="flex h-40 w-40 flex-col items-center justify-center rounded-full bg-zinc-950"><Droplets className="text-neon-green" size={28} /><p className="font-oswald text-3xl font-bold">{(total / 1000).toFixed(2)} L</p><p className="text-xs text-zinc-400">of {(goal / 1000).toFixed(2)} L</p></div></div><p className="mt-4 text-sm text-zinc-400">{percent}% of today's goal</p></div><div><h3 className="mb-4 flex items-center gap-2 font-oswald text-2xl"><Target className="text-neon-green" /> Daily goal</h3><div className="flex items-center gap-2"><input type="number" aria-label="Water goal in millilitres" min="1" step="1" value={goalDraft} onChange={e => setGoalDraft(+e.target.value)} className="w-full rounded-lg border border-zinc-700 bg-black p-3" /><button disabled={busy} onClick={() => void setDailyGoal(goalDraft)} className="rounded-lg bg-neon-green px-4 py-3 font-bold text-black">Save</button></div><h3 className="mb-3 mt-7 font-oswald text-xl">Add water</h3><div className="grid grid-cols-2 gap-2">{quickAmounts.map(a => <button key={a} disabled={busy} onClick={() => void add(a)} className="rounded-lg border border-zinc-700 p-3 hover:border-neon-green disabled:opacity-50"><Plus size={16} className="mr-1 inline text-neon-green" />{a} ml</button>)}</div><form className="mt-3 flex gap-2" onSubmit={e => { e.preventDefault(); void add(custom); }}><input aria-label="Custom water intake in millilitres" type="number" min="1" value={custom} onChange={e => setCustom(+e.target.value)} className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-black p-3" /><button aria-label="Add custom water intake" disabled={busy} className="rounded-lg bg-neon-green px-4 font-bold text-black disabled:opacity-50">{busy ? <Loader2 className="animate-spin" /> : <Plus />}</button></form>{status && <p role="status" className="mt-4 text-sm text-zinc-300">{status}</p>}{!user && <p className="mt-4 text-xs text-zinc-500">Sign in to save water intake between visits.</p>}</div></div></div></section>;
}
