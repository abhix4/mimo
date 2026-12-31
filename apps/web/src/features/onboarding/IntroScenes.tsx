import { type ComponentProps } from 'react';
import BunnyFace, { type Mood } from '../../components/BunnyFace';
import JournalSticker from './JournalSticker';

type Sticker = ComponentProps<typeof JournalSticker>['name'];

interface SceneProps {
  step: 'name' | 'reason' | 'expression' | 'tone' | 'draft';
  mood: Mood;
  name: string;
  goal?: Sticker;
  tool?: Sticker;
  voice?: Sticker;
  hasDraft: boolean;
}

function Mimo({ mood, tilt = 0 }: { mood: Mood; tilt?: number }) {
  return <>
    <path d="M230 282q-6-135 100-135t100 135Z" fill="#f99e65" />
    <ellipse cx="330" cy="259" rx="56" ry="57" fill="#fff3d9"/>
    <g transform={`rotate(${tilt} 330 178)`}>
      <svg className="scene-head" x="235" y="3" width="190" height="196"><BunnyFace mood={mood} /></svg>
    </g>
  </>;
}

function Cup() {
  return <>
    <g strokeWidth="17">
      <path d="M-22 3l-18-74" stroke="#ff6254" />
      <path d="M-6 3l-4-103" stroke="#6936e5" />
      <path d="M14 3l14-87" stroke="#ffbe11" />
      <path d="M25 7l28-64" stroke="#2bcf71" />
    </g>
    <path d="M-13-101l2-21 10 20Zm34 16 11-18 5 21Z" fill="#ffe3ba" />
    <path d="M-13-112l2-10 5 9zm40 15 5-6 2 8Z" fill="#392654" />
    <path d="M-49-26h98L38 63q-1 8-10 8h-55q-10 0-11-8Z" fill="#6f38df"/>
    <rect x="-54" y="-34" width="108" height="17" rx="7" fill="#a477ff"/>
    <path d="M0 46C-51 16-15 2 0 19 15 2 50 16 0 46" fill="#fff" />
  </>;
}

function BookStack() {
  return <>
    <g transform="rotate(5)">
      <rect x="-64" y="-3" width="134" height="36" rx="11" fill="#622bd5"/>
      <path d="M-54 4H65q-6 9 0 21H-54Z" fill="#fff4d5" />
      <path d="M20 7h17v35l-8-8-9 8Z" fill="#f64754"/>
    </g>
    <g transform="rotate(-4)">
      <rect x="-54" y="-36" width="126" height="34" rx="12" fill="#76cc19"/>
      <path d="M-49-28H50v18h-99q4-8 0-18" fill="#fff"/>
    </g>
    <rect x="-70" y="-65" width="127" height="32" rx="9" fill="#ff5261"/>
    <path d="M-52-58H50q-6 10 0 17H-52Z" fill="#fff4d5"/>
  </>;
}

function Pencil() {
  return <g>
    <rect x="-13" y="-133" width="26" height="130" fill="#ffb900" />
    <path d="M-8-129v125" stroke="#ff8126" strokeWidth="6" />
    <path d="M5-129v124" stroke="#ffe85d" strokeWidth="7" />
    <path fill="#ffd7a3" d="M-13-3q5-7 9-2 4-6 8 0 4-5 9 2L3 25q-3 5-6 0Z" />
    <path fill="#29234a" d="M-6 16H6L2 26q-2 3-4 0Z"/>
    <rect x="-13" y="-149" width="26" height="24" rx="7" fill="#fa4273" />
    <rect x="-15" y="-130" width="30" height="14" rx="4" fill="#f1f2ff"/>
  </g>;
}

function WritingDesk({ name, night, hasDraft, mood }: Pick<SceneProps, 'name' | 'hasDraft' | 'mood'> & { night: boolean }) {
  const letters = [...name];
  const label = letters.length > 11 ? letters.slice(0, 10).join('') + '…' : name;
  return <>
    {night
      ? <g>
        <path d="M132 264 69 119l73-63" stroke="#383771" strokeWidth="19" fill="none"/>
        <circle cx="69" cy="119" r="18" fill="#ffbc36" />
        <path d="M111 90q32-65 66-29l25 22-80 42Z" fill="#ffb900"/>
        <circle cx="163" cy="106" r="15" fill="#fff5aa"/>
        <path d="M125 123 199 85l96 180H110Z" fill="#fff1a1" opacity=".24"/>
        <rect x="79" y="247" width="110" height="35" rx="16" fill="#ff8f31"/>
        <g transform="translate(551 247) rotate(4)"><BookStack /></g>
      </g>
      : <>
        <g transform="translate(105 245) rotate(-4)"><BookStack /></g>
        <g transform="translate(550 205) rotate(5)"><Cup /></g>
      </>}
    <Mimo mood={mood} tilt={night ? 7 : -6}/>
    <path d="M181 186q78-9 149 17 65-25 149-17l-10 90H190Z" fill={night ? '#3ca3d9' : '#ff4b53'}/>
    <path d="M194 172q72-9 136 19l-3 78q-53-26-124-17Z" fill="#fffde9"/>
    <path d="M466 172q-72-9-136 19l-3 78q53-26 130-17Z" fill="#ffeec2" />
    <path d="M330 191l-3 72" stroke="#f1cb95" strokeWidth="5"/>
    <g transform="translate(266 216) rotate(5)">
      <path d="M-46 15h93" stroke="#dda987" strokeWidth="3"/>
      {night
        ? <path d={hasDraft ? 'M-42-17h88m-88 15h72m-72 15h80' : 'M-42-17h88m-88 15h43'} stroke="#6b54b3" strokeWidth="5" />
        : label
          ? <text className="scene-name" textAnchor="middle" y="6" fill="#3d236d"
            fontSize={Math.min(30, 178 / [...label].length)} {...(letters.length >= 4 ? { textLength: Math.min(93, letters.length * 18), lengthAdjust: 'spacingAndGlyphs' } : {})}>{label}</text>
          : <path d="M-41 2q26-30 21-5t21-3 16 4 21-2" fill="none" stroke="#9071df" strokeWidth="6"/>}
    </g>
    <g transform="translate(356 190) rotate(-6)"><JournalSticker name={night ? 'moon' : 'heart'} size={46}/></g>
    <path d="M344 241q42-14 89-9" fill="none" stroke="#dca581" strokeWidth="4"/>
    <g className="scene-pencil">
      <g transform="translate(389 212) rotate(27)"><Pencil /></g>
      <ellipse cx="438" cy="180" rx="23" ry="20" transform="rotate(-31 438 180)" fill="#ffb07f"/>
    </g>
    <ellipse cx="199" cy="213" rx="20" ry="17" transform="rotate(32 199 213)" fill="#ffb07f"/>
  </>;
}

function MapReader({ mood, goal }: Pick<SceneProps, 'mood' | 'goal'>) {
  return <>
    <path d="M115 93h18v190h-18Z" fill="#c26b2e"/>
    {(['leaf','heart','sun'] as const).map((icon, index) => (
      <g key={icon} transform={`translate(124 ${82 + 46 * index}) rotate(${[5,-6,3][index]})`}>
        <path d="M-50-20h80l26 20-26 20h-80q-6 0-6-6v-28q0-6 6-6" fill={goal === icon ? '#ffdd48' : '#fff9e7'}
          transform={index === 1 ? 'scale(-1 1)' : undefined}/>
        <g transform="translate(-17 -17)"><JournalSticker name={icon} size={34}/></g>
      </g>
    ))}
    <Mimo mood={mood} tilt={6}/>
    <g transform="rotate(-4 325 209)">
      <path d="M191 170l87 14 98-17 87 20-10 102H191Z" fill="#ffefbc"/>
      <path d="M278 184l98-17v117h-98Z" fill="#ffd786" />
      <path d="M203 220q44-42 76-15 33 22 97-7t74 0v67H203Z" fill="#a9dd46"/>
      <path d="M211 241q22-51 55-16c35 37 68-35 105-11" stroke="#6849ac" strokeDasharray="5 13" strokeWidth="6" fill="none"/>
      <g transform="translate(369 187)">
        <path d="M0 36c-58-49 12-87 23-44C26 5 12 22 0 36Z" fill="#fc3f5a"/>
        <circle r="17" cy="-3" fill="white"/>
        <g transform="translate(-13 -16)"><JournalSticker name={goal ?? 'heart'} size={26}/></g>
      </g>
    </g>
    <g fill="#ffb07f"><ellipse cx="198" cy="217" rx="20" ry="23"/><ellipse cx="454" cy="211" rx="20" ry="23"/></g>
    <g transform="translate(535 184) rotate(-12)"><JournalSticker name="flower" size={88}/></g>
    <g transform="translate(508 216) rotate(8)"><JournalSticker name="leaf" size={60}/></g>
    <g transform="translate(494 98) rotate(-25)">
      <path d="M-7-3c-53-38-55 26 1 12m12-12c48-38 51 24 1 12" fill="#ffca0b"/>
      <path d="M-2 5c-34-12-13 36 3 9m3-9c36-16 14 39-3 9" fill="#ff7734"/>
      <path d="M1-5v21" stroke="#392553" strokeWidth="8"/>
    </g>
  </>;
}

function Studio({ mood, tool }: Pick<SceneProps, 'mood' | 'tool'>) {
  return <>
    <g transform="translate(11 0)"><Mimo mood={mood} tilt={-8} /></g>
    <g transform="rotate(-5 155 188)">
      <path d="M101 276 153 41m62 235L162 44" stroke="#be5826" strokeWidth="20"/>
      <rect x="65" y="66" width="198" height="163" rx="9" fill="#ffa820"/>
      <rect x="74" y="62" width="179" height="156" rx="5" fill="#fff9e6"/>
      <rect x="49" y="214" width="225" height="19" rx="8" fill="#e58327"/>
      <rect x="131" y="48" width="61" height="29" rx="9" fill="#ffbe43"/>
      <g transform="translate(108 96)">
        <g key={tool} className="scene-drawing"><JournalSticker name={tool ?? 'rainbow'} size={107}/></g>
      </g>
    </g>
    <path d="M309 233 226 153" stroke="#713bb4" strokeWidth="17"/>
    <path d="M244 169 218 143" stroke="#ffbf47" strokeWidth="19"/>
    <path d="M223 141c5-11-8-26-36-28 7 7-3 21 14 32 11 6 19 4 22-4" fill="#ff5064"/>
    <ellipse cx="282" cy="204" rx="22" ry="18" fill="#ffb07f" transform="rotate(-44 282 204)"/>
    <g transform="translate(436 219) rotate(-14)">
      <path d="M-54-17c27-54 108-40 109 12 1 24-16 26-31 24S5 29 0 42c-11 32-77 3-54-59" fill="#ffcc62"/>
      <circle cx="-28" cy="-19" r="11" fill="#fd455e"/>
      <circle cx="1" cy="-31" r="11" fill="#72be2b"/>
      <circle cx="29" cy="-16" r="11" fill="#0084df"/>
      <ellipse cy="17" cx="-23" rx="22" ry="17" fill="#ffb07f"/>
    </g>
    <g transform="translate(562 217) rotate(-6) scale(.86)"><Cup /></g>
    <g transform="translate(448 69)"><JournalSticker name="stars" size={57}/></g>
  </>;
}

function Conversation({ mood, voice }: Pick<SceneProps, 'mood' | 'voice'>) {
  return <>
    <path d="M95 269h482" stroke="#87d528" strokeWidth="8"/>
    <g transform="translate(125 246) rotate(3)"><BookStack/></g>
    <g transform="translate(136 134) rotate(-6)">
      <path d="M-42 53C-54-15-37-37 1-37s58 27 41 90Z" fill="#ffce20"/>
      <path d="M-11-33c-25-22-2-28 11-9 5-26 34-19 9 10" fill="#ffce20"/>
      <path d="M-25-4q5-6 13-3" fill="none" stroke="#351708" strokeWidth="6"/>
      <ellipse cx="18" cy="-6" rx="5" ry="7" fill="#351708"/>
      <ellipse cy="9" rx="14" ry="9" fill="#ff7219"/>
      <path d="M-6 10q6 5 14 0" fill="none" stroke="#b84111" strokeWidth="3"/>
      <ellipse cx="-30" cy="9" rx="9" ry="5" fill="#ff9435"/>
      <ellipse cx="30" cy="9" rx="9" ry="5" fill="#ff9435"/>
      <path d="M-29 55C-28 16 22 15 30 55Z" fill="#fff1b3"/>
    </g>
    <Mimo mood={mood} tilt={-9}/>
    <path d="M62 154c-51 117 68 92 108 81 91-24 96 44 212 14 35-9 51-34 79-99" stroke="#4d2e81" strokeWidth="5" fill="none"/>
    <g transform="translate(72 134) rotate(193) scale(.8)">
      <path fill="#b1ebff" d="M-31-40 33-29v58l-64 11Z"/>
      <path fill="#7844e9" d="M-31-40 33-29v58l-64 11Z"/>
      <rect x="-39" y="-44" width="14" height="88" rx="7" fill="#9e83f4"/>
      <path d="M-12 25 18 20" stroke="#ba93ff" strokeWidth="7" />
    </g>
    <ellipse cx="94" cy="159" rx="24" ry="12" fill="#ffae14" transform="rotate(30 94 159)"/>
    <g transform="translate(434 139) rotate(-9)">
      <path fill="#f33952" d="M-29-40 34-29v58l-63 11Z"/>
      <rect x="-37" y="-44" width="14" height="88" rx="7" fill="#ff7374"/>
      <path d="M-10-25 19-20" stroke="#ff9791" strokeWidth="7" />
      <ellipse cx="0" cy="39" rx="25" ry="18" fill="#ffb07f"/>
    </g>
    <g transform="translate(484 100) rotate(-8)">
      <path d="M-2-6q-7-63 52-63h36q34 0 34 36V0q-1 29-30 29H28Q10 48-10 44 0 26-2-6" fill="#fff"/>
      <g transform="translate(24 -55)"><g key={voice} className="scene-drawing">
        <JournalSticker name={voice ?? 'chat'} size={74}/>
      </g></g>
    </g>
    <g transform="translate(500 159) rotate(5)"><JournalSticker name="flower" size={111}/></g>
  </>;
}

export default function IntroScenes({ step, mood, name, goal, tool, voice, hasDraft }: SceneProps) {
  return <div className="setup-sky" aria-hidden="true">
    <i/><i/>
    <div className="setup-stage">
      <svg key={step} className="setup-art" viewBox="0 0 660 270" preserveAspectRatio="xMidYMax meet"
        strokeLinecap="round" strokeLinejoin="round">
        <g fill="#fff04a">
          <path d="M202 41q3 17 17 21-14 2-17 20-3-17-16-20 14-4 16-21M618 153q3 12 13 15-10 1-13 15-2-13-12-15 10-2 12-15"/>
          <circle cx="55" cy="170" r="5"/><circle cx="438" cy="50" r="6"/>
        </g>
        {step === 'reason' ? <MapReader mood={mood} goal={goal}/> :
          step === 'expression' ? <Studio mood={mood} tool={tool}/> :
          step === 'tone' ? <Conversation mood={mood} voice={voice}/> :
          <WritingDesk mood={mood} name={name} night={step === 'draft'} hasDraft={hasDraft} />}
      </svg>
    </div>
  </div>;
}
