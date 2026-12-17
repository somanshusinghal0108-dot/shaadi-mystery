"use client";

export function Garland({ className = "" }: { className?: string }) {
  const n = 14;
  return (
    <svg viewBox="0 0 400 50" className={className} preserveAspectRatio="none" aria-hidden>
      <path d="M0 6 Q100 48 200 20 T400 6" fill="none" stroke="#7a3b00" strokeWidth="1.2" />
      {Array.from({ length: n }).map((_, i) => {
        const t = i / (n - 1);
        const x = t * 400;
        const y = 6 + Math.sin(t * Math.PI * 2) * 0 + (1 - Math.pow(2 * t - 1, 2)) * 22 - (t > 0.5 ? (t - 0.5) * 12 : 0);
        return (
          <g key={i} className="sway" style={{ animationDelay: `${i * 0.18}s`, transformOrigin: `${x}px ${y}px` }}>
            <circle cx={x} cy={y + 6} r="7.5" fill={i % 2 ? "#ff9f1c" : "#ffb703"} />
            <circle cx={x} cy={y + 6} r="3.5" fill="#ffd166" />
            <circle cx={x} cy={y + 15} r="6" fill={i % 3 === 0 ? "#e8368f" : "#ff9f1c"} opacity="0.9" />
          </g>
        );
      })}
    </svg>
  );
}

export function Lights({ className = "" }: { className?: string }) {
  const n = 16;
  return (
    <svg viewBox="0 0 400 40" className={className} preserveAspectRatio="none" aria-hidden>
      <path d="M0 4 Q100 34 200 10 T400 4" fill="none" stroke="#ffffff33" strokeWidth="1" />
      {Array.from({ length: n }).map((_, i) => {
        const t = i / (n - 1);
        const x = t * 400;
        const y = 4 + (1 - Math.pow(2 * t - 1, 2)) * 17;
        const col = ["#ffd166", "#ff9f1c", "#ff5da2", "#fff1c1"][i % 4];
        return (
          <g key={i}>
            <circle cx={x} cy={y + 6} r="6.5" fill={col} opacity="0.18" className="twinkle" style={{ animationDelay: `${(i % 5) * 0.4}s` }} />
            <circle cx={x} cy={y + 6} r="2.6" fill={col} className="twinkle" style={{ animationDelay: `${(i % 5) * 0.4}s` }} />
          </g>
        );
      })}
    </svg>
  );
}

export function Mandala({ className = "", color = "#f6c453" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      <g fill="none" stroke={color} strokeWidth="1.1" opacity="0.9">
        {Array.from({ length: 16 }).map((_, i) => (
          <g key={i} transform={`rotate(${(360 / 16) * i} 100 100)`}>
            <path d="M100 14 C112 40 112 62 100 84 C88 62 88 40 100 14Z" />
            <circle cx="100" cy="22" r="2.4" fill={color} />
          </g>
        ))}
        <circle cx="100" cy="100" r="92" strokeDasharray="2 6" />
        <circle cx="100" cy="100" r="30" />
        <circle cx="100" cy="100" r="16" fill={color} fillOpacity="0.25" />
      </g>
    </svg>
  );
}

export function Diya({ size = 36 }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden>
      <defs>
        <radialGradient id="glow" cx="0.5" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="1" stopColor="#ff9f1c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="18" r="16" fill="url(#glow)" className="twinkle" />
      <path className="flame" d="M24 6 C29 13 29 19 24 23 C19 19 19 13 24 6Z" fill="#ffb703" />
      <path d="M24 12 C26.5 16 26.5 19 24 21.5 C21.5 19 21.5 16 24 12Z" fill="#fff3b0" />
      <path d="M6 26 C10 40 38 40 42 26 Z" fill="#c1440e" />
      <path d="M6 26 L42 26" stroke="#f6c453" strokeWidth="2" />
    </svg>
  );
}

/* Hero for the welcome screen: mandap, pillars, lights, sparkles */
export function Hero({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 260" className={className} aria-hidden>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a0620" />
          <stop offset="0.55" stopColor="#5b0f3a" />
          <stop offset="1" stopColor="#c2255c" />
        </linearGradient>
        <radialGradient id="moon" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff6d6" />
          <stop offset="1" stopColor="#ffd166" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pillar" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a8741a" />
          <stop offset="0.5" stopColor="#f6c453" />
          <stop offset="1" stopColor="#8a5a10" />
        </linearGradient>
        <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff4d8d" />
          <stop offset="1" stopColor="#b5174f" />
        </linearGradient>
      </defs>
      <rect width="360" height="260" fill="url(#sky)" rx="28" />
      {Array.from({ length: 40 }).map((_, i) => (
        <circle key={i} cx={(i * 97) % 360} cy={(i * 53) % 120} r={i % 7 === 0 ? 1.6 : 0.9} fill="#fff" opacity="0.8" className="twinkle" style={{ animationDelay: `${(i % 9) * 0.3}s` }} />
      ))}
      <circle cx="288" cy="52" r="46" fill="url(#moon)" />
      <circle cx="288" cy="52" r="17" fill="#fff6d6" />
      {/* skyline silhouettes (haveli domes) */}
      <g fill="#2a0a24" opacity="0.85">
        <path d="M0 190 L0 140 Q14 120 28 140 L28 190Z" />
        <path d="M30 190 L30 120 Q48 90 66 120 L66 190Z" />
        <path d="M290 190 L290 126 Q310 94 330 126 L330 190Z" />
        <path d="M332 190 L332 146 Q346 124 360 146 L360 190Z" />
        <rect x="46" y="84" width="2" height="12" />
        <circle cx="47" cy="82" r="3" />
      </g>
      {/* mandap */}
      <g>
        <path d="M70 70 L180 34 L290 70 L276 82 L180 52 L84 82Z" fill="url(#roof)" />
        <path d="M84 82 L276 82 L276 90 L84 90Z" fill="#f6c453" />
        {Array.from({ length: 12 }).map((_, i) => (
          <path key={i} d={`M${90 + i * 15.5} 90 q4 12 8 0`} fill="#ffb703" />
        ))}
        {[92, 140, 220, 268].map((x) => (
          <g key={x}>
            <rect x={x - 5} y="90" width="10" height="100" fill="url(#pillar)" rx="3" />
            <rect x={x - 9} y="86" width="18" height="6" fill="#f6c453" rx="2" />
            <rect x={x - 9} y="188" width="18" height="6" fill="#f6c453" rx="2" />
          </g>
        ))}
        <path d="M96 90 Q116 126 136 90 M224 90 Q244 126 264 90" fill="none" stroke="#ff9f1c" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 7" />
        <rect x="150" y="150" width="60" height="40" fill="#2a0a24" opacity="0.55" rx="6" />
        <circle cx="180" cy="110" r="14" fill="#f6c453" opacity="0.18" />
      </g>
      {/* floor */}
      <path d="M0 192 L360 192 L360 260 L0 260Z" fill="#2a0a24" />
      <path d="M0 200 Q180 188 360 200" stroke="#f6c453" strokeOpacity="0.4" fill="none" />
      {/* silhouette couple + detective with magnifier */}
      <g transform="translate(160 150)">
        <circle cx="12" cy="8" r="7" fill="#12020f" />
        <path d="M2 18 C2 40 8 52 12 52 C16 52 22 40 22 18 Z" fill="#12020f" />
        <circle cx="34" cy="10" r="6" fill="#12020f" />
        <path d="M24 20 C24 40 28 52 34 52 C40 52 44 40 44 20 Z" fill="#12020f" />
      </g>
      <g transform="translate(236 140)" className="sway" style={{ transformOrigin: "20px 20px" }}>
        <circle cx="22" cy="22" r="17" fill="#ffffff22" stroke="#f6c453" strokeWidth="4" />
        <path d="M34 34 L52 54" stroke="#f6c453" strokeWidth="6" strokeLinecap="round" />
        <path d="M12 16 Q18 8 28 11" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.8" />
      </g>
      {/* diyas */}
      <g transform="translate(36 208)"><circle cx="12" cy="6" r="12" fill="#ffb70344" className="twinkle" /><path d="M12 -4 C16 2 16 6 12 9 C8 6 8 2 12 -4Z" fill="#ffb703" className="flame" /><path d="M0 12 C3 24 21 24 24 12Z" fill="#c1440e" /></g>
      <g transform="translate(300 208)"><circle cx="12" cy="6" r="12" fill="#ffb70344" className="twinkle" /><path d="M12 -4 C16 2 16 6 12 9 C8 6 8 2 12 -4Z" fill="#ffb703" className="flame" /><path d="M0 12 C3 24 21 24 24 12Z" fill="#c1440e" /></g>
    </svg>
  );
}

/* Case scene illustrations (banners) */
export function CaseArt({ id, className = "" }: { id: number; className?: string }) {
  return (
    <svg viewBox="0 0 360 180" className={className} aria-hidden>
      <defs>
        <linearGradient id={`cb${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={id === 1 ? "#2f7a3b" : id === 2 ? "#4c1d95" : "#b45309"} />
          <stop offset="1" stopColor={id === 1 ? "#0f3d1f" : id === 2 ? "#1a0b3b" : "#5a2a07"} />
        </linearGradient>
        <radialGradient id={`sp${id}`} cx="0.5" cy="0" r="1">
          <stop offset="0" stopColor="#fff6d6" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff6d6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="360" height="180" rx="22" fill={`url(#cb${id})`} />
      {id === 1 && (
        <g>
          {/* mehendi hand with patterns */}
          <path d="M110 170 C96 130 92 100 100 70 L108 36 C110 28 120 28 121 36 L124 66 L130 22 C132 14 142 14 143 22 L146 64 L154 18 C156 10 166 11 166 19 L166 66 L176 32 C179 25 188 28 187 35 L180 90 C182 118 196 128 200 170Z" fill="#d9a074" />
          <g stroke="#7a2e0a" strokeWidth="2.2" fill="none" strokeLinecap="round">
            <path d="M118 110 q14 -22 28 0 q14 22 28 0" />
            <path d="M120 136 q14 -16 28 0 q14 16 28 0" />
            <circle cx="148" cy="92" r="9" /><circle cx="148" cy="92" r="4" />
            {[34, 36, 28, 40].map((y, i) => <path key={i} d={`M${112 + i * 21} ${y + 22} q3 -18 0 -22`} />)}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <circle key={i} cx={118 + i * 8.5} cy="152" r="1.6" fill="#7a2e0a" />)}
          </g>
          {/* necklace */}
          <g transform="translate(236 70)">
            <path d="M0 0 C10 70 100 70 110 0" fill="none" stroke="#f6c453" strokeWidth="4" />
            {Array.from({ length: 11 }).map((_, i) => {
              const t = i / 10; const x = t * 110; const y = 62 * Math.sin(t * Math.PI) * 1.05 + 2;
              return <g key={i}><circle cx={x} cy={y + 6} r={i === 5 ? 8 : 5} fill={i % 2 ? "#e8368f" : "#2dd4bf"} stroke="#f6c453" strokeWidth="2" /><circle cx={x - 1.5} cy={y + 4} r="1.4" fill="#fff" opacity="0.8" /></g>;
            })}
            <path d="M50 66 q5 12 10 0" fill="none" stroke="#f6c453" strokeWidth="2" />
          </g>
          <text x="262" y="168" fill="#fff" opacity="0.5" fontSize="11" fontFamily="serif">? ? ?</text>
        </g>
      )}
      {id === 2 && (
        <g>
          <path d="M60 0 L20 180 L110 180Z" fill={`url(#sp${id})`} opacity="0.35" className="twinkle" />
          <path d="M300 0 L250 180 L340 180Z" fill={`url(#sp${id})`} opacity="0.35" className="twinkle" style={{ animationDelay: ".8s" }} />
          <rect x="80" y="130" width="200" height="16" rx="4" fill="#f6c453" />
          <rect x="100" y="146" width="160" height="34" fill="#1a0b3b" />
          {Array.from({ length: 11 }).map((_, i) => <circle key={i} cx={96 + i * 17} cy="122" r="3.4" fill={["#ff5da2", "#ffd166", "#22d3ee"][i % 3]} className="twinkle" style={{ animationDelay: `${i * 0.2}s` }} />)}
          {/* gift box + envelope */}
          <g transform="translate(138 60)">
            <rect x="0" y="22" width="84" height="48" rx="6" fill="#7c2d12" stroke="#f6c453" strokeWidth="2" />
            <path d="M0 22 L84 22 L84 30 L0 30Z" fill="#f6c453" />
            <rect x="34" y="34" width="16" height="12" rx="2" fill="#f6c453" />
            <g className="float"><rect x="18" y="-8" width="48" height="30" rx="3" fill="#dc2626" transform="rotate(-6 42 7)" /><path d="M18 -8 L42 10 L66 -8" fill="none" stroke="#fecaca" strokeWidth="2" transform="rotate(-6 42 7)" /><text x="42" y="14" textAnchor="middle" fontSize="11" fill="#fde68a" fontWeight="700" transform="rotate(-6 42 7)">₹ 5L</text></g>
          </g>
          <g transform="translate(300 100)" opacity="0.9"><circle cx="0" cy="0" r="14" fill="#111827" /><circle cx="0" cy="0" r="5" fill="#f6c453" /><path d="M-18 -16 q18 -14 36 0" stroke="#22d3ee" strokeWidth="3" fill="none" /></g>
        </g>
      )}
      {id === 3 && (
        <g>
          {/* horse silhouette */}
          <g transform="translate(40 40)" fill="#1c0a02">
            <path d="M10 100 C10 70 28 56 56 56 L98 56 C110 40 118 30 128 22 L140 18 L142 30 C150 34 152 44 146 52 C140 62 130 66 124 70 L124 104 L114 104 L112 82 L84 84 L80 104 L70 104 L68 84 L40 84 L38 104 L28 104 L30 84 C20 90 14 96 10 100Z" />
            <path d="M118 20 C110 14 104 22 100 36" stroke="#ff9f1c" strokeWidth="3" fill="none" />
            <rect x="52" y="44" width="40" height="14" rx="5" fill="#e8368f" />
            <rect x="60" y="38" width="22" height="10" rx="3" fill="#f6c453" />
          </g>
          {/* ring */}
          <g transform="translate(250 56)" className="float">
            <circle cx="40" cy="48" r="28" fill="none" stroke="#f6c453" strokeWidth="9" />
            <path d="M28 14 L40 0 L52 14 L40 28Z" fill="#a5f3fc" stroke="#fff" strokeWidth="1.5" />
            <path d="M40 0 L40 28 M28 14 L52 14" stroke="#fff" strokeOpacity="0.8" strokeWidth="1" />
          </g>
          {/* dhol */}
          <g transform="translate(176 110)"><ellipse cx="26" cy="12" rx="26" ry="9" fill="#92400e" /><path d="M0 12 L8 52 L44 52 L52 12Z" fill="#b45309" /><ellipse cx="26" cy="52" rx="18" ry="5" fill="#78350f" /><path d="M6 20 L14 50 M20 22 L22 50 M34 22 L32 50 M46 20 L38 50" stroke="#f6c453" strokeWidth="1.5" /></g>
          {Array.from({ length: 14 }).map((_, i) => <circle key={i} cx={(i * 61) % 340 + 10} cy={(i * 37) % 60 + 8} r="1.5" fill="#fff6d6" className="twinkle" style={{ animationDelay: `${i * 0.25}s` }} />)}
        </g>
      )}
    </svg>
  );
}

export function Heart({ filled, className = "" }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} width="22" height="22" aria-hidden>
      <path d="M12 21 C-2 10 4 1 12 7 C20 1 26 10 12 21Z" fill={filled ? "#ff3b6b" : "none"} stroke={filled ? "#ffb3c6" : "#ffffff55"} strokeWidth="1.6" />
    </svg>
  );
}
