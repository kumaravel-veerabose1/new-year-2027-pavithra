/* Crisp inline SVG icons – used instead of emoji for a more refined look. */
const base = { width: '1em', height: '1em', viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true };

export const Sparkle = ({ className }) => (
  <svg {...base} className={className}>
    <path d="M12 2c.5 4.6 2.4 7.5 8 10-5.6 2.5-7.5 5.4-8 10-.5-4.6-2.4-7.5-8-10 5.6-2.5 7.5-5.4 8-10Z" fill="currentColor" />
  </svg>
);

export const HeartIcon = ({ className }) => (
  <svg {...base} viewBox="0 0 24 24" className={className}>
    <defs>
      <linearGradient id="hg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ff9ec4" />
        <stop offset="1" stopColor="#ff3d7f" />
      </linearGradient>
    </defs>
    <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.6 4.5c2 0 3.5 1.1 5.4 3.2 1.9-2.1 3.4-3.2 5.4-3.2 3.6 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21Z" fill="url(#hg)" />
  </svg>
);

export const HeartSolid = ({ className }) => (
  <svg {...base} className={className}>
    <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.6 4.5c2 0 3.5 1.1 5.4 3.2 1.9-2.1 3.4-3.2 5.4-3.2 3.6 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21Z" fill="currentColor" />
  </svg>
);

export const Envelope = ({ className }) => (
  <svg {...base} className={className} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="m4 7.5 8 6 8-6" />
  </svg>
);

export const Arrow = ({ className }) => (
  <svg {...base} className={className} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export const Replay = ({ className }) => (
  <svg {...base} className={className} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
    <path d="M3.5 4.5v4.2h4.2" />
  </svg>
);

export const SoundOn = ({ className }) => (
  <svg {...base} className={className} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" fill="currentColor" fillOpacity=".2" />
    <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
  </svg>
);

export const SoundOff = ({ className }) => (
  <svg {...base} className={className} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" fill="currentColor" fillOpacity=".2" />
    <path d="m16 9.5 5 5m0-5-5 5" />
  </svg>
);

export const Close = ({ className }) => (
  <svg {...base} className={className} stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="m6 6 12 12M18 6 6 18" />
  </svg>
);

export const Teddy = ({ className }) => (
  <svg {...base} className={className}>
    <circle cx="6" cy="6" r="2.6" fill="currentColor" />
    <circle cx="18" cy="6" r="2.6" fill="currentColor" />
    <circle cx="12" cy="13" r="7.5" fill="currentColor" />
    <ellipse cx="12" cy="15.2" rx="3" ry="2.3" fill="#fff" fillOpacity=".85" />
    <circle cx="9" cy="11.5" r="1" fill="#5a1740" />
    <circle cx="15" cy="11.5" r="1" fill="#5a1740" />
    <ellipse cx="12" cy="14.2" rx="1" ry=".7" fill="#5a1740" />
  </svg>
);
