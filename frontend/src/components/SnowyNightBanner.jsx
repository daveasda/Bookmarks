import { useRef, useId } from "react";
import { Link } from "react-router-dom";

const covers = [
  ["#e8f2ff", "#9bb7d6"],
  ["#c0392b", "#5c1510"],
  ["#f5e6c8", "#c9a86a"],
  ["#2c4a6e", "#101f33"],
  ["#dfe9f2", "#8fa6bf"],
  ["#4f7a5b", "#1f3a2a"],
];

const snowflakes = Array.from({ length: 60 }, (_, i) => ({
  left: `${(i * 37.73) % 100}%`,
  duration: `${6 + (i * 1.37) % 8}s`,
  delay: `${-(i * 1.73) % 14}s`,
  size: i % 3 === 0 ? 9 : 5,
}));

export default function SnowyNightBanner() {
  const bannerRef = useRef(null);
  const id = useId();

  const handleMouseMove = (event) => {
    const banner = bannerRef.current;
    if (!banner) return;

    const rect = banner.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;

    banner.style.setProperty("--mountain-1", `${x * -40}px`);
    banner.style.setProperty("--mountain-2", `${x * -24}px`);
    banner.style.setProperty("--mountain-3", `${x * -12}px`);
  };

  const handleMouseLeave = () => {
    const banner = bannerRef.current;
    if (!banner) return;

    banner.style.setProperty("--mountain-1", "0px");
    banner.style.setProperty("--mountain-2", "0px");
    banner.style.setProperty("--mountain-3", "0px");
  };

  return (
    <section
      ref={bannerRef}
      className="sn-banner"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* MOON */}
      <div className="sn-moon" aria-hidden="true" />

      {/* SNOWY MOUNTAINS */}
      <svg
        className="sn-mountain sn-mountain-1"
        viewBox="0 0 2000 180"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 180 L0 110 L200 50 L380 110 L560 30
          L760 120 L940 60 L1120 115 L1300 40
          L1480 110 L1660 55 L1840 115 L2000 80
          L2000 180Z"
          fill="#7f99b8"
        />
      </svg>

      <svg
        className="sn-mountain sn-mountain-2"
        viewBox="0 0 2000 150"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 150 L0 80 L180 20 L330 90 L470 40
          L640 110 L800 30 L960 100 L1120 50
          L1280 105 L1440 25 L1600 95 L1760 45
          L1920 100 L2000 70 L2000 150Z"
          fill="#a9bfd6"
        />
      </svg>

      <svg
        className="sn-mountain sn-mountain-3"
        viewBox="0 0 2000 110"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 110 L0 70 Q120 40 240 62
          Q380 20 520 58 Q660 30 800 66
          Q960 26 1120 60 Q1280 34 1440 64
          Q1600 28 1760 58 Q1880 40 2000 62
          L2000 110Z"
          fill="#eef5fb"
        />
      </svg>

      <div className="sn-glow" aria-hidden="true" />

      {/* BANNER CONTENT */}
      <div className="sn-content">
        <span className="sn-kicker">
          A WINTER READING NIGHT
        </span>

        <h2>Quiet snow, long reads</h2>

        <p>Stories to keep you warm all season.</p>

        <Link to="/books" className="sn-button">
          Explore winter reads
        </Link>
      </div>

      {/* ANIMATED BOOKS */}
      <div className="sn-books">
        {covers.map(([light, dark], i) => (
          <button
            key={i}
            type="button"
            className="sn-book"
            aria-label={`Open illustrated book ${i + 1}`}
            style={{
              "--cover-bg": `linear-gradient(
                170deg, ${light}, ${dark}
              )`,
            }}
          >
            <div className="sn-front" />

            <div className="sn-spread">
              <svg viewBox="0 0 266 188">
                <defs>
                  <linearGradient
                    id={`${id}-paper-${i}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0" stopColor="#fdf9ee" />
                    <stop offset="1" stopColor="#f1e7cc" />
                  </linearGradient>

                  <linearGradient
                    id={`${id}-leather-${i}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0" stopColor="#8a5530" />
                    <stop offset="1" stopColor="#4f2e17" />
                  </linearGradient>
                </defs>

                {/* LEATHER COVER */}
                <rect
                  x="2"
                  y="4"
                  width="262"
                  height="180"
                  rx="12"
                  fill={`url(#${id}-leather-${i})`}
                  stroke="#2e1a0c"
                />

                {/* PAGE EDGES */}
                <path
                  d="M18 20 Q72 8 124 16 L124 172
                  Q72 164 18 172 Z"
                  fill="#e8dcbc"
                />

                <path
                  d="M142 16 Q195 8 248 20 L248 172
                  Q195 164 142 172 Z"
                  fill="#e8dcbc"
                />

                {/* OPEN PAGES */}
                <path
                  d="M16 16 Q71 4 124 12 L124 168
                  Q71 160 16 168 Z"
                  fill={`url(#${id}-paper-${i})`}
                />

                <path
                  d="M142 12 Q195 4 250 16 L250 168
                  Q195 160 142 168 Z"
                  fill={`url(#${id}-paper-${i})`}
                />

                {/* TEXT LINES */}
                {Array.from({ length: 7 }, (_, line) => (
                  <g
                    key={line}
                    stroke="#b9a57a"
                    strokeWidth="1"
                    opacity=".6"
                  >
                    <line
                      x1="32"
                      y1={40 + line * 16}
                      x2="110"
                      y2={38 + line * 16}
                    />

                    <line
                      x1="158"
                      y1={38 + line * 16}
                      x2="234"
                      y2={40 + line * 16}
                    />
                  </g>
                ))}

                {/* CENTER FOLD */}
                <rect
                  x="124"
                  y="12"
                  width="18"
                  height="156"
                  fill="#000"
                  opacity=".12"
                />
              </svg>
            </div>
          </button>
        ))}
      </div>

      {/* FALLING SNOW */}
      <div className="sn-snowfall" aria-hidden="true">
        {snowflakes.map((flake, i) => (
          <span
            key={i}
            className="sn-snowflake"
            style={{
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              animationDuration: flake.duration,
              animationDelay: flake.delay,
              opacity: flake.size === 9 ? 0.6 : 0.9,
            }}
          />
        ))}
      </div>
    </section>
  );
}