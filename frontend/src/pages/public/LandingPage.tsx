import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { AccidentCartoonVideo } from '../../components/AccidentCartoonVideo';
import { BrandLogo } from '../../components/BrandLogo';
import { FollowText } from '../../components/FollowText';
import { ThemeToggle } from '../../components/ThemeToggle';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const LIVE_PHOTOS = [
  {
    caption: 'Damaged car photo',
    alt: 'Front-end collision damage on vehicle',
    src: 'https://images.unsplash.com/photo-1738238703655-4eef1ed13d01?auto=format&fit=crop&w=1000&q=80',
  },
  {
    caption: 'Vehicle inspection photo',
    alt: 'Technician inspecting open engine bay of vehicle',
    src: 'https://images.unsplash.com/photo-1771340012378-3c86cb649193?auto=format&fit=crop&w=1000&q=80',
  },
  {
    caption: 'Repair workshop photo',
    alt: 'Automotive workshop interior with hydraulic service lifts',
    src: 'https://images.unsplash.com/photo-1792793176006-a7b35e29c7e1?auto=format&fit=crop&w=1000&q=80',
  },
];

const HERO_NAV_LINKS = [
  { label: 'Overview', href: '#top' },
  { label: 'How it works', href: '#how-a-claim-moves' },
  { label: 'For officers', href: '#for-officers' },
  { label: 'Documents', href: '#from-damage-to-repair' },
  { label: 'Privacy', href: '#privacy' },
];

const HERO_STATS = [
  { value: '04', unit: 'stages', label: 'Policy to settlement' },
  { value: '100', unit: '%', label: 'Private S3 vault' },
  { value: '24/7', unit: '', label: 'Live claim tracking' },
];

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className="h-[13px] w-[13px]"
      aria-hidden="true"
    >
      <path d="M3 11 11 3M5 3h6v6" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="currentColor" className="h-[13px] w-[13px]" aria-hidden="true">
      <path d="M4.5 2.8v8.4L11.2 7z" />
    </svg>
  );
}

// Round icon holder inside hero pills; turns 45deg when its parent link is hovered
function Dot({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <span
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full transition-transform duration-500 ease-soft group-hover:rotate-45 ${
        light ? 'bg-[#f2f6f8] text-[#04111c]' : 'bg-[#04111c] text-[#f2f6f8]'
      }`}
    >
      {children}
    </span>
  );
}

function RingEmblem() {
  return (
    <svg viewBox="0 0 32 32" fill="none" className="h-[30px] w-[30px] shrink-0" aria-hidden="true">
      <circle cx="16" cy="16" r="15" stroke="currentColor" strokeOpacity=".5" />
      <path
        d="M6 18c3.3 0 3.3-3 6.6-3s3.3 3 6.6 3 3.3-3 6.8-3"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M9 22.5c2.4 0 2.4-2 4.8-2s2.4 2 4.8 2 2.4-2 4.9-2"
        stroke="currentColor"
        strokeOpacity=".55"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LandingPage() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const barRef = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // Write cartoon film loop progress straight to DOM element so zero React re-renders occur per frame
  const onProgress = useCallback((p: number) => {
    if (barRef.current) {
      barRef.current.style.width = `${(p * 100).toFixed(2)}%`;
    }
  }, []);

  // Close mobile fullscreen menu with Escape or desktop resize
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 900) setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // Unauthenticated clicks ALWAYS route strictly through /login first
  const fileClaimPath = !user
    ? '/login'
    : user.role === 'CUSTOMER'
      ? '/customer/submit-claim'
      : getRoleHomePath(user.role);

  const trackClaimPath = !user
    ? '/login'
    : user.role === 'CUSTOMER'
      ? '/customer/tracking'
      : getRoleHomePath(user.role);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    showToast({
      variant: 'info',
      title: 'Logged out',
      description: 'Your server session has been closed securely.',
    });
    navigate('/');
  };

  return (
    <div id="top" className="min-h-screen bg-[#E6EEF5] text-[#061829] transition-colors dark:bg-[#0B0F17] dark:text-[#F8FAFC]">
      {/* FULL-SCREEN DEEP NAVY HERO WITH CARTOON ROAD ACCIDENT ANIMATION */}
      <section
        className="relative isolate h-screen min-h-[560px] overflow-hidden bg-[#04111c] text-[#f2f6f8] supports-[height:100svh]:h-svh"
        aria-label="InsureFlow digital vehicle claims platform"
      >
        <AccidentCartoonVideo onProgress={onProgress} />

        {/* Glass Pill Overlay Header */}
        <header
          className="absolute inset-x-0 top-0 z-[5] flex items-center justify-between gap-4"
          style={{
            padding:
              'calc(22px + env(safe-area-inset-top, 0px)) var(--side-r) 22px var(--side-l)',
          }}
        >
          <a
            href="#top"
            className="flex animate-rise items-center gap-2.5 text-[26px] tracking-[.01em] text-[#f2f6f8]"
            style={{ fontFamily: 'var(--font-serif-display)' }}
            aria-label="InsureFlow home"
          >
            <RingEmblem />
            InsureFlow.
          </a>

          <nav
            className="glass-hero hidden animate-rise gap-1 rounded-full p-[5px] min-[901px]:flex"
            style={{ animationDelay: '.2s' }}
            aria-label="Main"
          >
            {HERO_NAV_LINKS.map((item, idx) => (
              <a
                key={item.label}
                href={item.href}
                aria-current={idx === 0 ? 'page' : undefined}
                className={`rounded-full px-4 py-[9px] text-[13px] font-medium tracking-[.02em] transition-colors duration-300 hover:bg-[#f2f6f8] hover:text-[#04111c] ${
                  idx === 0 ? 'bg-[#f2f6f8] text-[#04111c]' : 'text-[#f2f6f8]/[.76]'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Upper Sign in / Sign up / Log out + Dark theme Controls */}
          <div
            className="hidden animate-rise items-center gap-2.5 min-[901px]:flex"
            style={{ animationDelay: '.35s' }}
          >
            <ThemeToggle compact />

            {user ? (
              <>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="glass-hero inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium text-[#f2f6f8] transition hover:bg-white/15"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Log out
                </button>
                <Link
                  to={getRoleHomePath(user.role)}
                  className="group inline-flex items-center gap-2.5 rounded-full bg-[#f2f6f8] py-1.5 pr-1.5 pl-[18px] text-[13px] font-semibold whitespace-nowrap text-[#04111c] transition-transform duration-500 ease-soft hover:-translate-y-0.5"
                >
                  Open Portal
                  <Dot>
                    <ArrowIcon />
                  </Dot>
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/officer/login"
                  className="glass-hero rounded-full px-3.5 py-2 text-[13px] font-medium whitespace-nowrap text-[#f2f6f8] transition hover:bg-white/15"
                >
                  Officer sign in
                </Link>
                <Link
                  to="/register"
                  className="glass-hero rounded-full px-3.5 py-2 text-[13px] font-medium whitespace-nowrap text-[#f2f6f8] transition hover:bg-white/15"
                >
                  Sign up
                </Link>
                <Link
                  to="/login"
                  className="group inline-flex items-center gap-2.5 rounded-full bg-[#f2f6f8] py-1.5 pr-1.5 pl-[18px] text-[13px] font-semibold whitespace-nowrap text-[#04111c] transition-transform duration-500 ease-soft hover:-translate-y-0.5"
                >
                  Customer sign in
                  <Dot>
                    <ArrowIcon />
                  </Dot>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Controls (< 900px) */}
          <div className="flex items-center gap-2 min-[901px]:hidden">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              className="glass-hero relative z-[6] h-11 w-11 rounded-full"
            >
              <i
                className={`absolute right-[13px] left-[13px] h-[1.6px] bg-[#f2f6f8] transition-all duration-500 ease-soft ${
                  menuOpen ? 'top-[21.5px] rotate-45' : 'top-[18px]'
                }`}
              />
              <i
                className={`absolute right-[13px] left-[13px] h-[1.6px] bg-[#f2f6f8] transition-all duration-500 ease-soft ${
                  menuOpen ? 'top-[21.5px] -rotate-45' : 'top-[25px]'
                }`}
              />
            </button>
          </div>
        </header>

        {/* Full-screen Navy Mobile Menu (< 900px) */}
        <div
          aria-hidden={!menuOpen}
          className={`fixed inset-0 z-[4] flex flex-col justify-center gap-2 bg-[#04111c]/[.95] backdrop-blur-[20px] transition-all duration-500 ease-soft min-[901px]:hidden ${
            menuOpen ? 'visible opacity-100' : 'invisible opacity-0'
          }`}
          style={{ padding: '100px var(--side-r) 40px var(--side-l)' }}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('a')) setMenuOpen(false);
          }}
        >
          {HERO_NAV_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              tabIndex={menuOpen ? 0 : -1}
              style={{ fontFamily: 'var(--font-serif-display)' }}
              className="text-[clamp(36px,9.5vw,52px)] leading-[1.08] text-[#f2f6f8]"
            >
              {item.label}
            </a>
          ))}

          <div className="mt-4 flex flex-col gap-2 border-t border-[#f2f6f8]/15 pt-5">
            {user ? (
              <>
                <Link
                  to={getRoleHomePath(user.role)}
                  tabIndex={menuOpen ? 0 : -1}
                  style={{ fontFamily: 'var(--font-serif-display)' }}
                  className="text-[clamp(32px,8.5vw,44px)] leading-[1.1] italic text-[#cfeef2]"
                >
                  Open Portal
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  tabIndex={menuOpen ? 0 : -1}
                  className="mt-2 inline-flex w-fit items-center gap-2 rounded-full border border-[#f2f6f8]/25 px-5 py-2.5 text-sm font-semibold text-[#f2f6f8]"
                >
                  <LogOut className="h-4 w-4" />
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  tabIndex={menuOpen ? 0 : -1}
                  style={{ fontFamily: 'var(--font-serif-display)' }}
                  className="text-[clamp(32px,8.5vw,44px)] leading-[1.1] italic text-[#cfeef2]"
                >
                  Customer sign in
                </Link>
                <Link
                  to="/register"
                  tabIndex={menuOpen ? 0 : -1}
                  style={{ fontFamily: 'var(--font-serif-display)' }}
                  className="text-[clamp(32px,8.5vw,44px)] leading-[1.1] text-[#f2f6f8]/85"
                >
                  Sign up
                </Link>
                <Link
                  to="/officer/login"
                  tabIndex={menuOpen ? 0 : -1}
                  style={{ fontFamily: 'var(--font-serif-display)' }}
                  className="text-[clamp(32px,8.5vw,44px)] leading-[1.1] text-[#f2f6f8]/85"
                >
                  Officer sign in
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Top Right Telemetry Coordinates Badge */}
        <p
          className="absolute z-[3] m-0 hidden animate-rise text-right text-[11px] leading-[1.9] tracking-[.18em] text-[#f2f6f8]/[.68] uppercase min-[901px]:block"
          style={{
            top: 'calc(104px + env(safe-area-inset-top, 0px))',
            right: 'var(--side-r)',
            animationDelay: '.5s',
          }}
          aria-label="Platform telemetry"
        >
          CLAIM PIPELINE
          <b className="block font-medium tracking-[.14em] text-[#f2f6f8]">
            4-STAGE LIVE
          </b>
          S3 VAULT + REDIS
        </p>

        {/* Top Left Editorial Serif Headline (kept exact wording + FollowText) */}
        <div
          className="absolute z-[3]"
          style={{
            left: 'var(--side-l)',
            right: 'var(--side-r)',
            top: 'calc(clamp(88px, 12vh, 122px) + env(safe-area-inset-top, 0px))',
          }}
        >
          <span
            className="inline-flex animate-rise items-center gap-2.5 text-[11.5px] tracking-[.2em] text-[#cfeef2] uppercase before:h-px before:w-7 before:bg-current"
            style={{ animationDelay: '.2s' }}
          >
            Digital motor claims · Policy to payout
          </span>
          <h1
            className="m-0 mt-4 animate-rise font-normal leading-[.95] tracking-[-.02em] text-[clamp(38px,min(5.6vw,8.5vh),88px)]"
            style={{
              fontFamily: 'var(--font-serif-display)',
              animationDelay: '.35s',
            }}
          >
            <FollowText
              text="Your car is damaged."
              radius={170}
              maxShift={4}
              maxRotate={5}
            />
            <br />
            <em className="italic text-[#cfeef2]">
              <FollowText
                text="Here’s what happens next."
                radius={170}
                maxShift={4}
                maxRotate={5}
              />
            </em>
          </h1>
        </div>

        {/* Bottom Copy, Pill CTAs & 3-Stat Bar */}
        <div
          className="absolute z-[3] flex items-end justify-between gap-8 max-[900px]:flex-col max-[900px]:items-start max-[900px]:gap-7"
          style={{
            left: 'var(--side-l)',
            right: 'var(--side-r)',
            bottom: 'calc(clamp(28px, 6vh, 62px) + env(safe-area-inset-bottom, 0px))',
          }}
        >
          <div className="min-w-0 max-w-[460px]">
            <p
              className="m-0 animate-rise text-[clamp(15px,1.2vw,17px)] leading-relaxed text-[#f2f6f8]/[.74] [@media(max-height:640px)]:hidden"
              style={{ animationDelay: '.5s' }}
            >
              File your motor claim online and see who has it, what’s done and what you need to do.
            </p>
            <div
              className="mt-[28px] flex animate-rise flex-wrap gap-3"
              style={{ animationDelay: '.65s' }}
            >
              <Link
                to={fileClaimPath}
                state={!user ? { from: '/customer/submit-claim' } : undefined}
                className="group inline-flex items-center gap-3 rounded-full bg-[#f2f6f8] py-[7px] pr-[7px] pl-[22px] text-sm font-semibold whitespace-nowrap text-[#04111c] transition-transform duration-500 ease-soft hover:-translate-y-0.5 max-[520px]:text-[13px]"
              >
                File a claim
                <Dot>
                  <ArrowIcon />
                </Dot>
              </Link>
              <Link
                to={trackClaimPath}
                state={!user ? { from: '/customer/tracking' } : undefined}
                className="glass-hero group inline-flex items-center gap-3 rounded-full py-[7px] pr-[22px] pl-[7px] text-sm font-semibold whitespace-nowrap text-[#f2f6f8] transition-transform duration-500 ease-soft hover:-translate-y-0.5 max-[520px]:text-[13px]"
              >
                <Dot light>
                  <PlayIcon />
                </Dot>
                Track a claim
              </Link>
            </div>
          </div>

          {/* Right Architecture Stats + Video Loop Progress Bar */}
          <div
            className="flex shrink-0 animate-rise flex-col items-end gap-[22px] max-[900px]:w-full max-[900px]:items-start"
            style={{ animationDelay: '.8s' }}
          >
            <div className="flex gap-[clamp(24px,3vw,48px)] max-[900px]:w-full">
              {HERO_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="min-w-[112px] border-t border-[#f2f6f8]/[.18] pt-3.5 max-[1100px]:min-w-[96px] max-[900px]:min-w-0 max-[900px]:flex-1"
                >
                  <b
                    className="block text-[clamp(34px,3.4vw,52px)] leading-none font-normal text-[#f2f6f8] tabular-nums"
                    style={{ fontFamily: 'var(--font-serif-display)' }}
                  >
                    {stat.value}
                    {stat.unit && (
                      <small className="ml-1 font-sans text-[13px] tracking-[.04em] text-[#f2f6f8]/[.68]">
                        {stat.unit}
                      </small>
                    )}
                  </b>
                  <span className="mt-2 block text-xs text-[#f2f6f8]/[.68]">{stat.label}</span>
                </div>
              ))}
            </div>

            <div
              className="flex items-center gap-3.5 text-xs tracking-[.16em] text-[#f2f6f8]/[.68] tabular-nums max-[520px]:hidden"
              aria-hidden="true"
            >
              <b className="font-medium text-[#f2f6f8]">01</b>
              <span className="relative h-0.5 w-[140px] overflow-hidden rounded-sm bg-[#f2f6f8]/[.18]">
                <i ref={barRef} className="absolute inset-y-0 left-0 w-0 bg-[#f2f6f8]" />
              </span>
              03
            </div>
          </div>
        </div>
      </section>

      {/* Smooth tonal coastal-blue transition connecting the #04111c hero video to Light theme */}
      <div className="h-12 bg-gradient-to-b from-[#04111c] via-[#0A2237]/75 to-[#E6EEF5] dark:from-[#04111c] dark:to-[#0D111A]" />

      {/* BELOW THE FOLD: Coastal Ice-Blue Light Theme / Obsidian Dark Theme */}
      <section
        id="how-a-claim-moves"
        className="border-b border-[#C6D6E5] bg-[#E6EEF5] py-16 sm:py-20 dark:border-[#1E293B] dark:bg-[#0D111A]"
      >
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-4">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#061829] sm:text-3xl dark:text-[#F8FAFC]">
              <FollowText text="How a claim moves" radius={160} maxShift={4} maxRotate={5} />
            </h2>
          </div>

          <div className="divide-y divide-[#C6D6E5] border-y border-[#C6D6E5] lg:col-span-8 dark:divide-[#1E293B] dark:border-[#1E293B]">
            {[
              {
                title: '1. We check your policy',
                desc: 'Your cover must be active on the date of the incident.',
              },
              {
                title: '2. You add documents',
                desc: 'Photos, repair estimate and FIR, as images or PDFs.',
              },
              {
                title: '3. An officer reviews',
                desc: 'You see the approved amount and the officer’s remarks.',
              },
              {
                title: '4. Payment is made',
                desc: 'Track the reference. Payments in this demo are simulated.',
              },
            ].map((row) => (
              <div
                key={row.title}
                className="grid gap-2 py-5 sm:grid-cols-12 sm:items-center"
              >
                <p className="text-sm font-bold text-[#061829] sm:col-span-4 sm:text-[15px] dark:text-[#F8FAFC]">
                  {row.title}
                </p>
                <p className="text-sm leading-relaxed text-[#354E67] sm:col-span-8 sm:text-[15px] dark:text-[#94A3B8]">
                  {row.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section: From damage to repair (Verified Live Photos) */}
      <section
        id="from-damage-to-repair"
        className="bg-[#EFF5FA] py-16 sm:py-20 dark:bg-[#0B0F17]"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#061829] sm:text-3xl dark:text-[#F8FAFC]">
            <FollowText text="From damage to repair" radius={160} maxShift={4} maxRotate={5} />
          </h2>

          <div className="mt-7 grid gap-6 sm:grid-cols-3">
            {LIVE_PHOTOS.map((photo) => (
              <figure
                key={photo.caption}
                className="group overflow-hidden rounded-lg border border-[#C6D6E5] bg-[#F5F9FC] shadow-sm dark:border-[#1E293B] dark:bg-[#131B2E]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#D9E5F0] dark:bg-[#1E293B]">
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <figcaption className="bg-[#F5F9FC] px-4 py-3.5 text-center text-sm font-semibold text-[#0B2239] dark:bg-[#131B2E] dark:text-[#CBD5E1]">
                  {photo.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Section: Policyholder vs Officer */}
      <section
        id="for-officers"
        className="border-t border-[#C6D6E5] bg-[#E6EEF5] py-14 dark:border-[#1E293B] dark:bg-[#0D111A]"
      >
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#061829] sm:text-3xl dark:text-[#F8FAFC]">
              If you hold a policy
            </h2>
            <p className="mt-1.5 text-sm text-[#354E67] sm:text-[15px] dark:text-[#94A3B8]">
              Everything about your claim in one place.
            </p>
            <div className="mt-5 divide-y divide-[#C6D6E5] border-y border-[#C6D6E5] dark:divide-[#1E293B] dark:border-[#1E293B]">
              {[
                'Check remaining cover before filing',
                'Upload files and watch their progress',
                'Answer requests for more documents',
              ].map((line) => (
                <p
                  key={line}
                  className="py-3.5 text-sm text-[#0B2239] sm:text-[15px] dark:text-[#E2E8F0]"
                >
                  {line}
                </p>
              ))}
            </div>
            <Link
              to="/register"
              className="mt-6 inline-block rounded-md bg-[#0B2A4A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#123D68] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
            >
              Create account
            </Link>
          </div>

          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#061829] sm:text-3xl dark:text-[#F8FAFC]">
              If you review claims
            </h2>
            <p className="mt-1.5 text-sm text-[#354E67] sm:text-[15px] dark:text-[#94A3B8]">
              Work the queue without switching screens.
            </p>
            <div className="mt-5 divide-y divide-[#C6D6E5] border-y border-[#C6D6E5] dark:divide-[#1E293B] dark:border-[#1E293B]">
              {[
                'See which claims await verification',
                'Compare policy, vehicle and evidence',
                'Retry a failed payment safely',
              ].map((line) => (
                <p
                  key={line}
                  className="py-3.5 text-sm text-[#0B2239] sm:text-[15px] dark:text-[#E2E8F0]"
                >
                  {line}
                </p>
              ))}
            </div>
            <Link
              to="/officer/login"
              className="mt-6 inline-block rounded-md border border-[#A8BED3] bg-[#F5F9FC] px-5 py-3 text-sm font-semibold text-[#061829] transition hover:bg-[#E1ECF5] dark:border-[#334155] dark:bg-[#131B2E] dark:text-white dark:hover:bg-[#1E293B]"
            >
              Officer sign in
            </Link>
          </div>
        </div>
      </section>

      {/* Section: What happens to your documents */}
      <section
        id="privacy"
        className="border-t border-[#C6D6E5] bg-[#EFF5FA] py-14 dark:border-[#1E293B] dark:bg-[#0B0F17]"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#061829] sm:text-3xl dark:text-[#F8FAFC]">
            What happens to your documents
          </h2>

          <div className="mt-6 divide-y divide-[#C6D6E5] border-y border-[#C6D6E5] dark:divide-[#1E293B] dark:border-[#1E293B]">
            <div className="grid gap-2 py-5 sm:grid-cols-12 sm:items-center">
              <p className="text-sm font-bold text-[#061829] sm:col-span-4 sm:text-[15px] dark:text-[#F8FAFC]">
                Stored privately
              </p>
              <p className="text-sm text-[#354E67] sm:col-span-8 sm:text-[15px] dark:text-[#94A3B8]">
                Files open only through links that expire quickly.
              </p>
            </div>
            <div className="grid gap-2 py-5 sm:grid-cols-12 sm:items-center">
              <p className="text-sm font-bold text-[#061829] sm:col-span-4 sm:text-[15px] dark:text-[#F8FAFC]">
                Every change recorded
              </p>
              <p className="text-sm text-[#354E67] sm:col-span-8 sm:text-[15px] dark:text-[#94A3B8]">
                Each status update is kept in the claim history.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Oceanic Deep-Navy CTA Banner harmonizing with hero */}
      <section className="bg-gradient-to-r from-[#04111c] via-[#0B2A4A] to-[#133F6E] py-12 text-[#f2f6f8]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            <FollowText text="Ready to file?" radius={160} maxShift={4} maxRotate={5} />
          </h2>
          <Link
            to={fileClaimPath}
            state={!user ? { from: '/customer/submit-claim' } : undefined}
            className="rounded-md bg-[#cfeef2] px-6 py-3 text-sm font-semibold text-[#04111c] transition hover:bg-white"
          >
            File a claim
          </Link>
        </div>
      </section>

      {/* Editorial Footer */}
      <footer className="border-t border-[#C6D6E5] bg-[#DCE7F1] py-10 dark:border-[#1E293B] dark:bg-[#090B10]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <BrandLogo minimal />
          <div className="flex flex-wrap items-center gap-6 text-sm text-[#354E67] dark:text-[#94A3B8]">
            {user ? (
              <>
                <Link
                  to={getRoleHomePath(user.role)}
                  className="hover:text-[#04111c] dark:hover:text-white"
                >
                  Open Portal
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="hover:text-[#04111c] dark:hover:text-white"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="hover:text-[#04111c] dark:hover:text-white">
                  Customer sign in
                </Link>
                <Link to="/register" className="hover:text-[#04111c] dark:hover:text-white">
                  Sign up
                </Link>
                <Link
                  to="/officer/login"
                  className="hover:text-[#04111c] dark:hover:text-white"
                >
                  Officer sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
