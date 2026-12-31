export type Mood = 'happy' | 'calm' | 'playful' | 'love' | 'curious';

function Eye({ mood, side }: { mood: Mood, side: number }) {
  if (mood === 'love') return <path fill="#f33658" d="M0 8C-22-6-5-12 0-5 6-13 21-5 0 8Z" />;
  if (mood === 'happy' || (mood === 'playful' && side > 0)) {
    return <path d="M-6 1Q0-9 6 1" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />;
  }
  if (mood === 'calm') return <path d="M-6 0Q0 7 6 0" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />;
  return <g className="bunny-eye"><ellipse rx="5.7" ry="6.6" /><circle cx="-1.8" cy="-2.3" r="1.9" fill="white" /></g>;
}

/** The same flat character appears in the banner, stickers and journal icon. */
export default function BunnyFace({ mood = 'happy' }: { mood?: Mood }) {
  return (
    <svg viewBox="0 0 120 120" color="#381b18" fill="currentColor" aria-hidden="true">
      <g fill="#ffb07f">
        <path d="M25 66C-3 23 7 0 21 2c14 1 23 22 27 47ZM74 53C77 25 89-3 103 3c17 6 6 41-9 65Z" />
        <path d="M5 83C5 57 27 39 59 39c35 0 56 19 56 46 0 22-22 33-55 33C25 118 5 105 5 83Z" />
      </g>
      <path fill="#ffd7ae" d="M14 67c3-9 12-16 21-18 4-1 6 3 2 5-8 3-14 7-18 15-2 3-6 1-5-2" />
      <path fill="#ff797b" d="M26 48C18 35 15 15 21 15s13 18 15 29ZM85 44c3-17 11-31 15-28s1 23-6 33Z" />
      <g fill="#ff806d"><ellipse cx="23" cy="89" rx="9" ry="6"/><ellipse cx="97" cy="89" rx="9" ry="6"/></g>
      <path fill="#fff0d5" d="M35 99c0-10 9-18 25-18s25 8 25 18c0 8-12 14-25 14s-25-6-25-14"/>
      {[-1, 1].map(side => (
        <g key={side} transform={`translate(${60 + side * 21} 77)`}>
          <path d="M-4-14q4-2 8-1" stroke="#cf693d" strokeWidth="4" strokeLinecap="round" fill="none"
            transform={`rotate(${side * (mood === 'curious' ? 18 : 4)})`} />
          <Eye side={side} mood={mood}/>
        </g>
      ))}
      <ellipse cx="60" cy="89" rx="6" ry="4.5" />
      {mood === 'curious'
        ? <ellipse cx="60" cy="101" rx="4.5" ry="5.4" />
        : <>
          {mood !== 'calm' && <><path d="M51 97q9-1 9-5 3 5 9 5c0 15-18 15-18 0" />
            <path fill="#ff797b" d="M54 105q5-6 12 0-6 7-12 0" /></>}
          <path d="M60 90q0 12-11 6m11-6q0 12 11 6" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
        </>}
    </svg>
  );
}
