import { Link } from "react-router-dom";


const covers = [
  [
    "linear-gradient(170deg, #e26d5c, #7a2e25)",
    "#ffd27a",
  ],
  [
    "linear-gradient(170deg, #3f8f8b, #1a4a48)",
    "#f5efe0",
  ],
  [
    "linear-gradient(170deg, #f5efe0, #cdbf9a)",
    "#2e2a6b",
  ],
  [
    "linear-gradient(170deg, #6b5bd6, #2a1f70)",
    "#ffd27a",
  ],
  [
    "linear-gradient(170deg, #f2c96b, #b7842b)",
    "#2e2a6b",
  ],
  [
    "linear-gradient(170deg, #c94f7c, #5e1a3a)",
    "#f5efe0",
  ],
  [
    "linear-gradient(170deg, #8fb8de, #3a5f86)",
    "#fff6d6",
  ],
  [
    "linear-gradient(170deg, #2b5d3a, #10261a)",
    "#f2c96b",
  ],
];

const stars = Array.from({ length: 12 }, (_, i) => ({
  left: `${(i * 37.73 + 3) % 100}%`,
  top: `${10 + (i * 19.3) % 80}%`,
  delay: `${-((i * 0.73) % 3)}s`,
}));

export default function MidnightShelfStrip() {
  return (
    <section
      className="ms-banner"
      aria-label="Midnight reading collection"
    >
      {/* CONTINUOUSLY SCROLLING BOOKS */}
      <div className="ms-track" aria-hidden="true">
        {[0, 1].map((group) => (
          <div className="ms-book-group" key={group}>
            {[...covers, ...covers, ...covers].map(
              ([background, accent], i) => (
                <div className="ms-book" key={i}>
                  <div
                    className="ms-cover"
                    style={{
                      "--ms-cover-bg": background,
                      "--ms-accent": accent,
                    }}
                  >
                    <div className="ms-book-band" />
                    <div className="ms-book-dot" />
                  </div>
                </div>
              )
            )}
          </div>
        ))}
      </div>

      {/* DARK GRADIENT BEHIND TEXT */}
      <div className="ms-veil" aria-hidden="true" />

      {/* TWINKLING STARS */}
      {stars.map((star, i) => (
        <span
          key={i}
          className="ms-star"
          aria-hidden="true"
          style={{
            left: star.left,
            top: star.top,
            animationDelay: star.delay,
          }}
        />
      ))}

      {/* BANNER CONTENT */}
      <div className="ms-content">
        <span className="ms-kicker">
          KEEP TURNING THE PAGES
        </span>

        <h2>Stories that carry you past midnight</h2>

        <p>
          Hand-picked reads to pull you into the next chapter.
        </p>

        <Link to="/books" className="ms-button">
          See all picks
        </Link>
      </div>
    </section>
  );
}