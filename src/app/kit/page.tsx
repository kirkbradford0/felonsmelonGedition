'use client';

import { useState } from 'react';

// ─────────────────────────────────────────────────────────
// NARRATIVE KIT DIRECT — /kit landing page
// $79 one-time · No account required · No subscription
// Uses existing Stripe + Supabase + Anthropic infrastructure
// Produces: 5-artifact hashed PDF bundle
// ─────────────────────────────────────────────────────────

const ARTIFACTS = [
  {
    num: '01',
    title: 'Self Narrative',
    desc: 'The story you tell yourself — rebuilt. Identity reconstruction in your own voice, structured for clarity and forward motion.',
    icon: '🪞',
  },
  {
    num: '02',
    title: 'Employer Narrative',
    desc: 'Structured record disclosure script. What to say, how to say it, and how to frame work readiness around your own inputs.',
    icon: '💼',
  },
  {
    num: '03',
    title: 'Court Narrative',
    desc: 'Judge and board-facing accountability statement. Demonstrates growth, context, and trajectory — not excuses.',
    icon: '⚖️',
  },
  {
    num: '04',
    title: 'One-Page Story Card',
    desc: 'Printable. Hand it across the desk. The full picture in one page — clean, professional, yours.',
    icon: '📄',
  },
  {
    num: '05',
    title: 'Verification Cover Sheet',
    desc: 'SHA-256 hash manifest proving document integrity. Every artifact timestamped and tamper-evident.',
    icon: '🔐',
  },
];

const FAQS = [
  {
    q: 'Is this legal advice?',
    a: 'No. This is a document generation tool, not a law firm. The narratives are yours — your words, your story, structured for maximum impact. For legal decisions, consult an attorney.',
  },
  {
    q: 'Who sees my answers?',
    a: 'Nobody. Your intake answers generate your documents and are not stored beyond the generation session. The only thing that leaves the system is your PDF bundle, delivered directly to you.',
  },
  {
    q: 'What if I need changes?',
    a: 'The intake form captures enough detail to get it right the first time. If something needs adjustment, reply to your delivery email and we will regenerate.',
  },
  {
    q: 'Is this the same as the FM platform?',
    a: 'The Kit uses a structured, deterministic document builder from your own answers plus the same SHA-256 verification manifest format used across Felon\'s Melon. The full platform adds ongoing tracking, scheduling, and AI-assisted coaching modules.',
  },
  {
    q: 'What does $79 cover?',
    a: 'Five printable, structured documents generated directly from your inputs in your browser, sealed with a SHA-256 integrity manifest. One-time. No subscription. No account required.',
  },
];

export default function KitLanding() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const handleBuy = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/kit/checkout', { method: 'POST' });
      const { url } = await res.json();
      if (url) window.location.href = url;
    } catch {
      setLoading(false);
    }
  };

  const s: Record<string, React.CSSProperties> = {
    page: {
      background: '#060606',
      minHeight: '100vh',
      fontFamily: "'DM Sans', -apple-system, sans-serif",
      color: '#f2ede4',
      overflowX: 'hidden',
    },
    grain: {
      position: 'fixed' as const,
      inset: 0,
      pointerEvents: 'none' as const,
      zIndex: 0,
      backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)' opacity='0.04'/%3E%3C/svg%3E")`,
    },
  };

  return (
    <div style={s.page}>
      <div style={s.grain} />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500;600&family=DM+Serif+Display:ital@0;1&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --green: #00FF41;
          --green-d: #00cc33;
          --gold: #c9a84c;
          --red: #e8325a;
          --border: #1e1e1e;
          --card: #111;
          --muted: #555;
          --dim: #333;
        }

        @keyframes fadeUp {
          from { opacity:0; transform:translateY(16px); }
          to   { opacity:1; transform:translateY(0); }
        }
        @keyframes pulse {
          0%,100% { opacity:1; } 50% { opacity:0.25; }
        }
        @keyframes glow {
          0%,100% { box-shadow: 0 0 20px rgba(0,255,65,0.15); }
          50%      { box-shadow: 0 0 40px rgba(0,255,65,0.3); }
        }

        .kit-hero {
          position: relative;
          z-index: 1;
          padding: clamp(4rem, 8vw, 7rem) clamp(1rem, 4vw, 3rem) clamp(3rem, 6vw, 5rem);
          max-width: 820px;
          margin: 0 auto;
          text-align: center;
        }

        .kit-eye {
          font-family: 'DM Mono', monospace;
          font-size: 0.54rem;
          letter-spacing: 0.28em;
          text-transform: uppercase;
          color: var(--green);
          margin-bottom: 1.5rem;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.6rem;
          animation: fadeUp 0.6s ease forwards;
        }

        .kit-eye::before,
        .kit-eye::after {
          content: '';
          width: 24px; height: 1px;
          background: var(--green); opacity: 0.5;
        }

        .kit-headline {
          font-family: 'Bebas Neue', sans-serif;
          font-size: clamp(3.5rem, 12vw, 8rem);
          line-height: 0.88;
          letter-spacing: 0.03em;
          color: #f2ede4;
          margin-bottom: 0.3em;
          animation: fadeUp 0.6s ease 0.1s forwards;
          opacity: 0;
        }

        .kit-headline span { color: var(--green); display: block; }

        .kit-sub {
          font-family: 'DM Serif Display', serif;
          font-size: clamp(1rem, 3vw, 1.3rem);
          font-style: italic;
          color: var(--gold);
          margin-bottom: 2rem;
          animation: fadeUp 0.6s ease 0.2s forwards;
          opacity: 0;
        }

        .kit-lede {
          font-size: clamp(0.9rem, 2.5vw, 1.05rem);
          color: #777;
          line-height: 1.85;
          max-width: 540px;
          margin: 0 auto 3rem;
          font-weight: 300;
          animation: fadeUp 0.6s ease 0.3s forwards;
          opacity: 0;
        }

        .kit-lede strong { color: #bbb; font-weight: 500; }

        .kit-cta-block {
          animation: fadeUp 0.6s ease 0.4s forwards;
          opacity: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.75rem;
        }

        .kit-buy-btn {
          font-family: 'Bebas Neue', sans-serif;
          font-size: clamp(1.1rem, 3.5vw, 1.5rem);
          letter-spacing: 0.12em;
          padding: 1.1rem 3.5rem;
          background: var(--green);
          color: #000;
          border: none;
          cursor: pointer;
          transition: all 0.15s ease;
          animation: glow 3s ease-in-out infinite;
          position: relative;
          overflow: hidden;
        }

        .kit-buy-btn:hover {
          background: #00ff55;
          transform: translateY(-2px);
        }

        .kit-buy-btn:active { transform: translateY(0); }

        .kit-buy-btn::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, rgba(255,255,255,0.1), transparent);
          pointer-events: none;
        }

        .kit-price-note {
          font-family: 'DM Mono', monospace;
          font-size: 0.58rem;
          color: var(--dim);
          letter-spacing: 0.15em;
          text-transform: uppercase;
        }

        .kit-price-note span { color: var(--green); }

        /* DIVIDER */
        .section-wrap {
          position: relative;
          z-index: 1;
          max-width: 820px;
          margin: 0 auto;
          padding: 0 clamp(1rem, 4vw, 3rem);
        }

        .kit-divider {
          border: none;
          border-top: 1px solid var(--border);
          margin: 0;
          position: relative;
        }

        .kit-divider::after {
          content: '';
          position: absolute;
          top: -1px; left: 0;
          width: 80px; height: 1px;
          background: var(--green);
        }

        /* SECTION */
        .kit-section {
          padding: clamp(3rem, 6vw, 5rem) 0;
        }

        .kit-sec-eye {
          font-family: 'DM Mono', monospace;
          font-size: 0.52rem;
          letter-spacing: 0.24em;
          text-transform: uppercase;
          color: var(--green);
          margin-bottom: 1rem;
          display: flex;
          align-items: center;
          gap: 0.65rem;
        }

        .kit-sec-eye::after {
          content: '';
          flex: 1; height: 1px;
          background: var(--border);
        }

        .kit-sec-title {
          font-family: 'Bebas Neue', sans-serif;
          font-size: clamp(2rem, 6vw, 3.5rem);
          letter-spacing: 0.04em;
          line-height: 0.9;
          margin-bottom: 1.25rem;
          color: #f2ede4;
        }

        .kit-sec-title em {
          font-style: normal;
          color: var(--green);
          font-family: 'DM Serif Display', serif;
          font-size: 0.65em;
          display: block;
          font-style: italic;
        }

        .kit-sec-body {
          font-size: clamp(0.88rem, 2vw, 1rem);
          color: #666;
          line-height: 1.85;
          font-weight: 300;
          max-width: 580px;
        }

        .kit-sec-body strong { color: #aaa; font-weight: 500; }

        /* ARTIFACTS */
        .kit-artifacts {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: 1px;
          background: var(--border);
          margin-top: 2rem;
        }

        .kit-artifact {
          background: var(--card);
          padding: 1.5rem 1.25rem;
          position: relative;
          transition: background 0.2s;
        }

        .kit-artifact:hover { background: #161616; }

        .kit-artifact::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 1px;
          background: linear-gradient(to right, var(--green), transparent);
        }

        .kit-art-num {
          font-family: 'DM Mono', monospace;
          font-size: 0.5rem;
          letter-spacing: 0.2em;
          color: var(--green);
          margin-bottom: 0.5rem;
          display: block;
        }

        .kit-art-icon {
          font-size: 1.4rem;
          display: block;
          margin-bottom: 0.5rem;
        }

        .kit-art-title {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 1.2rem;
          letter-spacing: 0.06em;
          color: #f2ede4;
          margin-bottom: 0.4rem;
        }

        .kit-art-desc {
          font-size: 0.78rem;
          color: #555;
          line-height: 1.65;
        }

        /* TRUST BLOCK */
        .kit-trust {
          background: #0a0f0a;
          border: 1px solid rgba(0,255,65,0.1);
          border-left: 2px solid var(--green);
          padding: 1.75rem 2rem;
          margin-top: 2rem;
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
          gap: 1.5rem;
        }

        .trust-item {
          display: flex;
          flex-direction: column;
          gap: 0.3rem;
        }

        .trust-label {
          font-family: 'DM Mono', monospace;
          font-size: 0.5rem;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: var(--green);
        }

        .trust-value {
          font-size: 0.85rem;
          color: #666;
          line-height: 1.5;
        }

        /* FAQ */
        .kit-faq {
          margin-top: 2rem;
          border: 1px solid var(--border);
        }

        .faq-item {
          border-bottom: 1px solid var(--border);
        }

        .faq-item:last-child { border-bottom: none; }

        .faq-q {
          width: 100%;
          padding: 1.2rem 1.5rem;
          background: none;
          border: none;
          color: #f2ede4;
          font-family: 'DM Sans', sans-serif;
          font-size: 0.9rem;
          font-weight: 500;
          text-align: left;
          cursor: pointer;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 1rem;
          transition: background 0.15s;
        }

        .faq-q:hover { background: rgba(255,255,255,0.02); }

        .faq-arrow {
          font-family: 'DM Mono', monospace;
          font-size: 0.75rem;
          color: var(--green);
          flex-shrink: 0;
          transition: transform 0.2s;
        }

        .faq-arrow.open { transform: rotate(90deg); }

        .faq-a {
          padding: 0 1.5rem 1.25rem;
          font-size: 0.875rem;
          color: #666;
          line-height: 1.75;
          font-weight: 300;
        }

        /* BOTTOM CTA */
        .kit-bottom {
          padding: clamp(4rem, 8vw, 6rem) clamp(1rem, 4vw, 3rem);
          text-align: center;
          position: relative;
          z-index: 1;
          border-top: 1px solid var(--border);
        }

        .kit-bottom-headline {
          font-family: 'Bebas Neue', sans-serif;
          font-size: clamp(2rem, 8vw, 5rem);
          letter-spacing: 0.04em;
          line-height: 0.9;
          margin-bottom: 1rem;
        }

        .kit-bottom-headline span { color: var(--green); }

        .kit-bottom-sub {
          font-family: 'DM Serif Display', serif;
          font-style: italic;
          font-size: clamp(0.95rem, 2.5vw, 1.2rem);
          color: var(--gold);
          margin-bottom: 2.5rem;
        }

        .kit-footer {
          border-top: 1px solid var(--border);
          padding: 1.75rem clamp(1rem, 4vw, 3rem);
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 1rem;
          position: relative;
          z-index: 1;
        }

        .kit-footer-brand {
          font-family: 'DM Mono', monospace;
          font-size: 0.5rem;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: var(--dim);
        }

        .kit-footer-brand strong { color: var(--green); }

        @media (max-width: 600px) {
          .kit-artifacts { grid-template-columns: 1fr; }
          .kit-trust { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* ── HERO ── */}
      <div className="kit-hero">
        <div className="kit-eye">Felon&apos;s Melon — Narrative Kit Direct</div>

        <h1 className="kit-headline">
          YOUR RECORD
          <span>TELLS ONE STORY.</span>
        </h1>

        <div className="kit-sub">These documents tell yours.</div>

        <p className="kit-lede">
          The AI screening tools employers use now sort on felonies before a human ever reads your name.
          <strong> Your record speaks first — unless you do.</strong> Five documents.
          One purchase. Delivered in minutes. No account. No subscription.
          Just proof, in your own words, verified and ready to hand across any desk.
        </p>

        <div className="kit-cta-block">
          <button className="kit-buy-btn" onClick={handleBuy} disabled={loading}>
            {loading ? 'REDIRECTING...' : 'GET YOUR KIT — $79 →'}
          </button>
          <div className="kit-price-note">
            One-time purchase · No subscription · <span>Delivered to your inbox</span>
          </div>
        </div>
      </div>

      <hr className="kit-divider" />

      {/* ── WHAT YOU GET ── */}
      <div className="section-wrap">
        <div className="kit-section">
          <div className="kit-sec-eye">The Five Documents</div>
          <h2 className="kit-sec-title">
            Five artifacts.<br/>
            <em>One complete picture.</em>
          </h2>
          <p className="kit-sec-body">
            Every document is compiled directly from your own answers, in your own words, inside a structured 5-artifact layout.
            <strong> No guesswork. No generic filler.</strong> Designed around clear accountability, employer readiness language,
            and printable desk formatting paired with a SHA-256 integrity manifest.
          </p>

          <div className="kit-artifacts">
            {ARTIFACTS.map(a => (
              <div className="kit-artifact" key={a.num}>
                <span className="kit-art-num">{a.num} / 05</span>
                <span className="kit-art-icon">{a.icon}</span>
                <div className="kit-art-title">{a.title}</div>
                <div className="kit-art-desc">{a.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <hr className="kit-divider" />

      {/* ── TRUST / INTEGRITY ── */}
      <div className="section-wrap">
        <div className="kit-section">
          <div className="kit-sec-eye">Why This Is Legit</div>
          <h2 className="kit-sec-title">
            Built by someone<br/>
            <em>who needed this.</em>
          </h2>
          <p className="kit-sec-body">
            Felon&apos;s Melon was built by a former prison program coordinator
            who watched the system fail people on purpose and decided to build the fix.
            <strong> The Kit uses a deterministic structured document builder</strong> directly
            on your browser session, paired with the same SHA-256 integrity hashing format used across the platform.
          </p>

          <div className="kit-trust">
            <div className="trust-item">
              <span className="trust-label">Document Integrity</span>
              <span className="trust-value">SHA-256 hash manifest included. Every artifact timestamped and tamper-evident.</span>
            </div>
            <div className="trust-item">
              <span className="trust-label">Data Privacy</span>
              <span className="trust-value">Your intake answers generate your documents. Not stored. Not shared. Not sold.</span>
            </div>
            <div className="trust-item">
              <span className="trust-label">Payment Security</span>
              <span className="trust-value">Stripe handles all billing. We never see your card number. One charge. Done.</span>
            </div>
            <div className="trust-item">
              <span className="trust-label">Delivery</span>
              <span className="trust-value">PDF bundle to your email + secure download link within minutes of intake completion.</span>
            </div>
          </div>
        </div>
      </div>

      <hr className="kit-divider" />

      {/* ── FAQ ── */}
      <div className="section-wrap">
        <div className="kit-section">
          <div className="kit-sec-eye">Questions</div>
          <h2 className="kit-sec-title">Straight<br/><em>answers.</em></h2>

          <div className="kit-faq">
            {FAQS.map((faq, i) => (
              <div className="faq-item" key={i}>
                <button className="faq-q" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                  {faq.q}
                  <span className={`faq-arrow${openFaq === i ? ' open' : ''}`}>›</span>
                </button>
                {openFaq === i && (
                  <div className="faq-a">{faq.a}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── BOTTOM CTA ── */}
      <div className="kit-bottom">
        <h2 className="kit-bottom-headline">
          STOP LETTING YOUR<br/>
          <span>RECORD SPEAK FIRST.</span>
        </h2>
        <div className="kit-bottom-sub">Five documents. Your story. $79. Delivered today.</div>
        <button className="kit-buy-btn" onClick={handleBuy} disabled={loading} style={{ fontSize: '1.3rem', padding: '1.2rem 4rem' }}>
          {loading ? 'REDIRECTING...' : 'GET YOUR NARRATIVE KIT →'}
        </button>
        <p style={{ marginTop: '1.25rem', fontFamily: "'DM Mono',monospace", fontSize: '0.52rem', color: '#2a2a2a', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
          Want the full platform? <a href="/" style={{ color: '#3a3a3a', textDecoration: 'underline' }}>Start with Sparky at felonsmelon.com →</a>
        </p>
      </div>

      {/* ── FOOTER ── */}
      <footer className="kit-footer">
        <div className="kit-footer-brand">
          <strong>FELON&apos;S MELON</strong> · Narrative Kit Direct · felonsmelon.com/kit
        </div>
        <div style={{ fontFamily: "'DM Mono',monospace", fontSize: '0.46rem', color: '#222', letterSpacing: '0.1em' }}>
          Not legal advice · Document generation tool · kirkbradford0@gmail.com
        </div>
      </footer>

    </div>
  );
}
