import journal from '../assets/icons/journal.svg';
import insights from '../assets/icons/insights.svg';
import talk from '../assets/icons/talk.svg';
import profile from '../assets/icons/profile.svg';
import carrot from '../assets/icons/carrot.svg';
import conversation from '../assets/icons/conversation-sticker.png';
import calendar from '../assets/icons/calendar-sticker.png';
import writing from '../assets/icons/writing-sticker.png';
import trash from '../assets/icons/delete-sticker.png';
import newEntry from '../assets/icons/new-entry-sticker.png';
import search from '../assets/icons/search-sticker.png';
import glitter from '../assets/icons/glitter-sticker.png';
import shopBag from '../assets/icons/shop-bag-sticker.png';
import signOut from '../assets/icons/sign-out-sticker.png';
import profileBook from '../assets/icons/profile-book-sticker.png';
import leaf from '../assets/icons/leaf-sticker.png';
import heart from '../assets/icons/heart-sticker.png';
import sun from '../assets/icons/sun-sticker.png';
import drawing from '../assets/icons/drawing-sticker.png';
import sprout from '../assets/icons/sprout-sticker.png';
import moon from '../assets/icons/moon-sticker.png';
import flower from '../assets/icons/flower-sticker.png';
import back from '../assets/icons/reset-sticker.png';

const icons = {
  journal, insights, talk, profile, carrot, conversation, calendar, writing, trash, newEntry,
  search, glitter, shopBag, signOut, profileBook, leaf, heart, sun, drawing, sprout, moon, flower, back,
};

export default function AssetIcon({ name, size = 28 }: { name: keyof typeof icons; size?: number }) {
  return <img src={icons[name]} alt="" aria-hidden="true" width={size} height={size}
    style={{ width: size, height: size, objectFit: 'contain', flexShrink: 0, display: 'inline-block', verticalAlign: 'middle' }} />;
}
