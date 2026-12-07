import { Link } from "react-router-dom";

const covers = [
  ["#2dd4bf", "#0f766e", "#fde68a", 20.25, 33, -6, -16, -24, -8, .05],
  ["#fde047", "#ca8a04", "#1f2937", 35.88, 33, 4, 8, -24, 3, .1],
  ["#fb7185", "#881337", "#fff1f2", 51.5, 33, -3, 14, -14, -2, .15],
  ["#a3e635", "#365314", "#ecfccb", 67.13, 33, 5, 20, -24, 6, .2],
  ["#60a5fa", "#1e3a8a", "#dbeafe", 28, 64.6, 2, -14, 12, -4, .25],
  ["#f5f0e6", "#d6c9ab", "#8b5e34", 43.63, 64.6, -4, 0, 12, 2, .12],
  ["#f97316", "#7c2d12", "#fed7aa", 59.25, 64.6, 6, 14, 12, 5, .18],
  ["#c084fc", "#4c1d95", "#f3e8ff", 74.88, 64.6, -2, 20, 12, -3, .22],
];

export default function EditorsPicks() {
  return (
    <section className="editors-picks">
      <div className="ep-stage">
        <div className="ep-sun" />

        <div className="ep-title">
          Our Favorite Fiction of the Year
          <small>HAND-PICKED BY OUR EDITORS</small>
        </div>

        {covers.map(
          ([c1, c2, icon, x, y, r, hx, hy, hr, delay], i) => (
            <div
              key={i}
              className="ep-cover"
              aria-hidden="true"
              style={{
                left: `${x}%`,
                top: `${y}%`,
                "--bg": `linear-gradient(170deg, ${c1}, ${c2})`,
                "--ic": icon,
                "--r": `${r}deg`,
                "--hx": `${hx}px`,
                "--hy": `${hy}px`,
                "--hr": `${hr}deg`,
                "--d": `${delay}s`,
              }}
            />
          )
        )}
      </div>

      <div className="ep-copy">
        <span className="ep-eyebrow">
          STORIES WORTH SHARING
        </span>

        <h2>Fiction that stays with you.</h2>

        <p>
          From unforgettable characters to extraordinary
          worlds, discover stories that make every page count.
        </p>

        <Link to="/books" className="ep-button">
          Explore fiction
        </Link>
      </div>
    </section>
  );
}