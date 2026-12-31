import BunnyFace, { type Mood } from './BunnyFace';
import crumb from '../assets/crumb.svg';
import './friends-banner.css';

function Balloons() {
  return <g className="friends-balloons">
    <path d="M808 341Q782 238 829 99M808 341Q912 244 961 112M808 341Q854 224 875 143" stroke="#754ee1" strokeWidth="3" fill="none" />
    <g transform="translate(811 85) rotate(-20)" fill="#4902a9">
      <path d="M0 77C-39 65-70 28-69-7c1-44 32-76 68-76S68-54 68-8C68 38 30 71 0 77l12 16h-26Z" />
      <path d="M-44-31q5-14 19-22" stroke="#9856fa" strokeWidth="12" fill="none" strokeLinecap="round" />
    </g>
    <g transform="translate(943 105) rotate(20)" fill="#ff62a8">
      <path d="M0 77C-39 65-69 30-69-7c0-44 32-76 68-76S68-54 68-8C68 34 30 71 0 77l12 16h-26Z" />
      <path d="M19-55q23 9 27 33" stroke="white" strokeWidth="12" fill="none" strokeLinecap="round" />
      <circle cx="46" cy="-3" r="6" fill="white"/>
    </g>
    <g transform="translate(881 141) rotate(12)" fill="#fff044">
      <path d="M0 78C-39 65-68 29-68-7c0-45 31-76 67-76S68-54 68-8C68 34 30 71 0 78l13 16h-26Z" />
      <path d="M24-53q23 13 23 34" stroke="white" strokeWidth="12" fill="none" strokeLinecap="round" />
      <circle cx="46" cy="1" r="6" fill="white"/>
    </g>
  </g>;
}

function Bear() {
  return <g>
    <g transform="translate(-80 7) rotate(-3 449 151)">
      <rect x="359" y="68" width="152" height="38" rx="10" fill="#97e31b"/>
      <path fill="#ff343b" d="M390 106h127q9 0 9 9v24q0 6-9 6H390Z" />
      <path fill="#fff" d="M438 115h77q-6 8 0 20h-77Z" />
      <rect x="399" y="145" width="116" height="40" rx="7" fill="#ffbc20" />
      <path fill="#fff" d="M430 153h73q-6 11 0 23h-73Z" />
      <rect x="391" y="185" width="132" height="43" rx="10" fill="#8d40ed" />
      <path fill="#fff" d="M415 194h98q-6 12 0 24h-98Z" />
      <path fill="#ff474f" d="M460 207h15v30l-8-7-7 7Z"/>
    </g>
    <g transform="translate(274 134) rotate(-9)">
      <path fill="#c6642e" d="M-87 167C-92 36-53 19 0 19S92 72 82 155Z"/>
      <g fill="#c96633">
        <circle cx="-61" cy="-55" r="36"/><circle cx="60" cy="-55" r="36"/>
        <ellipse cx="-90" cy="83" rx="32" ry="52" transform="rotate(-36 -90 83)"/>
      </g>
      <g fill="#93411c"><circle cx="-61" cy="-55" r="20"/><circle cx="60" cy="-55" r="20"/></g>
      <path fill="#cf6b34" d="M-88 5C-88-45-50-76 0-76c57 0 91 32 91 83 0 42-42 62-91 62-51 0-88-20-88-64Z" />
      <path d="M-49-25q11-7 22-4m44-1q13-3 22 2" fill="none" strokeWidth="11" stroke="#97401e" strokeLinecap="round"/>
      <g fill="#8b381b"><ellipse cx="-66" cy="15" rx="15" ry="10"/><ellipse cx="63" cy="16" rx="15" ry="10"/></g>
      <ellipse cx="-3" cy="30" rx="35" ry="27" fill="#ffa574"/>
      <g fill="#240e08"><ellipse cx="-34" cy="-3" rx="11" ry="13"/><ellipse cx="30" cy="-3" rx="11" ry="13"/>
        <g fill="#fff6dc"><circle cx="-37" cy="-8" r="3.6"/><circle cx="27" cy="-8" r="3.6"/></g>
        <ellipse cx="-3" cy="14" rx="15" ry="10"/><ellipse cx="-3" cy="38" rx="8" ry="11"/></g>
      <path d="M37 63C67 47 60 28 84 30c32 3 33 37 9 54-27 19-55-2-56-21" fill="#c15c28" />
    </g>
  </g>;
}

export function Koala() {
  return <g transform="translate(785 180) rotate(7)">
    <path fill="#84b7e9" d="M-86 182C-90 53-49 24 0 24s86 28 92 162Z" />
    {[-1, 1].map(side => <g key={side} transform={`scale(${side} 1) translate(86 -35)`}>
      <path fill="#b8d6f6" d="M-35-27C-21-56 20-57 27-40c24-2 40 29 28 44 8 20-11 40-29 40-9 19-45 15-55-2Z" />
      <path fill="#84afe0" d="M-13-12q11-24 28-11c19 1 24 25 10 35Q16 27-5 20Z"/>
    </g>)}
    <path d="M-97 9C-97-50-43-78 0-78c57 0 101 39 101 90 0 43-45 67-101 67S-97 54-97 9" fill="#b8d6f6"/>
    <g fill="none" stroke="#0f1827" strokeWidth="11" strokeLinecap="round">
      <path d="M-68-5q13-17 28-4M36-9q16-14 30 5"/>
    </g>
    <ellipse cy="7" rx="23" ry="33" fill="#121624"/>
    <ellipse cx="5" cy="-8" rx="6" ry="8" fill="#38445b"/>
    <path d="M-1 52q12 10 21-3" fill="none" stroke="#0f1827" strokeWidth="7" strokeLinecap="round"/>
    <g fill="#8eafe4"><ellipse cx="-66" cy="21" rx="16" ry="10"/><ellipse cx="64" cy="21" rx="16" ry="10"/></g>
    <path d="M74 79c29-42 8-66 33-70 30-5 47 36 28 75-15 32-82 26-61-5" fill="#a0c8f3"/>
  </g>;
}

function Mimo({ mood }: { mood: Mood }) {
  return <g className="friends-mimo">
    <path fill="#f79a66" d="M398 456c-2-135 63-212 146-212s138 76 154 212Z" />
    <ellipse fill="#fff0d5" cx="542" cy="396" rx="85" ry="98"/>
    <g transform="rotate(-6 535 312)">
      <path fill="#df2a53" d="M592 300c-3 23-54 72-77 66-15-4-46-49-42-70Z"/>
      <path fill="#ff4960" d="M445 269q80 46 172-4l-1 44q-80 53-175-4Z"/>
      <path fill="#fff5ca" d="M526 318c-11-10-26 4-2 17 25-9 13-27 2-17Z"/>
    </g>
    <g transform="rotate(-8 530 209)">
      <svg x="380" y="13" width="304" height="302"><BunnyFace mood={mood}/></svg>
      <image className="friends-crumb" x="484" y="29" width="92" height="86" href={crumb} />
    </g>
    <g transform="translate(642 319) rotate(35)">
      <g className="friends-pencil">
        <rect x="-21" y="-109" width="42" height="200" rx="9" fill="#ffbf0f"/>
        <path d="M-21-81h14V86h-14Z" fill="#ff960e" />
        <path d="M9-86h12V86H9Z" fill="#ffe457" />
        <path d="M-21 86h42L4 128q-4 8-8 0Z" fill="#ffdb98"/>
        <path d="M-9 115H9l-5 13q-4 8-8 0Z" fill="#2d1655"/>
        <path d="M-21-93v-24q0-15 15-15H6q15 0 15 15v24Z" fill="#ff5161"/>
        <rect x="-23" y="-105" rx="5" width="46" height="22" fill="#edf4ff"/>
        <path d="M-14-101v14" stroke="#c8dafa" strokeWidth="6" strokeLinecap="round"/>
      </g>
    </g>
    <path fill="#ffb07f" d="M611 343c-25-21 2-65 26-62s48 28 39 51-43 31-65 11" />
    <g className="friends-wave">
      <path d="M467 347q-21-25-18-49" stroke="#f68d5a" strokeWidth="12" fill="none" strokeLinecap="round" />
      <path d="M417 343c-19-29-33-60-7-71 30-11 72 46 64 76-7 30-40 31-57-5" fill="#ffb07f"/>
      <g fill="#ff8274" transform="rotate(-25 433 315)">
        <ellipse cx="432" cy="320" rx="17" ry="14"/>
        <ellipse cx="416" cy="301" rx="5" ry="6"/>
        <ellipse cx="432" cy="294" rx="5.5" ry="7"/>
        <ellipse cx="447" cy="300" rx="5" ry="6"/>
      </g>
    </g>
  </g>;
}

function Puppy() {
  return <g transform="translate(156 277) rotate(-7)">
    <path fill="#fff9ec" d="M-75 181c0-133 41-159 72-159s88 26 98 153Z" />
    <path fill="#6a3724" d="M-51-55C-98-99-119-47-120 7c-1 37 39 28 55-7Z" />
    <path fill="#fff" d="M-84 13c0-59 28-94 83-94S84-47 84 6c0 43-35 65-84 65s-84-27-84-58Z"/>
    <path fill="#6a3724" d="M53-47c8-33 47-43 61-13s16 82-13 78C72 14 51-31 53-47Z" />
    <path fill="#a65b35" d="M-70-34C-42-77-3-41-14-2s-70 32-56-32"/>
    <g fill="#291615"><ellipse cx="-36" cy="-5" rx="11" ry="13"/><ellipse cx="33" cy="-5" rx="11" ry="13"/>
      <path d="M-14 13Q-14 5 0 6t14 7q-1 12-14 12t-14-12"/>
      <g fill="white"><circle cx="-39" cy="-10" r="3.7"/><circle cx="30" cy="-10" r="3.7"/></g>
      <path d="M-18 31h36C16 67-15 65-18 31" /></g>
    <path fill="#ff7780" d="M-13 48q12-12 25-1c-5 13-19 13-25 1"/>
    <g fill="#ff8794"><ellipse cx="-57" cy="26" rx="15" ry="10"/><ellipse cx="57" cy="26" rx="15" ry="10"/></g>
    <g transform="translate(-57 103) rotate(-48) scale(.94)">
      <path fill="#5d14c9" d="M-2-56c-38-1-34 23-54 30-38 10-44 84 13 84h80c58 0 51-73 17-82C32-29 32-56-2-56"/>
      <circle cy="1" r="28" fill="#b278ff"/><circle cy="1" r="20" fill="#351064"/>
      <path d="M-10 3v-138h20V3" fill="#453066"/>
      <path stroke="white" opacity=".6" strokeWidth="3" d="M-4-118V22M4-118V22"/>
      <path stroke="#f1e5ff" strokeWidth="6" strokeLinecap="round" d="M-21-124h42m-42-17h42m-42 17h42M-17 26h34"/>
      <rect width="31" height="50" x="-15" y="-157" rx="9" fill="#7c36e6"/>
    </g>
    <ellipse cx="-105" cy="55" rx="15" ry="22" transform="rotate(48 -105 55)" fill="#fff"/>
    <ellipse cx="-13" cy="103" rx="21" ry="16" transform="rotate(32 -13 103)" fill="#fff"/>
  </g>;
}

export function Clover() {
  return <g transform="translate(310 329)">
    <path d="M-99 117c-4-56 19-94 99-94s98 37 98 95" fill="#ff9e30"/>
    <g transform="rotate(6)">
      <path fill="#ffb343" d="M-97 6c-1-25 6-90 20-102q12-9 48 24 28-9 60-1 41-34 50-23c10 14 20 71 18 103-1 48-46 67-100 67S-97 54-97 6"/>
      <path d="M-79-41q3-31 10-31t23 18Zm125-14q17-19 23-19t11 32Z" fill="#fa8053"/>
      <g fill="#e17a28">
        <path d="M-11-76q2 36 12 36t10-36M-39-71q5 31 14 29t6-33m37 0q-1 35 7 33t14-29"/>
        <path d="M-96-6q39 2 38 11t-37 9m192-20Q56-4 58 5t39 9"/>
      </g>
      <path d="M-54-19q15-6 25 0m55 0q14-8 25-2" stroke="#c96822" strokeWidth="10" fill="none" strokeLinecap="round"/>
      <g fill="#23120b"><ellipse cx="-34" cy="7" rx="10" ry="12"/><ellipse cx="33" cy="7" rx="10" ry="12"/></g>
      <g fill="#ff8350"><ellipse cx="-55" cy="30" rx="14" ry="9"/><ellipse cx="53" cy="30" rx="14" ry="9"/></g>
      <g fill="white"><circle cx="-37" cy="3" r="3.4"/><circle cx="30" cy="3" r="3.4"/></g>
      <path d="M-11 24q0-6 10-6 12 0 12 5Q9 32 0 32t-11-8" fill="#281209"/>
      <path d="M0 30q-2 11-14 8M0 30q1 11 14 8" stroke="#291209" strokeWidth="6" strokeLinecap="round" fill="none"/>
    </g>
    <path fill="#fffadd" d="M-110 55c46-13 85 1 110 11 27-17 81-26 111-17v60H-110Z"/>
    <path d="M-122 66q0-11 12-9C-64 64-27 66 0 79c28-16 63-22 110-28q13-1 13 9v66h-245Z" fill="#ff4345"/>
    <path d="M-12 77q12-7 24 0v39h-24Z" fill="#cc1f32" />
    <path d="M-100 70q32 3 62 11" fill="none" stroke="#ff8886" strokeLinecap="round" strokeWidth="8"/>
    <g fill="#ffb343"><ellipse cx="-111" cy="81" rx="19" ry="16"/><ellipse cx="113" cy="79" rx="19" ry="16"/></g>
  </g>;
}

export function Pip() {
  return <g className="friends-pip" transform="translate(776 347) rotate(-4)">
    <path d="M-111 95c-19-56-48-69-28-91 15-17 49 0 62 37 0 0 167 75 188 58Z" fill="#f5a912"/>
    <path fill="#ffcf24" d="M-94 124c-23-95-10-201 95-201 103 0 123 105 90 201Z"/>
    <path fill="#ffcf24" d="M-9-69Q-47-91-32-101q14-8 30 20 14-42 32-29 13 10-11 38Z"/>
    <path d="M-57-14q16-12 32 0m48 0q16-13 32-1" fill="none" stroke="#412000" strokeWidth="11" strokeLinecap="round"/>
    <g fill="#ff9349"><ellipse cx="-65" cy="13" rx="18" ry="12"/><ellipse cx="65" cy="13" rx="18" ry="12"/></g>
    <path d="M-32 7q31-24 61 1c13 13-4 24-29 24-30 0-45-14-32-25" fill="#ff751f"/>
    <path d="M-18 14q18 6 34 0" fill="none" stroke="#df4813" strokeWidth="6" strokeLinecap="round"/>
    <path d="M-65 100c3-81 124-72 133 0Z" fill="#fff4bf"/>
    <path d="M-86 72c19-31 59-48 59-17q2 11-23 31m133-9C71 41 25 30 26 53q-2 11 16 32" fill="#ffcf24" stroke="#eda70d" strokeWidth="8" strokeLinecap="round"/>
  </g>;
}

export function Frog() {
  return <g transform="translate(948 387) rotate(13)">
    <path fill="#35df58" d="M-69 87C-82 48-88 11-69-20q-9-58 37-52 21 2 26 19 10-1 19 1 14-32 48-20 28 11 20 49 19 38-4 110Z"/>
    <g fill="#132d1c"><ellipse cx="-39" cy="-43" rx="12" ry="14"/><ellipse cx="46" cy="-43" rx="12" ry="14"/></g>
    <g fill="white"><circle cx="-42" cy="-47" r="4"/><circle cx="43" cy="-47" r="4"/></g>
    <path d="M-20-12q19 25 46 0" stroke="#132d1c" strokeWidth="9" strokeLinecap="round" fill="none"/>
    <g fill="#119c40"><ellipse cx="-47" cy="-6" rx="15" ry="9"/><ellipse cx="51" cy="-6" rx="15" ry="9"/></g>
    <ellipse cy="58" rx="48" ry="35" fill="#bbf134"/>
    <path d="M-69 56c-10-21-24-47-10-59q16-9 24 22" fill="#45e654" stroke="#18be45" strokeWidth="7" strokeLinecap="round"/>
  </g>;
}

function Confetti() {
  return <g>
    <g className="friends-note">
      <path transform="translate(-39 -37)" d="M178 170q-4-6-15 0c-20 12-6 35 15 20q7-6 5-15l-8-29 30-9 5 18q-8-2-15 5c-14 15 4 28 19 16q7-6 4-15l-10-41-44 15Z" fill="#ffec25"/>
    </g>
    <path d="M673 65l9-33 25 7-3 11-15-4-7 27q-5 16-21 8c-13-10 1-27 12-16Z" fill="#8047db" transform="rotate(-30 673 60)"/>
    <path d="M976 278q-13-21-4-34t26 9q14-31 31-19t-2 40c20 17-4 32-26 8q-15 25-31 9-5-6 6-13" fill="#ffa815" className="friends-wings"/>
    <path d="M997 254l5 25" stroke="#65300a" strokeLinecap="round" strokeWidth="11"/>
    <path stroke="#633000" strokeWidth="4" strokeLinecap="round" d="M998 258q-8-17-15-16m15 16q3-21 11-23" fill="none" />
    <g className="friends-glints" fill="#fff459">
      <path d="M60 155q4 27 26 31-22 3-26 30-6-28-26-30 22-4 26-31M934 296q3 16 18 17-15 3-18 19-4-16-19-19 15-2 19-17"/>
      <circle cx="145" cy="51" r="6"/><circle cx="1062" cy="190" r="8"/>
    </g>
  </g>;
}

/** Keep the whole group together even when the landscape extends to a wide screen. */
export default function FriendsBanner({ mood = 'playful' }: { mood?: Mood }) {
  return <div className="friends-sky" aria-hidden="true">
    <div className="friends-cloud cloud-left" />
    <div className="friends-cloud cloud-right" />
    <div className="friends-stage">
      <svg viewBox="0 0 1080 440" className="friends-portrait" preserveAspectRatio="xMidYMax meet">
        <Balloons />
        <g className="friends-bear"><Bear /></g>
        <g className="friends-koala"><Koala /></g>
        <Mimo mood={mood} />
        <g className="friends-puppy"><Puppy /></g>
        <g className="friends-clover"><Clover /></g>
        <g className="friends-frog"><Frog /></g>
        <g className="friends-duck"><Pip /></g>
        <Confetti />
        <g className="friends-chat">
          <path fill="white" d="M625 138c0-36 23-56 63-56 40 0 62 20 62 52 0 37-36 53-71 48l-33 15 6-22q-27-9-27-37Z"/>
          <g fill="#118ffc">{[661, 687, 713].map(x => <circle key={x} cx={x} cy="134" r="8.5"/>)}</g>
        </g>
        <g className="friends-love" fill="#ff426d" stroke="white" strokeWidth="4">
          <path d="M706 264c-66-33-28-75-6-47 12-29 60-6 6 47Z" />
          <path d="M860 293c-45-32-8-56 4-31 15-14 40 9-4 31Z" />
        </g>
      </svg>
    </div>
  </div>;
}
