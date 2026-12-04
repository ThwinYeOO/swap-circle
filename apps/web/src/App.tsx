import type { ReactElement } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';

function ArrowIcon(): ReactElement {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M4 10h12m-5-5 5 5-5 5" />
    </svg>
  );
}

function BrandMark(): ReactElement {
  return (
    <span className="brand-mark" aria-hidden="true">
      <span />
      <span />
    </span>
  );
}

export default function App(): ReactElement {
  const { user, isLoading } = useAuth();
  const { pathname } = useLocation();
  const accountPath = pathname === '/signup' ? '/login' : '/signup';
  const accountLabel = pathname === '/signup' ? 'Sign in' : 'Create account';

  return (
    <div className="site-shell min-h-screen">
      <header className="site-header page-width">
        <Link className="brand" to="/" aria-label="SwapCircle home">
          <BrandMark />
          <span>SwapCircle</span>
        </Link>

        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/discover">Browse</NavLink>
          {user && <NavLink to="/messages">Messages</NavLink>}
          <NavLink to="/about">About</NavLink>
          <NavLink to="/vision">Vision</NavLink>
          <NavLink to="/mission">Mission</NavLink>
          <NavLink to="/how-it-works">How it works</NavLink>
        </nav>

        <Link className="header-link" to={user ? '/profile' : accountPath}>
          {user ? 'My profile' : isLoading ? 'Account' : accountLabel} <ArrowIcon />
        </Link>
      </header>

      <Outlet />

      <footer className="site-footer page-width">
        <Link className="brand footer-brand" to="/">
          <BrandMark />
          <span>SwapCircle</span>
        </Link>
        <p>Borrow more. Buy less.</p>
        <nav className="footer-nav" aria-label="Footer navigation">
          <Link to="/about">About</Link>
          <Link to="/vision">Vision</Link>
          <Link to="/mission">Mission</Link>
          <Link to="/how-it-works">How it works</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/terms">Terms</Link>
        </nav>
        <span className="footer-note">© 2026 SwapCircle. All rights reserved.</span>
      </footer>
      <ScrollRestoration />
    </div>
  );
}
