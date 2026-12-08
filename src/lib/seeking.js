// What a Seeker can be seeking: the app's alignment types ("What are you seeking?" in the app's setup and You page),
// grouped the same way as "Design your stay". Labels must match the app's CATEGORIES (xanadu-app src/events.ts)
// so the picks land in their profile (profiles.prefs) and drive their matches.
export const SEEK_FAMILIES = [
  { label: 'Move', types: ['Yoga', 'Pilates & mobility', 'Acro & aerial', 'Ecstatic dance', 'Dance & movement', 'Contact improv', 'Martial arts', 'Surf & ocean'] },
  { label: 'Still & heal', types: ['Meditation', 'Breathwork', 'Sound healing', 'Healing & bodywork', 'Ice bath & sauna'] },
  { label: 'Inner work', types: ['Shadow & inner child', 'Family constellations', 'Somatic & embodied', 'Tantra & relating'] },
  { label: 'Gather', types: ["Women's", "Men's", 'Cacao & ceremony', 'Moon gatherings', 'Music & jams', 'Community gatherings', 'Festivals & parties'] },
  { label: 'Create & learn', types: ['Art & creativity', 'Writing', 'Theater & improv', 'Workshops & trainings', 'Retreats', 'Spanish & languages'] },
  { label: 'Family & nature', types: ['Kids & family', 'Nature & adventure', 'Permaculture & garden', 'Volunteering'] },
]

// "Design your stay" answers → the app's "How would you like to take part?" (profiles.lifestyle)
const LENGTH = {
  'Less than 5 hours': 'A class or session', '1 night': 'A weekend', 'A weekend': 'A weekend',
  'A week or two': '1–3 weeks', 'A month or more': 'A month or more', 'A season': 'A season', 'Make it home': 'Community living',
}
const WORK = { 'Work remotely': 'Work remotely', 'Volunteer exchange': 'Volunteer exchange', 'Just be': 'Just be, no work' }

/** Everything a Seeker told us on the website, in the shape their profile keeps. */
export function joinAnswers(s) {
  return {
    prefs: s.seeking || [],
    lifestyle: [LENGTH[s.length], WORK[s.work]].filter(Boolean),
    seeking: (s.words || '').trim().slice(0, 2000),
    region: (s.region || '').trim().slice(0, 120),
    about: (s.about || '').trim().slice(0, 1500),
  }
}
