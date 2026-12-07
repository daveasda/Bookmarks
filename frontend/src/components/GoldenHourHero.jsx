import { useRef } from "react";
import { Link } from "react-router-dom";

const fireflies = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37.73 + 4) % 95}%`,
  top: `${20 + (i * 23.7) % 150}px`,
  delay: `${-((i * 1.37) % 7)}s`,
  depth: 0.4 + ((i * 0.17) % 0.6),
}));

const ripples = [
  { left: "18%", top: "30px", delay: "0s" },
  { left: "34%", top: "60px", delay: "1.3s" },
  { left: "64%", top: "40px", delay: "2.6s" },
  { left: "86%", top: "68px", delay: "0.8s" },
];

export default function GoldenHourHero() {
  const bannerRef = useRef(null);

  const handleMouseMove = (event) => {
    const banner = bannerRef.current;
    if (!banner) return;

    const rect = banner.getBoundingClientRect();

    const x =
      (event.clientX - rect.left) / rect.width - 0.5;

    const y =
      (event.clientY - rect.top) / rect.height - 0.5;

    banner.style.setProperty("--gh-x", `${x * 60}px`);
    banner.style.setProperty("--gh-y", `${y * 40}px`);

    banner.style.setProperty(
      "--gh-hill-1",
      `${x * -24}px`
    );

    banner.style.setProperty(
      "--gh-hill-2",
      `${x * -12}px`
    );
  };

  const handleMouseLeave = () => {
    const banner = bannerRef.current;
    if (!banner) return;

    banner.style.setProperty("--gh-x", "0px");
    banner.style.setProperty("--gh-y", "0px");
    banner.style.setProperty("--gh-hill-1", "0px");
    banner.style.setProperty("--gh-hill-2", "0px");
  };

  return (
    <section
      ref={bannerRef}
      className="gh-banner"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label="Golden Hour Reading"
    >
      {/* GLOWING SUN */}
      <div className="gh-sun" aria-hidden="true" />

      {/* DISTANT HILLS */}
      <svg
        className="gh-hills gh-hills-back"
        viewBox="0 0 1600 90"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 90 L0 50 Q200 10 420 46
          Q640 80 860 40 Q1080 4 1300 44
          Q1460 70 1600 36 L1600 90Z"
          fill="#b5507a"
        />
      </svg>

      {/* FOREGROUND HILLS */}
      <svg
        className="gh-hills gh-hills-front"
        viewBox="0 0 1600 120"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 120 L0 80 Q180 40 360 78
          Q560 110 780 72 Q1000 36 1220 76
          Q1420 104 1600 70 L1600 120Z"
          fill="#5a2a5e"
        />
      </svg>

      {/* WATER REFLECTION */}
      <div className="gh-water" aria-hidden="true">
        <div className="gh-reflection" />

        {ripples.map((ripple, i) => (
          <div
            key={i}
            className="gh-ripple"
            style={{
              left: ripple.left,
              top: ripple.top,
              animationDelay: ripple.delay,
            }}
          />
        ))}
      </div>

      {/* FLOATING FIREFLIES */}
      {fireflies.map((fly, i) => (
        <span
          key={i}
          className="gh-firefly"
          aria-hidden="true"
          style={{
            left: fly.left,
            top: fly.top,
            animationDelay: fly.delay,
            "--gh-depth": fly.depth,
          }}
        />
      ))}

      {/* BANNER CONTENT */}
      <div className="gh-content">
        <span className="gh-kicker">
          GOLDEN HOUR READING
        </span>

        <h2>Find your next favourite page</h2>

        <p>
          Fresh arrivals for long evenings and slow weekends.
        </p>

        <Link to="/books" className="gh-button">
          Browse new arrivals
        </Link>
      </div>
    </section>
  );
}