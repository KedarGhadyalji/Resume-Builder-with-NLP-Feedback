import React from "react";

// First stop for keyboard users: jump past the header.
const SkipLink = () => (
  <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-100 focus:bg-paper focus:text-ink focus:px-4 focus:py-2">
    Skip to content
  </a>
);

export default SkipLink;
