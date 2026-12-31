import { useEffect, useState } from 'react';
import './journal-bunny.css';

function Pip() {
  return (
    <g strokeLinecap="round">
      <ellipse fill="#437b36" opacity=".23" cx="570" cy="499" rx="80" ry="13" />
      <g fill="#ef812e">
        <ellipse cx="542" cy="495" rx="16" ry="7" transform="rotate(-7 542 495)"/>
        <ellipse cx="593" cy="495" rx="16" ry="7" transform="rotate(6 593 495)"/>
      </g>
      <g className="journal-pip">
        <path fill="#ffbc31" d="M608 454c18-1 24-10 26-17q5-10 10 1c6 14-1 30-24 35Z"/>
        <path fill="url(#pip-yellow)" d="M506 435c-9-36 25-65 58-65s62 24 63 65c0 36-19 58-61 58-33 0-57-20-60-58Z" />
        <path fill="#fffbca" d="M516 469c-1-28 12-46 39-46s43 24 40 65q-55 16-79-19" />
        <path fill="#ffad26" d="M590 442c19-6 30 5 27 25-14 5-28-8-27-25" />
        <path fill="url(#pip-yellow)" d="M590 441c15-13 38 6 34 23-16 4-31-5-34-23"/>
        <path fill="url(#pip-yellow)" d="M496 393c0-32 27-54 61-54 42 0 67 27 67 61s-32 51-64 51c-42 0-64-23-64-58"/>
        <path fill="#ffda42" d="M555 347c-1-9-15-21-9-26 6-5 20 9 21 18 4-10 15-16 19-11s-8 11-9 21"/>
        <ellipse fill="#ff9971" cx="589" cy="413" rx="14" ry="9"/>
        <ellipse fill="#ff9971" cx="509" cy="408" rx="10" ry="7"/>
        <g fill="#3c2823"><ellipse cx="520" cy="391" rx="6" ry="8"/><ellipse cx="575" cy="395" rx="7" ry="9"/></g>
        <path fill="#ff9638" d="M527 404c9-11 23-9 30-1s-2 14-15 14c-14 0-22-8-15-13"/>
        <path fill="none" stroke="#ec7626" strokeWidth="3" d="M529 407q11 4 19 1"/>
        <path fill="#fff6a0" d="M519 364q15-20 32-15c7 4 4 8-5 9q-11 1-21 10-9 6-6-4"/>
      </g>
    </g>
  );
}

function BunnyHead() {
  return (
    <g className="journal-bunny-head">
      <g transform="rotate(-6 337 269)">
        <path fill="url(#bunny-peach)" d="M240 206C205 179 148 83 182 39c19-24 57-19 80 11 28 35 43 106 36 143Z"/>
        <path fill="#ff928c" d="M251 200C226 169 193 81 216 69c25-15 59 83 60 127Z" />
        <path fill="#ffaaa1" d="M214 87Q222 64 239 91c19 29 24 65 27 101l9-4q-4-79-37-114c-12-12-25-10-24 13"/>
        <path fill="#ffedcf" d="M186 74c0-31 26-47 41-40q6 7-4 9-22 5-27 34-9 11-10-3" />
        <g className="journal-ear">
          <path fill="url(#bunny-peach)" d="M351 190C348 135 365 24 418 12c47-11 67 30 56 82-10 50-40 95-69 121Z"/>
          <path fill="#ff938b" d="M374 184c5-62 32-145 58-133s-8 115-34 145Z" />
          <path fill="#ffa79c" d="M375 186q11-84 40-117 19-21 26 5c3-34-21-34-38-1q-20 37-29 107"/>
          <path fill="#ffefd5" d="M392 46c9-20 37-34 51-22 5 6-1 7-11 7q-17 0-30 20-14 7-10-5" />
        </g>

        <path fill="url(#bunny-face)" d="M150 281c0-72 57-141 174-141 121 0 183 72 183 149 0 74-73 113-179 113-117 0-178-45-178-121"/>
        <path fill="#ffe0c6" d="M151 269c9-73 78-129 171-129 75 0 134 26 163 74-32-37-84-64-164-64-91 0-149 44-170 119"/>
        <path fill="#fff0d9" d="M151 294c5-27 58-34 109-14 20 8 33-5 59-5 25 0 42 14 70 7 55-16 100-8 117 20-7 63-75 100-177 100-104 0-173-39-178-108"/>
        <path fill="#ffe5c8" d="M162 328c29 46 92 59 169 59 74 0 146-18 171-65-20 57-98 80-173 80-81 0-145-26-167-74"/>

        <g fill="#ff8e82">
          <ellipse cx="205" cy="299" rx="34" ry="22" />
          <ellipse cx="438" cy="302" rx="35" ry="22" />
        </g>
        <path d="m193 294-5 8m18-8-5 8m15-8-4 8m214-5-5 8m18-8-5 8m18-8-5 8" stroke="#ffbfb0" strokeWidth="5" strokeLinecap="round" />
        <g fill="#fff1d9">
          <ellipse cx="239" cy="221" rx="19" ry="10" transform="rotate(-12 239 221)"/>
          <ellipse cx="399" cy="221" rx="19" ry="10" transform="rotate(17 399 221)"/>
        </g>
        {[241, 395].map(x => <g key={x} transform={`translate(${x} 263)`}>
          <g className="journal-eyes">
            <ellipse fill="url(#bunny-cocoa)" rx="19" ry="23" />
            <circle cx="-6" cy="-8" r="6.5" fill="#fff" />
            <circle cx="7" cy="8" r="3.5" fill="#ffdab0" />
          </g>
          <path className="journal-smile" stroke="#482b24" fill="none" d="M-20 2q19-30 40 0" strokeWidth="12" strokeLinecap="round"/>
        </g>)}
        <path fill="#4e2c24" d="M289 304q28 7 30-12 11 15 31 12-4 39-31 39-21-1-30-39"/>
        <path fill="#ff8e81" d="M300 330q16-19 39 0c-10 18-29 17-39 0"/>
        <path d="M282 300c7 13 35 13 37-7 3 18 33 20 39 6" stroke="#4e2c24" strokeWidth="7" strokeLinecap="round" fill="none" />
        <path fill="#613126" d="M306 286c1-7 25-7 26 0s-10 13-13 13-14-7-13-13"/>
      </g>
    </g>
  );
}

function Journal() {
  return (
    <g transform="rotate(4 294 476)">
      <path fill="#0c665d" d="M118 407 281 446 474 403q10-1 13 6l46 94q7 17-9 19l-198 24q-18 17-44 3L67 535q-15-1-8-17l48-103Z"/>
      <path fill="#249577" d="M113 405 280 438 471 396q9-1 12 5l47 95q7 13-8 15l-195 25q-22 15-44 3L69 525q-15-1-8-15Z"/>
      <path fill="#ffc85a" d="m145 512-30 44 26-2 12 13 37-56Z"/>
      <path fill="#ffdca2" d="M120 388Q218 371 293 412c52-37 105-40 174-34l48 105-1 19-194 25q-15 13-33 3L79 517v-18Z"/>
      <path fill="#fff4d3" d="M80 506q141-6 213 19-42-13-211-13Zm225 17c57-23 136-26 207-33v6q-143 6-207 27"/>
      <path fill="#fffbed" d="M121 389q92-23 172 23c45-29 107-48 174-34l47 105q-145 2-214 42-70-33-221-26Z"/>
      <path fill="#ffedc8" d="M286 411q7 6 12-2l3 115-8-9Z" />
      <g fill="none" stroke="#e6d6b8" strokeWidth="3.5" strokeLinecap="round">
        <path d="M144 438q57-4 108 11m-120 9q65-2 123 11m87-17q51-24 108-21m-108 39q50-20 112-19"/>
      </g>
      <path d="M426 398c-5 8-18 20-29 23s9-26 15-23-16 33-14 34c4 2 12-7 16-10s6 3 9 1l14-6" fill="none" transform="translate(-9 -8)" stroke="#859dab" strokeLinecap="round" strokeWidth="3.5"/>
      <path d="M400 491q34-7 67-9l28 32-14-1-9 13-24-36q-24 3-48 1" fill="#ff8064"/>
    </g>
  );
}

function Pencil() {
  return (
    <g className="journal-writing">
      <g transform="translate(391 434) rotate(36)">
        <path fill="#f4c68b" d="M-17-43-2-1q2 3 4 0l15-42Z"/>
        <path fill="#4c3833" d="M-7-13-2-1q2 4 4 0l7-17q-5 4-16 5"/>
        <path fill="#ff7869" d="M-17-207q0-20 17-20t17 20v26h-34Z"/>
        <rect x="-17" y="-190" width="34" height="152" rx="3" fill="#ff9f20" />
        <path fill="#ffce34" d="M-17-190H6v151q-5-8-11 1t-12-2Z" />
        <path stroke="#ffec89" strokeWidth="5" strokeLinecap="round" d="M-10-174V-56"/>
        <rect x="-19" y="-204" width="38" height="22" rx="4" fill="#93b9c4"/>
        <rect x="-19" y="-203" width="25" height="20" rx="4" fill="#dff1ec"/>
        <rect x="-19" y="-191" width="38" height="4" rx="2" fill="#7199a0"/>
      </g>
      <path fill="#a46f44" opacity=".27" d="M416 375q16-29 50-16c50 16 8 82-39 69-20-5-24-35-11-53"/>
      <path fill="url(#bunny-paw)" d="M410 368c19-26 60-23 68-3s-7 45-36 52c-33 9-54-18-32-49"/>
      <path d="M422 368q12-11 26-8" strokeLinecap="round" strokeWidth="8" stroke="#ffebd3" fill="none"/>
    </g>
  );
}

/** A little scene drawn in layers so that the pencil, paws and faces move independently. */
export default function JournalBunny() {
  const [greeting, setGreeting] = useState(false);
  useEffect(() => {
    if (!greeting) return;
    const timer = setTimeout(() => setGreeting(false), 1800);
    return () => clearTimeout(timer);
  }, [greeting]);

  return (
    <button className="journal-bunny" onClick={() => setGreeting(true)}
      type="button" aria-label="Say hello to Mimo and Pip" data-greeting={greeting}>
      <span className="sr-only" role="status">{greeting && 'Mimo smiles and Pip hops up to greet you!'}</span>
      <svg viewBox="0 0 700 600" aria-hidden="true">
        <defs>
          <linearGradient id="bunny-peach" x2=".7" y2="1">
            <stop stopColor="#ffe2c5"/><stop offset=".48" stopColor="#ffbe9f"/><stop offset="1" stopColor="#f69673"/>
          </linearGradient>
          <radialGradient id="bunny-face" cx=".46" cy=".1" r=".85">
            <stop stopColor="#ffd8b3"/><stop offset=".8" stopColor="#ffbd99"/><stop offset="1" stopColor="#ffa47d"/>
          </radialGradient>
          <linearGradient id="bunny-paw" x2=".23" y2="1">
            <stop stopColor="#ffdfbb"/><stop offset=".65" stopColor="#ffc098"/><stop offset="1" stopColor="#f59c73"/>
          </linearGradient>
          <linearGradient id="bunny-cocoa" x2="0" y2="1">
            <stop stopColor="#301c1c"/><stop offset=".76" stopColor="#53291f"/><stop offset="1" stopColor="#924532"/>
          </linearGradient>
          <linearGradient id="pip-yellow" x2=".3" y2="1">
            <stop stopColor="#ffe659"/><stop offset=".65" stopColor="#ffd338"/><stop offset="1" stopColor="#ffb525"/>
          </linearGradient>
        </defs>
        <ellipse cx="311" cy="518" rx="263" ry="33" fill="#449950" opacity=".34"/>
        <path fill="#f69c72" d="M145 428q-2-122 157-105l104-8q79 3 71 115Z"/>
        <g className="journal-butterfly">
          <path d="M22 203c-4 40 47 62 65 39s-11-35-16-10 32 48 62 4" fill="none" stroke="white" strokeWidth="4" strokeDasharray="7 11" strokeLinecap="round"/>
          <g transform="translate(35 166) rotate(-24)">
            <g className="journal-wings">
              <path d="M0 4C-50-59-49 18-27 9-42 38-6 38 1 12 14 41 49 33 28 6 54 17 40-61 0 4" fill="#ffbb21"/>
              <path d="M-3 3Q-28-18-31-7t20 15M5 0q23-28 26-12T11 5" fill="#ffde4a"/>
              <path d="M-21 15q16-6 9 3-17 9-9-3m36-2q15-2 9 6-9 3-9-6" fill="#ff8d24"/>
            </g>
            <path d="M0 16V-6" stroke="#693f2d" strokeWidth="9" strokeLinecap="round"/>
            <path d="M0 0q-1-15-10-18M0 0q0-17 7-20" stroke="#693f2d" strokeWidth="3" fill="none" strokeLinecap="round"/>
          </g>
        </g>
        <path className="journal-heart" d="M295 101c-59-39-14-73 0-44 17-30 58 8 0 44" fill="#ff8077"/>
        <Pip />
        <BunnyHead />
        <Journal />
        <ellipse cx="185" cy="420" rx="48" ry="19" fill="#aa7740" opacity=".18"/>
        <path fill="url(#bunny-paw)" d="M139 391c6-37 64-53 87-10s-17 57-52 51q-41-5-35-41Z"/>
        <path fill="none" stroke="#ffebd6" strokeLinecap="round" strokeWidth="9" d="M155 386q9-17 31-16"/>
        <Pencil />
        <g className="journal-joy" fill="none" stroke="#ffb722" strokeLinecap="round">
          <path strokeWidth="11" d="m493 181 25-24m-8 56 31-5m-72-51 10-25"/>
        </g>
      </svg>
    </button>
  );
}
