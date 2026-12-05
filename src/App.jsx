import Shell from './components/Shell'
import Hero from './sections/Hero'
import Living from './sections/Living'
import Why from './sections/Why'
import Pillars from './sections/Pillars'
import { OpenToAll, Members } from './sections/Offerings'
import DesignStay from './sections/DesignStay'
import Paths from './sections/Paths'
import Founding from './sections/Founding'
import LivingNetwork from './sections/LivingNetwork'
import Places from './sections/Places'
import AppShowcase from './sections/AppShowcase'
import Join from './sections/Join'
import Closing from './sections/Closing'

// The story, in order: feel it → what's on this week (the gatherings lead) → why it exists → what it is → what members get → what makes it different →
// try it → who it's for → how it grows → where → what's coming → who we need first → join → close
export default function App() {
  return (
    <Shell home>
      <Hero />
      <OpenToAll />
      <Why />
      <Living />
      <Members />
      <Pillars />
      <DesignStay />
      <Paths />
      <LivingNetwork />
      <Places />
      <AppShowcase />
      <Founding />
      <Join />
      <Closing />
    </Shell>
  )
}
