import journal from '../assets/icons/journal.svg';
import insights from '../assets/icons/insights.svg';
import talk from '../assets/icons/talk.svg';
import profile from '../assets/icons/profile.svg';
import carrot from '../assets/icons/carrot.svg';

const icons = { journal, insights, talk, profile, carrot };

export default function AssetIcon({ name, size = 28 }: { name: keyof typeof icons; size?: number }) {
  return <img src={icons[name]} alt="" aria-hidden="true" width={size} height={size}
    style={{ width: size, height: size, objectFit: 'contain', flexShrink: 0, display: 'inline-block', verticalAlign: 'middle' }} />;
}
