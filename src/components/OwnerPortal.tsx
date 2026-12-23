import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, CalendarDays, Check, Clock, Inbox, LogOut, Plus, RefreshCw, Search, ShieldCheck, Users, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { gymConfig } from '../lib/gymConfig'
import { gymMetrics, indiaDate, leadStatuses, membershipPlans, membershipState, normalizePhone, planLabel, statusLabels, validPhone, type Attendance, type Lead, type LeadStatus, type Member } from '../lib/gym'
import { supabase } from '../lib/supabase'

type ContactMessage = { id: string; name: string; email: string; message: string; created_at: string }
type MemberInput = Omit<Member, 'id'>
type Tab = 'enquiries' | 'members' | 'attendance' | 'messages'
const field = 'mt-1 w-full rounded-lg border border-zinc-700 bg-black px-3 py-2.5 text-white outline-none focus:border-neon-green'
const action = 'rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-neon-green hover:text-neon-green disabled:opacity-50'
const panel = 'rounded-2xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6'
function addDays(date: string, delta: number) {
  const value = new Date(date + 'T00:00:00Z')
  value.setUTCDate(value.getUTCDate() + delta)
  return value.toISOString().slice(0, 10)
}
function sampleData() {
  const today = indiaDate()
  const members: Member[] = [
    { id: 'member-1', name: 'Demo Member A', phone: '0000000001', plan: 'monthly', starts_on: addDays(today, -15), expires_on: addDays(today, 15) },
    { id: 'member-2', name: 'Demo Member B', phone: '0000000002', plan: 'quarterly', starts_on: addDays(today, -85), expires_on: addDays(today, 5) },
    { id: 'member-3', name: 'Demo Member C', phone: '0000000003', plan: 'annual', starts_on: addDays(today, -400), expires_on: addDays(today, -35) },
  ]
  const leads: Lead[] = [
    { id: 'lead-1', name: 'Demo Prospect A', phone: '0000000011', email: null, plan: 'undecided', kind: 'trial', preferred_date: addDays(today, 1), status: 'new', created_at: new Date().toISOString() },
    { id: 'lead-2', name: 'Demo Prospect B', phone: '0000000012', email: null, plan: 'quarterly', kind: 'membership', preferred_date: null, status: 'contacted', created_at: new Date().toISOString() },
  ]
  return { members, leads, attendance: [{ member_id: 'member-1', attended_on: today }], messages: [] as ContactMessage[] }
}
const dateLabel = (value: string) => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(new Date(value.length === 10 ? value + 'T00:00:00Z' : value))

function MemberForm({ member, onSave, onClose, busy, demo }: { member: MemberInput & { id?: string }; onSave: (value: MemberInput, id?: string) => Promise<void>; onClose: () => void; busy: boolean; demo: boolean }) {
  const [draft, setDraft] = useState<MemberInput>(member)
  const [error, setError] = useState('')
  function set(key: keyof MemberInput, value: string) { setDraft(prev => ({ ...prev, [key]: value })) }
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (draft.name.trim().length < 2 || !validPhone(draft.phone) || !draft.starts_on || draft.expires_on < draft.starts_on) {
      setError('Enter a valid name, phone and membership date range.'); return
    }
    setError('')
    await onSave({ name: draft.name.trim(), phone: normalizePhone(draft.phone), plan: draft.plan, starts_on: draft.starts_on, expires_on: draft.expires_on }, member.id)
  }
  return <form onSubmit={submit} className="mb-6 space-y-4 rounded-xl border border-neon-green/40 bg-black p-4 sm:p-5">
    <div className="flex items-center justify-between"><h3 className="font-oswald text-xl font-bold uppercase">{member.id ? 'Edit membership' : 'Add member'}</h3><button type="button" aria-label="Close member form" onClick={onClose}><X size={20}/></button></div>
    {demo && <p className="text-xs text-zinc-400">Use sample names and numbers only.</p>}
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-xs text-zinc-400">Full name<input required minLength={2} maxLength={100} value={draft.name} onChange={e => set('name', e.target.value)} className={field}/></label>
      <label className="text-xs text-zinc-400">Phone<input required type="tel" maxLength={24} value={draft.phone} onChange={e => set('phone', e.target.value)} className={field}/></label>
      <label className="text-xs text-zinc-400 sm:col-span-2">Membership plan<select value={draft.plan} onChange={e => set('plan', e.target.value)} className={field}>{membershipPlans.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label className="text-xs text-zinc-400">Start date<input required type="date" value={draft.starts_on} onChange={e => set('starts_on', e.target.value)} className={field}/></label>
      <label className="text-xs text-zinc-400">Expiry date (inclusive)<input required type="date" min={draft.starts_on} value={draft.expires_on} onChange={e => set('expires_on', e.target.value)} className={field}/></label>
    </div>
    {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
    <div className="flex gap-2"><button disabled={busy} className="rounded-lg bg-neon-green px-4 py-2.5 text-sm font-bold text-black disabled:opacity-50">Save member</button><button type="button" onClick={onClose} className={action}>Cancel</button></div>
  </form>
}

function Dashboard({ demo }: { demo: boolean }) {
  const [data, setData] = useState(() => demo ? sampleData() : { members: [] as Member[], leads: [] as Lead[], attendance: [] as Attendance[], messages: [] as ContactMessage[] })
  const [tab, setTab] = useState<Tab>('enquiries')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [editor, setEditor] = useState<(MemberInput & { id?: string }) | null>(null)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(!demo)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [hasData, setHasData] = useState(demo)
  const today = indiaDate()
  const load = useCallback(async () => {
    if (demo) return
    setLoading(true); setError('')
    try {
      const [members, leads, attendance, messages] = await Promise.all([
        supabase.from('gym_members').select('id,name,phone,plan,starts_on,expires_on').order('name'),
        supabase.from('gym_enquiries').select('id,name,phone,email,plan,kind,preferred_date,status,created_at').order('created_at', { ascending: false }),
        supabase.from('gym_attendance').select('member_id,attended_on').eq('attended_on', today),
        supabase.from('contact_messages').select('id,name,email,message,created_at').order('created_at', { ascending: false }),
      ])
      if (members.error || leads.error || attendance.error || messages.error) throw new Error('Owner tables inaccessible')
      setData({ members: members.data as Member[], leads: leads.data as Lead[], attendance: attendance.data as Attendance[], messages: messages.data as ContactMessage[] })
      setHasData(true)
    } catch { setError('Unable to load gym records. Check the database migration and owner access, then retry.') }
    finally { setLoading(false) }
  }, [demo, today])
  useEffect(() => { void load() }, [load])

  const metrics = gymMetrics(data.members, data.leads, data.attendance, today)
  const matches = (name: string, phone = '') => (name + ' ' + phone).toLowerCase().includes(search.trim().toLowerCase())
  const members = data.members.filter(m => matches(m.name, m.phone) && (tab !== 'members' || statusFilter === 'all' || membershipState(m, today) === statusFilter))
  const leads = data.leads.filter(l => matches(l.name, l.phone) && (statusFilter === 'all' || l.status === statusFilter))
  const changeTab = (value: Tab) => { setTab(value); setStatusFilter('all'); setSearch(''); setEditor(null); setNotice(''); setError('') }
  async function mutate(work: () => Promise<void>, success: string) {
    if (busy) return
    setBusy(true); setNotice(''); setError('')
    try { await work(); setNotice(success); if (!demo) await load() }
    catch { setError('Could not save this change. Check your connection and permissions, then try again.') }
    finally { setBusy(false) }
  }
  async function updateLead(id: string, status: LeadStatus) {
    await mutate(async () => {
      if (demo) setData(prev => ({ ...prev, leads: prev.leads.map(l => l.id === id ? { ...l, status } : l) }))
      else { const { error } = await supabase.from('gym_enquiries').update({ status }).eq('id', id).select('id').single(); if (error) throw error }
    }, 'Enquiry status updated.')
  }
  function createMember(lead?: Lead) {
    changeTab('members')
    setEditor({ name: lead?.name ?? '', phone: lead?.phone ?? '', plan: lead?.plan && lead.plan !== 'undecided' ? lead.plan : 'monthly', starts_on: today, expires_on: addDays(today, 30) })
  }
  async function saveMember(value: MemberInput, id?: string) {
    await mutate(async () => {
      if (demo) setData(prev => ({ ...prev, members: id ? prev.members.map(m => m.id === id ? { ...value, id } : m) : [...prev.members, { ...value, id: crypto.randomUUID() }] }))
      else {
        const result = id ? await supabase.from('gym_members').update(value).eq('id', id).select('id').single() : await supabase.from('gym_members').insert(value).select('id').single()
        if (result.error) throw result.error
      }
      setEditor(null)
    }, 'Membership saved.')
  }
  async function remove(type: 'members' | 'leads' | 'messages', id: string) {
    if (!window.confirm(type === 'members' ? 'Delete this member and their attendance records?' : 'Permanently delete this enquiry/message?')) return
    await mutate(async () => {
      if (demo) {
        if (type === 'members') setData(prev => ({ ...prev, members: prev.members.filter(m => m.id !== id), attendance: prev.attendance.filter(a => a.member_id !== id) }))
        else if (type === 'leads') setData(prev => ({ ...prev, leads: prev.leads.filter(l => l.id !== id) }))
        else setData(prev => ({ ...prev, messages: prev.messages.filter(m => m.id !== id) }))
      } else {
        const table = type === 'members' ? 'gym_members' : type === 'leads' ? 'gym_enquiries' : 'contact_messages'
        const { error } = await supabase.from(table).delete().eq('id', id).select('id').single()
        if (error) throw error
      }
    }, 'Record deleted.')
  }
  async function toggleAttendance(member: Member) {
    const exists = data.attendance.some(a => a.member_id === member.id && a.attended_on === today)
    if (!exists && (member.starts_on > today || member.expires_on < today)) return
    await mutate(async () => {
      if (demo) setData(prev => ({ ...prev, attendance: exists ? prev.attendance.filter(a => a.member_id !== member.id || a.attended_on !== today) : [...prev.attendance, { member_id: member.id, attended_on: today }] }))
      else {
        const result = exists ? await supabase.from('gym_attendance').delete().eq('member_id', member.id).eq('attended_on', today).select('member_id').single() : await supabase.from('gym_attendance').insert({ member_id: member.id, attended_on: today }).select('member_id').single()
        if (result.error) throw result.error
      }
    }, exists ? 'Check-in removed.' : 'Attendance marked.')
  }
  const contact = (phone: string) => demo ? <span>{phone}</span> : <a className="hover:underline" href={'tel:' + phone}>{phone}</a>
  return <>
    {demo && <div className="mb-6 rounded-xl border border-neon-green/40 bg-neon-green/5 p-4 text-sm text-zinc-300"><strong className="text-neon-green">Interactive demo.</strong> Sample records only. Changes last until you leave or reload this page; no data is stored or sent. Do not enter real member information.</div>}
    <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{([
      ['Active memberships', metrics.active, Users],
      ['Expiring in 7 days', metrics.expiring, Clock],
      ['New enquiries', metrics.newLeads, Inbox],
      ['Today’s check-ins', metrics.attended, CalendarDays],
    ] as const).map(([label, value, Icon]) => <div key={label} className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 sm:p-5"><Icon className="mb-4 text-neon-green" size={21}/><p className="text-xs text-zinc-400">{label}</p><p className="mt-1 font-oswald text-3xl font-bold">{hasData ? value : '—'}</p></div>)}</div>
    <div className="mb-5 flex flex-wrap gap-2 border-b border-zinc-800 pb-4">
      {(['enquiries', 'members', 'attendance', 'messages'] as const).map(t => <button key={t} onClick={() => changeTab(t)} aria-pressed={tab === t} className={`rounded-lg px-3 py-2.5 text-sm font-bold capitalize ${tab === t ? 'bg-neon-green text-black' : 'text-zinc-400 hover:bg-zinc-900 hover:text-white'}`}>{t}</button>)}
      {!demo && <button onClick={() => void load()} disabled={loading || busy} className="ml-auto rounded-lg p-2 text-zinc-400 hover:text-neon-green" aria-label="Refresh gym data"><RefreshCw size={19} className={loading ? 'animate-spin' : ''}/></button>}
    </div>
    {error && <p role="alert" className="mb-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
    {notice && <p role="status" className="mb-4 rounded-lg bg-neon-green/10 p-3 text-sm text-neon-green">{notice}</p>}
    {loading && <p role="status" className="mb-4 text-sm text-zinc-400">Loading gym records…</p>}
    {hasData && <div className={panel}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-oswald text-2xl font-bold uppercase">{tab === 'enquiries' ? 'Trial and membership requests' : tab === 'members' ? 'Membership register' : tab === 'attendance' ? 'Attendance · ' + dateLabel(today) : 'Contact messages'}</h2>
        {tab === 'members' && <button onClick={() => createMember()} className="flex items-center gap-2 rounded-lg bg-neon-green px-4 py-2.5 text-sm font-bold text-black"><Plus size={17}/> Add member</button>}
      </div>
      {tab === 'members' && editor && <MemberForm key={editor.id ?? 'new'} member={editor} onSave={saveMember} onClose={() => setEditor(null)} busy={busy} demo={demo}/>}
      <div className="mb-5 flex flex-wrap gap-3">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-zinc-700 bg-black px-3"><Search size={17} className="shrink-0 text-zinc-500"/><input aria-label="Search records" className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none" placeholder="Search records" value={search} onChange={e => setSearch(e.target.value)}/></label>
        {tab === 'enquiries' && <select aria-label="Filter enquiries" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-lg border border-zinc-700 bg-black px-3 text-sm"><option value="all">All statuses</option>{leadStatuses.map(s => <option key={s} value={s}>{statusLabels[s]}</option>)}</select>}
        {tab === 'members' && <select aria-label="Filter memberships" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-lg border border-zinc-700 bg-black px-3 text-sm"><option value="all">All memberships</option>{['Active', 'Expiring soon', 'Expired', 'Upcoming'].map(s => <option key={s}>{s}</option>)}</select>}
      </div>
      {tab === 'enquiries' && <div className="space-y-3">{leads.length === 0 ? <p className="py-8 text-center text-sm text-zinc-500">No matching enquiries.</p> : leads.map(l => <article key={l.id} className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-zinc-800 p-4">
        <div className="min-w-0"><h3 className="font-bold">{l.name}</h3><p className="mt-1 break-words text-sm text-zinc-400">{contact(l.phone)} {l.email && '· ' + l.email}</p><p className="mt-2 text-xs text-neon-green">{l.kind === 'trial' ? 'Trial visit' : 'Membership enquiry'} · {planLabel(l.plan)}</p><p className="mt-1 text-xs text-zinc-500">{l.preferred_date ? 'Requested: ' + dateLabel(l.preferred_date) : 'Received: ' + dateLabel(l.created_at)}</p></div>
        <div className="flex flex-wrap items-center gap-2"><select aria-label={'Status for ' + l.name} disabled={busy} value={l.status} className="rounded-lg border border-zinc-700 bg-black p-2 text-xs" onChange={e => void updateLead(l.id, e.target.value as LeadStatus)}>{leadStatuses.map(s => <option key={s} value={s}>{statusLabels[s]}</option>)}</select><button disabled={busy} onClick={() => createMember(l)} className={action}>Add as member</button><button disabled={busy} onClick={() => void remove('leads', l.id)} className={action}>Delete</button></div>
      </article>)}</div>}
      {tab === 'members' && <div className="space-y-3">{members.length === 0 ? <p className="py-8 text-center text-sm text-zinc-500">No matching members.</p> : members.map(m => { const state = membershipState(m, today); return <article key={m.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-800 p-4"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold">{m.name}</h3><span className={`rounded-full px-2 py-1 text-[11px] ${state === 'Expired' ? 'bg-red-500/10 text-red-300' : state === 'Expiring soon' ? 'bg-amber-500/10 text-amber-300' : 'bg-neon-green/10 text-neon-green'}`}>{state}</span></div><p className="mt-1 text-sm text-zinc-400">{contact(m.phone)} · {planLabel(m.plan)}</p><p className="mt-2 text-xs text-zinc-500">{dateLabel(m.starts_on)} – {dateLabel(m.expires_on)}</p></div><div className="flex gap-2"><button disabled={busy} className={action} onClick={() => setEditor(m)}>Edit / renew</button><button disabled={busy} className={action} onClick={() => void remove('members', m.id)}>Delete</button></div></article> })}</div>}
      {tab === 'attendance' && <div className="space-y-3">{members.length === 0 ? <p className="py-8 text-center text-sm text-zinc-500">No members yet. Add members in the membership register.</p> : members.map(m => { const checked = data.attendance.some(a => a.member_id === m.id && a.attended_on === today); const eligible = m.starts_on <= today && m.expires_on >= today; return <article className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 p-4" key={m.id}><div><h3 className="font-bold">{m.name}</h3><p className="mt-1 text-xs text-zinc-400">{membershipState(m, today)}</p></div><button disabled={busy || (!checked && !eligible)} aria-pressed={checked} className={`flex items-center gap-2 ${action} ${checked ? 'border-neon-green/60 text-neon-green' : ''}`} onClick={() => void toggleAttendance(m)}>{checked ? <><Check size={16}/> Checked in · Undo</> : eligible ? 'Mark present' : 'Membership not active'}</button></article> })}</div>}
      {tab === 'messages' && <div className="space-y-3">{data.messages.filter(m => matches(m.name, m.email)).length === 0 ? <p className="py-8 text-center text-sm text-zinc-500">No matching contact messages.</p> : data.messages.filter(m => matches(m.name, m.email)).map(m => <article key={m.id} className="rounded-xl border border-zinc-800 p-4"><div className="flex flex-wrap justify-between gap-3"><div><h3 className="font-bold">{m.name}</h3><a href={'mailto:' + m.email} className="break-all text-xs text-neon-green">{m.email}</a><p className="mt-1 text-xs text-zinc-500">{dateLabel(m.created_at)}</p></div><button disabled={busy} className={action} onClick={() => void remove('messages', m.id)}>Delete</button></div><p className="mt-4 whitespace-pre-wrap break-words text-sm text-zinc-300">{m.message}</p></article>)}</div>}
    </div>}
  </>
}

export function OwnerPortal({ onLogin, demo }: { onLogin: () => void; demo: boolean }) {
  const { user, loading, signOut } = useAuth()
  const [authorization, setAuthorization] = useState<{ id: string; allowed: boolean; error: boolean } | null>(null)
  const [retry, setRetry] = useState(0)
  const id = user?.id
  useEffect(() => {
    if (demo || !id) return
    let alive = true
    supabase.from('gym_owners').select('user_id').eq('user_id', id).maybeSingle().then(({ data, error }) => {
      if (alive) setAuthorization({ id, allowed: !!data && !error, error: !!error })
    }, () => { if (alive) setAuthorization({ id, allowed: false, error: true }) })
    return () => { alive = false }
  }, [id, demo, retry])
  const allowed = authorization?.id === id && authorization?.allowed
  return <main className="min-h-screen bg-deep-black px-4 py-8 text-white sm:px-6">
    <div className="mx-auto max-w-6xl">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3"><a href="#home" className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-300 hover:text-neon-green"><ArrowLeft size={18}/> Back to fitness website</a>{user && !demo && <button onClick={() => void signOut()} className={action}><LogOut className="mr-1 inline" size={15}/> Sign out</button>}</div>
      <div className="mb-8 flex items-center gap-3"><div className="rounded-xl border border-neon-green/30 bg-neon-green/10 p-3 text-neon-green"><ShieldCheck size={29}/></div><div><p className="text-xs uppercase tracking-widest text-zinc-400">{gymConfig.name}</p><h1 className="font-oswald text-4xl font-bold uppercase">Gym owner <span className="text-neon-green">dashboard</span></h1></div></div>
      {demo ? (gymConfig.demo ? <Dashboard demo/> : <p>Demo mode is unavailable on this live gym website.</p>) : loading ? <p role="status" className="text-zinc-400">Checking your session…</p> : !user ? <div className={panel}><h2 className="font-oswald text-2xl font-bold uppercase">Owner access</h2><p className="my-4 text-sm text-zinc-400">Sign in with the account authorized by the gym administrator. Regular member accounts cannot access gym records.</p><button onClick={onLogin} className="rounded-lg bg-neon-green px-5 py-3 text-sm font-bold text-black">Owner sign in</button>{gymConfig.demo && <a href="#owner-demo" className="ml-4 inline-block py-3 text-sm font-bold text-neon-green underline">Explore sample dashboard</a>}</div> : authorization?.id !== id ? <p role="status" className="text-zinc-400">Verifying owner access…</p> : allowed ? <Dashboard key={id} demo={false}/> : <div className={panel}><h2 className="font-oswald text-2xl font-bold uppercase">{authorization?.error ? 'Owner access unavailable' : 'Owner access required'}</h2><p className="my-4 text-sm text-zinc-400">{authorization?.error ? 'Check your Supabase configuration and owner migration.' : 'This account is not authorized to manage the gym. Ask the database administrator to grant access.'}</p>{authorization?.error && <button onClick={() => setRetry(n => n + 1)} className={action}>Retry</button>}{gymConfig.demo && <a href="#owner-demo" className="ml-3 text-sm font-bold text-neon-green underline">View sample dashboard</a>}</div>}
    </div>
  </main>
}
