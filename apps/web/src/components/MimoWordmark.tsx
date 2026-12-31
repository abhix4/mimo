export default function MimoWordmark() {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '.16em', lineHeight: 1,
      fontFamily: 'var(--mimo-font-display)', fontWeight: 700, letterSpacing: '-.03em',
    }}>
      <svg width=".98em" height="1.05em" viewBox="0 0 46 50" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d="M7 23C-6-4 12-9 19 16h8C34-9 52-4 39 23c4 3 6 8 6 12 0 9-9 14-22 14S1 44 1 35c0-5 2-9 6-12Zm4 9a2.9 3.6 0 1 0 5.8 0 2.9 3.6 0 1 0-5.8 0Zm18 0a2.9 3.6 0 1 0 5.8 0 2.9 3.6 0 1 0-5.8 0Zm-9 4c0 4 6 4 6 0 0-3-6-3-6 0Z" />
      </svg>
      mimo
    </span>
  );
}
