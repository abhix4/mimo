import { useId } from 'react';
import type { FriendId } from '@wishper/contracts';
import './friends.css';

function Face({ id, x, y }: { id: string; x: number; y: number }) {
  return <g transform={'translate(' + x + ' ' + y + ')'}>
    {[-1, 1].map(side => <g key={side} transform={'translate(' + side * 25 + ' 0)'}>
      <g transform={'translate(' + side * 13 + ' 13)'}>
        <path fill={'url(#' + id + '-blush)'} d="M-20 0C-20-17 20-17 20 0C20 17-20 17-20 0Z" />
        <path d="M-6 2l2-4m4 4 2-4m4 3 1-2" stroke="#ffe5cc" strokeWidth="2" />
      </g>
      <g className="friend-eye">
        <path fill={'url(#' + id + '-eyes)'} d="M-8 .5C-8-13 8-13 8 0C8 13-8 12-8 .5" />
        <path d="M-5 4Q0 7 5 4C4 9-4 9-5 4" fill="#b97249" />
        <path d="M-5-4C-5-8 1-8 1-4C1 0-5 0-5-4M2 1C2-1 5-1 5 1C5 3 2 3 2 1" fill="#fffced" />
      </g>
      <path className="friend-grin" d="M-8 2Q-1-10 8 2" stroke="#502e35" strokeWidth="4" fill="none" />
    </g>)}
  </g>;
}

function Pip({ id }: { id: string }) {
  const down = 'url(#' + id + '-coat)';
  const cream = 'url(#' + id + '-cream)';
  return <>
    <g fill="#ff9f43" stroke="#c26a33" strokeWidth="1.5">
      <path d="M84 164Q99 168 94 181C90 185 54 185 55 179Q54 174 63 172Q66 166 73 168Z" />
      <path d="M117 164Q103 168 107 181C111 185 145 185 146 179Q147 174 138 172Q135 166 128 168Z" />
      <path d="M63 172l6 2m69-2-6 2" />
    </g>
    <path d="M57 123C42 135 43 155 61 167C78 180 124 180 140 164Q162 147 139 119Z" fill={down} stroke="#d99132" strokeWidth="1.5" />
    <path d="M65 152C70 124 119 122 134 147C150 182 57 181 65 152Z" fill={cream} />
    <path d="M56 131Q97 154 144 131L140 112H60Z" fill="#c66b21" opacity=".35" />
    <g fill={down} stroke="#dc8f2e" strokeWidth="1.5">
      <g className="pip-wing-left">
        <path d="M63 123C51 116 33 130 26 149Q25 156 33 153Q32 165 44 158Q56 164 64 145" />
        <path d="M42 135Q49 126 56 128" fill="none" stroke="#fff1a0" strokeWidth="4" />
      </g>
      <g className="pip-wing-right">
        <path d="M137 123C149 116 167 130 174 149Q175 156 167 153Q168 165 156 158Q144 164 136 145" />
        <path d="M158 135Q151 126 144 128" fill="none" stroke="#fff1a0" strokeWidth="4" />
      </g>
    </g>
    <g className="friend-head">
      <path d="M91 39Q77 28 83 25Q90 23 100 33Q107 21 114 27Q117 31 111 39C148 41 169 72 168 101Q173 110 165 109C149 150 51 150 35 109Q25 110 32 98C31 69 53 42 91 39Z" fill={down} stroke="#d78b2e" strokeWidth="1.7" />
      <path d="M36 106C40 92 60 91 75 100Q99 115 124 100C142 89 164 94 164 107C150 145 50 145 36 106Z" fill={cream} />
      <path d="M44 72Q59 43 90 44Q64 50 54 67Q44 83 44 72M86 29Q90 29 95 34" fill="#fffde0" />
      <g className="pip-leaves">
        <path d="M99 44Q96 28 108 18" stroke="#568642" strokeWidth="4" fill="none" />
        <path d="M101 31C102 9 121 9 133 14C131 28 116 37 101 31Z" fill="#92ce65" stroke="#558b45" strokeWidth="1.6" />
        <path d="M103 29Q111 20 123 18Q114 18 106 21Z" fill="#d5f18e" />
        <path d="M98 35Q81 38 75 19Q94 16 98 35Z" fill="#adce5e" stroke="#558b45" strokeWidth="1.6" />
      </g>
      <path d="M67 71Q69 66 76 67M124 67Q130 66 133 71" stroke="#fff9ce" strokeWidth="4" fill="none" />
      <Face id={id} x={101} y={91} />
      <path d="M88 104Q101 125 114 104" fill="#f27d32" stroke="#bc552d" strokeWidth="1.5" />
      <path d="M86 103C87 99 95 98 98 96Q102 94 106 97C110 99 118 99 117 104C116 111 83 111 86 103Z" fill="#ffac46" stroke="#c1612e" strokeWidth="1.5" />
      <path d="M94 101l6-2" stroke="#ffe69d" strokeWidth="2.7" />
    </g>
  </>;
}

function Clover({ id }: { id: string }) {
  const fur = 'url(#' + id + '-coat)';
  const cream = 'url(#' + id + '-cream)';
  return <>
    <g className="clover-tail">
      <path d="M125 155C177 181 151 106 178 110C209 114 175 202 122 175Z" fill={fur} stroke="#79628f" strokeWidth="1.8" />
      <path d="M162 130Q176 127 187 137L189 128Q179 117 164 120M154 151Q172 152 175 162L181 154Q174 144 159 143" fill="#88699e" />
      <path d="M164 123C169 97 196 115 188 135Q180 123 164 123Z" fill={cream} />
    </g>
    <path d="M57 107C49 133 30 147 42 169Q55 185 94 177Q138 185 150 166C155 155 145 125 128 109Z" fill={fur} stroke="#846797" strokeWidth="1.8" />
    <path d="M45 143Q63 142 62 151L41 151M144 139Q126 142 127 150L149 147" fill="#8f6cac" />
    <path d="M71 120Q56 160 80 174H112Q128 155 115 121" fill={cream} />
    <path d="M55 119Q73 149 100 155Q129 139 133 118" fill="#9572a3" />
    <path d="M54 118Q63 137 98 151Q119 141 131 120" fill="#6ab78f" stroke="#417e71" strokeWidth="1.8" />
    <path d="M78 138Q94 146 111 139" stroke="#9be3b4" strokeWidth="3" fill="none" />
    <g fill={cream} stroke="#8b719b" strokeWidth="1.6">
      <path d="M113 139C104 143 100 162 100 174C101 186 129 186 131 177Q133 169 125 165L125 142" fill={fur} />
      <path d="M101 174C104 160 125 160 130 171C139 187 97 186 101 174Z" />
      <g className="clover-paw">
        <path d="M80 136C91 143 94 162 92 174Q85 188 62 177Q60 170 67 165L68 142" fill={fur} />
        <path d="M92 174C89 160 68 160 63 171C54 187 96 186 92 174Z" />
        <path d="M70 181l1-4m7 5v-4" />
      </g>
      <path d="M123 181l-1-4m-7 5v-4" />
    </g>
    <g className="friend-head">
      <g className="clover-ear">
        <path d="M30 78Q20 37 31 18C38 9 70 35 78 49Z" fill={fur} stroke="#82679a" strokeWidth="2" />
        <path d="M36 66Q30 43 35 27Q48 30 64 50Z" fill="#f6a4a8" />
        <path d="M36 47L44 56 48 48 54 58 36 68Z" fill="#fff1dc" />
      </g>
      <path d="M114 47C128 32 148 11 156 18Q169 33 158 80Z" fill={fur} stroke="#82679a" strokeWidth="2" />
      <path d="M126 49Q139 31 153 27Q158 44 153 65Z" fill="#f6a4a8" />
      <path d="M153 47L145 56 142 48 135 58 153 68Z" fill="#fff1dc" />
      <path d="M24 91C26 61 55 37 94 38C135 36 162 62 165 91L170 102Q171 108 163 106Q165 119 152 121C128 143 59 143 36 122Q23 121 26 108Q16 110 19 102Z" fill={fur} stroke="#846797" strokeWidth="1.8" />
      <path d="M75 41Q81 60 83 41M90 39Q94 71 101 39M108 40Q108 63 117 42M25 88Q54 92 29 81M162 81Q135 93 164 88" fill="#9874ae" />
      <path d="M28 106C44 99 60 111 74 97C86 84 87 74 94 74C102 74 105 95 118 100C133 106 149 100 161 105C154 145 38 145 28 106Z" fill={cream} />
      <path d="M50 59Q59 49 74 47" fill="none" stroke="#f6edff" strokeWidth="5" />
      <path d="M60 72Q64 68 69 69M116 69Q122 68 126 72" stroke="#ffefd9" strokeWidth="4" fill="none" />
      <Face id={id} x={93} y={91} />
      <path d="M87 101Q88 98 94 99Q103 98 97 105Q93 111 87 101Z" fill="#643844" />
      <path d="M93 105C94 113 85 116 81 110M93 105C93 113 101 116 105 110" fill="none" stroke="#63313a" strokeWidth="2.7" />
      <path d="M38 103L12 99M38 110L15 115M149 103L176 99M148 110L174 115" stroke="#795976" strokeWidth="2" />
    </g>
  </>;
}

export function FriendArt({ friend }: { friend: FriendId }) {
  const id = useId();
  const pip = friend === 'pip';
  return <svg className="friend-art" data-friend={friend} viewBox="0 0 200 200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <defs>
      <linearGradient id={id + '-coat'} x1="35%" y1="0%" x2="60%" y2="100%">
        <stop stopColor={pip ? '#fff3a7' : '#e2d9ff'} /><stop offset=".5" stopColor={pip ? '#ffdc62' : '#c3b2ec'} /><stop offset="1" stopColor={pip ? '#ffb43d' : '#a17dbe'} />
      </linearGradient>
      <linearGradient id={id + '-cream'} x2="0%" y2="100%">
        <stop stopColor="#fffef4" /><stop offset="1" stopColor={pip ? '#fff0b8' : '#ffe6d4'} />
      </linearGradient>
      <linearGradient id={id + '-eyes'} x2="0%" y2="100%">
        <stop stopColor="#321b26" /><stop offset=".67" stopColor="#512827" /><stop offset="1" stopColor="#93492e" />
      </linearGradient>
      <radialGradient id={id + '-blush'}>
        <stop stopColor="#ff8882" /><stop offset="1" stopColor="#ff8378" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={id + '-shade'}>
        <stop stopColor="#54341c" stopOpacity=".35" /><stop offset="1" stopColor="#714322" stopOpacity="0" />
      </radialGradient>
    </defs>
    <path className="friend-shadow" d="M26 182C26 168 174 168 174 182C174 196 26 196 26 182" fill={'url(#' + id + '-shade)'} />
    <g className="friend-body">{pip ? <Pip id={id} /> : <Clover id={id} />}</g>
  </svg>;
}
