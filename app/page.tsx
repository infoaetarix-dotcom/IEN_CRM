import type { Metadata, Viewport } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Banknote,
  Bot,
  Check,
  ClipboardPaste,
  Clock,
  Globe,
  GraduationCap,
  ListChecks,
  Mail,
  MessagesSquare,
  Palette,
  PenLine,
  Phone,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { AETARIX } from '@/lib/branding';
import { CONTACT, PRODUCT } from '@/lib/landing/config';
import { InstallAppButton } from '@/components/pwa/install-button';
import { SiteHeader } from '@/components/landing/site-header';
import { FaqAccordion } from '@/components/landing/faq-accordion';
import { Screenshot, ScreenshotPlaceholder } from '@/components/landing/screenshot';
import { BookDemoLink, CallLink } from '@/components/landing/tracked-link';
import { buttonStyles } from '@/components/landing/button-styles';
import { Todo } from '@/components/landing/todo';
import { cn } from '@/lib/utils';

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
const IMG = '/images/landing';

const TITLE = 'Nexus by Aetarix | AI-Enabled CRM for Study-Abroad Consultancies';
const DESCRIPTION =
  'Nexus is the AI-enabled, white-label CRM for study-abroad consultancies. Shortlist eligible universities automatically, turn WhatsApp messages into leads, and track every student to enrolment.';
const OG_IMAGE = {
  url: '/og-nexus.png',
  width: 1200,
  height: 630,
  alt: 'Nexus by Aetarix: AI-enabled CRM for study-abroad consultancies',
};

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: PRODUCT.fullName,
    title: TITLE,
    description: DESCRIPTION,
    locale: 'en_US',
    images: [OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
};

export const viewport: Viewport = { themeColor: '#0a1a30' };

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */

// Real client quote goes here — only with their written permission (brief
// §4.3). While null, the proof strip shows the one-line statement alone.
const TESTIMONIAL: { quote: string; name: string; consultancy: string } | null = null;

const PROBLEMS = [
  {
    before: 'Hours spent analysing every profile to find where a student is eligible.',
    after:
      'Nexus checks each new lead against built-in eligibility data and shortlists the countries and universities the student qualifies for.',
  },
  {
    before: 'Retyping student details from WhatsApp and email.',
    after: 'Paste the message and the AI fills in the lead for you.',
  },
  {
    before: 'Chasing passports and transcripts for days.',
    after:
      'Send one secure upload link. Files land in the student’s profile, no account needed.',
  },
  {
    before: 'Nobody knows who said what to which student.',
    after:
      'Every email and WhatsApp message is tracked on the student’s profile, with clear ownership and follow-up reminders.',
  },
  {
    before: 'Applications, offers and visas tracked in spreadsheets.',
    after:
      'Every application moves through Application, Fee Deposit, Visa and Enrolled, with 18 detailed statuses, on the student’s record.',
  },
  {
    before: 'Fees and dues kept in notebooks.',
    after:
      'Student Finance records every payment against the student, with income, expense and net totals.',
  },
] as const;

const AUTOMATIONS = [
  'Welcome email sent on every new application',
  'Applications pre-filled from the lead',
  'Lead status updates when an application is created',
] as const;

type Visual =
  | { kind: 'image'; src: string; alt: string }
  | { kind: 'placeholder'; label: string };

const STEPS: { title: string; body: string; visual: Visual }[] = [
  {
    title: 'The student applies through your form.',
    body: 'Your own application form, with a separate link for Instagram, Facebook, WhatsApp, your website and more, so every lead is tagged with its source.',
    visual: {
      kind: 'image',
      src: `${IMG}/form.jpg`,
      alt: 'Application form page with source-tagged links for each platform',
    },
  },
  {
    title: 'The lead lands in one shared pipeline.',
    body: 'Filter by status, source, intake, year, owner or overdue follow-ups, and reach the student on WhatsApp or email in one click.',
    visual: {
      kind: 'image',
      src: `${IMG}/leads.jpg`,
      alt: 'All leads list with filters, statuses and one-click WhatsApp and email actions',
    },
  },
  {
    title: 'Nexus shortlists where they are eligible.',
    body: 'Countries and universities matched automatically, so counsellors start from a shortlist.',
    visual: { kind: 'placeholder', label: 'Screenshot: eligibility shortlist on a lead (eligibility.jpg)' },
  },
  {
    title: 'The profile holds everything.',
    body: 'Contact details, education, test scores, budget, notes, status history, and every email and WhatsApp message.',
    visual: {
      kind: 'image',
      src: `${IMG}/profile.jpg`,
      alt: 'Student profile with contact details, background, follow-up and document upload link',
    },
  },
  {
    title: 'Documents arrive without chasing.',
    body: 'A secure upload link per student; files appear in the profile.',
    visual: {
      kind: 'image',
      src: `${IMG}/profile-apps.jpg`,
      alt: 'Student profile showing applications, documents, notes and status history',
    },
  },
  {
    title: 'Every application is tracked to enrolment.',
    body: 'Offers, deposits, CAS / COE / I-20, visa and enrolment, per university.',
    visual: {
      kind: 'image',
      src: `${IMG}/applications.jpg`,
      alt: 'Applications list with stage tabs, universities and statuses',
    },
  },
];

const OFFICE_FEATURES: { title: string; body: string; icon: LucideIcon }[] = [
  { title: 'Student Finance', body: 'Every payment and cost tied to a student.', icon: Banknote },
  { title: 'My Finance', body: 'A private income and expense ledger for owners.', icon: Wallet },
  { title: 'Staff attendance', body: 'Clock in and out, office or remote, full history.', icon: Clock },
  {
    title: 'Email templates',
    body: 'Welcome, acceptance, rejection, follow-up and document request.',
    icon: Mail,
  },
  { title: 'Reports', body: 'Monthly and intake reports, downloadable to Excel.', icon: BarChart3 },
  {
    title: 'Universities list',
    body: 'The universities and countries your team works with.',
    icon: GraduationCap,
  },
  { title: 'Email signatures', body: 'Personal and shared signatures.', icon: PenLine },
  { title: 'Team chat', body: 'Secure messaging inside the organisation.', icon: MessagesSquare },
  {
    title: 'Role-based access',
    body: 'Owners, admins and agents each see what they should, and sign-ins are logged.',
    icon: ShieldCheck,
  },
];

const GALLERY = [
  { src: 'student-finance.jpg', caption: 'Student Finance', alt: 'Student Finance with payments per student and totals' },
  { src: 'my-finance.jpg', caption: 'My Finance', alt: 'Private finance ledger with income, expenses and net balance' },
  { src: 'attendance.jpg', caption: 'Attendance', alt: 'Attendance page with today’s agents and history' },
  { src: 'templates.jpg', caption: 'Email templates', alt: 'Email templates with the automatic welcome email' },
  { src: 'reports.jpg', caption: 'Reports', alt: 'Monthly report with leads received, applications and response rate' },
  { src: 'universities.jpg', caption: 'Universities', alt: 'Universities list in settings' },
] as const;

const WHITE_LABEL: { title: string; body: string; icon: LucideIcon }[] = [
  {
    title: 'Your name and logo',
    body: 'On the staff portal, application form and upload page.',
    icon: Palette,
  },
  {
    title: 'Your own domain',
    body: 'For the form and upload links (Enterprise).',
    icon: Globe,
  },
  {
    title: 'Simple to use',
    body: 'A clean interface new counsellors pick up quickly.',
    icon: Sparkles,
  },
];

interface Tier {
  name: string;
  blurb: string;
  items: string[];
  highlighted?: boolean;
}

const TIERS: Tier[] = [
  {
    name: 'Starter',
    blurb: 'Everything a consultancy needs to run leads day to day.',
    items: ['Lead pipeline & CRM', 'Email templates & sending', 'Agent accounts', 'White-label branding'],
  },
  {
    name: 'Growth',
    blurb: 'Starter, plus deeper insight and another channel to reach applicants.',
    items: ['Everything in Starter', 'Analytics dashboard', 'WhatsApp integration'],
    highlighted: true,
  },
  {
    name: 'Enterprise',
    blurb: 'For consultancies that want the full platform, on their own domain.',
    items: ['Everything in Growth', 'AI chatbot', 'Bulk messaging', 'Custom domain', 'Priority support'],
  },
];

// `todo` renders as a visible placeholder before the answer and is left
// out of the JSON-LD, so search engines never see bracketed copy.
const FAQS: { q: string; a: string; todo?: string }[] = [
  {
    q: 'What is a study-abroad CRM?',
    a: 'A study-abroad CRM is software built for education consultancies to manage enquiries and applicants: capturing leads, tracking each person’s status through your pipeline, and keeping your team’s notes and communication in one place instead of spreadsheets and inboxes.',
  },
  {
    q: 'Can the CRM be fully white-labeled?',
    a: 'Yes. Your consultancy gets its own name, logo and branding across the applicant-facing form and staff portal, with a custom domain available on the Enterprise plan. Applicants interact with your brand, not Aetarix.',
  },
  {
    q: 'Can multiple agents use the CRM?',
    a: 'Yes. Every plan includes agent accounts with role-based access: admins see the full pipeline for their consultancy, while agents see only the leads assigned to them.',
  },
  {
    q: 'Can the CRM manage applicant leads?',
    a: 'Yes. Leads move through a pipeline with status tracking, notes, search, filtering and one-click export, so your team always knows where each applicant stands.',
  },
  {
    q: 'Can the CRM integrate with WhatsApp?',
    a: 'Yes, on the Growth plan and above. WhatsApp integration gives your team another channel to reach applicants alongside email, from inside the same pipeline.',
  },
  {
    q: 'Can the CRM run on our own domain?',
    a: 'Yes, on the Enterprise plan. Your applicant form and staff portal can be served from your own custom domain as part of your fully white-labeled setup.',
  },
  {
    q: 'How long does setup take?',
    todo: 'Most consultancies are live within X weeks.',
    a: 'We configure your branding, form, pipeline and staff accounts, import your leads and train your team.',
  },
  {
    q: 'Can you import our existing leads?',
    a: 'Yes. We bring in your leads from spreadsheets or your current tool during setup.',
  },
  {
    q: 'How does eligibility matching work?',
    a: 'Nexus holds eligibility data for the countries and universities you work with. When a lead arrives it compares the student’s profile against that data and shortlists where they qualify. Your counsellor makes the final call.',
  },
  {
    q: 'Who can see our student data?',
    a: 'Only your team, according to their role. Each consultancy has its own private workspace, and sign-ins are logged.',
  },
  {
    q: 'Do our counsellors need training?',
    a: 'Nexus is designed to be simple, and we include a walkthrough for admins and agents.',
  },
  {
    q: 'Can we see it before committing?',
    a: 'Yes. Book a demo and we will walk through Nexus using your own workflow.',
  },
];

/* ------------------------------------------------------------------ */
/* Structured data                                                     */
/* ------------------------------------------------------------------ */

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: AETARIX.name,
  url: AETARIX.url,
  logo: `${SITE_URL}/icon-512.png`,
  telephone: CONTACT.phoneHref.replace('tel:', ''),
  email: CONTACT.email,
};

const softwareApplicationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: PRODUCT.name,
  alternateName: PRODUCT.fullName,
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  description: DESCRIPTION,
  url: SITE_URL,
  image: `${SITE_URL}${OG_IMAGE.url}`,
  publisher: { '@type': 'Organization', name: AETARIX.name, url: AETARIX.url },
  featureList: [
    'AI eligibility shortlists',
    'Paste-to-fill leads from WhatsApp and email',
    'AI assistant',
    'Secure document upload links',
    'Application tracking to enrolment',
    'White-label branding',
    ...OFFICE_FEATURES.map((f) => f.title),
  ],
};

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

/* ------------------------------------------------------------------ */
/* Layout helpers                                                      */
/* ------------------------------------------------------------------ */

const CONTAINER = 'mx-auto w-full max-w-[1200px] px-5 sm:px-6';
const SECTION = 'scroll-mt-16 py-14 md:py-24';
const EYEBROW_LIGHT = 'text-xs font-semibold uppercase tracking-[0.16em] text-nexus-action';
const EYEBROW_DARK = 'text-xs font-semibold uppercase tracking-[0.16em] text-nexus-cyan';
const H2 = 'font-heading text-3xl font-bold tracking-tight sm:text-4xl';

function Glow({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 [background:radial-gradient(55%_45%_at_50%_0%,rgba(43,131,224,0.35),transparent_70%)]',
        className,
      )}
    />
  );
}

function VisualBlock({ visual, className }: { visual: Visual; className?: string }) {
  return visual.kind === 'image' ? (
    <Screenshot src={visual.src} alt={visual.alt} className={className} />
  ) : (
    <ScreenshotPlaceholder label={visual.label} className={className} />
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Home() {
  return (
    <div className="landing-root min-h-screen bg-white font-sans text-nexus-navy">
      {[organizationJsonLd, softwareApplicationJsonLd, faqJsonLd].map((data, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
        />
      ))}

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-nexus-action focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content">
        {/* 4.2 Hero */}
        <section
          id="top"
          aria-labelledby="hero-heading"
          className="relative scroll-mt-16 overflow-hidden bg-nexus-navy pb-14 pt-16 text-white md:pb-24 md:pt-24"
        >
          <Glow />
          <div className={cn(CONTAINER, 'relative flex flex-col items-center text-center')}>
            <p className="inline-flex items-center gap-2 rounded-full border border-nexus-cyan/30 bg-nexus-cyan/10 px-4 py-1.5 text-xs font-semibold text-nexus-cyan sm:text-sm">
              <Sparkles className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              AI-enabled CRM for study-abroad consultancies
            </p>
            <h1
              id="hero-heading"
              className="mt-6 max-w-3xl font-heading text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl"
            >
              Less admin. More enrolments.
            </h1>
            <p className="mt-6 max-w-3xl text-base leading-relaxed text-white/80 sm:text-lg">
              Nexus is the white-label CRM built around how study-abroad consultancies actually
              work. It shortlists the countries and universities each student is eligible for, turns
              WhatsApp messages into leads, and tracks every student from enquiry to enrolment,
              under your own brand.
            </p>
            <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
              <BookDemoLink section="hero" className={cn(buttonStyles.onDark, 'px-6')} />
              <a href="#how-it-works" className={cn(buttonStyles.outlineDark, 'px-6')}>
                See how it works
                <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </a>
            </div>
            <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-medium text-white/65 sm:text-sm">
              {['White-label', 'AI-enabled', 'Secure by design', 'Built for study-abroad consultancies'].map(
                (item, i) => (
                  <li key={item} className="flex items-center gap-3">
                    {i > 0 && <span aria-hidden="true" className="text-white/30">·</span>}
                    {item}
                  </li>
                ),
              )}
            </ul>
          </div>
          <div className={cn(CONTAINER, 'relative mt-12 md:mt-16')}>
            <Screenshot
              src={`${IMG}/dashboard.jpg`}
              alt="Nexus dashboard with leads this month, response rate, leads by source and pipeline status"
              priority
              sizes="(min-width: 1200px) 1152px, 100vw"
              className="mx-auto max-w-5xl border-white/10 shadow-2xl shadow-black/50"
            />
          </div>
        </section>

        {/* 4.3 Proof strip */}
        <section aria-label="Proof" className="border-b border-nexus-border bg-nexus-surface py-8">
          <div className={cn(CONTAINER, 'flex flex-col items-center gap-4 text-center md:flex-row md:justify-center md:gap-8')}>
            <p className="font-heading text-base font-semibold text-nexus-navy sm:text-lg">
              <Check className="mr-2 inline h-5 w-5 align-[-4px] text-nexus-action" strokeWidth={2} aria-hidden="true" />
              Already running the day-to-day of a study-abroad consultancy.
            </p>
            {TESTIMONIAL && (
              <figure className="max-w-md text-left md:border-l md:border-nexus-border md:pl-8">
                <blockquote className="text-sm italic text-nexus-muted">
                  &ldquo;{TESTIMONIAL.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-1 text-sm font-semibold">
                  {TESTIMONIAL.name}, {TESTIMONIAL.consultancy}
                </figcaption>
              </figure>
            )}
          </div>
        </section>

        {/* 4.4 Problems */}
        <section id="problems" aria-labelledby="problems-heading" className={cn(SECTION, 'bg-white')}>
          <div className={CONTAINER}>
            <div className="mx-auto max-w-2xl text-center">
              <p className={EYEBROW_LIGHT}>Why consultancies switch</p>
              <h2 id="problems-heading" className={cn(H2, 'mt-3')}>
                Your team should be enrolling students, not doing admin
              </h2>
            </div>
            <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {PROBLEMS.map((p) => (
                <li
                  key={p.before}
                  className="flex flex-col rounded-xl border border-nexus-border bg-white p-6 shadow-sm"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-nexus-muted">Before</p>
                  <p className="mt-1 text-sm text-nexus-muted">{p.before}</p>
                  <div className="my-4 h-px bg-nexus-border" aria-hidden="true" />
                  <p className="text-xs font-semibold uppercase tracking-wide text-nexus-action">With Nexus</p>
                  <p className="mt-1 text-base font-semibold leading-snug text-nexus-navy">{p.after}</p>
                </li>
              ))}
            </ul>
            <div className="mt-12 flex justify-center">
              <BookDemoLink section="problems" className={buttonStyles.onLight} />
            </div>
          </div>
        </section>

        {/* 4.5 AI */}
        <section
          id="ai"
          aria-labelledby="ai-heading"
          className={cn(SECTION, 'relative overflow-hidden bg-nexus-navy text-white')}
        >
          <Glow className="[background:radial-gradient(50%_45%_at_80%_0%,rgba(54,194,245,0.22),transparent_70%)]" />
          <div className={cn(CONTAINER, 'relative')}>
            <div className="mx-auto max-w-2xl text-center">
              <p className={EYEBROW_DARK}>AI-enabled</p>
              <h2 id="ai-heading" className={cn(H2, 'mt-3')}>
                AI that handles the busywork
              </h2>
            </div>
            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              <AiCard
                icon={ListChecks}
                title="Eligibility shortlists in seconds."
                body="As soon as a lead arrives, Nexus compares the student’s qualification, grades, English test score and programme of interest with its eligibility data and shortlists where they can apply."
                visual={{ kind: 'placeholder', label: 'Screenshot: eligibility shortlist (eligibility.jpg)' }}
              />
              <AiCard
                icon={ClipboardPaste}
                title="Leads from a pasted message."
                body="Paste a WhatsApp chat or email into Create query and the form fills itself."
                visual={{
                  kind: 'image',
                  src: `${IMG}/paste-lead.jpg`,
                  alt: 'Create query form with a pasted WhatsApp message ready to fill the lead automatically',
                }}
              />
              <AiCard
                icon={Bot}
                title="An assistant inside the CRM."
                body="Staff ask questions or tell it what to do, and routine work gets done faster."
                visual={{ kind: 'placeholder', label: 'Screenshot: AI assistant answering (ai-assistant.jpg)' }}
              />
            </div>
            <ul className="mt-10 flex flex-wrap justify-center gap-3">
              {AUTOMATIONS.map((a) => (
                <li
                  key={a}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/85"
                >
                  <Zap className="h-4 w-4 text-nexus-cyan" strokeWidth={2} aria-hidden="true" />
                  {a}
                </li>
              ))}
            </ul>
            <div className="mt-12 flex justify-center">
              <BookDemoLink section="ai" className={buttonStyles.onDark} />
            </div>
          </div>
        </section>

        {/* 4.6 How it works */}
        <section
          id="how-it-works"
          aria-labelledby="how-heading"
          className={cn(SECTION, 'bg-nexus-surface')}
        >
          <div className={CONTAINER}>
            <div className="mx-auto max-w-2xl text-center">
              <p className={EYEBROW_LIGHT}>How it works</p>
              <h2 id="how-heading" className={cn(H2, 'mt-3')}>
                One student, enquiry to enrolment, in one record
              </h2>
            </div>
            <ol className="mt-14 space-y-14 md:space-y-20">
              {STEPS.map((step, i) => (
                <li key={step.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
                  <div className={cn(i % 2 === 1 && 'lg:order-2')}>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-nexus-action font-heading text-base font-bold text-white">
                      {i + 1}
                    </span>
                    <h3 className="mt-4 font-heading text-2xl font-bold tracking-tight">{step.title}</h3>
                    <p className="mt-3 text-base leading-relaxed text-nexus-muted">{step.body}</p>
                  </div>
                  <VisualBlock visual={step.visual} />
                </li>
              ))}
            </ol>
            <div className="mt-16 flex justify-center">
              <BookDemoLink section="how-it-works" className={buttonStyles.onLight} />
            </div>
          </div>
        </section>

        {/* 4.7 Office features */}
        <section id="features" aria-labelledby="features-heading" className={cn(SECTION, 'bg-white')}>
          <div className={CONTAINER}>
            <div className="mx-auto max-w-2xl text-center">
              <p className={EYEBROW_LIGHT}>Features</p>
              <h2 id="features-heading" className={cn(H2, 'mt-3')}>
                Everything the office needs, nothing it doesn&rsquo;t
              </h2>
              <p className="mt-4 text-base leading-relaxed text-nexus-muted sm:text-lg">
                Nexus is a custom business solution, not a generic CRM. Every feature exists because
                consultancy teams use it every day.
              </p>
            </div>
            <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {OFFICE_FEATURES.map((f) => (
                <li key={f.title} className="flex gap-4 rounded-xl border border-nexus-border bg-white p-5">
                  <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-nexus-surface text-nexus-blue">
                    <f.icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-heading text-base font-semibold">{f.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-nexus-muted">{f.body}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div
              role="region"
              aria-label="Feature screenshots (scrolls sideways)"
              tabIndex={0}
              className="-mx-5 mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-nexus-action sm:-mx-6 sm:px-6"
            >
              {GALLERY.map((g) => (
                <figure key={g.src} className="w-[85%] flex-none snap-start sm:w-[60%] lg:w-[46%]">
                  <div className="overflow-hidden rounded-xl border border-nexus-border bg-white shadow-md shadow-nexus-navy/5">
                    <Image
                      src={`${IMG}/${g.src}`}
                      alt={g.alt}
                      width={1568}
                      height={659}
                      sizes="(min-width: 1024px) 540px, 85vw"
                      className="h-auto w-full"
                    />
                  </div>
                  <figcaption className="mt-3 text-sm font-medium text-nexus-muted">{g.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* 4.8 White-label */}
        <section
          id="white-label"
          aria-labelledby="white-label-heading"
          className={cn(SECTION, 'bg-nexus-surface')}
        >
          <div className={cn(CONTAINER, 'grid items-center gap-12 lg:grid-cols-2')}>
            <div>
              <p className={EYEBROW_LIGHT}>White-label</p>
              <h2 id="white-label-heading" className={cn(H2, 'mt-3')}>
                Your brand, not ours
              </h2>
              <ul className="mt-8 space-y-6">
                {WHITE_LABEL.map((w) => (
                  <li key={w.title} className="flex gap-4">
                    <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-white text-nexus-blue shadow-sm">
                      <w.icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-heading text-lg font-semibold">{w.title}</h3>
                      <p className="mt-1 text-base text-nexus-muted">{w.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-8 flex items-start gap-3 rounded-xl border border-nexus-border bg-white p-4 text-sm text-nexus-navy">
                <ShieldCheck className="mt-0.5 h-5 w-5 flex-none text-nexus-action" strokeWidth={1.75} aria-hidden="true" />
                Role-based permissions and audit logging, enforced in the database, not just the
                interface.
              </p>
            </div>
            <Screenshot
              src={`${IMG}/form.jpg`}
              alt="Application form page under the consultancy’s own brand, with a link per platform"
            />
          </div>
        </section>

        {/* 4.9 Install band */}
        <section aria-labelledby="install-heading" className="bg-nexus-navy py-10 text-white">
          <div className={cn(CONTAINER, 'flex flex-col items-center justify-between gap-5 text-center md:flex-row md:text-left')}>
            <h2 id="install-heading" className="font-heading text-lg font-semibold sm:text-xl">
              Install Nexus on phone, tablet or desktop, straight from your browser.
            </h2>
            <InstallAppButton />
          </div>
        </section>

        {/* 4.10 Pricing */}
        <section id="pricing" aria-labelledby="pricing-heading" className={cn(SECTION, 'bg-white')}>
          <div className={CONTAINER}>
            <div className="mx-auto max-w-2xl text-center">
              <p className={EYEBROW_LIGHT}>Pricing</p>
              <h2 id="pricing-heading" className={cn(H2, 'mt-3')}>
                Plans for every size of consultancy
              </h2>
              <p className="mt-4 text-base text-nexus-muted">
                Every tier is fully white-labelled and priced per consultancy. Reach out for pricing
                tailored to your team&rsquo;s size.
              </p>
              <p className="mt-4 text-sm">
                <Todo>
                  Decide which AI features are in which plan: eligibility matching, paste-to-fill,
                  AI assistant
                </Todo>
              </p>
            </div>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {TIERS.map((t) => (
                <div
                  key={t.name}
                  className={cn(
                    'relative flex flex-col rounded-xl border p-6',
                    t.highlighted
                      ? 'border-nexus-action bg-nexus-surface shadow-lg shadow-nexus-action/10'
                      : 'border-nexus-border bg-white shadow-sm',
                  )}
                >
                  {t.highlighted && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-nexus-action px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
                      Most popular
                    </span>
                  )}
                  <h3 className="font-heading text-xl font-bold">{t.name}</h3>
                  <p className="mt-1 text-sm text-nexus-muted">{t.blurb}</p>
                  <ul className="mt-5 flex-1 space-y-2.5 text-sm text-nexus-navy">
                    {t.items.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 flex-none text-nexus-action" strokeWidth={2} aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <BookDemoLink
                    section={`pricing-${t.name.toLowerCase()}`}
                    className={cn(t.highlighted ? buttonStyles.onLight : buttonStyles.outlineLight, 'mt-6 w-full')}
                  />
                </div>
              ))}
            </div>
            <p className="mx-auto mt-8 max-w-2xl text-center text-sm text-nexus-muted">
              Every plan includes setup, data import from your spreadsheets and team training.{' '}
              <Todo>Confirm this is true before publishing</Todo>
            </p>
          </div>
        </section>

        {/* 4.11 FAQ */}
        <section id="faq" aria-labelledby="faq-heading" className={cn(SECTION, 'bg-nexus-surface')}>
          <div className="mx-auto w-full max-w-3xl px-5 sm:px-6">
            <div className="text-center">
              <p className={EYEBROW_LIGHT}>FAQ</p>
              <h2 id="faq-heading" className={cn(H2, 'mt-3')}>
                Frequently asked questions
              </h2>
            </div>
            <div className="mt-10">
              <FaqAccordion
                items={FAQS.map((f) => ({
                  q: f.q,
                  a: f.todo ? (
                    <p>
                      <Todo>{f.todo}</Todo> {f.a}
                    </p>
                  ) : (
                    <p>{f.a}</p>
                  ),
                }))}
              />
            </div>
          </div>
        </section>

        {/* 4.12 Final CTA */}
        <section
          aria-labelledby="cta-heading"
          className="relative overflow-hidden bg-nexus-navy py-14 text-white md:py-24"
        >
          <Glow />
          <div className={cn(CONTAINER, 'relative flex flex-col items-center text-center')}>
            <h2 id="cta-heading" className={H2}>
              See Nexus on your own workflow
            </h2>
            <p className="mt-4 max-w-xl text-base text-white/80 sm:text-lg">
              Book a demo and we will show you how Nexus fits the way your team already works.
            </p>
            <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
              <BookDemoLink section="final-cta" className={cn(buttonStyles.onDark, 'px-6')} />
              <CallLink section="final-cta" className={cn(buttonStyles.outlineDark, 'px-6')}>
                <Phone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                Call {CONTACT.phoneDisplay}
              </CallLink>
            </div>
          </div>
        </section>
      </main>

      {/* 4.13 Footer */}
      <SiteFooter />
    </div>
  );
}

function AiCard({
  icon: Icon,
  title,
  body,
  visual,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  visual: Visual;
}) {
  return (
    <article className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-6">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-nexus-cyan/15 text-nexus-cyan">
        <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <h3 className="mt-4 font-heading text-lg font-semibold">{title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-white/75">{body}</p>
      <VisualBlock visual={visual} className="mt-6 border-white/10 shadow-black/30" />
    </article>
  );
}

function SiteFooter() {
  const heading = 'font-heading text-sm font-semibold text-white';
  const link =
    'rounded text-sm text-white/70 transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-nexus-cyan';

  return (
    <footer className="border-t border-white/10 bg-nexus-navy text-white">
      <div className={cn(CONTAINER, 'grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr_1fr]')}>
        <div className="max-w-xs">
          <Image src={AETARIX.wordmark} alt={AETARIX.name} width={295} height={96} className="h-8 w-auto" />
          <p className="mt-4 font-heading text-base font-semibold">{PRODUCT.fullName}</p>
          <p className="mt-2 text-sm leading-relaxed text-white/70">
            Software built around how your business actually works.
          </p>
        </div>

        <nav aria-labelledby="footer-product">
          <h2 id="footer-product" className={heading}>Product</h2>
          <ul className="mt-4 space-y-3">
            <li><a href="#features" className={link}>Features</a></li>
            <li><a href="#how-it-works" className={link}>How it works</a></li>
            <li><a href="#pricing" className={link}>Pricing</a></li>
            <li><a href="#faq" className={link}>FAQ</a></li>
            <li><Link href="/login" className={link}>Sign in</Link></li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-company">
          <h2 id="footer-company" className={heading}>Company</h2>
          <ul className="mt-4 space-y-3 text-sm text-white/70">
            <li>
              <a href={AETARIX.url} target="_blank" rel="noopener noreferrer" className={link}>
                aetarix.com
              </a>
            </li>
            <li>
              LinkedIn <Todo>Aetarix LinkedIn URL</Todo>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className={heading}>Contact</h2>
          <ul className="mt-4 space-y-3 text-sm text-white/70">
            <li>
              <CallLink section="footer" className={cn(link, 'inline-flex items-center gap-2')}>
                <Phone className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                {CONTACT.phoneDisplay}
              </CallLink>
            </li>
            <li>
              <a href={`mailto:${CONTACT.email}`} className={cn(link, 'inline-flex items-center gap-2')}>
                <Mail className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                {CONTACT.email}
              </a>
            </li>
            <li>{CONTACT.hours}</li>
            <li>{CONTACT.location}</li>
          </ul>
        </div>

        <div>
          <h2 className={heading}>Legal</h2>
          <ul className="mt-4 space-y-3 text-sm text-white/70">
            <li>Privacy</li>
            <li>Terms</li>
            <li>Cookies</li>
            <li>
              <Todo>confirm aetarix.com URLs</Todo>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className={cn(CONTAINER, 'py-6 text-center text-xs text-white/60')}>
          &copy; {new Date().getFullYear()} {AETARIX.name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
