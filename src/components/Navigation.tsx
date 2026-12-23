import { useState } from 'react';
import { Menu, X, Dumbbell, LogIn, LogOut } from 'lucide-react';
import { gymConfig } from '../lib/gymConfig';
import { useAuth } from '../context/AuthContext';

type Props = { onLogin: () => void };
const links = [['Home', '#home'], ['Memberships', '#membership'], ['Workouts', '#workouts'], ['Nutrition', '#diet'], ['Fitness tools', '#calculator'], ['Contact', '#contact']];

export function Navigation({ onLogin }: Props) {
  const [open, setOpen] = useState(false);
  const { user, signOut } = useAuth();
  return <header className="sticky top-0 z-50 border-b border-white/10 bg-black/85 backdrop-blur-xl">
    <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
      <a href="#home" className="flex min-w-0 shrink-0 items-center gap-2 font-oswald text-2xl font-bold uppercase">{gymConfig.logo ? <img src={gymConfig.logo} alt="" className="h-9 w-9 rounded-lg object-contain" /> : <span className="text-neon-green"><Dumbbell /></span>} <span className="max-w-[185px] truncate text-lg sm:max-w-[230px] sm:text-xl">{gymConfig.name}</span></a>
      <div className="hidden shrink-0 items-center gap-3 lg:flex xl:gap-5">{[...links, ...(user ? [['My Plans', '#my-plans']] : [])].map(([label, href]) => <a key={href} href={href} className="text-xs font-bold uppercase tracking-wider text-zinc-300 transition hover:text-neon-green">{label}</a>)}</div>
      <div className="hidden shrink-0 items-center gap-3 lg:flex"><a href="#trial" className="rounded-lg border border-neon-green/60 px-3 py-2 text-xs font-bold text-neon-green">Request trial</a>{user ? <button onClick={() => void signOut()} className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-4 py-2 text-sm"><LogOut size={16} /> Sign out</button> : <button onClick={onLogin} className="inline-flex items-center gap-2 rounded-lg bg-neon-green px-4 py-2 text-sm font-bold text-black"><LogIn size={16} /> Sign in</button>}</div>
      <button aria-expanded={open} aria-label="Toggle menu" onClick={() => setOpen(!open)} className="lg:hidden">{open ? <X /> : <Menu />}</button>
    </nav>
    {open && <div className="border-t border-zinc-800 bg-black p-5 lg:hidden">{[...links, ...(user ? [['My Plans', '#my-plans']] : [])].map(([label, href]) => <a key={href} href={href} onClick={() => setOpen(false)} className="block py-3 text-sm uppercase text-zinc-200">{label}</a>)}<a href="#trial" onClick={() => setOpen(false)} className="block py-3 text-sm font-bold text-neon-green">Request a trial</a><a href="#owner" onClick={() => setOpen(false)} className="block py-3 text-sm text-zinc-300">Owner portal</a>{user ? <button onClick={() => void signOut()} className="py-3 text-sm text-neon-green">Sign out</button> : <button onClick={onLogin} className="py-3 text-sm text-neon-green">Sign in</button>}</div>}
  </header>;
}
