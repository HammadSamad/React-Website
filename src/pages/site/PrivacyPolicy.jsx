const sections = [
  {
    title: '1. What we collect',
    body: 'When you book a stay, create an account, or request a service, we collect the information you provide — your name, email address, phone number, billing address, and preferences. We also record booking details such as check-in and check-out dates, room type, and special requests, along with the operational records those bookings generate (invoices, payments, housekeeping and maintenance requests).',
  },
  {
    title: '2. How we use your data',
    body: 'We use your data to manage your reservations, process payments, coordinate in-stay services, send booking confirmations and receipts, and improve the experience we deliver. Where you ask us to, we email invoices and confirmations to you. We never sell your personal data.',
  },
  {
    title: '3. Legal basis',
    body: 'We process your data to perform the contract you enter into when you book (Article 6(1)(b) GDPR), to meet legal and accounting obligations (Article 6(1)(c)), and on the basis of your consent where you provide preferences or marketing choices (Article 6(1)(a)).',
  },
  {
    title: '4. Cookies and similar technologies',
    body: 'Essential cookies are used to keep you signed in, protect your account, and maintain your booking session. These are necessary for the site to function and do not require consent. We only use analytics or advertising cookies after you choose "Accept all" in the cookie banner. You can change your choice at any time by clearing your browser storage.',
  },
  {
    title: '5. Who we share data with',
    body: 'We share only what is required to deliver your stay: payment processors to settle invoices, and our staff so they can prepare your room and welcome you. We do not share your data with third parties for their own marketing.',
  },
  {
    title: '6. How long we keep data',
    body: 'Booking and accounting records are retained for as long as required by financial regulations. Personal profile data is kept while your account is active. When you request erasure we delete your account and personal data, and anonymise business records so they can no longer be linked to you.',
  },
  {
    title: '7. Your rights',
    body: 'You can access the data we hold about you, correct it, and request its deletion. From your account page you can download a copy of your personal data at any time and request complete erasure of your account. To exercise these or other rights, contact us at the address below.',
  },
  {
    title: '8. Data protection contact',
    body: 'Your Data Protection Officer can be reached by writing to our front desk or emailing the address shown on this website. We respond to all requests within one month as required by law.',
  },
];

export default function PrivacyPolicy() {
  return (
    <div className="legal-page on-light">
      <div className="container container--narrow">
        <p className="eyebrow"><span className="rule" style={{ width: 40 }} /> Legal</p>
        <h1 className="legal-page__title">Privacy Policy</h1>
        <p className="legal-page__lede">Last updated: September 2026. This policy explains how LuxuryStay Hospitality collects, uses, and protects your personal data.</p>
        <div className="legal-page__body">
          {sections.map((s) => (
            <section key={s.title}>
              <h2>{s.title}</h2>
              <p>{s.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}