import React from 'react';
import { Link } from 'react-router-dom';
import { Apple, Camera, Globe, Music2, Play, Send } from 'lucide-react';

const SOCIAL_LINKS = [
  { name: 'Facebook', icon: Globe, href: 'https://facebook.com' },
  { name: 'Instagram', icon: Camera, href: 'https://instagram.com' },
  { name: 'YouTube', icon: Play, href: 'https://youtube.com' },
  { name: 'TikTok', icon: Music2, href: 'https://tiktok.com' },
  { name: 'Telegram', icon: Send, href: 'https://telegram.org' },
];

export const Footer: React.FC = () => (
  <footer className="border-t border-[#303847]/70 bg-[#0c0e13] text-[#e2e2e9]">
    <div className="container-main pb-8 pt-12 sm:pt-16">
      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-8">
        <div className="space-y-5 lg:col-span-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E50914] font-heading-display text-sm font-extrabold text-white shadow-[0_0_16px_rgba(229,9,20,0.45)]">
              CB
            </span>
            <span className="font-heading-display text-lg font-extrabold uppercase tracking-tight text-[#e2e2e9]">
              Cine<span className="text-[#E50914]">Book</span>
            </span>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#94a3b8]">
            Pioneering high-contrast obsidian auditorium experiences, precision seat reservations, and seamless cinematic journeys powered by state-of-the-art projection technology.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <span className="inline-flex items-center gap-2 rounded-lg border border-[#303847] bg-[#1e1f25] px-3 py-1.5 text-[11px] font-semibold text-[#e2e2e9]">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Box Office &amp; Bakong KHQR
            </span>
          </div>
          {/* Payment Partners */}
          <section aria-labelledby="payment-title" className="pt-2">
            <h2 id="payment-title" className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#94a3b8]">
              Accepted Payment Methods
            </h2>
            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xl font-black tracking-tight">
              <span className="text-sm font-bold text-[#0083a9]">
                ABA&apos;<i className="font-black text-[#18a9d1]">PAYWAY</i>
              </span>
              <span className="text-sm font-black italic text-[#1e72b8]">VISA</span>
              <span className="relative flex h-5 w-8 items-center">
                <span className="absolute left-0 h-5 w-5 rounded-full bg-[#ef1b2d]" />
                <span className="absolute left-3 h-5 w-5 rounded-full bg-[#f79e1b] opacity-95" />
              </span>
              <span className="rounded border border-[#E50914]/40 bg-[#E50914]/15 px-2 py-0.5 text-[11px] font-bold text-[#ffb4aa]">
                KHQR
              </span>
            </div>
          </section>
        </div>

        <FooterColumn
          title="Auditoriums"
          links={[
            { name: 'Find a cinema', to: '/cinemas' },
            { name: 'Now showing', to: '/movies' },
            { name: 'Coming soon', to: '/coming-soon' },
            { name: 'Food & Drinks', to: '/fnb' },
          ]}
        />
        <FooterColumn
          title="Member Services"
          links={[
            { name: 'Prestige Membership', to: '/membership' },
            { name: 'Promotions & Offers', to: '/promotion' },
            { name: 'My Tickets & History', to: '/history' },
            { name: 'Account Settings', to: '/settings' },
          ]}
        />

        {/* Apps & Socials */}
        <div className="space-y-6">
          <div>
            <h2 className="font-heading-display text-sm font-bold text-[#e2e2e9]">Support &amp; Apps</h2>
            <p className="mt-1 mb-3 text-xs text-[#94a3b8]">
              Concierge: <span className="text-[#e2e2e9]">+855 23 888 999</span>
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="#download"
                aria-label="Download on the App Store"
                className="inline-flex items-center gap-2 rounded-xl border border-[#303847] bg-[#1a1b21] px-3 py-1.5 text-white transition-all hover:border-[#f9bc45]/50 hover:bg-[#282a2f]"
              >
                <Apple className="h-4 w-4 shrink-0 fill-current" />
                <div className="text-left">
                  <span className="block text-[8px] uppercase leading-none tracking-wider text-[#94a3b8]">
                    Download on the
                  </span>
                  <span className="block text-xs font-bold leading-tight">App Store</span>
                </div>
              </a>

              <a
                href="#download"
                aria-label="Get it on Google Play"
                className="inline-flex items-center gap-2 rounded-xl border border-[#303847] bg-[#1a1b21] px-3 py-1.5 text-white transition-all hover:border-[#f9bc45]/50 hover:bg-[#282a2f]"
              >
                <Play className="h-4 w-4 shrink-0 fill-current text-emerald-400" />
                <div className="text-left">
                  <span className="block text-[8px] uppercase leading-none tracking-wider text-[#94a3b8]">
                    GET IT ON
                  </span>
                  <span className="block text-xs font-bold leading-tight">Google Play</span>
                </div>
              </a>
            </div>
          </div>

          <div>
            <h2 className="font-heading-display text-sm font-bold text-[#e2e2e9]">Follow Us</h2>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {SOCIAL_LINKS.map(({ name, icon: Icon, href }) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={name}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#303847] bg-[#1a1b21] text-[#e2e2e9] transition-all duration-200 hover:border-[#E50914] hover:bg-[#E50914] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#303847]/70 pt-6 text-xs text-[#94a3b8] md:flex-row">
        <p>&copy; {new Date().getFullYear()} CineBook &amp; Legend Cinema Group. All rights reserved.</p>
        <div className="flex flex-wrap items-center gap-5 text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
          <span>Zone: Asia/Phnom_Penh (UTC+7)</span>
          <span className="text-[#f9bc45]">Encrypted Checkout</span>
        </div>
      </div>
    </div>
  </footer>
);

function FooterColumn({ title, links }: { title: string; links: Array<{ name: string; to: string }> }) {
  return (
    <nav aria-label={`${title} footer links`}>
      <h2 className="text-sm font-bold text-foreground">{title}</h2>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.name}>
            <Link
              to={link.to}
              className="text-xs text-muted-foreground transition hover:text-[var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            >
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
