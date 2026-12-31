import { useEffect, useId, useRef } from 'react';
import BunnyFace from '../../components/BunnyFace';
import { Clover, Frog, Koala, Pip } from '../../components/FriendsBanner';
import { clamp, stepPile, stepSeconds, type Sticker } from './stickerPhysics';

// One drawing per design, reused by the physics buttons below.
const faces = [
  { name: 'Mimo', color: '#b9edff', drawing: <BunnyFace mood="playful" /> },
  { name: 'Heart', color: '#ffe6ed', drawing: <path d="M60 102C42 90 7 67 13 37 17 15 45 11 60 33 75 11 103 15 107 37 113 67 78 90 60 102" fill="#ff4772"/> },
  { name: 'Clover', color: '#fff3b9', drawing: <svg viewBox="196 202 228 228"><Clover /></svg> },
  { name: 'Daisy', color: '#8dde35', drawing: <>
    {[0, 60, 120, 180, 240, 300].map(angle => <ellipse key={angle} cx="60" cy="30" rx="19" ry="23" transform={`rotate(${angle} 60 60)`} fill="white"/>)}
    <circle cx="60" cy="60" r="20" fill="#ffbc07" />
  </> },
  { name: 'Pip', color: '#d8f5ff', drawing: <svg viewBox="658 228 236 236"><Pip /></svg> },
  { name: 'Frog', color: '#d5f6bc', drawing: <svg viewBox="853 292 190 190"><Frog /></svg> },
  { name: 'Star', color: '#8964fe', drawing: <path d="M60 6Q66 6 76 37L108 41Q120 43 88 71L93 102Q95 115 60 93L31 109Q21 113 32 71L9 49Q0 39 44 37Q54 6 60 6Z" fill="#ffe53c"/> },
  { name: 'Koala', color: '#fff3bc', drawing: <svg viewBox="652 51 266 266"><Koala /></svg> },
  { name: 'Mimo in love', color: '#ffdaec', drawing: <BunnyFace mood="love" /> },
  { name: 'Carrot', color: '#e2ffd2', drawing: <g transform="rotate(26 60 60)">
    <path d="M59 49 41 23m18 26 1-37m-1 37 20-26" fill="none" stroke="#5dc329" strokeWidth="14" strokeLinecap="round"/>
    <path fill="#ff872b" d="M60 113C50 113 22 61 32 44 40 31 80 31 88 44 98 61 70 113 60 113Z"/>
    <path d="M35 57h14m33 14H70" stroke="#ec5617" strokeWidth="7" strokeLinecap="round"/>
  </g> },
];

type Piece = Sticker & { button: HTMLButtonElement; tilt: number };

function mountPile(field: HTMLDivElement) {
  const buttons = Array.from(field.querySelectorAll('button'));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pieces: Piece[] = [];
  let width = 0, height = 0, radius = 0, capacity = 0;
  let pending = 0, cooldown = 0, drops = 0;
  let visible = 0, travel = 0, frame = 0, previous = 0, elapsed = 0, idle = 0;
  let moved = false;
  let drag: { piece: Piece; id: number; dx: number; dy: number; time: number } | undefined;

  function drop() {
    // Reuse the oldest sticker once the floor is full, keeping a bounded pile.
    const free = pieces.length < capacity && buttons.find(button => button.hidden);
    const piece = free
      ? { button: free, x: 0, y: 0, radius, tilt: 0, vx: 0, vy: 0 }
      : pieces.find(s => s !== drag?.piece && s.button !== document.activeElement);
    if (!piece) return;
    const index = pieces.indexOf(piece);
    if (index >= 0) pieces.splice(index, 1);
    pieces.push(piece);
    // Space consecutive drops across the field, even after a fast scroll.
    const lane = (drops++ * (Math.SQRT2 - 1) + .37) % 1;
    piece.radius = radius * (.88 + Math.random() * .24);
    piece.x = piece.radius + (width - 2 * piece.radius) * lane;
    piece.y = -piece.radius;
    piece.vx = Math.random() * 240 - 120;
    piece.vy = 60;
    piece.tilt = Math.random() * 48 - 24;
    piece.button.hidden = false;
    piece.button.style.width = piece.button.style.height = 2 * piece.radius + 'px';
    if (pieces.length === 1) piece.button.tabIndex = 0;
  }

  function paint() {
    for (const piece of pieces) {
      const { x, y, radius: r, tilt, vx } = piece;
      const angle = tilt + clamp(vx / 9, -24, 24);
      piece.button.style.transform = `translate3d(${x - r}px, ${y - r}px, 0) rotate(${angle}deg)`;
    }
  }

  function tick(now: number) {
    frame = 0;
    elapsed += clamp((now - previous) / 1000, 0, .05);
    previous = now;
    while (elapsed >= stepSeconds) {
      if (pending && cooldown <= 0) {
        drop();
        pending--;
        cooldown = .065;
        idle = 0;
      }
      cooldown -= stepSeconds;
      stepPile(pieces, width, height, drag?.piece);
      elapsed -= stepSeconds;
      idle += stepSeconds;
    }
    paint();
    if (pending || idle < 2.5) frame = requestAnimationFrame(tick);
  }

  function wake() {
    idle = 0;
    if (!visible || document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      return;
    }
    if (reduced.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      // Show the resting pile immediately, while preserving direct manipulation.
      while (pending > 0) {
        drop();
        pending--;
      }
      for (let i = 0; i < 180; i++) stepPile(pieces, width, height, drag?.piece);
      paint();
    } else if (!frame) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function measure() {
    const rect = field.getBoundingClientRect();
    const spacing = clamp(rect.width * .038, 30, 60);
    const nextRadius = spacing * .9;
    // A transient collapsed viewport should not discard the pile on resize.
    if (Math.min(rect.width, rect.height) < nextRadius * 2) return;
    const nextHeight = rect.height - nextRadius * .2;
    const resized = rect.width !== width || nextHeight !== height;
    if (resized) {
      for (const piece of pieces) {
        piece.x *= rect.width / width;
        piece.y *= nextHeight / height;
        piece.radius *= nextRadius / radius;
        piece.button.style.width = piece.button.style.height = 2 * piece.radius + 'px';
      }
      width = rect.width;
      height = nextHeight;
      radius = nextRadius;
      capacity = Math.min(buttons.length, Math.ceil(1.25 * width / spacing));
      for (const extra of pieces.splice(capacity)) {
        extra.button.hidden = true;
        extra.button.tabIndex = -1;
      }
      if (pieces.length && !pieces.some(s => s.button.tabIndex === 0)) pieces[0].button.tabIndex = 0;
    }
    const progress = clamp((window.innerHeight - rect.top) / Math.min(rect.height, window.innerHeight), 0, 1);
    if (!resized && progress === visible) return;
    const firstBatch = Math.ceil(capacity * .7);
    if (pieces.length + pending < firstBatch) {
      pending = Math.max(pending, Math.ceil(progress * firstBatch) - pieces.length);
    } else if (!resized && progress > 0) {
      // After the first pass, scrolling in either direction adds more stickers.
      travel += Math.abs(progress - visible);
      pending = Math.min(capacity, pending + Math.floor(travel / .15));
      travel %= .15;
    }
    const entered = !visible && progress > 0;
    visible = progress;
    if (entered || !visible || pending || resized) wake();
  }

  function press(event: PointerEvent) {
    const piece = pieces.find(s => s.button === event.target);
    if (!piece || drag || event.button !== 0) return;
    moved = false;
    piece.button.setPointerCapture(event.pointerId);
    const rect = field.getBoundingClientRect();
    drag = { piece, id: event.pointerId, dx: event.clientX - rect.left - piece.x,
      dy: event.clientY - rect.top - piece.y, time: event.timeStamp };
    piece.vx = piece.vy = 0;
  }

  function move(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    const { piece, dx, dy, time } = drag;
    const rect = field.getBoundingClientRect();
    const x = clamp(event.clientX - rect.left - dx, piece.radius, width - piece.radius);
    const y = clamp(event.clientY - rect.top - dy, piece.radius, height - piece.radius);
    if (Math.abs(x - piece.x) + Math.abs(y - piece.y) > 1) moved = true;
    const seconds = Math.max(.012, (event.timeStamp - time) / 1000);
    piece.vx = clamp((x - piece.x) / seconds, -950, 950);
    piece.vy = clamp((y - piece.y) / seconds, -950, 950);
    piece.x = x;
    piece.y = y;
    drag.time = event.timeStamp;
    wake();
  }

  function toss(event: MouseEvent) {
    // A drag has already imparted its own velocity on release.
    if (event.detail && moved) return;
    const piece = pieces.find(s => s.button === event.target);
    if (!piece || drag) return;
    const lift = -Math.min(750, Math.sqrt(2150 * height));
    // Carry stickers resting above this one so a buried bunny can jump too.
    for (const other of pieces) {
      if (other.y <= piece.y && Math.abs(other.x - piece.x) < piece.radius + other.radius) {
        other.vy = lift;
      }
    }
    piece.vx = piece.x > width / 2 ? -150 : 150;
    wake();
  }

  function release(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    const { piece, time } = drag;
    if (event.type !== 'pointerup' || event.timeStamp - time > 80 || reduced.matches) {
      piece.vx = piece.vy = 0;
    }
    drag = undefined;
    wake();
  }

  // One tab stop for the pile. Choose a sticker with arrows and toss with Enter or Space.
  function keydown(event: KeyboardEvent) {
    const piece = pieces.find(s => s.button === event.target);
    if (!piece || drag) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const ordered = [...pieces].sort((a, b) => a.x - b.x);
    const direction = event.key === 'ArrowLeft' ? -1 : 1;
    const next = ordered[(ordered.indexOf(piece) + direction + ordered.length) % ordered.length];
    piece.button.tabIndex = -1;
    next.button.tabIndex = 0;
    next.button.focus({ preventScroll: true });
  }

  const resize = new ResizeObserver(measure);
  resize.observe(field);
  window.addEventListener('scroll', measure, { passive: true });
  document.addEventListener('visibilitychange', wake);
  reduced.addEventListener('change', wake);
  field.addEventListener('pointerdown', press);
  field.addEventListener('pointermove', move);
  field.addEventListener('pointerup', release);
  field.addEventListener('pointercancel', release);
  field.addEventListener('lostpointercapture', release);
  field.addEventListener('click', toss);
  field.addEventListener('keydown', keydown);
  measure();
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    window.removeEventListener('scroll', measure);
    document.removeEventListener('visibilitychange', wake);
    reduced.removeEventListener('change', wake);
    field.removeEventListener('pointerdown', press);
    field.removeEventListener('pointermove', move);
    field.removeEventListener('pointerup', release);
    field.removeEventListener('pointercancel', release);
    field.removeEventListener('lostpointercapture', release);
    field.removeEventListener('click', toss);
    field.removeEventListener('keydown', keydown);
  };
}

export default function StickerPile() {
  const prefix = useId();
  const field = useRef<HTMLDivElement>(null);
  useEffect(() => mountPile(field.current!), []);
  return <div ref={field} className="sticker-pile" role="group" aria-label="Mimo stickers. Drag to toss, or choose with arrow keys and press Space.">
    <svg width="0" height="0" aria-hidden="true">
      <defs>
        {faces.map(({ drawing }, i) =>
          <symbol key={i} id={`${prefix}-sticker-${i}`} viewBox="0 0 120 120">{drawing}</symbol>
        )}
      </defs>
    </svg>
    {Array.from({ length: 39 }, (_, i) => {
      const design = i % faces.length;
      const { name, color } = faces[design];
      return <button key={i} type="button" hidden tabIndex={-1} aria-label={name + ' sticker'}>
        <svg viewBox="0 0 120 120" aria-hidden="true" style={{ background: color }}>
          <use href={`#${prefix}-sticker-${design}`} />
        </svg>
      </button>;
    })}
  </div>;
}
