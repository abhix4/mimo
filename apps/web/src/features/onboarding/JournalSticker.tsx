// Small paper cutouts for the notebook, all in the same 48-unit square.
const stickers = {
  leaf: <>
    <path fill="#5eb777" d="M22 37C7 38 1 28 3 18q1-4 5-3 15 1 14 22"/>
    <path fill="#88ce77" d="M22 30C20 14 30 5 42 5q4 0 4 4c0 12-7 23-24 21"/>
    <path d="M21 43q0-16 15-28M22 36 10 23" fill="none" stroke="#30835f" strokeWidth="3.7"/>
  </>,
  heart: <g transform="rotate(-8 24 24)">
    <path fill="#f26769" d="M24 43C19 40 2 28 2 17 2 3 16 1 24 11 32 1 46 4 46 17c0 11-17 23-22 26Z"/>
    <path fill="#ff9182" d="M24 39C17 35 2 23 3 14 6 3 17 3 24 12 31 2 44 4 45 14c1 11-14 22-21 25"/>
    <path stroke="#ffe2ca" strokeWidth="4" d="M10 16q1-5 6-5" fill="none"/>
  </g>,
  sun: <>
    <path d="M24 3v4m15 2-3 3m9 12h-4m-2 15-3-3M24 45v-4M9 39l3-3M3 24h4M9 9l3 3" stroke="#f8ad29" strokeWidth="4.3"/>
    <circle cx="24" cy="24" r="13.5" fill="#ffcb43"/>
    <path d="M16 21q2-5 6-5" stroke="#fff3a7" strokeWidth="3" fill="none"/>
    <path d="M20 26q4 6 8 0" stroke="#a5601f" strokeWidth="2.3" fill="none"/>
  </>,
  journal: <g transform="rotate(-9 24 24)">
    <rect x="6" y="3" width="35" height="41" rx="6" fill="#107368"/>
    <rect x="9" y="33" width="30" height="8" rx="3" fill="#ffeaba"/>
    <path fill="#ffad3c" d="M24 34h8v13l-4-3-4 3Z"/>
    <path fill="#48b99b" d="M12 3h25q4 0 4 4v28H12q-4 0-6 3V9q0-6 6-6"/>
    <path d="M13 4v30" stroke="#248d74" strokeWidth="3"/>
    <path fill="#fff3ca" d="M26 26c-15-9-5-17 0-11 6-6 15 3 0 11"/>
  </g>,
  chat: <>
    <path fill="#3ca290" d="M44 41q1 4-9 0c-15 2-20-7-19-14s9-11 18-10q16 4 10 19Z"/>
    <path fill="#6bc9fb" d="M5 35q-5 2-2-8C-4 13 8 4 19 4s19 5 19 14c0 10-10 15-23 13Z"/>
    <path d="M11 18h.1m8 0h.1m8 0h.1" stroke="white" strokeWidth="4.5"/>
  </>,
  pencil: <g transform="rotate(42 24 24)">
    <path d="M16 32h16l-7 14q-1 2-2 0Z" fill="#eab478"/>
    <path d="M21 42h6l-2 4q-1 2-2 0" fill="#4e473c"/>
    <rect x="16" y="1" width="16" height="18" rx="5" fill="#ff8072"/>
    <path fill="#ffad29" d="M16 12h16v20l-4 2-4-2-4 2-4-2Z"/>
    <path fill="#ffd655" d="M16 12h9v20l-5 2-4-2Z"/>
    <rect x="15" y="9" width="18" height="6" rx="1.6" fill="#72b6bd"/>
    <rect x="15" y="9" width="11" height="6" rx="1.6" fill="#b1dee0"/>
    <path stroke="#fff4ad" strokeWidth="2.6" d="M20 18v11"/>
  </g>,
  rainbow: <g fill="none" strokeWidth="5.6">
    <path d="M4 34C4 1 44 1 44 34" stroke="#ff8a80"/>
    <path d="M9 34C9 8 39 8 39 34" stroke="#ffcb42"/>
    <path d="M14 34C14 15 34 15 34 34" stroke="#66c294"/>
    <path d="M3 40c-4-2-3-8 1-8 2-7 11-6 12 0 6 1 5 9-1 9H5Z" fill="#acdffa"/>
    <path d="M32 40c-5-1-5-8 0-8 1-7 12-6 12 1 6 2 4 8-1 8H34Z" fill="#acdffa"/>
  </g>,
  stars: <>
    <path fill="#ffb432" d="M15 11q2-5 4 0C24 32 42 22 24 33c-6 5-4 14-8 12-2-1-2-11-11-14-13-5 11-3 10-20"/>
    <path fill="#ffd04d" d="M34 2q2-3 3 1c1 5 3 8 9 10q3 2-1 3c-6 2-7 5-9 10-4 5-1-8-12-10-6-3 7-1 10-14"/>
    <path fill="#ff8a65" d="M36 32q1-3 3 0c1 4 9 4 5 7-7 2-4 11-9 3-9-8-3-1 1-10"/>
  </>,
  daisy: <>
    <path fill="white" d="M17 15C9-2 32-6 31 14 51 4 52 28 34 27 48 43 27 53 23 34 14 54-4 37 13 26-5 24 0 4 17 15Z"/>
    <circle cx="24" cy="23" r="7" fill="#f5ab2c"/>
  </>,
  flower: <>
    <path fill="#419970" d="M20 36Q4 39 3 24q0-4 4-3 14 2 13 15M22 43q-2-18 17-18 6 0 4 5-5 14-21 13"/>
    <path fill="#ffafa2" d="M16 14C6 4 23-6 27 8 34-4 47 9 36 17 50 20 41 36 31 26 30 40 12 35 18 23 5 30 0 13 16 14"/>
    <circle cx="25" cy="18" r="7" fill="#ffcd43"/>
  </>,
  moon: <>
    <path fill="#f4a835" d="M24 3C-5 5-4 45 24 45c11 0 19-8 21-16C27 39 10 21 24 3"/>
    <path fill="#ffce55" d="M24 3C0 6-2 37 22 41q14 2 23-12C27 37 12 18 24 3"/>
    <path fill="#8c94da" d="M34 6c5-6 1 4 11 7q3 2-1 3c-9 2-6 15-11 5q-1-4-6-6c-6-3 6-2 7-9"/>
  </>,
};

export default function JournalSticker({ name, size = 42 }: { name: keyof typeof stickers; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 48 48" strokeLinecap="round" strokeLinejoin="round">
    {stickers[name]}
  </svg>;
}
