/** Keep the mark the same size as the surrounding display type. */
export default function MimoWordmark() {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '.15em', lineHeight: 1,
      color: '#143f40', fontFamily: 'var(--mimo-font-display)', fontWeight: 700,
      letterSpacing: '-.026em',
    }}>
      <svg width="1.1em" height="1.14em" viewBox="0 0 52 54" fill="none" aria-hidden="true">
        <path fill="#FFCBAC" stroke="#143f40" strokeWidth="3" d="M11 24C5 13 5 5 10 3s10 4 13 16q3-.6 6 0C32 7 37 1 42 3s5 10-1 21c5 4 8 10 8 15 0 9-10 13-23 13S3 48 3 39c0-5 3-11 8-15Z" />
        <path d="M16 19q-4-11-2-10t5 9m17 1q4-11 2-10t-5 9" stroke="#FF8F80" strokeWidth="2.6" strokeLinecap="round" />
        <g fill="#143f40">
          <ellipse cx="17" cy="35" rx="2.3" ry="2.9"/><ellipse cx="35" cy="35" rx="2.3" ry="2.9"/>
          <path d="M23 37q3-2 6 0-3 5-6 0" />
          <path d="M22 40q2 3 4 0 2 3 4 0" stroke="#143f40" strokeWidth="1.7" fill="none" strokeLinecap="round"/>
        </g>
        <g fill="#FF8D82"><ellipse cx="12" cy="40" rx="4" ry="2.5"/><ellipse cx="40" cy="40" rx="4" ry="2.5"/></g>
      </svg>
      mimo
    </span>
  );
}
