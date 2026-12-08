import journals from '../assets/icons/empty-states/journals.png';
import conversations from '../assets/icons/empty-states/conversations.png';
import insights from '../assets/icons/empty-states/insights.png';
import memories from '../assets/icons/empty-states/memories.png';
import search from '../assets/icons/empty-states/search.png';

const stickers = { journals, conversations, insights, memories, search };

export default function EmptyStateSticker({ kind, size = 112 }: { kind: keyof typeof stickers; size?: number }) {
  return <img src={stickers[kind]} alt="" aria-hidden="true" width={size} height={size}
    style={{ display: 'block', width: size, height: size, objectFit: 'contain', flexShrink: 0, margin: '0 auto 1rem' }} />;
}
