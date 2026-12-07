export default function SpeechBubbleBackdrop() {
  return <svg className="mimo-speech-backdrop" aria-hidden="true" focusable="false">
    <g fill="#eee5f6">
      {/* A solid center keeps the text area filled at any content height. */}
      <rect x="14" y="14" width="calc(100% - 28px)" height="calc(100% - 28px)" rx="20" />
      {[12, 31, 50, 69, 88].map(center => <g key={center}>
        <ellipse cx={`${center}%`} cy="14" rx="12%" ry="14" />
        <ellipse cx={`${center}%`} cy="calc(100% - 14px)" rx="12%" ry="14" />
      </g>)}
      {[34, 66].map(center => <g key={center}>
        <ellipse cx="14" cy={`${center}%`} rx="14" ry="24%" />
        <ellipse cx="calc(100% - 14px)" cy={`${center}%`} rx="14" ry="24%" />
      </g>)}
      <svg className="mimo-speech-tail--side" x="-18" y="50%" width="44" height="32" viewBox="0 0 44 32" overflow="visible">
        <path d="M44 2C28 9 17 15 0 9C9 29 25 34 44 30Z" />
      </svg>
      <svg className="mimo-speech-tail--top" x="50%" y="-12" width="32" height="40" viewBox="0 0 32 40" overflow="visible">
        <path d="M0 40C4 22 8 9 24 0C19 16 23 29 32 40Z" />
      </svg>
    </g>
  </svg>;
}
