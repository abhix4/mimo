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

/** Rounded lettering for the cover, drawn on a gently uneven baseline. */
export function MimoTitle() {
  return <svg className="mimo-title" viewBox="0 0 250 84" fill="currentColor" aria-hidden="true">
    <path d="M3 69 5 19C6 6 18 1 27 11l17 24L60 9c7-10 21-7 22 6l3 52c1 15-21 16-22 2l-1-29-10 17c-4 6-12 7-16 0L25 41l-1 29C24 84 2 84 3 69Z" />
    <path d="M91 39c0-14 21-15 21-1l1 31c0 14-21 14-21 0Z" />
    <path className="mimo-title-heart" fill="#ff526c" d="M101 24C97 21 86 15 88 7c2-8 11-8 14-2 3-6 13-6 14 2 1 7-7 14-13 17q-1 1-2 0Z" />
    <path d="M119 37c0-10 11-14 18-7 7-7 20-8 27 1 13-11 33-6 33 14v24c0 14-20 14-20 0V48c0-7-9-7-9 0v21c0 14-20 14-20 0V48c0-8-10-7-10 1v20c0 14-20 14-20 0Z" transform="translate(15 1) scale(.88 1)" />
    <path fillRule="evenodd" d="M212 23c17 0 29 12 29 29s-11 29-29 29c-16 0-29-12-29-29s13-29 29-29Zm0 19c-12 0-12 20 0 20s12-20 0-20Z" transform="translate(8 0)" />
  </svg>;
}
