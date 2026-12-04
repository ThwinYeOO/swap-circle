import type { ReactElement } from 'react';

type ItemIllustrationProps = {
  type: 'camera' | 'bike' | 'tool';
};

function ItemIllustration({ type }: ItemIllustrationProps): ReactElement {
  if (type === 'camera') {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M10 22h10l4-7h16l4 7h10a3 3 0 0 1 3 3v23a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V25a3 3 0 0 1 3-3Z" />
        <circle cx="32" cy="36" r="10" />
        <circle cx="48" cy="28" r="2" />
      </svg>
    );
  }

  if (type === 'bike') {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="15" cy="43" r="9" />
        <circle cx="49" cy="43" r="9" />
        <path d="m15 43 12-18 10 18H15Zm12-18h9m-4 0 7 0 10 18M22 25h-7" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="m39 12 13 13-7 7-13-13a13 13 0 0 1-17 17L9 42l13 13 6-6a13 13 0 0 1 17-17l7-7" />
      <path d="m14 47 4 4" />
    </svg>
  );
}

function ArrowIcon(): ReactElement {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M4 10h12m-5-5 5 5-5 5" />
    </svg>
  );
}

export default function HomePage(): ReactElement {
  return (
    <main>
      <section className="hero page-width" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            A more shareable way to live
          </p>
          <h1 id="hero-title">
            Borrow more.
            <br />
            <span>Buy less.</span>
          </h1>
          <p className="hero-description">
            The things we need don&apos;t always need to be ours. SwapCircle is
            being built to help neighbors share more of what they already have.
          </p>
          <form className="home-search" action="/discover" method="get" role="search">
            <label className="visually-hidden" htmlFor="home-item-search">
              Search for an item
            </label>
            <span className="search-icon" aria-hidden="true">⌕</span>
            <input
              id="home-item-search"
              type="search"
              name="q"
              placeholder="What are you looking for?"
              maxLength={100}
            />
            <button type="submit" aria-label="Search items">
              <ArrowIcon />
            </button>
          </form>
          <div className="hero-actions">
            <a className="button button-primary" href="#idea">
              Discover the idea <ArrowIcon />
            </a>
            <a className="text-link" href="#pilot">
              Why Yangon first?
            </a>
          </div>
          <div className="hero-footnote">
            <span className="footnote-mark" aria-hidden="true">
              ✳
            </span>
            Starting with community, one neighborhood at a time.
          </div>
        </div>

        <div className="hero-art" role="img" aria-label="Illustrations of a camera, bicycle, and hand tool">
          <div className="art-halo art-halo-large" />
          <div className="art-halo art-halo-small" />
          <div className="art-sun" />
          <p className="art-note">Good things<br />go further.</p>

          <article className="share-card card-bike">
            <div className="item-art item-art-blue">
              <ItemIllustration type="bike" />
            </div>
            <p className="item-category">GET OUTSIDE</p>
            <h2>A weekend bike</h2>
          </article>

          <article className="share-card card-camera">
            <div className="item-art item-art-yellow">
              <ItemIllustration type="camera" />
            </div>
            <p className="item-category">MAKE A MEMORY</p>
            <h2>A camera for the day</h2>
          </article>

          <article className="share-card card-tool">
            <div className="item-art item-art-green">
              <ItemIllustration type="tool" />
            </div>
            <p className="item-category">FIX SOMETHING</p>
            <h2>The right tool</h2>
          </article>

          <div className="art-caption">
            <span className="caption-dot" />
            A few ideas worth sharing
          </div>
        </div>
      </section>

      <section className="principles-band" aria-label="SwapCircle principles">
        <div className="page-width principles">
          <p>Less sitting idle.</p>
          <span aria-hidden="true">✳</span>
          <p>More making things happen.</p>
          <span aria-hidden="true">✳</span>
          <p>Better, together.</p>
        </div>
      </section>

      <section className="idea-section page-width" id="idea" aria-labelledby="idea-title">
        <div className="section-heading">
          <p className="eyebrow">A simple idea</p>
          <h2 id="idea-title">
            Make room for more
            <br />
            <span>by sharing what we have.</span>
          </h2>
          <p className="section-description">
            From a one-time project to a weekend plan, useful things can bring
            people together instead of gathering dust.
          </p>
        </div>

        <div className="idea-cards">
          <article className="idea-card">
            <span className="idea-number">01</span>
            <h3>Find what you need</h3>
            <p>Think cameras, tools, kitchen gear, and all the useful in-between.</p>
          </article>
          <article className="idea-card">
            <span className="idea-number">02</span>
            <h3>Keep it close</h3>
            <p>Start with the people and places that make a neighborhood feel local.</p>
          </article>
          <article className="idea-card">
            <span className="idea-number">03</span>
            <h3>Pass good things on</h3>
            <p>Use what you need, take care of it, and let someone else enjoy it next.</p>
          </article>
        </div>
      </section>

      <section className="pilot-section" id="pilot" aria-labelledby="pilot-title">
        <div className="page-width pilot-content">
          <div>
            <p className="eyebrow eyebrow-light">
              <span className="eyebrow-dot" />
              Our first chapter
            </p>
            <h2 id="pilot-title">
              Yangon, let&apos;s
              <br />
              <span>share a little more.</span>
            </h2>
            <p className="pilot-description">
              We&apos;re exploring a focused Yangon pilot around local needs,
              thoughtful sharing, and stronger neighborhood connections. These
              townships are possibilities, not active service areas.
            </p>
            <div className="pilot-locations">
              <p className="pilot-locations-label">Potential pilot townships</p>
              <ul className="township-list" aria-label="Yangon townships under consideration">
                <li>Kamayut</li>
                <li>Bahan</li>
                <li>Sanchaung</li>
                <li>Yankin</li>
                <li>Hlaing</li>
                <li>Tamwe</li>
              </ul>
              <p className="pilot-locations-note">
                Areas are still being considered. No rentals are available yet.
              </p>
            </div>
            <a className="button button-light" href="#top">
              Back to the beginning <ArrowIcon />
            </a>
          </div>
          <div className="pilot-stamp" aria-label="Exploring a potential pilot in Yangon, Myanmar">
            <span className="stamp-orbit" aria-hidden="true" />
            <span className="stamp-spark" aria-hidden="true">✳</span>
            <span className="stamp-city">EXPLORING IN</span>
            <strong>Yangon</strong>
            <span className="stamp-country">MYANMAR</span>
          </div>
        </div>
      </section>
    </main>
  );
}
