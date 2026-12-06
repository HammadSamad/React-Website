const sections = [
  {
    title: '1. Bookings and amendments',
    body: 'A reservation is confirmed when we issue a confirmation code. You may amend or cancel a booking subject to the cancellation policy shown at the time of booking. No-show and late-cancellation charges may apply as displayed during check-in flow and stated on your confirmation.',
  },
  {
    title: '2. Payment',
    body: 'Payments are due as indicated on your invoice. Accepted methods are cash, card, bank transfer, and online payment. We use secure payment processing and never store your full card details on our systems.',
  },
  {
    title: '3. House rules',
    body: 'Guests are expected to conduct themselves with consideration for other guests and our property. The hotel may decline or end a stay that breaches these rules, in line with local regulations, without refund where permitted.',
  },
  {
    title: '4. Personal property',
    body: 'We exercise reasonable care with guest property but are not liable for loss or damage to valuables kept in guest rooms unless deposited with our staff and receipted. Safety-deposit boxes are available.',
  },
  {
    title: '5. Accounts and conduct',
    body: 'Registering an account is governed by this agreement. You are responsible for keeping your login credentials confidential and for activity carried out under your account. Automated scraping or abuse of the reservation system is prohibited.',
  },
  {
    title: '6. Our data practices',
    body: 'Our use of personal data is described in our Privacy Policy, which forms part of these terms. By using this site and our services you agree to that processing.',
  },
  {
    title: '7. Changes to these terms',
    body: 'We may update these terms from time to time. Material changes will be reflected on this page, and continued use of the site after changes constitutes acceptance.',
  },
  {
    title: '8. Contact',
    body: 'Questions about these terms should be directed to our front desk or the contact details published on this website.',
  },
];

export default function TermsOfService() {
  return (
    <div className="legal-page on-light">
      <div className="container container--narrow">
        <p className="eyebrow"><span className="rule" style={{ width: 40 }} /> Legal</p>
        <h1 className="legal-page__title">Terms of Service</h1>
        <p className="legal-page__lede">Last updated: September 2026. These terms govern your use of the LuxuryStay website, account services, and hotel bookings.</p>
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