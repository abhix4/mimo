import { useId } from 'react';

export default function CompanionBackdrop() {
  const id = useId();
  const cloud = `${id}-cloud`;
  const lavender = `${id}-lavender`;
  const meadow = `${id}-meadow`;
  const shadow = `${id}-shadow`;

  return <svg className="mimo-companion-backdrop" viewBox="0 0 480 400" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={lavender} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#f7f2fc" />
        <stop offset="1" stopColor="#e8dcf3" />
      </linearGradient>
      <linearGradient id={meadow} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#e4efcf" />
        <stop offset="1" stopColor="#cce2ad" />
      </linearGradient>
      <radialGradient id={shadow}>
        <stop stopColor="#73935e" stopOpacity=".26" />
        <stop offset="1" stopColor="#73935e" stopOpacity="0" />
      </radialGradient>
      <clipPath id={cloud}>
        <path d="M91 84C98 41 145 20 188 43C218 7 286 8 310 49C366 27 420 63 416 114C462 130 470 193 435 224C453 278 412 319 361 316C334 354 275 360 237 338C193 365 136 353 119 322C63 331 22 285 37 238C0 206 10 149 51 135C45 108 64 88 91 84Z" />
      </clipPath>
    </defs>
    <g clipPath={`url(#${cloud})`}>
      <path fill={`url(#${lavender})`} d="M0 0H480V400H0Z" />
      <path fill="#fff" opacity=".35" d="M0 178C115 241 194 55 339 90S457 172 480 121V0H0Z" />
      <path fill="#d9c8eb" opacity=".4" d="M0 292C117 226 183 346 291 283S418 228 480 267V400H0Z" />
    </g>
    <path fill={`url(#${meadow})`} d="M61 356C72 339 159 331 242 334C325 330 403 340 418 353C434 370 334 383 241 381C149 384 49 373 61 356Z" />
    <ellipse cx="240" cy="360" rx="110" ry="17" fill={`url(#${shadow})`} />
  </svg>;
}
