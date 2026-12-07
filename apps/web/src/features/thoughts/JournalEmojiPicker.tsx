import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { journalEmojiOptions, type Thought } from '@wishper/contracts';

const labels: Record<Thought['emoji'], string> = {
  '📔': 'Journal',
  '📓': 'Notebook',
  '🌱': 'Seedling',
  '🌻': 'Sunflower',
  '🌙': 'Moon',
  '☀️': 'Sun',
  '💭': 'Thought',
  '💚': 'Green heart',
  '✨': 'Sparkles',
  '🥕': 'Carrot',
  '🐰': 'Bunny',
  '🌊': 'Ocean',
  '😊': 'Smile',
  '🥰': 'Loved',
  '😌': 'Peaceful',
  '🥹': 'Touched',
  '🤔': 'Thoughtful',
  '😴': 'Sleepy',
  '😎': 'Confident',
  '😂': 'Laughing',
  '🥳': 'Celebrating',
  '😔': 'Sad',
  '😤': 'Frustrated',
  '🫠': 'Overwhelmed',
  '🌸': 'Cherry blossom',
  '🌷': 'Tulip',
  '🍀': 'Clover',
  '🍃': 'Leaves',
  '🌿': 'Herb',
  '🌳': 'Tree',
  '🍄': 'Mushroom',
  '🌵': 'Cactus',
  '🌈': 'Rainbow',
  '☁️': 'Cloud',
  '🌧️': 'Rain',
  '❄️': 'Snowflake',
  '⭐': 'Star',
  '🌅': 'Sunrise',
  '🌌': 'Night sky',
  '🔥': 'Fire',
  '🦋': 'Butterfly',
  '🐻': 'Bear',
  '🐱': 'Cat',
  '🐶': 'Dog',
  '🐢': 'Turtle',
  '🐝': 'Bee',
  '🦊': 'Fox',
  '🐣': 'Chick',
  '❤️': 'Red heart',
  '💛': 'Yellow heart',
  '💙': 'Blue heart',
  '💜': 'Purple heart',
  '🤍': 'White heart',
  '🫶': 'Heart hands',
  '🏡': 'Home',
  '☕': 'Coffee',
  '🍵': 'Tea',
  '🍰': 'Cake',
  '🍓': 'Strawberry',
  '🍋': 'Lemon',
  '🎨': 'Art',
  '🎵': 'Music',
  '📚': 'Books',
  '✍️': 'Writing',
  '📷': 'Photography',
  '🎮': 'Games',
  '🧩': 'Puzzle',
  '🧶': 'Yarn',
  '🧘': 'Meditation',
  '🚶': 'Walking',
  '🚲': 'Cycling',
  '🏃': 'Running',
  '🎯': 'Goal',
  '💡': 'Idea',
  '🧠': 'Mind',
  '🗺️': 'Map',
  '✈️': 'Travel',
  '🏔️': 'Mountains',
  '🏖️': 'Beach',
  '🎈': 'Balloon',
  '🎉': 'Party',
  '🎁': 'Gift',
  '🕯️': 'Candle',
  '🔖': 'Bookmark',
};

export default function JournalEmojiPicker({ value, onChange, disabled }: {
  value: Thought['emoji']; onChange: (value: Thought['emoji']) => void; disabled: boolean;
}) {
  return <Dropdown.Root>
    <Dropdown.Trigger asChild>
      <button type="button" className="journal-emoji-trigger" disabled={disabled} aria-label="Choose journal emoji"><span aria-hidden="true">{value}</span></button>
    </Dropdown.Trigger>
    <Dropdown.Portal>
      <Dropdown.Content className="journal-emoji-menu" sideOffset={8} collisionPadding={12} align="start" aria-label="Journal emojis">
        {journalEmojiOptions.map(emoji => <Dropdown.Item key={emoji} className="journal-emoji-option" onSelect={() => onChange(emoji)} aria-label={labels[emoji]} title={labels[emoji]}>
          <span aria-hidden="true">{emoji}</span>{value === emoji && <span className="sr-only">Selected</span>}
        </Dropdown.Item>)}
      </Dropdown.Content>
    </Dropdown.Portal>
  </Dropdown.Root>;
}
