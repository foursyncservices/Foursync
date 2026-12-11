import { Link } from 'react-router-dom';
import { PageHero } from '../components/Sections.jsx';
import { config } from '../config.js';

// Keep these in step with how the site really works. If analytics, cookies, payments
// or a different form service are added, update the privacy policy.
const UPDATED = '11 December 2026';

const Mail = () => <a href={`mailto:${config.email}`}>{config.email}</a>;
const Phone = () => <a href={`tel:${config.phoneLink}`}>{config.phone}</a>;

function Page({ title, intro, children }) {
  return (
    <>
      <PageHero eyebrow="Legal" title={title} text={intro} crumb={title} />
      <section className="section legal-page">
        <div className="container">
          <p className="updated">Last updated: {UPDATED}</p>
          {children}
          <h2>Contact us</h2>
          <p>{config.brand}<br />Email: <Mail /><br />Phone: <Phone /></p>
        </div>
      </section>
    </>
  );
}

export function Privacy() {
  return (
    <Page title="Privacy Policy" intro="What we collect when you use this website, why, and the choices you have.">
      <p>This policy explains how {config.brand} (“we”, “us”) handles personal information collected through this website.</p>

      <h2>What we collect</h2>
      <p>When you send a booking request, we receive what you enter in the form:</p>
      <ul>
        <li>Company name and your name</li>
        <li>Email address and phone number</li>
        <li>Site address and size</li>
        <li>The services you need, how often, your preferred date and time</li>
        <li>Anything you write in the notes box</li>
      </ul>
      <p>If you call, email or message us on WhatsApp, we also receive what you tell us; WhatsApp handles those chats under its own privacy policy. Please do not send ID numbers, bank details or other sensitive information through the website.</p>

      <h2>How we use it</h2>
      <ul>
        <li>To reply to your request and prepare a quote</li>
        <li>To arrange and carry out the services you book</li>
        <li>To keep business, accounting and legal records</li>
      </ul>
      <p>By sending the booking form you consent to this use. We do not sell your information or use it for advertising.</p>

      <h2>Who else handles it</h2>
      <ul>
        <li><b>FormSubmit</b> delivers the booking form to our email inbox.</li>
        <li><b>Our email and website hosting providers</b> store our messages and serve this website. Hosting providers keep technical logs, such as IP address and browser type.</li>
        <li><b>Google Fonts</b> supplies the typefaces, so your browser contacts Google when a page loads.</li>
        <li><b>Our teams and service partners</b>, only as far as needed to do your job.</li>
        <li><b>Authorities</b>, when the law requires it.</li>
      </ul>
      <p>Some of these providers may process information outside India.</p>

      <h2>Cookies</h2>
      <p>This website does not set its own cookies and does not use advertising or analytics tracking.</p>

      <h2>How long we keep it</h2>
      <p>We keep your information only as long as we need it for the purposes above or as the law requires, then delete it.</p>

      <h2>Your rights</h2>
      <p>You can ask to see, correct or delete your personal information, withdraw your consent, or raise a complaint about how we handle it, including under India’s data protection law. Write to <Mail /> and we will respond. Withdrawing consent may mean we can no longer provide a service.</p>

      <h2>Security</h2>
      <p>The website is served over HTTPS and we limit who can see your details. No method of sending or storing information is completely secure.</p>

      <h2>Children</h2>
      <p>Our services are for businesses and adults. We do not knowingly collect information from anyone under 18.</p>

      <h2>Changes</h2>
      <p>We may update this policy. The date above shows the latest version.</p>
    </Page>
  );
}

export function Terms() {
  return (
    <Page title="Terms of Use" intro="The terms that apply when you use this website and send us a request.">
      <p>By using this website you agree to these terms. If you do not agree, please do not use it.</p>

      <h2>Booking requests</h2>
      <p>Sending the booking form is a request for a quote. It is not a confirmed booking or a contract. A booking is confirmed only when we agree the work, price and date with you.</p>

      <h2>Prices and estimates</h2>
      <p>Figures shown by the price estimator and elsewhere on this website are indicative only. The price that applies is the one in your written quote, including any taxes and conditions stated there.</p>

      <h2>Changes, cancellations and payment</h2>
      <p>Payment, rescheduling, cancellation and refund terms are set out in your quote or service agreement. If those differ from these terms, the quote or agreement applies. This website does not take payments.</p>

      <h2>Your responsibilities</h2>
      <p>Please give accurate information, have the authority to book work at the site you name, and do not misuse the website or try to disrupt it.</p>

      <h2>Website content</h2>
      <p>The {config.brand} name and logo, and the text and design of this website, belong to us or our licensors and may not be copied for commercial use without permission. Photographs are for illustration.</p>

      <h2>Liability</h2>
      <p>We try to keep the website accurate and available, but we do not guarantee that it is free of errors or interruptions. To the extent the law allows, we are not liable for indirect loss arising from use of the website. Liability for services we carry out is governed by your quote or service agreement.</p>

      <h2>Law</h2>
      <p>These terms are governed by the laws of India, and disputes are subject to the courts of India.</p>

      <h2>Privacy</h2>
      <p>Our <Link to="/privacy">Privacy Policy</Link> explains how we handle your information.</p>
    </Page>
  );
}
