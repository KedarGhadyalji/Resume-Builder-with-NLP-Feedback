import SkipLink from "../SkipLink";
import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import Wordmark from "../Wordmark";
import { REPO_URL } from "../../config/site";

export const focusRing = "underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-current";
const link = `hover:underline ${focusRing}`;

const SiteLayout = ({ children }) => {
  useEffect(() => {
    window.scrollTo(0, 0); // braces: an effect must not return what scrollTo returns
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-desk text-paper font-sans text-lg">
      <SkipLink />
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex justify-between items-center gap-4">
        <Link to="/" className={focusRing}>
          <Wordmark />
        </Link>
        <Link to="/app?state=login" className={`shrink-0 whitespace-nowrap ${link}`}>
          Sign in
        </Link>
      </header>
      <main id="main" className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6">{children}</main>
      <footer className="w-full max-w-7xl mx-auto px-6 py-8 text-sm text-sage flex flex-wrap gap-x-6 gap-y-2">
        <Link to="/privacy" className={link}>Privacy</Link>
        <Link to="/terms" className={link}>Terms</Link>
        <Link to="/contact" className={link}>Contact</Link>
        <a href={REPO_URL} className={link}>Source code on GitHub</a>
      </footer>
    </div>
  );
};

export default SiteLayout;
