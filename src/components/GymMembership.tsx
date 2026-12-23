import { useState } from 'react'
import { ArrowRight, CalendarDays, CheckCircle2, Clock, MapPin, MessageCircle } from 'lucide-react'
import { gymConfig } from '../lib/gymConfig'
import { formatMoney, indiaDate, membershipPlans, normalizePhone, validPhone } from '../lib/gym'
import { supabase } from '../lib/supabase'

const inputClass = 'mt-2 w-full rounded-lg border border-zinc-700 bg-black p-3 text-white focus:border-neon-green focus:outline-none'
type Kind = 'trial' | 'membership'

export function GymMembership() {
  const [kind, setKind] = useState<Kind>('trial')
  const [plan, setPlan] = useState('undecided')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ success: boolean; text: string } | null>(null)
  function choosePlan(id: string) {
    setPlan(id); setKind('membership'); setNotice(null)
    document.getElementById('trial')?.scrollIntoView({ behavior: 'smooth' })
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const name = String(data.get('name') ?? '').trim()
    const phone = normalizePhone(String(data.get('phone') ?? ''))
    const email = String(data.get('email') ?? '').trim()
    const preferredDate = kind === 'trial' ? String(data.get('date') ?? '') : ''
    setNotice(null)
    if (name.length < 2 || !validPhone(phone) || (preferredDate && preferredDate < indiaDate())) {
      setNotice({ success: false, text: 'Please enter a valid name, phone number and future trial date.' }); return
    }
    if (gymConfig.demo) {
      setNotice({ success: true, text: 'Demo completed. No personal information was saved or sent. In live mode the gym owner receives this request.' })
      form.reset(); setPlan('undecided'); return
    }
    setBusy(true)
    try {
      const { error } = await supabase.from('gym_enquiries').insert({ name, phone, email: email || null, plan, kind, preferred_date: preferredDate || null })
      if (error) throw error
      setNotice({ success: true, text: 'Request received. The gym team will contact you to confirm availability and next steps.' })
      form.reset(); setPlan('undecided')
    } catch {
      setNotice({ success: false, text: 'We couldn’t submit your request. Please try again or contact the gym directly.' })
    } finally { setBusy(false) }
  }
  return <>
    <section id="membership" className="border-y border-zinc-800 bg-zinc-950 px-5 py-20">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div><p className="mb-3 text-xs font-bold uppercase tracking-[.25em] text-neon-green">Train with us</p><h2 className="font-oswald text-4xl font-bold uppercase md:text-6xl">Find your <span className="text-neon-green">membership</span></h2></div>
          <p className="max-w-sm text-sm leading-6 text-zinc-400">{gymConfig.demo ? 'Example packages and prices for the gym-owner demo. Final offers are set by each gym.' : 'Explore membership options and enquire about joining. The gym will confirm the price, facilities and availability.'}</p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {membershipPlans.map((p) => {
            const price = gymConfig.demo ? (gymConfig.prices[p.id] ?? p.demoPrice) : gymConfig.prices[p.id]
            return <article key={p.id} className={`flex flex-col rounded-2xl border bg-black p-7 ${p.id === 'quarterly' ? 'border-neon-green/60' : 'border-zinc-800'}`}>
              <h3 className="font-oswald text-3xl font-bold uppercase">{p.name}</h3>
              <p className="mt-4 font-oswald text-5xl font-bold text-neon-green">{price === null ? 'Enquire' : formatMoney(price)}</p>
              <p className="mt-2 text-xs text-zinc-400">{p.months} {p.months === 1 ? 'month' : 'months'} {gymConfig.demo ? '· Sample price' : 'membership'}</p>
              <p className="my-5 text-sm leading-6 text-zinc-300">{p.description}</p>
              <ul className="mb-7 space-y-3 text-sm text-zinc-400">
                {['Digital workout library', 'Member fitness tools', 'Membership support'].map(item => <li className="flex items-center gap-2" key={item}><CheckCircle2 size={16} className="shrink-0 text-neon-green" />{item}</li>)}
              </ul>
              <button onClick={() => choosePlan(p.id)} className="mt-auto flex items-center justify-between rounded-lg border border-neon-green/60 px-4 py-3 text-sm font-bold text-neon-green transition hover:bg-neon-green hover:text-black">Enquire now <ArrowRight size={17} /></button>
            </article>
          })}
        </div>
      </div>
    </section>
    <section id="trial" className="px-5 py-20">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[.9fr_1.1fr]">
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[.25em] text-neon-green">Take the first step</p>
          <h2 className="font-oswald text-5xl font-bold uppercase md:text-6xl">Come train<br /> <span className="text-neon-green">with us.</span></h2>
          <p className="mt-5 max-w-lg leading-7 text-zinc-400">Request a gym visit or enquire about a membership. The gym team can confirm your preferred date and answer questions before you join.</p>
          <div className="mt-8 space-y-5 text-sm text-zinc-300">
            {gymConfig.address && <a className="flex items-start gap-3 hover:text-neon-green" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gymConfig.address)}`}><MapPin className="shrink-0 text-neon-green" size={20}/><span>{gymConfig.address}<br/><span className="text-xs text-neon-green">View directions</span></span></a>}
            {gymConfig.hours && <p className="flex items-start gap-3"><Clock className="shrink-0 text-neon-green" size={20}/>{gymConfig.hours}</p>}
            {gymConfig.whatsapp && <a className="inline-flex items-center gap-2 rounded-lg border border-neon-green px-4 py-3 font-bold text-neon-green hover:bg-neon-green/10" href={`https://wa.me/${gymConfig.whatsapp}?text=${encodeURIComponent('Hi, I would like to enquire about a gym membership.')}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={20}/> Chat on WhatsApp</a>}
            {!gymConfig.address && gymConfig.demo && <p className="flex gap-3"><MapPin className="shrink-0 text-neon-green" size={20}/> Nashik, Maharashtra · Demo branding</p>}
          </div>
        </div>
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8">
          <h3 className="flex items-center gap-2 font-oswald text-2xl font-bold uppercase"><CalendarDays className="text-neon-green"/> Request a visit</h3>
          {gymConfig.demo && <p className="rounded-lg border border-zinc-700 bg-zinc-900 p-3 text-xs text-zinc-300">Demo form only — use sample information, not real contact details.</p>}
          <div className="grid grid-cols-2 gap-2">
            {(['trial', 'membership'] as const).map(option => <button type="button" key={option} aria-pressed={kind === option} onClick={() => { setKind(option); setNotice(null) }} className={`rounded-lg border px-2 py-3 text-xs font-bold sm:text-sm ${kind === option ? 'border-neon-green bg-neon-green/10 text-neon-green' : 'border-zinc-700 text-zinc-300'}`}>{option === 'trial' ? 'Trial visit' : 'Membership enquiry'}</button>)}
          </div>
          <label className="block text-sm text-zinc-400">Full name<input name="name" autoComplete="name" className={inputClass} required minLength={2} maxLength={100}/></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm text-zinc-400">Phone<input name="phone" autoComplete="tel" type="tel" className={inputClass} required maxLength={24}/></label>
            <label className="block text-sm text-zinc-400">Email (optional)<input name="email" autoComplete="email" type="email" maxLength={254} className={inputClass}/></label>
          </div>
          <label className="block text-sm text-zinc-400">Interested in<select value={plan} onChange={e => setPlan(e.target.value)} className={inputClass}><option value="undecided">Not decided yet</option>{membershipPlans.map(p => <option value={p.id} key={p.id}>{p.name}</option>)}</select></label>
          {kind === 'trial' && <label className="block text-sm text-zinc-400">Preferred visit date<input name="date" className={inputClass} type="date" min={indiaDate()} required/></label>}
          <label className="flex items-start gap-2 text-xs leading-5 text-zinc-400"><input required type="checkbox" className="mt-1 accent-neon-green"/> {gymConfig.demo ? 'I understand this is a demo and no information will be sent.' : 'I agree that the gym may use these contact details to respond to my request.'}</label>
          <button disabled={busy} className="w-full rounded-lg bg-neon-green py-3 font-bold text-black disabled:opacity-50">{busy ? 'Submitting…' : gymConfig.demo ? 'Try demo request' : 'Send request'}</button>
          {notice && <p role="status" className={`rounded-lg p-3 text-sm ${notice.success ? 'bg-neon-green/10 text-neon-green' : 'bg-red-500/10 text-red-300'}`}>{notice.text}</p>}
        </form>
      </div>
    </section>
  </>
}
