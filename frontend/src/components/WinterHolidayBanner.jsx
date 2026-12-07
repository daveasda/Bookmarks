import { Link } from "react-router-dom";

const covers = [
  [120, 150, "#b71c1c", "#5c0d0d", "#f5c542", "#f5c542", -6],
  [240, 160, "#f5f0e6", "#d9ccb0", "#1e6b3a", "#1e6b3a", 3],
  [360, 140, "#1e6b3a", "#0b3b20", "#c8102e", "#f5c542", -2],
  [480, 162, "#2a4f8c", "#122a52", "#f5c542", "#f5c542", 5],
  [1300, 162, "#f4c2c2", "#d78c8c", "#1e6b3a", "#fbf3dc", -4],
  [1420, 140, "#fbf3dc", "#e8dcb8", "#c8102e", "#c8102e", 2],
  [1540, 158, "#0b3b20", "#06200f", "#f5c542", "#f5c542", -3],
  [1660, 150, "#7a1c3a", "#3b0b1d", "#f5c542", "#f5c542", 6],
];

const lightColors = [
  "#ff5a5f",
  "#ffd54f",
  "#7ee08b",
  "#6ec6ff",
];

export default function WinterHolidayBanner() {
  const scrollToBooks = (event) => {
    const catalog = document.getElementById("book-catalog");

    if (catalog) {
      event.preventDefault();
      catalog.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section className="wh-banner">

      {/* CHRISTMAS LIGHTS */}
      <svg
        className="wh-lights"
        viewBox="0 0 1920 50"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 6 Q960 60 1920 6"
          fill="none"
          stroke="#091d12"
          strokeWidth="3"
        />

        {Array.from({ length: 10 }, (_, i) => {
          const x = 120 + i * 180;
          const t = x / 1920;
          const y = 6 + 108 * t * (1 - t);

          return (
            <circle
              key={i}
              className="wh-bulb"
              cx={x}
              cy={y}
              r="7"
              fill={lightColors[i % 4]}
              style={{
                animationDelay: `${i * 0.23}s`,
              }}
            />
          );
        })}
      </svg>

      {/* FESTIVE BOOK COVERS */}
      {covers.map(
        ([x, y, light, dark, ribbon, icon, angle], i) => (
          <div
            key={i}
            className={`wh-book wh-book-${i + 1}`}
            aria-hidden="true"
            style={{
              left: `${(x / 1920) * 100}%`,
              top: `${(y / 516) * 100}%`,
              "--cover-bg": `linear-gradient(
                170deg, ${light}, ${dark}
              )`,
              "--ribbon": ribbon,
              "--emblem": icon,
              "--angle": `${angle}deg`,
            }}
          >
            <div className="wh-cover">
              <div className="wh-emblem" />
            </div>
          </div>
        )
      )}

      {/* GOLDEN STAR */}
      <div className="wh-star" aria-hidden="true" />

      {/* GIFT BOXES */}
      <div className="wh-gift wh-gift-left" />
      <div className="wh-gift wh-gift-right" />

      {/* BANNER CONTENT */}
      <div className="wh-content">
        <span className="wh-kicker">
          THE HOLIDAY READING EDIT
        </span>

        <h1>Wrapped in winter stories</h1>

        <p>Cozy reads for quiet nights by the fire.</p>

        <Link
          to="/books#book-catalog"
          className="wh-button"
          onClick={scrollToBooks}
        >
          SHOP HOLIDAY PICKS
        </Link>
      </div>

      {/* FALLING SNOW */}
      <div className="wh-snowfall" aria-hidden="true">
        {Array.from({ length: 34 }, (_, i) => (
          <span
            key={i}
            className={`wh-snowflake ${
              i % 3 === 0 ? "wh-snowflake-big" : ""
            }`}
            style={{
              left: `${(i * 37.73) % 100}%`,
              animationDuration: `${7 + (i * 1.37) % 9}s`,
              animationDelay: `${-((i * 1.73) % 12)}s`,
            }}
          />
        ))}
      </div>

    </section>
  );
}