import { Link } from 'react-router-dom';

const sections = [
  {
    title: 'Our Commitment',
    body: 'LuxuryStay Hospitality is committed to ensuring digital accessibility for people with disabilities. We are continually improving the user experience for everyone and applying the relevant accessibility standards.',
  },
  {
    title: 'Conformance Status',
    body: 'The Web Content Accessibility Guidelines (WCAG) 2.1 defines requirements for designers and developers to improve accessibility for people with disabilities. It defines three levels of conformance: Level A, Level AA, and Level AAA. This website is <strong>partially conformant</strong> with <strong>WCAG 2.1 Level AA</strong>. Partially conformant means that some parts of the content do not fully meet the accessibility standard.',
  },
  {
    title: 'Compatibility',
    body: 'This website is designed to be compatible with the following assistive technologies and browsers:',
    list: [
      '<strong>Screen readers:</strong> NVDA 2023+, JAWS 2023+, VoiceOver (iOS 17+, macOS 14+), TalkBack (Android 13+)',
      '<strong>Browsers:</strong> Chrome 120+, Firefox 115+, Safari 16+, Edge 120+',
      '<strong>Zoom:</strong> Up to 200% without loss of content or function',
      '<strong>High contrast:</strong> Windows High Contrast Mode, macOS Increase Contrast',
      '<strong>Reduced motion:</strong> Respects <code>prefers-reduced-motion</code> system setting',
    ],
  },
  {
    title: 'Known Limitations',
    body: 'Despite our best efforts, there may be some limitations. Below are known issues:',
    list: [
      '<strong>Third-party payment widget (Stripe Checkout):</strong> Opens in a new tab; focus management returns to this site after payment, but the external page is governed by Stripe\'s accessibility.',
      '<strong>PDF invoices:</strong> Generated server-side; older invoices (pre-2024) may lack full tag structure.',
      '<strong>Map embeds:</strong> Location maps on Contact page use third-party embeds with limited keyboard navigation.',
      '<strong>Live chat widget:</strong> Not currently implemented; if added, will be evaluated for WCAG AA.',
    ],
    trailing: 'We review these quarterly and work with vendors to improve.',
  },
  {
    title: 'Accessibility Features Implemented',
    list: [
      'Semantic HTML5 structure with proper heading hierarchy (h1 → h2 → h3)',
      'Skip to main content link (press <kbd>Tab</kbd> on page load)',
      'Visible focus indicators on all interactive elements (3px brass outline)',
      'ARIA labels and roles on complex components (modals, dropdowns, steppers)',
      'Form validation with inline error messages announced via <code>role="alert"</code>',
      'Color contrast ratios meeting WCAG AA for text (4.5:1) and UI components (3:1)',
      'Responsive design supporting 320px–1920px viewports without horizontal scrolling',
      'Keyboard-operable custom components (Select, Modal, Date pickers, Stepper)',
      'Reduced motion support — animations disabled when <code>prefers-reduced-motion: reduce</code>',
      'High contrast mode support — enhanced borders and contrast when <code>prefers-contrast: high</code>',
      'Alt text on all informative images; decorative images marked <code>alt=""</code>',
      'Language attribute on page (<code>lang="en"</code>)',
    ],
  },
  {
    title: 'Testing Methodology',
    body: 'Accessibility is evaluated through:',
    list: [
      'Automated testing: axe-core, WAVE, Lighthouse CI on every build',
      'Manual testing: Keyboard-only navigation, screen reader verification (NVDA, VoiceOver)',
      'Zoom testing: 200% browser zoom, 400% text-only zoom',
      'Color blindness simulation: Protanopia, Deuteranopia, Tritanopia',
    ],
    trailing: 'Last full audit: <strong>February 2026</strong> (internal, WCAG 2.1 AA checklist).',
  },
  {
    title: 'Feedback & Contact',
    body: 'We welcome your feedback on the accessibility of this website. Please let us know if you encounter barriers:',
    list: [
      '<strong>Email:</strong> <a href="mailto:accessibility@luxurystay.com">accessibility@luxurystay.com</a>',
      '<strong>Phone:</strong> <a href="tel:+6560218800">+65 6021 8800</a> (ask for Accessibility Coordinator)',
      '<strong>Post:</strong> LuxuryStay Hospitality, 1 Conservatory Row, Marine Quarter, Singapore',
    ],
    trailing: 'We aim to respond within <strong>5 business days</strong>.',
  },
  {
    title: 'Formal Complaints',
    body: 'If you are not satisfied with our response, you may have the right to file a complaint with the relevant regulatory body in your jurisdiction (e.g., PDPC Singapore, ICO UK, ADA USA).',
  },
  {
    title: 'Related Policies',
    items: [
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms of Service', href: '/terms' },
      { label: 'Contact Us', href: '/contact' },
    ],
  },
];

export default function Accessibility() {
  return (
    <div className="legal-page on-light">
      <div className="container container--narrow">
        <p className="eyebrow"><span className="rule" style={{ width: 40 }} /> Accessibility</p>
        <h1 className="legal-page__title">Accessibility Statement</h1>
        <p className="legal-page__lede">Our commitment to an inclusive experience for every guest.</p>
        <div className="legal-page__body">
          {sections.map((s) => (
            <section key={s.title}>
              <h2>{s.title}</h2>
              {s.body && <p dangerouslySetInnerHTML={{ __html: s.body }} />}
              {s.list && (
                <ul>
                  {s.list.map((item, i) => (
                    <li key={i} dangerouslySetInnerHTML={{ __html: item }} />
                  ))}
                </ul>
              )}
              {s.items && (
                <ul>
                  {s.items.map((item, i) => (
                    <li key={i}><Link to={item.href} className="link-underline">{item.label}</Link></li>
                  ))}
                </ul>
              )}
              {s.trailing && <p dangerouslySetInnerHTML={{ __html: s.trailing }} />}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}