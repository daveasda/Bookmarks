import { useRef } from "react";
import { Link } from "react-router-dom";

export default function MysteryBanner() {
  const bannerRef = useRef(null);

  const handleMouseMove = (event) => {
    const banner = bannerRef.current;
    if (!banner) return;

    const rect = banner.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;

    banner.querySelectorAll(".mystery-cover").forEach((cover, i) => {
      const depth = ((i % 3) + 1) * 0.6;
      cover.style.transform = `
        rotateY(${x * 30 * depth}deg)
        rotateX(${-y * 30 * depth}deg)
        translateZ(20px)
      `;
    });
  };

  const handleMouseLeave = () => {
    bannerRef.current
      ?.querySelectorAll(".mystery-cover")
      .forEach((cover) => {
        cover.style.transform = "";
      });
  };

  return (
    <section
      ref={bannerRef}
      className="mystery-banner"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className="mystery-noise" />
      <div className="mystery-scan" />
      <div className="mystery-vignette" />

      <div className="mystery-covers" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className={`mystery-cover mystery-cover-${i + 1}`}
          />
        ))}
      </div>

      <div className="mystery-content">
        <h2>Tune in. Something is watching.</h2>
        <p>Six unsettling reads for the long nights ahead.</p>
        <Link to="/books" className="mystery-shop-btn">
          EXPLORE NOW
        </Link>
      </div>

    </section>
  );
}