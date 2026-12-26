import type { Thought } from '@wishper/contracts';
import bunnySheet from '../../assets/icons/bunny.webp';
import './journal-stickers.css';

// Retain the stored emoji keys for compatibility with existing journals.
// Rectangles isolate the individual stickers in the original sheet.
const stickers: [Thought['emoji'], string, string][] = [
  ['😊', 'Happy bunny', '0 75 175 180'],
  ['🐰', 'Smiling bunny', '170 80 135 175'],
  ['⭐', 'Starry-eyed bunny', '300 75 140 180'],
  ['🥰', 'Love-struck bunny', '440 75 140 180'],
  ['✨', 'Sparkling bunny', '580 75 150 180'],
  ['😂', 'Laughing bunny', '725 75 150 180'],
  ['🎈', 'Surprised bunny', '870 75 145 180'],
  ['🤔', 'Curious bunny', '1010 75 150 180'],
  ['🥹', 'Sweet bunny', '1150 80 145 175'],
  ['💚', 'Loving bunny', '1290 75 158 180'],
  ['🌊', 'Crying bunny', '0 260 160 185'],
  ['😔', 'Sad bunny', '160 260 140 185'],
  ['😤', 'Angry bunny', '300 255 145 190'],
  ['☁️', 'Huffing bunny', '440 255 140 195'],
  ['🌻', 'Giggling bunny', '580 255 145 190'],
  ['😴', 'Sleepy bunny', '725 255 145 190'],
  ['😌', 'Peaceful bunny', '870 260 140 185'],
  ['🌸', 'Blushing bunny', '1010 255 155 190'],
  ['💙', 'Worried bunny', '1165 260 130 185'],
  ['🫠', 'Overwhelmed bunny', '1295 260 153 185'],
  ['🥕', 'Bunny with a carrot', '0 450 165 185'],
  ['❤️', 'Bunny holding a heart', '165 450 140 185'],
  ['🍰', 'Bunny with a cookie', '305 450 135 185'],
  ['☕', 'Bunny with a warm drink', '440 450 140 185'],
  ['📔', 'Reading bunny', '576 450 140 175'],
  ['📓', 'Bunny at a laptop', '725 450 145 185'],
  ['✍️', 'Writing bunny', '870 450 140 185'],
  ['🎵', 'Bunny listening to music', '1000 450 165 185'],
  ['🧘', 'Cozy bunny', '1165 450 130 185'],
  ['😎', 'Cool bunny', '1295 450 153 185'],
  ['🤍', 'Sitting bunny', '0 635 150 180'],
  ['🫶', 'Waving bunny', '150 635 150 180'],
  ['🚶', 'Walking bunny', '300 635 140 180'],
  ['🏃', 'Running bunny', '420 635 170 180'],
  ['🎉', 'Jumping bunny', '590 635 135 180'],
  ['🌙', 'Resting bunny', '725 650 165 165'],
  ['🌅', 'Stretching bunny', '885 635 125 180'],
  ['🐢', 'Bunny from behind', '1010 635 145 180'],
  ['🗺️', 'Bunny with a backpack', '1155 635 140 180'],
  ['🌳', 'Bunny in a bush', '1285 635 163 180'],
  ['💭', 'Daydreaming bunny', '0 820 155 195'],
  ['💡', 'Bunny with an idea', '155 820 140 195'],
  ['🌧️', 'Bunny with an umbrella', '280 820 170 195'],
  ['❄️', 'Winter bunny', '450 820 135 195'],
  ['🔥', 'Bunny by a campfire', '585 820 140 195'],
  ['🏖️', 'Fishing bunny', '725 820 145 195'],
  ['🌱', 'Gardening bunny', '870 820 140 195'],
  ['🌌', 'Stargazing bunny', '1010 820 145 195'],
  ['🎨', 'Painting bunny', '1155 820 140 195'],
  ['🥳', 'Celebrating bunny', '1295 820 153 195'],
];

// The same sticker keeps its cover color when searching or adding entries.
const covers = ['honey', 'sage', 'lilac', 'peach', 'sky'];
export const journalStickers = stickers.map(([value, label, crop], index) => ({
  value, label, crop, cover: covers[index % covers.length],
}));

export function getJournalSticker(value: Thought['emoji']) {
  return journalStickers.find(sticker => sticker.value === value) ?? journalStickers[24];
}

export default function JournalSticker({ value, className = '' }: { value: Thought['emoji']; className?: string }) {
  const { crop } = getJournalSticker(value);
  const [x, y, width, height] = crop.split(' ').map(Number);
  return <svg className={`journal-sticker ${className}`} viewBox={crop} aria-hidden="true" focusable="false">
    <svg x={x} y={y} width={width} height={height} viewBox={crop} overflow="hidden">
      <image href={bunnySheet} width="1448" height="1086" />
    </svg>
  </svg>;
}
