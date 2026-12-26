import home from '../assets/icons/home.svg';
import journal from '../assets/icons/journal.svg';
import insights from '../assets/icons/insights.svg';
import talk from '../assets/icons/talk.svg';
import profile from '../assets/icons/profile.svg';
import carrot from '../assets/icons/carrot.svg';
import conversation from '../assets/icons/conversation-sticker.webp';
import calendar from '../assets/icons/calendar-sticker.webp';
import writing from '../assets/icons/writing-sticker.webp';
import trash from '../assets/icons/delete-sticker.webp';
import newEntry from '../assets/icons/new-entry-sticker.webp';
import search from '../assets/icons/search-sticker.webp';
import glitter from '../assets/icons/glitter-sticker.webp';
import shopBag from '../assets/icons/shop-bag-sticker.webp';
import signOut from '../assets/icons/sign-out-sticker.webp';
import profileBook from '../assets/icons/profile-book-sticker.webp';
import leaf from '../assets/icons/sprig.svg';
import heart from '../assets/icons/heart-sticker.webp';
import sun from '../assets/icons/sun.svg';
import drawing from '../assets/icons/drawing-sticker.webp';
import sprout from '../assets/icons/sprout-sticker.webp';
import moon from '../assets/icons/moon.svg';
import flower from '../assets/icons/daisy.svg';
import back from '../assets/icons/reset-sticker.webp';

const icons = {
  home, journal, insights, talk, profile, carrot, conversation, calendar, writing, trash, newEntry,
  search, glitter, shopBag, signOut, profileBook, leaf, heart, sun, drawing, sprout, moon, flower, back,
};

export default function AssetIcon({ name, size = 28 }: { name: keyof typeof icons; size?: number }) {
  return <img src={icons[name]} alt="" aria-hidden="true" width={size} height={size}
    style={{ width: size, height: size, objectFit: 'contain', flexShrink: 0, display: 'inline-block', verticalAlign: 'middle' }} />;
}
