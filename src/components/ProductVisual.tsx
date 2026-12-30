import { useState } from 'react';

interface ProductVisualProps {
  src?: string;
  alt: string;
  visualKey?: string;
  className?: string;
}

function RiceBranBottleSvg({ label }: { label: string }) {
  return (
    <div
      className="w-full h-full flex items-center justify-center relative overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #ECEAE3 0%, #DFDBD0 62%, #D5CEBE 62%, #CBC2B0 100%)',
      }}
      role="img"
      aria-label={label}
    >
      <svg viewBox="0 0 360 270" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="rbOil" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9E741E" />
            <stop offset="30%" stopColor="#D7A940" />
            <stop offset="55%" stopColor="#EBC667" />
            <stop offset="82%" stopColor="#C19129" />
            <stop offset="100%" stopColor="#8A6114" />
          </linearGradient>
          <linearGradient id="rbGlass" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.5" />
            <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.15" />
            <stop offset="82%" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="rbCap" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C5E3C" />
            <stop offset="45%" stopColor="#A98458" />
            <stop offset="100%" stopColor="#6B4F30" />
          </linearGradient>
          <radialGradient id="rbShadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2A2419" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#2A2419" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="188" cy="222" rx="68" ry="9" fill="url(#rbShadow)" />
        {/* Small grain bowl shadow */}
        <ellipse cx="116" cy="220" rx="28" ry="5" fill="url(#rbShadow)" />

        {/* Ceramic grain dish with rice bran grains */}
        <path d="M90 212 C90 223, 142 223, 142 212 L138 205 L94 205 Z" fill="#E6E1D6" stroke="#C7C0B1" strokeWidth="1" />
        <ellipse cx="116" cy="205" rx="22" ry="4.5" fill="#C4AD82" />
        <g fill="#E9D6A9">
          <ellipse cx="107" cy="204" rx="2.8" ry="1.2" transform="rotate(-14 107 204)" />
          <ellipse cx="115" cy="203" rx="3" ry="1.2" transform="rotate(9 115 203)" />
          <ellipse cx="123" cy="204" rx="2.7" ry="1.1" transform="rotate(-8 123 204)" />
          <ellipse cx="112" cy="206" rx="2.6" ry="1.1" transform="rotate(18 112 206)" />
          <ellipse cx="120" cy="206" rx="2.8" ry="1.1" transform="rotate(-20 120 206)" />
        </g>

        {/* Glass bottle neck and shoulder */}
        <path
          d="M170 68 L206 68 L206 94 C206 106, 224 114, 224 128 L224 214 C224 220, 218 224, 208 224 L168 224 C158 224, 152 220, 152 214 L152 128 C152 114, 170 106, 170 94 Z"
          fill="#F5F3EE"
          fillOpacity="0.65"
          stroke="#B8B1A2"
          strokeWidth="1.2"
        />

        {/* Oil fill */}
        <path
          d="M156 128 C156 122, 165 117, 188 117 C211 117, 220 122, 220 128 L220 212 C220 217, 215 220, 206 220 L170 220 C161 220, 156 217, 156 212 Z"
          fill="url(#rbOil)"
        />
        <ellipse cx="188" cy="123" rx="30" ry="3.5" fill="#F2D785" fillOpacity="0.7" />

        {/* Glass specular highlight */}
        <path
          d="M170 68 L206 68 L206 94 C206 106, 224 114, 224 128 L224 214 C224 220, 218 224, 208 224 L168 224 C158 224, 152 220, 152 214 L152 128 C152 114, 170 106, 170 94 Z"
          fill="url(#rbGlass)"
        />
        <rect x="163" y="132" width="6" height="78" rx="3" fill="#FFFFFF" fillOpacity="0.45" />

        {/* Wood cork cap */}
        <rect x="167" y="45" width="42" height="22" rx="3" fill="url(#rbCap)" />
        <rect x="171" y="67" width="34" height="6" fill="#C29E72" />
      </svg>
    </div>
  );
}

export function ProductVisual({ src, alt, visualKey, className = '' }: ProductVisualProps) {
  const [failed, setFailed] = useState(false);

  if (!src && visualKey === 'rice-bran') {
    return (
      <div className={className}>
        <RiceBranBottleSvg label={alt} />
      </div>
    );
  }

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F3F0E7] to-[#E3DFD3] ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-10 h-14 border border-[#9A7221]/50 bg-[#FBF4E4] mb-3 rounded-t-md" />
        <span className="font-display text-lg text-[#1A3C2A]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
