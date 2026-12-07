import { Link } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import BookSection from "./BookSection.jsx";
import Footer from "./Footer.jsx";
import { useBooks } from "../context/BookContext.jsx";
import MysteryBanner from "./MysteryBanner.jsx";
import ChristmasHero from "./ChristmasHero.jsx";
import EditorsPicks from "./EditorsPicks.jsx";
import SnowyNightBanner from "./SnowyNightBanner.jsx";

export default function Home() {
  const { books } = useBooks();

  return (
    <div className="bm-editorial bm-home">
      <Navbar />

      <main>
        {/* MAIN FEATURED BANNER */}
        <ChristmasHero />

        {/* INTRODUCTION */}
        <section className="home-welcome">
          <span className="home-eyebrow">
            YOUR NEXT CHAPTER STARTS HERE
          </span>

          <h1>Discover your next great read.</h1>

          <p>
            Stories to get lost in. Ideas to live by.
            Books you'll want to keep forever.
          </p>

          <Link to="/books" className="home-primary-link">
            Shop all books
          </Link>
        </section>

        {/* EDITORIAL READING BANNER */}
        <MysteryBanner />

        {/* BESTSELLERS */}
        <section className="home-shelf">
          <div className="home-shelf-heading">
            <div>
              <span className="home-eyebrow">
                READER FAVORITES
              </span>

              <h2>Bestsellers</h2>
            </div>

            <Link to="/books" className="home-view-all">
              View all books
            </Link>
          </div>

          <BookSection
            title="Popular on our shelves"
            books={books.slice(20, 25)}
          />
        </section>

        {/* PERSONALIZED BOOK COLLECTION */}
        <section className="home-featured-collection">

          <div className="home-featured-info">
            <span className="home-eyebrow">
              ✦ THE BOOKMARKS PERSONAL EDIT
            </span>

            <h2>Your taste. Your stories.</h2>

            <p>
              Every reader has a unique story. Imagine a
              bookshelf that evolves with your taste,
              learns from your past purchases, and brings
              your next favorite read a little closer.
              Discover a world of books curated with you in mind.
            </p>

            <Link to="/books" className="home-featured-link">
              Discover your next read →
            </Link>
          </div>

          <div className="home-featured-books">
            <h2 className="home-featured-title">
              Picked just for you
            </h2>

            <BookSection
              books={books.slice(0, 4)}
            />
          </div>

        </section>

        {/* FICTION PROMOTION */}
        <EditorsPicks />

        {/* CURATED COLLECTION */}
        <section className="home-shelf">
          <div className="home-shelf-heading">
            <div>
              <span className="home-eyebrow">
                HANDPICKED FOR YOU
              </span>

              <h2>Discover something wonderful</h2>
            </div>

            <Link to="/books" className="home-view-all">
              Explore the collection
            </Link>
          </div>

          <BookSection
            title="Explore our bookshelf"
            books={books.slice(15, 20)}
          />
        </section>

        {/* SNOWY NIGHT BANNER */}
        <SnowyNightBanner />

        {/* FINAL SHOPPING INVITATION */}
        <section className="home-final-cta">
          <span className="home-eyebrow">
            THE BOOKMARKS BOOKSHELF
          </span>

          <h2>A good book is always a good idea.</h2>

          <p>
            Find the stories, authors, and ideas
            you'll come back to again and again.
          </p>

          <Link to="/books" className="home-primary-link">
            Browse all books
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}