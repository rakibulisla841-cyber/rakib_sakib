import React from 'react';

interface OrgEmblemProps {
  size?: number;
  className?: string;
}

/**
 * Official circular emblem for পুরাইকাটি–গোপালপুর আল-ইত্তিহাদ যুব সংঘ
 * Faithfully vector-crafted after the user's supplied logo:
 * golden & white rings, deep forest green band, curved top title,
 * golden stars & wheat laurels, crescent & star over a green mosque,
 * open Quran on golden rehal, curved bottom banner ribbon, and Rub el Hizb star.
 */
export const OrgEmblem: React.FC<OrgEmblemProps> = ({ size = 120, className = '' }) => {
  const uid = React.useId().replace(/:/g, '');
  const topArcId = `emblem-top-arc-${uid}`;
  const goldGradId = `emblem-gold-${uid}`;
  const greenGradId = `emblem-green-${uid}`;
  const moonGradId = `emblem-moon-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 360 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="পুরাইকাটি–গোপালপুর আল-ইত্তিহাদ যুব সংঘ লোগো"
      className={className}
    >
      <defs>
        <linearGradient id={goldGradId} x1="0" y1="0" x2="360" y2="360" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9c6c00" />
          <stop offset="28%" stopColor="#e8ba3c" />
          <stop offset="55%" stopColor="#ffd96a" />
          <stop offset="82%" stopColor="#c9910e" />
          <stop offset="100%" stopColor="#8b5e00" />
        </linearGradient>

        <radialGradient id={greenGradId} cx="50%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#0a6616" />
          <stop offset="70%" stopColor="#054a0e" />
          <stop offset="100%" stopColor="#03360a" />
        </radialGradient>

        <linearGradient id={moonGradId} x1="150" y1="78" x2="215" y2="145" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffe17d" />
          <stop offset="60%" stopColor="#e2aa20" />
          <stop offset="100%" stopColor="#b07800" />
        </linearGradient>

        {/* Smooth upper arc for পুরাইকাটি – গোপালপুর */}
        <path id={topArcId} d="M 52,190 A 128,128 0 0,1 308,190" />
      </defs>

      {/* Outer gold border ring */}
      <circle cx="180" cy="180" r="172" fill={`url(#${goldGradId})`} />
      {/* Thin white inner accent ring */}
      <circle cx="180" cy="180" r="165" fill="#ffffff" />
      {/* Deep forest green main ring */}
      <circle cx="180" cy="180" r="159" fill={`url(#${greenGradId})`} />
      {/* Inner gold separator ring */}
      <circle cx="180" cy="180" r="113" fill={`url(#${goldGradId})`} />
      {/* Inner thin white ring */}
      <circle cx="180" cy="180" r="108" fill="#ffffff" />
      {/* Thin dark green inner edge */}
      <circle cx="180" cy="180" r="104" fill="#064d10" />
      {/* Clean central cream-white canvas */}
      <circle cx="180" cy="180" r="100" fill="#fbfdf8" />

      {/* Top curved Bengali title */}
      <text
        fill="#ffffff"
        fontSize="26"
        fontWeight="700"
        fontFamily="'Hind Siliguri', 'Noto Serif Bengali', sans-serif"
        letterSpacing="0.5"
      >
        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
          পুরাইকাটি – গোপালপুর
        </textPath>
      </text>

      {/* Left & Right Golden 5-Point Stars */}
      <g fill={`url(#${goldGradId})`}>
        <polygon points="44,146 47.4,155.2 57.2,155.6 49.4,161.6 52.1,171 44,165.4 35.9,171 38.6,161.6 30.8,155.6 40.6,155.2" />
        <polygon points="316,146 319.4,155.2 329.2,155.6 321.4,161.6 324.1,171 316,165.4 307.9,171 310.6,161.6 302.8,155.6 312.6,155.2" />
      </g>

      {/* Left Golden Laurel / Wheat Branch */}
      <g fill={`url(#${goldGradId})`} stroke="#7a5100" strokeWidth="0.6">
        <path d="M 70,236 Q 48,214 43,178" fill="none" stroke={`url(#${goldGradId})`} strokeWidth="2.8" strokeLinecap="round" />
        <ellipse cx="41" cy="182" rx="4" ry="8" transform="rotate(-12 41 182)" />
        <ellipse cx="49" cy="186" rx="3.8" ry="7.5" transform="rotate(24 49 186)" />
        <ellipse cx="44" cy="197" rx="4" ry="8.5" transform="rotate(-24 44 197)" />
        <ellipse cx="53" cy="199" rx="3.8" ry="8" transform="rotate(18 53 199)" />
        <ellipse cx="49" cy="212" rx="4" ry="8.5" transform="rotate(-32 49 212)" />
        <ellipse cx="59" cy="211" rx="3.8" ry="8" transform="rotate(12 59 211)" />
        <ellipse cx="57" cy="224" rx="4" ry="8.5" transform="rotate(-44 57 224)" />
        <ellipse cx="66" cy="221" rx="3.8" ry="7.5" transform="rotate(4 66 221)" />
      </g>

      {/* Right Golden Laurel / Wheat Branch (mirrored) */}
      <g fill={`url(#${goldGradId})`} stroke="#7a5100" strokeWidth="0.6" transform="translate(360,0) scale(-1,1)">
        <path d="M 70,236 Q 48,214 43,178" fill="none" stroke={`url(#${goldGradId})`} strokeWidth="2.8" strokeLinecap="round" />
        <ellipse cx="41" cy="182" rx="4" ry="8" transform="rotate(-12 41 182)" />
        <ellipse cx="49" cy="186" rx="3.8" ry="7.5" transform="rotate(24 49 186)" />
        <ellipse cx="44" cy="197" rx="4" ry="8.5" transform="rotate(-24 44 197)" />
        <ellipse cx="53" cy="199" rx="3.8" ry="8" transform="rotate(18 53 199)" />
        <ellipse cx="49" cy="212" rx="4" ry="8.5" transform="rotate(-32 49 212)" />
        <ellipse cx="59" cy="211" rx="3.8" ry="8" transform="rotate(12 59 211)" />
        <ellipse cx="57" cy="224" rx="4" ry="8.5" transform="rotate(-44 57 224)" />
        <ellipse cx="66" cy="221" rx="3.8" ry="7.5" transform="rotate(4 66 221)" />
      </g>

      {/* Clipped inner circle illustration: Crescent, Mosque, Hills, Open Book */}
      <g>
        <clipPath id={`inner-clip-${uid}`}>
          <circle cx="180" cy="180" r="99" />
        </clipPath>
        <g clipPath={`url(#inner-clip-${uid})`}>
          {/* Golden Crescent Moon & Star */}
          <path
            d="M 183,84 A 24,24 0 1,0 205,116 A 18.5,18.5 0 1,1 183,84 Z"
            fill={`url(#${moonGradId})`}
          />
          <polygon
            points="197,94 199.3,100.3 206,100.6 200.8,104.7 202.5,111.1 197,107.4 191.5,111.1 193.2,104.7 188,100.6 194.7,100.3"
            fill={`url(#${moonGradId})`}
          />

          {/* Side Green Hills */}
          <ellipse cx="105" cy="238" rx="70" ry="38" fill="#064d10" />
          <ellipse cx="255" cy="238" rx="70" ry="38" fill="#064d10" />

          {/* Mosque Silhouette */}
          <g fill="#054e10">
            {/* Left Minaret */}
            <rect x="120" y="138" width="12" height="62" />
            <rect x="117" y="138" width="18" height="4" rx="1" />
            <rect x="117" y="158" width="18" height="3.5" rx="1" />
            <rect x="117" y="176" width="18" height="3.5" rx="1" />
            <path d="M 119,138 Q 126,120 133,138 Z" />
            <rect x="125" y="114" width="2" height="9" />
            <circle cx="126" cy="113" r="2.2" />

            {/* Right Minaret */}
            <rect x="228" y="138" width="12" height="62" />
            <rect x="225" y="138" width="18" height="4" rx="1" />
            <rect x="225" y="158" width="18" height="3.5" rx="1" />
            <rect x="225" y="176" width="18" height="3.5" rx="1" />
            <path d="M 227,138 Q 234,120 241,138 Z" />
            <rect x="233" y="114" width="2" height="9" />
            <circle cx="234" cy="113" r="2.2" />

            {/* Left & Right Side Domes */}
            <path d="M 134,181 Q 145,158 156,181 Z" />
            <rect x="144" y="158" width="2" height="6" />
            <path d="M 204,181 Q 215,158 226,181 Z" />
            <rect x="214" y="158" width="2" height="6" />

            {/* Main Central Dome */}
            <path d="M 152,180 C 150,152 170,141 180,136 C 190,141 210,152 208,180 Z" />
            <rect x="179" y="128" width="2" height="9" />
            <path d="M 180,124 A 3.6,3.6 0 1,0 183,128 A 2.6,2.6 0 1,1 180,124 Z" fill="#054e10" />

            {/* Mosque Main Body */}
            <rect x="131" y="179" width="98" height="38" />
            <rect x="112" y="196" width="136" height="30" />
          </g>

          {/* White Arched Mosque Windows */}
          <g fill="#fbfdf8">
            <path d="M 140,187 A 2.6,2.6 0 0,1 145.2,187 L 145.2,192 L 140,192 Z" />
            <path d="M 149,187 A 2.6,2.6 0 0,1 154.2,187 L 154.2,192 L 149,192 Z" />
            <path d="M 158,187 A 2.6,2.6 0 0,1 163.2,187 L 163.2,192 L 158,192 Z" />
            <path d="M 167,187 A 2.6,2.6 0 0,1 172.2,187 L 172.2,192 L 167,192 Z" />
            <path d="M 177.4,187 A 2.6,2.6 0 0,1 182.6,187 L 182.6,192 L 177.4,192 Z" />
            <path d="M 187.8,187 A 2.6,2.6 0 0,1 193,187 L 193,192 L 187.8,192 Z" />
            <path d="M 196.8,187 A 2.6,2.6 0 0,1 202,187 L 202,192 L 196.8,192 Z" />
            <path d="M 205.8,187 A 2.6,2.6 0 0,1 211,187 L 211,192 L 205.8,192 Z" />
            <path d="M 214.8,187 A 2.6,2.6 0 0,1 220,187 L 220,192 L 214.8,192 Z" />
            {/* Side tall arches */}
            <path d="M 136,204 A 3.2,3.2 0 0,1 142.4,204 L 142.4,213 L 136,213 Z" />
            <path d="M 146,204 A 3.2,3.2 0 0,1 152.4,204 L 152.4,213 L 146,213 Z" />
            <path d="M 207.6,204 A 3.2,3.2 0 0,1 214,204 L 214,213 L 207.6,213 Z" />
            <path d="M 217.6,204 A 3.2,3.2 0 0,1 224,204 L 224,213 L 217.6,213 Z" />
            {/* Minaret top window slits */}
            <rect x="124.2" y="145" width="3.6" height="8" rx="1.8" />
            <rect x="124.2" y="164" width="3.6" height="8" rx="1.8" />
            <rect x="232.2" y="145" width="3.6" height="8" rx="1.8" />
            <rect x="232.2" y="164" width="3.6" height="8" rx="1.8" />
          </g>

          {/* Gold-trimmed Central Mosque Arch Doorway */}
          <path
            d="M 164,225 L 164,205 Q 180,192 196,205 L 196,225 Z"
            fill="#054e10"
            stroke={`url(#${goldGradId})`}
            strokeWidth="3"
          />

          {/* Green Base Beneath Open Book */}
          <path d="M 75,244 Q 180,210 285,244 L 285,290 L 75,290 Z" fill="#054e10" />

          {/* Crossed Golden Wooden Rehal (Book Stand) */}
          <path
            d="M 118,266 L 180,238 L 242,266 L 236,272 L 180,247 L 124,272 Z"
            fill={`url(#${goldGradId})`}
          />

          {/* Open Holy Book / Quran */}
          <g>
            {/* Outer Gold Book Cover */}
            <path
              d="M 96,246 Q 134,212 180,232 Q 226,212 264,246 L 250,256 Q 218,236 180,252 Q 142,236 110,256 Z"
              fill="#064d10"
              stroke={`url(#${goldGradId})`}
              strokeWidth="3"
            />
            {/* Left White Page */}
            <path
              d="M 103,242 Q 136,210 179,229 L 179,246 Q 141,229 112,249 Z"
              fill="#fdfef9"
              stroke="#c79518"
              strokeWidth="1.2"
            />
            {/* Right White Page */}
            <path
              d="M 257,242 Q 224,210 181,229 L 181,246 Q 219,229 248,249 Z"
              fill="#fdfef9"
              stroke="#c79518"
              strokeWidth="1.2"
            />
            {/* Subtle Page Text Lines */}
            <g stroke="#7a987b" strokeWidth="1.2" strokeLinecap="round" opacity="0.7">
              <path d="M 122,233 Q 146,220 171,231" />
              <path d="M 119,238 Q 145,225 171,236" />
              <path d="M 116,243 Q 144,231 171,241" />
              <path d="M 238,233 Q 214,220 189,231" />
              <path d="M 241,238 Q 215,225 189,236" />
              <path d="M 244,243 Q 216,231 189,241" />
            </g>
          </g>
        </g>
      </g>

      {/* Bottom Curved Ribbon Banner: আল-ইত্তিহাদ যুব সংঘ */}
      <g>
        {/* Left & Right Swallowtail Ribbon Ends */}
        <path
          d="M 18,266 Q 38,261 52,258 L 62,300 Q 44,306 20,312 L 34,289 Z"
          fill="#033e0b"
          stroke={`url(#${goldGradId})`}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M 342,266 Q 322,261 308,258 L 298,300 Q 316,306 340,312 L 326,289 Z"
          fill="#033e0b"
          stroke={`url(#${goldGradId})`}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />

        {/* Main Ribbon Outer Gold Border */}
        <path
          d="M 46,256 Q 180,236 314,256 L 306,300 Q 180,280 54,300 Z"
          fill={`url(#${goldGradId})`}
        />
        {/* Main Ribbon White Inner Rim */}
        <path
          d="M 50,259 Q 180,240 310,259 L 303,296 Q 180,277 57,296 Z"
          fill="#ffffff"
        />
        {/* Main Ribbon Deep Islamic Green Body */}
        <path
          d="M 53,262 Q 180,244 307,262 L 300,293 Q 180,275 60,293 Z"
          fill={`url(#${greenGradId})`}
        />

        {/* Banner Text */}
        <text
          x="180"
          y="282"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="27"
          fontWeight="700"
          fontFamily="'Hind Siliguri', 'Noto Serif Bengali', sans-serif"
          letterSpacing="0.4"
        >
          আল-ইত্তিহাদ যুব সংঘ
        </text>
      </g>

      {/* Bottom White Gap + 8-Point Islamic Star (Rub el Hizb) */}
      <g transform="translate(180, 316)">
        <line x1="-54" y1="0" x2="-18" y2="0" stroke={`url(#${goldGradId})`} strokeWidth="2.4" strokeLinecap="round" />
        <line x1="18" y1="0" x2="54" y2="0" stroke={`url(#${goldGradId})`} strokeWidth="2.4" strokeLinecap="round" />
        <rect x="-8" y="-8" width="16" height="16" fill="#054e10" stroke={`url(#${goldGradId})`} strokeWidth="2" />
        <rect x="-8" y="-8" width="16" height="16" transform="rotate(45)" fill="#054e10" stroke={`url(#${goldGradId})`} strokeWidth="2" />
        <circle cx="0" cy="0" r="3" fill={`url(#${goldGradId})`} />
      </g>
    </svg>
  );
};
