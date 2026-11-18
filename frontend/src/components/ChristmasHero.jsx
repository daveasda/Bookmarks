import { Link } from "react-router-dom";

/* Book artwork and placement recreated from the supplied original HTML. */
const covers = [
  {
    "x": 1.0417,
    "y": 3.876,
    "w": 7.8125,
    "h": 42.6357,
    "bg": "#23324a",
    "angle": -2.0,
    "svg": "<svg preserveaspectratio=\"xMidYMid slice\" viewbox=\"0 0 100 150\"><circle cx=\"50\" cy=\"60\" fill=\"#f3e9d2\" opacity=\".9\" r=\"26\"></circle><circle cx=\"62\" cy=\"52\" fill=\"#23324a\" r=\"24\"></circle><circle cx=\"20\" cy=\"18\" fill=\"#f3e9d2\" r=\"1.6\"></circle><circle cx=\"82\" cy=\"20\" fill=\"#f3e9d2\" r=\"1.4\"></circle><circle cx=\"30\" cy=\"110\" fill=\"#f3e9d2\" r=\"1.2\"></circle><circle cx=\"78\" cy=\"118\" fill=\"#f3e9d2\" r=\"1.8\"></circle><path d=\"M0 128 Q25 116 50 128 T100 128 V150 H0Z\" fill=\"#14202f\"></path></svg>"
  },
  {
    "x": 9.375,
    "y": 7.7519,
    "w": 6.7708,
    "h": 44.5736,
    "bg": "#f2e8d5",
    "angle": 1.0,
    "svg": "<svg preserveaspectratio=\"xMidYMid slice\" viewbox=\"0 0 100 150\"><g fill=\"none\" stroke=\"#b5532c\" stroke-width=\"2.5\"><circle cx=\"50\" cy=\"75\" r=\"14\"></circle><circle cx=\"50\" cy=\"75\" opacity=\".8\" r=\"28\"></circle><circle cx=\"50\" cy=\"75\" opacity=\".6\" r=\"42\"></circle><circle cx=\"50\" cy=\"75\" opacity=\".4\" r=\"56\"></circle></g><circle cx=\"50\" cy=\"75\" fill=\"#b5532c\" r=\"6\"></circle></svg>"
  },
  {
    "x": 16.6667,
    "y": 1.938,
    "w": 8.3333,
    "h": 48.4496,
    "bg": "#8c2f39",
    "angle": -1.0,
    "svg": "<svg preserveaspectratio=\"xMidYMid slice\" viewbox=\"0 0 100 150\"><path d=\"M20 150 V80 Q20 30 50 30 Q80 30 80 80 V150Z\" fill=\"#6e2029\"></path><path d=\"M34 150 V84 Q34 54 50 54 Q66 54 66 84 V150Z\" fill=\"#e0b84a\"></path><path d=\"M46 34 L52 34 L50 22Z\" fill=\"#e0b84a\"></path></svg>"
  },
  {
    "x": 25.5208,
    "y": 5.814,
    "w": 7.2917,
    "h": 46.5116,
    "bg": "#e0b84a",
    "angle": 2.0,
    "svg": "<svg preserveaspectratio=\"xMidYMid slice\" viewbox=\"0 0 100 150\"><g fill=\"#2a2110\"><circle cx=\"25\" cy=\"30\" r=\"3\"></circle><circle cx=\"50\" cy=\"30\" r=\"3\"></circle><circle cx=\"75\" cy=\"30\" r=\"3\"></circle><circle cx=\"25\" cy=\"55\" r=\"3\"></circle><circle cx=\"50\" cy=\"55\" r=\"3\"></circle><circle cx=\"75\" cy=\"55\" r=\"3\"></circle><circle cx=\"25\" cy=\"80\" r=\"3\"></circle><circle cx=\"50\" cy=\"80\" r=\"3\"></circle><circle cx=\"75\" cy=\"80\" r=\"3\"></circle><circle cx=\"25\" cy=\"105\" r=\"3\"></circle><circle cx=\"50\" cy=\"105\" r=\"3\"></circle><circle cx=\"75\" cy=\"105\" r=\"3\"></circle></g><path d=\"M0 130 L50 110 L100 130 V150 H0Z\" fill=\"#2a2110\" opacity=\".85\"></path></svg>"
  },
  {
    "x": 0.5208,
    "y": 52.3256,
    "w": 8.8542,
    "h": 46.5116,
    "bg": "#3d6b8c",
    "angle": -1.0,
    "svg": "<svg preserveaspectratio=\"xMidYMid slice\" viewbox=\"0 0 100 150\"><g fill=\"none\" opacity=\".85\" stroke=\"#f4f8fb\" stroke-width=\"2\"><path d=\"M0 50 Q25 40 50 50 T100 50\"></path><path d=\"M0 80 Q25 70 50 80 T100 80\"></path><path d=\"M0 110 Q25 100 50 110 T100 110\"></path></g><circle cx=\"72\" cy=\"30\" fill=\"#e0b84a\" r=\"10\"></circle></svg>"
  },
  {
    "x": 9.8958,
    "y": 56.2016,
    "w": 7.2917,
    "h": 42.6357,
    "bg": "#f5f0e6",
    "angle": 2.0,
    "svg": "<svg preserveaspectratio=\"xMidYMid slice\" viewbox=\"0 0 100 150\"><rect fill=\"#1f5c5c\" height=\"16\" width=\"60\" x=\"20\" y=\"30\"></rect><rect fill=\"#e0b84a\" height=\"16\" width=\"60\" x=\"20\" y=\"52\"></rect><rect fill=\"#c4572b\" height=\"16\" width=\"60\" x=\"20\" y=\"74\"></rect><rect fill=\"#1f5c5c\" height=\"16\" opacity=\".7\" width=\"60\" x=\"20\" y=\"96\"></rect></svg>"
  },
  {
    "x": 17.7083,
    "y": 54.2636,
    "w": 8.8542,
    "h": 44.5736,
    "bg": "#c4572b",
    "angle": -1.5,
    "svg": "<svg preserveaspectratio=\"xMidYMid slice\" viewbox=\"0 0 100 150\"><circle cx=\"50\" cy=\"70\" fill=\"#fbd27a\" r=\"20\"></circle><g stroke=\"#fbd27a\" stroke-linecap=\"round\" stroke-width=\"3\"><line x1=\"50\" x2=\"50\" y1=\"30\" y2=\"40\"></line><line x1=\"50\" x2=\"50\" y1=\"100\" y2=\"110\"></line><line x1=\"10\" x2=\"20\" y1=\"70\" y2=\"70\"></line><line x1=\"80\" x2=\"90\" y1=\"70\" y2=\"70\"></line><line x1=\"23\" x2=\"30\" y1=\"43\" y2=\"50\"></line><line x1=\"70\" x2=\"77\" y1=\"90\" y2=\"97\"></line><line x1=\"77\" x2=\"70\" y1=\"43\" y2=\"50\"></line><line x1=\"30\" x2=\"23\" y1=\"90\" y2=\"97\"></line></g><path d=\"M0 135 H100 V150 H0Z\" fill=\"#8a3516\"></path></svg>"
  },
  {
    "x": 27.0833,
    "y": 58.1395,
    "w": 5.7292,
    "h": 38.7597,
    "bg": "#2e4d3b",
    "angle": 1.5,
    "svg": "<svg preserveaspectratio=\"xMidYMid slice\" viewbox=\"0 0 100 150\"><g fill=\"none\" opacity=\".9\" stroke=\"#e8d27a\" stroke-width=\"2\"><path d=\"M50 20 L70 32 V56 L50 68 L30 56 V32Z\"></path><path d=\"M50 68 L70 80 V104 L50 116 L30 104 V80Z\"></path><path d=\"M30 32 L10 44 V68 L30 80\"></path><path d=\"M70 80 L90 92 V116 L70 128\"></path></g></svg>"
  },
  {
    "x": 69.2708,
    "y": 3.876,
    "w": 7.8125,
    "h": 44.5736,
    "bg": "#ff7a1a",
    "angle": 1.0,
    "svg": "<svg preserveaspectratio=\"xMidYMid slice\" viewbox=\"0 0 100 150\"><ellipse cx=\"50\" cy=\"60\" fill=\"#2a1400\" opacity=\".85\" rx=\"30\" ry=\"40\"></ellipse><path d=\"M50 22 Q60 10 72 14\" fill=\"none\" stroke=\"#2a1400\" stroke-width=\"3\"></path><ellipse cx=\"50\" cy=\"60\" fill=\"#ffb066\" rx=\"18\" ry=\"26\"></ellipse><path d=\"M0 130 Q50 115 100 130 V150 H0Z\" fill=\"#c95a0c\"></path></svg>"
  },
  {
    "x": 78.125,
    "y": 5.814,
    "w": 7.2917,
    "h": 44.5736,
    "bg": "#1c1c1c",
    "angle": -1.0,
    "svg": "<svg preserveaspectratio=\"xMidYMid slice\" viewbox=\"0 0 100 150\"><g opacity=\".85\" stroke=\"#e9c46a\" stroke-width=\"1.5\"><line x1=\"-10\" x2=\"110\" y1=\"20\" y2=\"-10\"></line><line x1=\"-10\" x2=\"110\" y1=\"40\" y2=\"10\"></line><line x1=\"-10\" x2=\"110\" y1=\"60\" y2=\"30\"></line><line x1=\"-10\" x2=\"110\" y1=\"80\" y2=\"50\"></line><line x1=\"-10\" x2=\"110\" y1=\"100\" y2=\"70\"></line></g><circle cx=\"50\" cy=\"110\" fill=\"none\" r=\"14\" stroke=\"#e9c46a\" stroke-width=\"2\"></circle></svg>"
  },
  {
    "x": 86.4583,
    "y": 1.938,
    "w": 8.3333,
    "h": 48.4496,
    "bg": "#f7c6d0",
    "angle": 1.5,
    "svg": "<svg preserveaspectratio=\"xMidYMid slice\" viewbox=\"0 0 100 150\"><g fill=\"#c8557a\"><circle cx=\"50\" cy=\"60\" r=\"10\"></circle><circle cx=\"38\" cy=\"50\" r=\"10\"></circle><circle cx=\"62\" cy=\"50\" r=\"10\"></circle><circle cx=\"38\" cy=\"70\" r=\"10\"></circle><circle cx=\"62\" cy=\"70\" r=\"10\"></circle><circle cx=\"50\" cy=\"80\" r=\"10\"></circle></g><circle cx=\"50\" cy=\"65\" fill=\"#fbe9c5\" r=\"6\"></circle><path d=\"M0 130 Q50 118 100 130 V150 H0Z\" fill=\"#c8557a\" opacity=\".5\"></path></svg>"
  },
  {
    "x": 90.625,
    "y": 58.1395,
    "w": 8.8542,
    "h": 38.7597,
    "bg": "#0e3b5c",
    "angle": -2.0,
    "svg": "<svg preserveaspectratio=\"xMidYMid slice\" viewbox=\"0 0 100 150\"><g fill=\"none\" stroke=\"#7fb3d5\" stroke-width=\"2\"><circle cx=\"50\" cy=\"75\" r=\"18\"></circle><circle cx=\"50\" cy=\"75\" opacity=\".7\" r=\"32\"></circle><circle cx=\"50\" cy=\"75\" opacity=\".45\" r=\"46\"></circle></g><circle cx=\"50\" cy=\"75\" fill=\"#e7f1f8\" r=\"6\"></circle></svg>"
  },
  {
    "x": 70.3125,
    "y": 58.1395,
    "w": 8.3333,
    "h": 38.7597,
    "bg": "#7fb3d5",
    "angle": -1.0,
    "svg": "<svg preserveaspectratio=\"xMidYMid slice\" viewbox=\"0 0 100 150\"><g opacity=\".35\" stroke=\"#0c2233\" stroke-width=\"5\"><line x1=\"-20\" x2=\"60\" y1=\"150\" y2=\"-20\"></line><line x1=\"0\" x2=\"80\" y1=\"150\" y2=\"-20\"></line><line x1=\"20\" x2=\"100\" y1=\"150\" y2=\"-20\"></line><line x1=\"40\" x2=\"120\" y1=\"150\" y2=\"-20\"></line></g></svg>"
  },
  {
    "x": 79.6875,
    "y": 60.0775,
    "w": 8.8542,
    "h": 38.7597,
    "bg": "#e8553d",
    "angle": 1.0,
    "svg": "<svg preserveaspectratio=\"xMidYMid slice\" viewbox=\"0 0 100 150\"><path d=\"M0 110 L35 50 L55 85 L70 60 L100 110Z\" fill=\"#a8301c\"></path><path d=\"M0 130 L30 90 L50 115 L75 80 L100 130Z\" fill=\"#fff\" opacity=\".35\"></path><circle cx=\"78\" cy=\"30\" fill=\"#ffd9c7\" r=\"9\"></circle></svg>"
  }
];

export default function ChristmasHero() {
  return (
    <section className="bm-xmas-hero" aria-label="Paperback picks of the year">
      <div className="bm-xmas-glow" aria-hidden="true" />
      {covers.map((cover, i) => (
        <div
          className="bm-xmas-cover"
          key={i}
          style={{
            left: `${cover.x}%`,
            top: `${cover.y}%`,
            width: `${cover.w}%`,
            height: `${cover.h}%`,
            backgroundColor: cover.bg,
            "--angle": `${cover.angle}deg`,
          }}
          aria-hidden="true"
        >
          <div className="bm-xmas-art" dangerouslySetInnerHTML={{ __html: cover.svg }} />
          <div className="bm-xmas-sheen" />
        </div>
      ))}
      <div className="bm-xmas-copy">
        <h1>The Paperback Picks<br />of the Year</h1>
        <p>Our favorite reads of 2026</p>
        <Link to="/books" className="bm-xmas-shop">SHOP NOW</Link>
      </div>
      <div className="bm-xmas-snow" aria-hidden="true">
        {Array.from({ length: 45 }, (_, i) => (
          <span key={i} style={{
            "--x": `${(i * 37.7) % 100}%`,
            "--delay": `${-((i * 1.31) % 12)}s`,
            "--duration": `${7 + (i % 7)}s`,
            "--size": `${2 + (i % 4)}px`,
            "--drift": `${(i % 2 ? 1 : -1) * (15 + i % 35)}px`,
          }} />
        ))}
      </div>
      <div className="bm-xmas-stars" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <span key={i} style={{
            left: `${(i * 29.3 + 7) % 94}%`,
            top: `${(i * 17.9 + 9) % 85}%`,
            animationDelay: `${-(i % 9) * .45}s`
          }}>✦</span>
        ))}
      </div>
      <div className="bm-xmas-lights" aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => (
          <span key={i} style={{ animationDelay: `${(i % 6) * -.3}s` }} />
        ))}
      </div>
    </section>
  );
}
