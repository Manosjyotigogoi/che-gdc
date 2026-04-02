import { useState, useEffect, useRef } from "react";
import { db } from "./firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

// ─── Inline style for custom fonts & CSS vars ───────────────────────────────
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400&family=DM+Sans:wght@300;400;500&display=swap');

    :root {
      --sand:   #e8dcc8;
      --bone:   #f5f0e8;
      --deep:   #1a2e3b;
      --teal:   #2d7d6f;
      --teal2:  #3aa08f;
      --rust:   #b85c38;
      --stone:  #8c7b6e;
      --water:  #4a9eba;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      background: var(--bone);
      color: var(--deep);
      font-family: 'DM Sans', sans-serif;
      overflow-x: hidden;
    }

    .font-display { font-family: 'Playfair Display', serif; }

    /* ── Water ripple bg ── */
    .ripple-bg {
      background:
        radial-gradient(ellipse 80% 50% at 20% 40%, rgba(45,125,111,0.12) 0%, transparent 60%),
        radial-gradient(ellipse 60% 40% at 80% 70%, rgba(74,158,186,0.10) 0%, transparent 55%),
        var(--bone);
    }

    /* ── Noise texture overlay ── */
    .noise::after {
      content: '';
      position: fixed;
      inset: 0;
      pointer-events: none;
      opacity: 0.025;
      background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
      background-size: 200px;
      z-index: 9999;
    }

    /* ── Fade-up animation ── */
    @keyframes fadeUp {
      from { opacity: 0; transform: translateY(30px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .fade-up { animation: fadeUp 0.8s ease forwards; }
    .delay-1 { animation-delay: 0.15s; opacity: 0; }
    .delay-2 { animation-delay: 0.30s; opacity: 0; }
    .delay-3 { animation-delay: 0.45s; opacity: 0; }
    .delay-4 { animation-delay: 0.60s; opacity: 0; }

    /* ── Wavy divider ── */
    .wave-divider svg { display: block; width: 100%; }

    /* ── Stat card hover ── */
    .stat-card { transition: transform 0.3s ease, box-shadow 0.3s ease; }
    .stat-card:hover { transform: translateY(-6px); box-shadow: 0 20px 50px rgba(26,46,59,0.12); }

    /* ── Nav link underline ── */
    .nav-link {
      position: relative;
      text-decoration: none;
    }
    .nav-link::after {
      content: '';
      position: absolute;
      left: 0; bottom: -2px;
      width: 0; height: 1.5px;
      background: var(--teal);
      transition: width 0.3s ease;
    }
    .nav-link:hover::after { width: 100%; }

    /* ── Animated water fill bar ── */
    @keyframes fillBar {
      from { width: 0%; }
      to   { width: var(--target); }
    }
    .fill-bar { animation: fillBar 1.4s ease forwards; }

    /* ── Quote block left border pulse ── */
    @keyframes borderPulse {
      0%,100% { border-color: var(--teal); }
      50%      { border-color: var(--water); }
    }
    .quote-block { animation: borderPulse 3s ease-in-out infinite; }

    /* ── Parallax hero image ── */
    .hero-img-wrap { overflow: hidden; }

    /* ── Section label ── */
    .section-label {
      letter-spacing: 0.18em;
      font-size: 0.7rem;
      text-transform: uppercase;
      color: var(--teal);
      font-weight: 500;
    }

    /* ── Scrollbar ── */
    ::-webkit-scrollbar { width: 6px; }
    ::-webkit-scrollbar-track { background: var(--bone); }
    ::-webkit-scrollbar-thumb { background: var(--teal); border-radius: 3px; }
  `}</style>
);

// ─── SVG Wave ───────────────────────────────────────────────────────────────
const Wave = ({ fill = "#e8dcc8", flip = false }) => (
  <div className="wave-divider" style={{ transform: flip ? "scaleY(-1)" : "none" }}>
    <svg viewBox="0 0 1440 80" preserveAspectRatio="none" height="80">
      <path
        d="M0,40 C240,80 480,0 720,40 C960,80 1200,0 1440,40 L1440,80 L0,80 Z"
        fill={fill}
      />
    </svg>
  </div>
);

// ─── Animated Stat Bar ───────────────────────────────────────────────────────
const StatBar = ({ label, value, percent, color = "var(--teal)" }) => (
  <div className="mb-5">
    <div className="flex justify-between mb-1" style={{ fontSize: "0.85rem" }}>
      <span style={{ color: "var(--deep)", fontWeight: 500 }}>{label}</span>
      <span style={{ color, fontWeight: 600 }}>{value}</span>
    </div>
    <div style={{ height: 8, background: "rgba(26,46,59,0.08)", borderRadius: 99, overflow: "hidden" }}>
      <div
        className="fill-bar"
        style={{
          height: "100%",
          borderRadius: 99,
          background: color,
          "--target": percent,
        }}
      />
    </div>
  </div>
);

// ─── Navigation ──────────────────────────────────────────────────────────────
const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = ["Crisis", "Data", "Causes", "Solutions", "Act Now"];

  return (
    <nav
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        transition: "all 0.4s ease",
        background: scrolled ? "rgba(245,240,232,0.92)" : "transparent",
        backdropFilter: scrolled ? "blur(12px)" : "none",
        borderBottom: scrolled ? "1px solid rgba(45,125,111,0.15)" : "none",
        padding: scrolled ? "14px 0" : "24px 0",
      }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 32px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <svg width="28" height="28" viewBox="0 0 28 28">
            <path d="M14 2 C14 2 5 12 5 18 a9 9 0 0 0 18 0 C23 12 14 2 14 2Z" fill="var(--teal)" opacity="0.9"/>
            <ellipse cx="10" cy="19" rx="2" ry="1.2" fill="white" opacity="0.5"/>
          </svg>
          <span className="font-display" style={{ fontWeight: 700, fontSize: "1.1rem", color: "var(--deep)", letterSpacing: "-0.01em" }}>
            Aqua<span style={{ color: "var(--teal)" }}>Depth</span>
          </span>
        </div>

        {/* Desktop Links */}
        <div style={{ display: "flex", gap: 32, alignItems: "center" }} className="hidden md:flex">
          {links.map((l) => (
            <a key={l} href={`#${l.toLowerCase().replace(" ", "-")}`}
               className="nav-link"
               style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--deep)", letterSpacing: "0.02em" }}>
              {l}
            </a>
          ))}
          <a href="#act-now"
             style={{
               background: "var(--teal)", color: "white",
               padding: "8px 20px", borderRadius: 99,
               fontSize: "0.82rem", fontWeight: 600, letterSpacing: "0.04em",
               textDecoration: "none", transition: "background 0.25s"
             }}
             onMouseEnter={e => e.target.style.background = "var(--teal2)"}
             onMouseLeave={e => e.target.style.background = "var(--teal)"}>
            Take Action
          </a>
        </div>

        {/* Mobile Hamburger */}
        <button onClick={() => setMenuOpen(!menuOpen)} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", gap: 5 }} className="flex md:hidden">
          {[0,1,2].map(i => (
            <span key={i} style={{ display: "block", width: 24, height: 2, background: "var(--deep)", borderRadius: 99, transition: "all 0.3s", transform: menuOpen && i === 1 ? "scaleX(0)" : "none" }}/>
          ))}
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div style={{ background: "var(--bone)", padding: "16px 32px 24px", borderTop: "1px solid rgba(45,125,111,0.1)" }}>
          {links.map(l => (
            <a key={l} href={`#${l.toLowerCase().replace(" ", "-")}`}
               style={{ display: "block", padding: "10px 0", color: "var(--deep)", textDecoration: "none", fontSize: "0.95rem", borderBottom: "1px solid rgba(0,0,0,0.06)" }}
               onClick={() => setMenuOpen(false)}>
              {l}
            </a>
          ))}
        </div>
      )}
    </nav>
  );
};

// ─── Hero ────────────────────────────────────────────────────────────────────
const Hero = () => (
  <section id="crisis" className="ripple-bg" style={{ minHeight: "100vh", display: "flex", alignItems: "center", paddingTop: 100, paddingBottom: 60, position: "relative" }}>
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 32px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 80, alignItems: "center" }}
         className="grid-cols-1 md:grid-cols-2">

      {/* Left — Text */}
      <div>
        <p className="section-label fade-up" style={{ marginBottom: 20 }}>Global Groundwater Crisis</p>
        <h1 className="font-display fade-up delay-1"
            style={{ fontSize: "clamp(2.4rem, 5vw, 4rem)", lineHeight: 1.1, fontWeight: 900, color: "var(--deep)", marginBottom: 28 }}>
          The Water{" "}
          <em style={{ color: "var(--teal)", fontStyle: "italic" }}>Beneath</em>{" "}
          Our Feet Is Disappearing
        </h1>

        <p className="fade-up delay-2"
           style={{ fontSize: "1.05rem", lineHeight: 1.8, color: "var(--stone)", maxWidth: 480, marginBottom: 40 }}>
          Groundwater supplies drinking water to over 2 billion people and irrigates 40% of the world's food crops. Yet a 2024 study of 1,693 aquifer systems found that 71% are declining — many faster than nature can replenish them.
        </p>

        <div className="fade-up delay-3" style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          <a href="#data"
             style={{ background: "var(--deep)", color: "white", padding: "14px 32px", borderRadius: 99, fontWeight: 600, fontSize: "0.9rem", textDecoration: "none", letterSpacing: "0.03em", transition: "background 0.25s" }}
             onMouseEnter={e => e.target.style.background = "var(--teal)"}
             onMouseLeave={e => e.target.style.background = "var(--deep)"}>
            Explore the Data
          </a>
          <a href="#solutions"
             style={{ border: "1.5px solid var(--teal)", color: "var(--teal)", padding: "14px 32px", borderRadius: 99, fontWeight: 600, fontSize: "0.9rem", textDecoration: "none", letterSpacing: "0.03em", transition: "all 0.25s", background: "transparent" }}
             onMouseEnter={e => { e.target.style.background = "var(--teal)"; e.target.style.color = "white"; }}
             onMouseLeave={e => { e.target.style.background = "transparent"; e.target.style.color = "var(--teal)"; }}>
            See Solutions
          </a>
        </div>
      </div>

      {/* Right — Visual placeholder */}
      <div className="fade-up delay-2 hero-img-wrap" style={{ position: "relative" }}>
        {/* Replace this div with an <img> or illustration */}
        <div style={{
          width: "100%", aspectRatio: "4/3",
          borderRadius: 24,
          background: "linear-gradient(135deg, rgba(45,125,111,0.15) 0%, rgba(74,158,186,0.2) 100%)",
          border: "1px solid rgba(45,125,111,0.2)",
          display: "flex", alignItems: "center", justifyContent: "center",
          position: "relative", overflow: "hidden"
        }}>
          {/* Decorative water-drop rings */}
          {[1,2,3].map(i => (
            <div key={i} style={{
              position: "absolute",
              width: `${i * 30}%`, height: `${i * 30}%`,
              borderRadius: "50%",
              border: `1px solid rgba(45,125,111,${0.3 - i * 0.07})`,
              top: "50%", left: "50%",
              transform: "translate(-50%, -50%)"
            }}/>
          ))}
          <svg width="64" height="80" viewBox="0 0 28 36" style={{ opacity: 0.5 }}>
            <path d="M14 2 C14 2 2 16 2 24 a12 12 0 0 0 24 0 C26 16 14 2 14 2Z" fill="var(--teal)"/>
          </svg>
          <span style={{ position: "absolute", bottom: 20, fontSize: "0.75rem", color: "var(--stone)", letterSpacing: "0.1em", textTransform: "uppercase" }}>
            Hero image / illustration
          </span>
        </div>

        {/* Floating badge */}
        <div style={{
          position: "absolute", top: -16, right: -16,
          background: "var(--rust)", color: "white",
          borderRadius: 16, padding: "12px 20px",
          boxShadow: "0 8px 32px rgba(184,92,56,0.3)"
        }}>
          <p style={{ fontSize: "0.65rem", letterSpacing: "0.1em", textTransform: "uppercase", opacity: 0.85 }}>Critically Low</p>
          <p className="font-display" style={{ fontSize: "1.6rem", fontWeight: 900, lineHeight: 1 }}>71%</p>
          <p style={{ fontSize: "0.7rem", opacity: 0.8, marginTop: 2 }}>Aquifers declining</p>
        </div>
      </div>
    </div>

    {/* Scroll hint */}
    <div style={{ position: "absolute", bottom: 36, left: "50%", transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, opacity: 0.4 }}>
      <span style={{ fontSize: "0.65rem", letterSpacing: "0.15em", textTransform: "uppercase" }}>Scroll</span>
      <div style={{ width: 1, height: 40, background: "var(--teal)" }}/>
    </div>
  </section>
);

// ─── Stats Strip ─────────────────────────────────────────────────────────────
const StatsStrip = () => {
  const stats = [
    { num: "71%",   label: "Aquifers Declining",       sub: "Of 1,693 systems monitored globally" },
    { num: "2.0 B", label: "People Depend on It",       sub: "For their primary drinking water" },
    { num: "36%",   label: "Dropping >10 cm/yr",        sub: "Over a third falling rapidly" },
    { num: "2050",  label: "Projected Crisis Point",    sub: "When demand may outstrip supply" },
  ];

  return (
    <section id="data" style={{ background: "var(--deep)", padding: "72px 0" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 32px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 2 }}>
        {stats.map((s, i) => (
          <div key={i} className="stat-card"
               style={{
                 padding: "36px 28px",
                 borderRight: i < stats.length - 1 ? "1px solid rgba(255,255,255,0.08)" : "none",
                 textAlign: "center"
               }}>
            <p className="font-display" style={{ fontSize: "2.8rem", fontWeight: 900, color: i % 2 === 0 ? "var(--teal2)" : "var(--water)", lineHeight: 1 }}>
              {s.num}
            </p>
            <p style={{ color: "white", fontWeight: 600, marginTop: 12, marginBottom: 6, fontSize: "0.95rem" }}>{s.label}</p>
            <p style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.78rem", letterSpacing: "0.05em" }}>{s.sub}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

// ─── Crisis Overview ─────────────────────────────────────────────────────────
const CrisisSection = () => (
  <section style={{ padding: "100px 0", background: "var(--bone)" }}>
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 32px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 80, alignItems: "start" }}>

        {/* Sticky label column */}
        <div style={{ position: "sticky", top: 140 }}>
          <p className="section-label" style={{ marginBottom: 16 }}>Understanding the Crisis</p>
          <h2 className="font-display" style={{ fontSize: "2.4rem", fontWeight: 800, lineHeight: 1.15, color: "var(--deep)" }}>
            What Is Groundwater Depletion?
          </h2>
          <div style={{ width: 40, height: 3, background: "var(--teal)", borderRadius: 99, marginTop: 24 }}/>
        </div>

        {/* Content column */}
        <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
          {/* Intro paragraph */}
          <p style={{ fontSize: "1.1rem", lineHeight: 1.9, color: "var(--stone)" }}>
            Groundwater is water stored in porous rock formations underground called aquifers. These hidden reservoirs hold 99% of all liquid freshwater on Earth and sustain ecosystems, agriculture, and drinking supplies for billions. When extraction exceeds natural recharge over years and decades, water tables plummet — a process known as groundwater depletion — threatening food security, ecosystems, and the very land beneath our feet.
          </p>

          {/* Pull quote */}
          <blockquote className="quote-block"
                      style={{ borderLeft: "3px solid var(--teal)", paddingLeft: 28, marginLeft: 0 }}>
            <p className="font-display" style={{ fontSize: "1.5rem", fontStyle: "italic", lineHeight: 1.5, color: "var(--deep)", fontWeight: 400 }}>
              "Groundwater is being pumped at unsustainable rates around the world, and the consequences of inaction will be devastating for billions of people and the planet."
            </p>
            <cite style={{ display: "block", marginTop: 16, fontSize: "0.8rem", color: "var(--stone)", letterSpacing: "0.08em", textTransform: "uppercase", fontStyle: "normal" }}>
              — Nature, Global Groundwater Assessment, 2024
            </cite>
          </blockquote>

          {/* Second paragraph */}
          <p style={{ fontSize: "1rem", lineHeight: 1.85, color: "var(--stone)" }}>
            A 2024 study published in Nature, analyzing 170,000 monitoring wells across 40+ countries, found that water levels are falling in 71% of the world's aquifer systems. In 36% of them, levels drop by more than 10 cm every year — and in 12%, the decline exceeds 50 cm per year. India's northwest, Iran's central plateau, California's Central Valley, and the North China Plain are among the hardest-hit regions, where aquifers that took millennia to fill could be functionally exhausted within decades.
          </p>
        </div>
      </div>
    </div>
  </section>
);

// ─── Causes Section ───────────────────────────────────────────────────────────
const CausesSection = () => {
  const causes = [
    { icon: "🌾", title: "Agricultural Overuse",    desc: "Irrigation accounts for roughly 70% of global groundwater withdrawals. Flood-irrigation techniques in India, Pakistan, and the western US consume vast volumes, often far exceeding natural recharge rates." },
    { icon: "🏙️", title: "Urban Demand",            desc: "Rapid urbanization is pushing cities like Mexico City, Jakarta, and Chennai to pump deeper wells as populations grow. Urban groundwater demand has doubled in many developing nations since 2000." },
    { icon: "🌡️", title: "Climate Change",           desc: "Rising temperatures intensify droughts and shift monsoon patterns, reducing the rainfall that recharges aquifers. Glacial melt — once a steady recharge source — is declining across the Himalayas and Andes." },
    { icon: "⛏️", title: "Industrial Extraction",   desc: "Mining, energy production, and manufacturing draw billions of liters from underground reserves. Hydraulic fracturing alone can use 5–25 million liters of water per well, much of it groundwater." },
    { icon: "🚰", title: "Inefficient Infrastructure", desc: "Aging pipe networks in cities like London and Delhi lose 20–40% of treated water to leaks before it reaches consumers, driving additional groundwater pumping to cover shortfalls." },
    { icon: "📉", title: "Poor Regulation",          desc: "In many countries, groundwater extraction is essentially unregulated. India has over 20 million private wells with minimal oversight, enabling unchecked depletion of shared aquifer resources." },
  ];

  return (
    <section id="causes" style={{ background: "var(--sand)", padding: "100px 0" }}>
      <Wave fill="var(--bone)" flip />
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 32px" }}>
        <div style={{ textAlign: "center", marginBottom: 64 }}>
          <p className="section-label" style={{ marginBottom: 12 }}>Root Causes</p>
          <h2 className="font-display" style={{ fontSize: "2.6rem", fontWeight: 800, color: "var(--deep)" }}>
            Why Are Aquifers Depleting?
          </h2>
          <p style={{ maxWidth: 560, margin: "20px auto 0", color: "var(--stone)", lineHeight: 1.7 }}>
            Groundwater depletion is driven by a convergence of human demands and environmental shifts — no single cause acts alone.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 24 }}>
          {causes.map((c, i) => (
            <div key={i} className="stat-card"
                 style={{
                   background: "var(--bone)",
                   borderRadius: 20,
                   padding: "36px 28px",
                   border: "1px solid rgba(45,125,111,0.12)"
                 }}>
              <span style={{ fontSize: "2.2rem", display: "block", marginBottom: 18 }}>{c.icon}</span>
              <h3 style={{ fontWeight: 700, marginBottom: 10, color: "var(--deep)", fontSize: "1.05rem" }}>{c.title}</h3>
              <p style={{ color: "var(--stone)", lineHeight: 1.7, fontSize: "0.9rem" }}>{c.desc}</p>
            </div>
          ))}
        </div>
      </div>
      <Wave fill="var(--sand)" />
    </section>
  );
};

// ─── Data Visualization Section ───────────────────────────────────────────────
const DataSection = () => (
  <section style={{ background: "var(--bone)", padding: "100px 0" }}>
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 32px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 64, alignItems: "center" }}>

      {/* Chart / Map placeholder */}
      <div style={{
        background: "var(--sand)",
        borderRadius: 24,
        padding: 40,
        minHeight: 380,
        display: "flex", flexDirection: "column",
        border: "1px solid rgba(45,125,111,0.15)"
      }}>
        <p className="section-label" style={{ marginBottom: 20 }}>Depletion by Region</p>
        {/* Replace StatBars with real chart or data viz */}
        <StatBar label="Northwest India (Punjab)" value="156%" percent="95%" color="var(--rust)" />
        <StatBar label="Iran (Central Plateau)" value="50+ cm/yr" percent="78%" color="var(--rust)" />
        <StatBar label="USA (Central Valley, CA)" value="~1.5 m/yr" percent="62%" color="var(--teal)" />
        <StatBar label="North China Plain" value="30 cm/yr" percent="50%" color="var(--teal)" />
        <StatBar label="Chile (Norte Grande)" value="20 cm/yr" percent="38%" color="var(--water)" />
        <p style={{ marginTop: "auto", fontSize: "0.72rem", color: "var(--stone)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
          Source: Nature (2024), UN-IGRAC, Central Ground Water Board of India
        </p>
      </div>

      {/* Text */}
      <div>
        <p className="section-label" style={{ marginBottom: 16 }}>By the Numbers</p>
        <h2 className="font-display" style={{ fontSize: "2.2rem", fontWeight: 800, lineHeight: 1.2, color: "var(--deep)", marginBottom: 24 }}>
          A Crisis Playing Out in Real Time
        </h2>
        <p style={{ color: "var(--stone)", lineHeight: 1.85, marginBottom: 20 }}>
          India's Punjab state extracts 156% of its annual recharge, making it one of the most over-exploited groundwater regions on Earth. Iran's Rashtkhar aquifer and California's Central Valley are declining at over 50 cm per year, while 30% of the world's regional aquifers have seen depletion accelerate over the past four decades.
        </p>
        <p style={{ color: "var(--stone)", lineHeight: 1.85, marginBottom: 32 }}>
          The Ogallala Aquifer beneath the US Great Plains — one of the world's largest — has lost over 410 km³ of water since the 1950s. Meanwhile, the North China Plain, which feeds a quarter of China's grain production, drops by roughly 30 cm each year. If current trends continue, several major aquifers face functional depletion by mid-century.
        </p>

        {/* Two mini-stats */}
        <div style={{ display: "flex", gap: 24 }}>
          {[{ num: "410 km³", label: "Water lost from the Ogallala Aquifer since the 1950s" }, { num: "12%", label: "Aquifers declining more than 50 cm per year globally" }].map((stat, i) => (
            <div key={i} style={{ flex: 1, background: "var(--sand)", borderRadius: 16, padding: "20px 24px", border: "1px solid rgba(45,125,111,0.12)" }}>
              <p className="font-display" style={{ fontSize: "2rem", fontWeight: 900, color: i === 0 ? "var(--teal)" : "var(--rust)", lineHeight: 1 }}>{stat.num}</p>
              <p style={{ fontSize: "0.8rem", color: "var(--stone)", marginTop: 8, lineHeight: 1.5 }}>{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  </section>
);

// ─── Impact Section ───────────────────────────────────────────────────────────
const ImpactSection = () => {
  const impacts = [
    { color: "var(--teal)",  title: "Food Security",    body: "Groundwater irrigates roughly 40% of the world's food crops. As aquifers drop, wells run dry, pumping costs soar, and crop yields fall — threatening food supplies for billions, especially in South Asia and sub-Saharan Africa." },
    { color: "var(--water)", title: "Drinking Water",   body: "Over 2 billion people rely on groundwater as their primary source of drinking water. Declining water tables mean deeper, more expensive wells and, for the poorest communities, complete loss of access to safe water." },
    { color: "var(--rust)",  title: "Ecosystem Damage", body: "Falling groundwater levels reduce river base flows, shrink wetlands, and destroy habitats. Across the US Great Plains and India's Gangetic Plain, spring-fed streams and lakes are vanishing, taking biodiversity with them." },
    { color: "var(--stone)", title: "Land Subsidence",  body: "When aquifers are drained, the ground above compresses and sinks irreversibly. Jakarta is sinking up to 25 cm per year; parts of California's Central Valley have dropped nearly 9 meters since the 1920s, damaging roads, canals, and buildings." },
  ];

  return (
    <section style={{ background: "var(--deep)", padding: "100px 0" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 32px" }}>
        <div style={{ textAlign: "center", marginBottom: 64 }}>
          <p className="section-label" style={{ marginBottom: 12, color: "var(--teal2)" }}>The Consequences</p>
          <h2 className="font-display" style={{ fontSize: "2.6rem", fontWeight: 800, color: "white" }}>
            What's at Stake
          </h2>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 2 }}>
          {impacts.map((imp, i) => (
            <div key={i} className="stat-card"
                 style={{
                   padding: "48px 32px",
                   borderRight: i < impacts.length - 1 ? "1px solid rgba(255,255,255,0.06)" : "none",
                   borderTop: `3px solid ${imp.color}`
                 }}>
              <h3 className="font-display" style={{ color: imp.color, fontSize: "1.4rem", fontWeight: 700, marginBottom: 16 }}>{imp.title}</h3>
              <p style={{ color: "rgba(255,255,255,0.6)", lineHeight: 1.75, fontSize: "0.9rem" }}>{imp.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

// ─── Solutions Section ────────────────────────────────────────────────────────
const SolutionsSection = () => {
  const [active, setActive] = useState(0);
  const solutions = [
    { tag: "Policy",      title: "Governance & Regulation",   body: "Countries like Australia and Spain have implemented cap-and-trade groundwater permits that reduced extraction by 20–30%. India's Atal Bhujal Yojana — a $6 billion programme — incentivizes community-level water budgeting. The UN's 2022 Groundwater Summit called for all nations to meter major wells and regulate extraction by 2030.",
      points: ["Mandate well registration and extraction metering", "Set science-based annual pumping caps per aquifer", "Create transboundary aquifer management agreements"] },
    { tag: "Technology",  title: "Smart Water Tech",          body: "IoT soil-moisture sensors and satellite-based remote sensing (e.g., NASA's GRACE mission) now allow real-time tracking of aquifer health. AI-driven pump scheduling can cut agricultural water use by 15–25%. Managed Aquifer Recharge (MAR) — intentionally channeling surface water underground — has revived water levels in Arizona's Avra Valley and Switzerland's Genevese aquifer.",
      points: ["Deploy real-time IoT groundwater monitoring networks", "Use AI to optimise irrigation schedules and reduce waste", "Scale Managed Aquifer Recharge across depleted basins"] },
    { tag: "Community",   title: "Grassroots & Local Action", body: "In Rajasthan, community-built johads (earthen check dams) have recharged local aquifers and revived over 1,000 dried-up wells. Rainwater harvesting mandates in Chennai and São Paulo have reduced municipal groundwater reliance. Traditional practices like qanats in Iran and stepwells in Gujarat are being restored as low-tech recharge solutions.",
      points: ["Build community check dams and percolation ponds", "Mandate rooftop rainwater harvesting in cities", "Restore and protect traditional water harvesting systems"] },
    { tag: "Agriculture", title: "Sustainable Farming",       body: "Israel's shift to drip irrigation cut agricultural water use by 50% with no loss in yield. Crop diversification — replacing water-intensive rice with millets in Punjab — could reduce groundwater extraction by 30%. Soil moisture sensors and deficit irrigation techniques further minimise waste while maintaining productivity.",
      points: ["Transition to drip and sprinkler irrigation systems", "Promote drought-resistant crop varieties and millets", "Adopt precision soil-moisture monitoring for every field"] },
  ];

  return (
    <section id="solutions" style={{ background: "var(--bone)", padding: "100px 0" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 32px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 80, alignItems: "center" }}>
          {/* Tabs */}
          <div>
            <p className="section-label" style={{ marginBottom: 16 }}>Pathways Forward</p>
            <h2 className="font-display" style={{ fontSize: "2.4rem", fontWeight: 800, lineHeight: 1.15, color: "var(--deep)", marginBottom: 48 }}>
              Solutions That Work
            </h2>
            {solutions.map((s, i) => (
              <button key={i} onClick={() => setActive(i)}
                      style={{
                        display: "block", width: "100%", textAlign: "left",
                        background: active === i ? "var(--teal)" : "transparent",
                        border: "none", borderRadius: 12, padding: "18px 24px",
                        cursor: "pointer", marginBottom: 8,
                        transition: "all 0.25s"
                      }}>
                <span style={{ fontSize: "0.65rem", letterSpacing: "0.15em", textTransform: "uppercase", color: active === i ? "rgba(255,255,255,0.7)" : "var(--teal)", display: "block", marginBottom: 4 }}>
                  {s.tag}
                </span>
                <span style={{ fontWeight: 600, color: active === i ? "white" : "var(--deep)", fontSize: "1rem" }}>
                  {s.title}
                </span>
              </button>
            ))}
          </div>

          {/* Detail pane */}
          <div style={{
            background: "var(--sand)", borderRadius: 24,
            padding: "48px 40px", minHeight: 360,
            border: "1px solid rgba(45,125,111,0.12)",
            display: "flex", flexDirection: "column", justifyContent: "center"
          }}>
            <span style={{ fontSize: "0.65rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--teal)", display: "block", marginBottom: 12 }}>
              {solutions[active].tag}
            </span>
            <h3 className="font-display" style={{ fontSize: "1.9rem", fontWeight: 800, color: "var(--deep)", marginBottom: 24 }}>
              {solutions[active].title}
            </h3>
            <p style={{ color: "var(--stone)", lineHeight: 1.85, marginBottom: 32 }}>
              {solutions[active].body}
            </p>
            {/* Add bullet points, steps, or examples inside each solution */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {(solutions[active].points || []).map((pt, j) => (
                <div key={j} style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--teal)", marginTop: 8, flexShrink: 0 }}/>
                  <p style={{ color: "var(--stone)", fontSize: "0.9rem", lineHeight: 1.6 }}>{pt}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// ─── Share Modal ──────────────────────────────────────────────────────────────
const ShareModal = ({ open, onClose }) => {
  const [form, setForm] = useState({ name: "", address: "", email: "", message: "" });
  const [status, setStatus] = useState("idle"); // idle | sending | success | error
  const [errorMsg, setErrorMsg] = useState("");

  const handle = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setStatus("sending");
    try {
      if (!form.name || !form.email || !form.message) {
        throw new Error("Name, email, and message are required.");
      }
      await addDoc(collection(db, "submissions"), {
        name: form.name.trim(),
        address: (form.address || "").trim(),
        email: form.email.trim(),
        message: form.message.trim(),
        submittedAt: serverTimestamp(),
      });
      setStatus("success");
      setForm({ name: "", address: "", email: "", message: "" });
      setTimeout(() => { setStatus("idle"); onClose(); }, 2000);
    } catch (err) {
      setErrorMsg(err.message);
      setStatus("error");
    }
  };

  if (!open) return null;

  const inputStyle = {
    width: "100%", padding: "14px 18px", borderRadius: 12,
    border: "1.5px solid rgba(45,125,111,0.2)", background: "var(--bone)",
    fontSize: "0.92rem", color: "var(--deep)", fontFamily: "'DM Sans', sans-serif",
    outline: "none", transition: "border-color 0.25s",
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 200,
        background: "rgba(26,46,59,0.6)", backdropFilter: "blur(8px)",
        display: "flex", alignItems: "center", justifyContent: "center",
        animation: "fadeUp 0.3s ease",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "white", borderRadius: 28, padding: "48px 40px",
          width: "100%", maxWidth: 520, maxHeight: "90vh", overflowY: "auto",
          boxShadow: "0 32px 80px rgba(26,46,59,0.25)",
          position: "relative",
        }}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          style={{
            position: "absolute", top: 20, right: 20,
            background: "none", border: "none", cursor: "pointer",
            fontSize: "1.4rem", color: "var(--stone)", lineHeight: 1,
          }}
        >
          ✕
        </button>

        <p className="section-label" style={{ marginBottom: 10 }}>Share Your Voice</p>
        <h2 className="font-display" style={{ fontSize: "1.8rem", fontWeight: 800, color: "var(--deep)", marginBottom: 8 }}>
          Share a Fact or Concern
        </h2>
        <p style={{ color: "var(--stone)", fontSize: "0.9rem", lineHeight: 1.6, marginBottom: 32 }}>
          Help spread awareness about the groundwater crisis. Share a fact, personal story, or concern — your voice matters.
        </p>

        {status === "success" ? (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <div style={{ fontSize: "3rem", marginBottom: 16 }}>✅</div>
            <p className="font-display" style={{ fontSize: "1.4rem", fontWeight: 700, color: "var(--teal)", marginBottom: 8 }}>Thank You!</p>
            <p style={{ color: "var(--stone)", fontSize: "0.9rem" }}>Your submission has been saved successfully.</p>
          </div>
        ) : (
          <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div>
              <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "var(--deep)", marginBottom: 6, letterSpacing: "0.04em" }}>Full Name *</label>
              <input
                type="text" required value={form.name} onChange={handle("name")}
                placeholder="Enter your full name"
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = "var(--teal)"}
                onBlur={e => e.target.style.borderColor = "rgba(45,125,111,0.2)"}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "var(--deep)", marginBottom: 6, letterSpacing: "0.04em" }}>Address</label>
              <input
                type="text" value={form.address} onChange={handle("address")}
                placeholder="City, State, Country"
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = "var(--teal)"}
                onBlur={e => e.target.style.borderColor = "rgba(45,125,111,0.2)"}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "var(--deep)", marginBottom: 6, letterSpacing: "0.04em" }}>Email *</label>
              <input
                type="email" required value={form.email} onChange={handle("email")}
                placeholder="you@example.com"
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = "var(--teal)"}
                onBlur={e => e.target.style.borderColor = "rgba(45,125,111,0.2)"}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "var(--deep)", marginBottom: 6, letterSpacing: "0.04em" }}>Fact or Concern *</label>
              <textarea
                required value={form.message} onChange={handle("message")}
                placeholder="Share a groundwater fact, personal experience, or your concern..."
                rows={4}
                style={{ ...inputStyle, resize: "vertical", minHeight: 100 }}
                onFocus={e => e.target.style.borderColor = "var(--teal)"}
                onBlur={e => e.target.style.borderColor = "rgba(45,125,111,0.2)"}
              />
            </div>

            {status === "error" && (
              <p style={{ color: "var(--rust)", fontSize: "0.85rem", background: "rgba(184,92,56,0.08)", padding: "10px 16px", borderRadius: 10 }}>
                ⚠ {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={status === "sending"}
              style={{
                background: "var(--teal)", color: "white",
                padding: "16px 32px", borderRadius: 99, border: "none",
                fontWeight: 700, fontSize: "0.95rem", cursor: "pointer",
                letterSpacing: "0.03em", transition: "background 0.25s",
                opacity: status === "sending" ? 0.7 : 1,
                fontFamily: "'DM Sans', sans-serif",
                marginTop: 8,
              }}
              onMouseEnter={e => { if (status !== "sending") e.target.style.background = "var(--teal2)"; }}
              onMouseLeave={e => e.target.style.background = "var(--teal)"}
            >
              {status === "sending" ? "Submitting…" : "Submit"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

// ─── Call to Action ───────────────────────────────────────────────────────────
const CTASection = ({ onShareClick }) => (
  <section id="act-now" style={{ background: "var(--teal)", padding: "100px 0", position: "relative", overflow: "hidden" }}>
    {/* BG decoration */}
    <div style={{ position: "absolute", top: -80, right: -80, width: 400, height: 400, borderRadius: "50%", background: "rgba(255,255,255,0.06)" }}/>
    <div style={{ position: "absolute", bottom: -120, left: -60, width: 320, height: 320, borderRadius: "50%", background: "rgba(255,255,255,0.04)" }}/>

    <div style={{ maxWidth: 800, margin: "0 auto", padding: "0 32px", textAlign: "center", position: "relative" }}>
      <p style={{ fontSize: "0.7rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "rgba(255,255,255,0.6)", marginBottom: 20 }}>
        Take Action
      </p>
      <h2 className="font-display" style={{ fontSize: "3rem", fontWeight: 900, color: "white", lineHeight: 1.1, marginBottom: 24 }}>
        Every Drop Saved Today Is Water for Tomorrow
      </h2>
      <p style={{ color: "rgba(255,255,255,0.75)", lineHeight: 1.8, fontSize: "1.05rem", maxWidth: 560, margin: "0 auto 48px" }}>
        Fix a leak, harvest rain, choose water-wise crops, demand metered wells — small changes multiplied by billions of people can reverse the decline. Support policies that protect aquifers before they're gone.
      </p>

      <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
        <a href="#"
           style={{ background: "white", color: "var(--teal)", padding: "16px 40px", borderRadius: 99, fontWeight: 700, fontSize: "0.95rem", textDecoration: "none", letterSpacing: "0.03em", transition: "transform 0.2s" }}
           onMouseEnter={e => e.target.style.transform = "scale(1.03)"}
           onMouseLeave={e => e.target.style.transform = "scale(1)"}>
          Pledge to Save Water
        </a>
        <button
           onClick={onShareClick}
           style={{ border: "2px solid rgba(255,255,255,0.5)", color: "white", padding: "16px 40px", borderRadius: 99, fontWeight: 600, fontSize: "0.95rem", letterSpacing: "0.03em", transition: "border-color 0.25s", background: "transparent", cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}
           onMouseEnter={e => e.target.style.borderColor = "white"}
           onMouseLeave={e => e.target.style.borderColor = "rgba(255,255,255,0.5)"}>
          Share the Facts
        </button>
      </div>
    </div>
  </section>
);

// ─── Footer ───────────────────────────────────────────────────────────────────
const Footer = () => (
  <footer style={{ background: "var(--deep)", padding: "64px 0 40px" }}>
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 32px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 48, marginBottom: 56 }}>
        {/* Brand */}
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <svg width="24" height="24" viewBox="0 0 28 28">
              <path d="M14 2 C14 2 5 12 5 18 a9 9 0 0 0 18 0 C23 12 14 2 14 2Z" fill="var(--teal2)"/>
            </svg>
            <span className="font-display" style={{ color: "white", fontWeight: 700 }}>
              Aqua<span style={{ color: "var(--teal2)" }}>Depth</span>
            </span>
          </div>
          <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.85rem", lineHeight: 1.7, maxWidth: 260 }}>
            Raising awareness about global groundwater depletion through data-driven storytelling. Every drop counts.
          </p>
        </div>

        {/* Column links — repeat for each footer column */}
        {[
          { col: "Learn", links: ["What Is Groundwater", "Global Aquifer Map", "Depletion Timeline", "Research Papers"] },
          { col: "Get Involved", links: ["Reduce Your Usage", "Community Projects", "Volunteer", "Donate"] },
          { col: "Resources", links: ["UN Water Report", "Nature 2024 Study", "NASA GRACE Data", "IGRAC Portal"] },
        ].map(({ col, links }) => (
          <div key={col}>
            <p style={{ color: "white", fontWeight: 600, marginBottom: 20, fontSize: "0.85rem", letterSpacing: "0.06em" }}>{col}</p>
            {links.map(l => (
              <a key={l} href="#" style={{ display: "block", color: "rgba(255,255,255,0.4)", fontSize: "0.82rem", textDecoration: "none", marginBottom: 12, transition: "color 0.2s" }}
                 onMouseEnter={e => e.target.style.color = "var(--teal2)"}
                 onMouseLeave={e => e.target.style.color = "rgba(255,255,255,0.4)"}>
                {l}
              </a>
            ))}
          </div>
        ))}
      </div>

      <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 32, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
        <p style={{ color: "rgba(255,255,255,0.3)", fontSize: "0.78rem" }}>
          © {new Date().getFullYear()} AquaDepth · All rights reserved
        </p>
        <div style={{ display: "flex", gap: 24 }}>
          {["Privacy", "Terms", "Contact"].map(l => (
            <a key={l} href="#" style={{ color: "rgba(255,255,255,0.3)", fontSize: "0.78rem", textDecoration: "none", transition: "color 0.2s" }}
               onMouseEnter={e => e.target.style.color = "var(--teal2)"}
               onMouseLeave={e => e.target.style.color = "rgba(255,255,255,0.3)"}>
              {l}
            </a>
          ))}
        </div>
      </div>
    </div>
  </footer>
);

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [shareOpen, setShareOpen] = useState(false);

  return (
    <>
      <GlobalStyles />
      <div className="noise">
        <Navbar />
        <Hero />
        <StatsStrip />
        <CrisisSection />
        <CausesSection />
        <DataSection />
        <ImpactSection />
        <SolutionsSection />
        <CTASection onShareClick={() => setShareOpen(true)} />
        <Footer />
      </div>
      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} />
    </>
  );
}
