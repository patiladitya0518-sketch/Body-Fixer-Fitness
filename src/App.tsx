import { useEffect, useState } from 'react';
import { Navigation } from './components/Navigation';
import { Hero } from './components/Hero';
import { Workouts } from './components/Workouts';
import { DietPlans } from './components/DietPlans';
import { Remedies } from './components/Remedies';
import { Contact } from './components/Contact';
import { WaterTracker } from './components/WaterTracker';
import { CalorieCalculator } from './components/CalorieCalculator';
import { FitBot } from './components/FitBot';
import { MyPlans } from './components/MyPlans';
import { GymMembership } from './components/GymMembership';
import { OwnerPortal } from './components/OwnerPortal';
import { gymConfig } from './lib/gymConfig';
import { AuthModal } from './components/AuthModal';
import { useAuth } from './context/AuthContext';
import { useSavedPlans } from './hooks/useSavedPlans';

function App() {
  const { user, authOpen, requestSignIn, closeSignIn } = useAuth();
  const { cancelPending } = useSavedPlans();
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const update = () => setHash(window.location.hash);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  useEffect(() => {
    document.title = gymConfig.name + ' | Fitness & Gym Membership';
    if (hash === '#owner' || hash === '#owner-demo') window.scrollTo(0, 0);
    else if (hash) requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
  }, [hash]);
  const owner = hash === '#owner' || hash === '#owner-demo';


  return (
    <div className="min-h-screen bg-deep-black text-white">
      {owner ? <OwnerPortal key={hash} demo={hash === '#owner-demo'} onLogin={requestSignIn} /> : <>
      <Navigation onLogin={requestSignIn} />
      <main>
        <Hero />
        <GymMembership />
        <Workouts />
        <DietPlans />
        <Remedies />
        <CalorieCalculator />
        <WaterTracker />
        <FitBot />
        {user && <MyPlans />}
        <Contact />
      </main>
      <footer className="border-t border-zinc-800 px-5 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-sm text-zinc-400">
          <span>{gymConfig.name} {gymConfig.demo && '· Sales demo'}</span>
          <div className="flex flex-wrap items-center gap-4">
            <a href="#membership" className="hover:text-neon-green">Memberships</a>
            <a href="#trial" className="hover:text-neon-green">Request a trial</a>
            <a href="#owner" className="hover:text-neon-green">Owner portal</a>
            {gymConfig.demo && <a href="#owner-demo" className="text-neon-green hover:underline">Dashboard demo</a>}
          </div>
        </div>
      </footer>
      </>}
      <AuthModal isOpen={authOpen} onClose={() => { cancelPending(); closeSignIn(); }} onAuthenticated={closeSignIn} />
    </div>
  );
}

export default App;
