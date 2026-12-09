import Shell from '../components/Shell'

const UPDATED = 'December 8, 2026'
const EMAIL = 'networkxanadu@gmail.com'

function Legal({ title, children }) {
  return (
    <Shell>
      <article className="deep legal">
        <header className="deep-hero legal-hero">
          <a href="/" className="deep-back" data-cursor="hover">← Back to Xanadu</a>
          <h1 className="display center">{title}</h1>
          <p className="legal-date center">Last updated {UPDATED}</p>
        </header>
        <div className="wrap legal-body">
          {children}
          <p className="legal-q">Questions? <a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
        </div>
      </article>
    </Shell>
  )
}

export function Privacy() {
  return (
    <Legal title="Privacy Policy">
      <p>Xanadu ("we") connects Seekers with retreat spaces (Containers) and guides (Facilitators). This policy explains what we collect, why, and the choices you have. It covers dreamxanadu.com and the Xanadu app.</p>
      <h2>What we collect</h2>
      <ul>
        <li><b>Account details:</b> your email address and, if you sign in with Google or Apple, your name (and, with Google, your profile photo) from that account. With Apple you can choose to hide your email; we then receive a private relay address.</li>
        <li><b>What you share when you join or apply:</b> your name, the stay you designed, and for Containers and Facilitators, your space or practice details, trainings, references, phone number and where you heard about us.</li>
        <li><b>Profile details you add</b> later in the app: photo, region, practices, what you're seeking and offerings.</li>
        <li><b>Messages</b> you send to other members or to the Xanadu team.</li>
        <li><b>Your location</b>, only if you tap Use my location or Near me. It's used on your device to show what's close by on the map and calendar. It isn't saved by Xanadu and is never shown to other members.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To run your account and tell you about what’s new on Xanadu.</li>
        <li>To review Container and Facilitator applications. AI may help, but a person makes every decision.</li>
        <li>To match Seekers with spaces and experiences. An AI model reads what you write about what you're seeking and finds the best fits. Your words are not sold or used to advertise to you.</li>
        <li>To keep Xanadu safe, including acting on reports and blocks.</li>
      </ul>
      <h2>Who we share it with</h2>
      <p>We don't sell your information. We use trusted providers to run Xanadu: Supabase (database, sign-in and storage), Vercel (hosting), Resend (email), and Google or Apple if you choose to sign in with them. They process data only to provide their service to us.</p>
      <h2>Listings and recommendations</h2>
      <p>The Gatherings calendar and local recommendations include details about organizers, spaces and businesses (names, what they offer, where, and public links). Event listings also show the organizer's contact details (such as a phone or WhatsApp number, or an email) as they appear on the event's flyer or public post, so you know who to reach out to and can contact the organizer directly. Anyone listed can ask us to see, correct or remove their details at {EMAIL}.</p>
      <h2>Your choices</h2>
      <ul>
        <li>Ask us at any time to see, correct or delete what you've shared. Write to {EMAIL}.</li>
        <li>Once the app is open: edit your profile, hide yourself from Community, block or report any member, and delete your account and all your data yourself from your profile.</li>
      </ul>
      <h2>Changes</h2>
      <p>If we change this policy, we'll update the date above and tell you by email when the change matters.</p>
    </Legal>
  )
}

export function Terms() {
  return (
    <Legal title="Terms of Service">
      <p>By using dreamxanadu.com or the Xanadu app, including browsing Gatherings, or by creating an account, you agree to these terms.</p>
      <h2>Who can use Xanadu</h2>
      <p>You must be 18 or older and give accurate information about yourself, your space or your practice.</p>
      <h2>Hosts</h2>
      <ul>
        <li>Containers and Facilitators are independent. They are responsible for their spaces, offerings, safety, permits and insurance.</li>
        <li>Hosts agree to hold space with care and honesty and to make no medical claims or guaranteed outcomes.</li>
        <li>Xanadu reviews hosts before they're listed but does not guarantee any space, offering or person.</li>
      </ul>
      <h2>Community and messages</h2>
      <ul>
        <li>Be kind. No harassment, hate, spam, or pressure of any kind.</li>
        <li>Meet in public and use your own judgment when meeting people through Xanadu.</li>
        <li>We may remove content or accounts that break these terms.</li>
      </ul>
      <h2>Gatherings and community listings</h2>
      <ul>
        <li>The Gatherings calendar lists events run by independent organizers, spaces and studios. Most listings are gathered from what organizers share publicly or in Nosara community groups, or are submitted by the community. Unless a listing says it is from a verified host, Xanadu has not reviewed the organizer or the event.</li>
        <li>Xanadu does not run, host or supervise these events and is not a party to anything you arrange with an organizer. Organizers are responsible for their events, safety, permits, prices and refunds.</li>
        <li>Dates, times, prices and details can change or be wrong. Check with the organizer before you go.</li>
        <li>You take part at your own risk and use your own judgment, especially for physical, emotional, ceremonial or intimate practices.</li>
        <li>Organizers: if a listing is yours and you'd like it corrected, claimed or removed, use the link on the event page or write to {EMAIL}. We act on requests promptly.</li>
        <li>Flyers and photos belong to their owners and are shown to promote their events. Owners can ask us to take them down at any time.</li>
      </ul>
      <h2>Local recommendations</h2>
      <ul>
        <li>"Looking for something else?" shows people and businesses the Nosara community has recommended. It reflects what community members said, not an endorsement or review by Xanadu.</li>
        <li>Where a recommendation includes a phone number, WhatsApp, email or website that the business or person shares publicly, we show it so you can contact them directly.</li>
        <li>If you're listed and want your listing changed or removed, write to {EMAIL}.</li>
      </ul>
      <h2>Volunteer exchanges and bookings</h2>
      <p>Arrangements are between you and the host. Agree on hours, stay and expectations in writing before you travel.</p>
      <h2>Wellbeing</h2>
      <p>Nothing on Xanadu is medical advice. Talk to a doctor before any practice that could affect your health.</p>
      <h2>Liability</h2>
      <p>Xanadu is provided "as is". To the extent the law allows, we aren't liable for what happens at spaces or experiences found through Xanadu.</p>
      <h2>Changes</h2>
      <p>We may update these terms. If you keep using Xanadu after a change, you accept the new terms.</p>
    </Legal>
  )
}
