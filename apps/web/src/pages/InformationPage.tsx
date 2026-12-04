import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';

export type InformationSection = {
  title: string;
  body: string;
};

type InformationPageProps = {
  eyebrow: string;
  title: string;
  intro: string;
  sections: InformationSection[];
  note?: string;
};

export default function InformationPage({
  eyebrow,
  title,
  intro,
  sections,
  note = 'SwapCircle is being built. Marketplace listings and bookings are not live yet.',
}: InformationPageProps): ReactElement {
  return (
    <main className="information-page page-width">
      <p className="breadcrumb">
        <Link to="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span>{title}</span>
      </p>

      <section className="information-intro">
        <p className="eyebrow">
          <span className="eyebrow-dot" />
          {eyebrow}
        </p>
        <h1>{title}</h1>
        <p className="information-lead">{intro}</p>
      </section>

      <section className="information-sections" aria-label={`${title} details`}>
        {sections.map((section, index) => (
          <article className="information-card" key={section.title}>
            <span className="idea-number">{String(index + 1).padStart(2, '0')}</span>
            <h2>{section.title}</h2>
            <p>{section.body}</p>
          </article>
        ))}
      </section>

      <aside className="information-note">
        <span className="note-symbol" aria-hidden="true">✳</span>
        <p>{note}</p>
        <Link to="/">Explore the SwapCircle idea</Link>
      </aside>
    </main>
  );
}
