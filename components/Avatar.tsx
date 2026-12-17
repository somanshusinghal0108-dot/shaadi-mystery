"use client";
import type { Look } from "@/lib/cases";

function shade(hex: string, amt: number) {
  const n = hex.replace("#", "");
  const v = parseInt(n.length === 3 ? n.split("").map((c) => c + c).join("") : n, 16);
  const cl = (x: number) => Math.max(0, Math.min(255, x));
  const r = cl((v >> 16) + amt), g = cl(((v >> 8) & 255) + amt), b = cl((v & 255) + amt);
  return `rgb(${r},${g},${b})`;
}

export default function Avatar({ look, talking = false, size = 96, uid = "a" }: { look: Look; talking?: boolean; size?: number; uid?: string }) {
  const { skin, hair, style, beard, glasses, outfit, outfit2, bindi, jewelry, dupatta, turban, g } = look;
  const sk2 = shade(skin, -26);
  const sk3 = shade(skin, 18);
  const hair2 = shade(hair, 38);
  const id = `${uid}-${Math.abs(outfit.charCodeAt(1) * 31 + skin.charCodeAt(2))}`;
  return (
    <svg viewBox="0 0 120 132" width={size} height={size * 1.1} role="img" aria-hidden className="overflow-visible">
      <defs>
        <linearGradient id={`o-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(outfit, 22)} />
          <stop offset="1" stopColor={shade(outfit, -28)} />
        </linearGradient>
        <radialGradient id={`f-${id}`} cx="0.4" cy="0.3" r="0.8">
          <stop offset="0" stopColor={sk3} />
          <stop offset="1" stopColor={skin} />
        </radialGradient>
        <linearGradient id={`h-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={hair2} />
          <stop offset="0.5" stopColor={hair} />
          <stop offset="1" stopColor={shade(hair, -14)} />
        </linearGradient>
        <linearGradient id={`t-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={shade(turban || outfit2, 30)} />
          <stop offset="1" stopColor={shade(turban || outfit2, -30)} />
        </linearGradient>
      </defs>

      {/* long hair back */}
      {style === "long" && <path d="M28 58 C20 100 30 116 42 124 L78 124 C90 116 100 100 92 58 Z" fill={`url(#h-${id})`} />}

      {/* body */}
      <path d="M8 132 C8 102 28 92 60 92 C92 92 112 102 112 132 Z" fill={`url(#o-${id})`} />
      {g === "f" && dupatta && (
        <>
          <path d="M14 112 C34 96 66 124 108 100 L114 132 L40 132 Z" fill={dupatta} opacity="0.92" />
          <path d="M14 112 C34 96 66 124 108 100" fill="none" stroke={outfit2} strokeWidth="2.4" strokeDasharray="1 4" strokeLinecap="round" />
        </>
      )}
      {g === "m" && <path d="M46 94 L60 120 L74 94" fill="none" stroke={outfit2} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />}
      {g === "m" && [104, 114, 124].map((y) => <circle key={y} cx="60" cy={y} r="1.8" fill={outfit2} />)}
      {/* neck */}
      <path d="M51 76 L51 96 Q60 104 69 96 L69 76 Z" fill={sk2} />
      {jewelry && (
        <g>
          <path d="M42 98 Q60 116 78 98" fill="none" stroke="#f6c453" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="60" cy="110" r="3.2" fill="#e8368f" stroke="#f6c453" strokeWidth="1.2" />
        </g>
      )}

      {/* ears */}
      <circle cx="36.5" cy="60" r="5.2" fill={sk2} />
      <circle cx="83.5" cy="60" r="5.2" fill={sk2} />
      {jewelry && <><circle cx="36" cy="68" r="2.6" fill="#f6c453" /><circle cx="84" cy="68" r="2.6" fill="#f6c453" /></>}

      {/* head */}
      <ellipse cx="60" cy="58" rx="24" ry="28" fill={`url(#f-${id})`} />
      <ellipse cx="46" cy="68" rx="5" ry="3" fill="#ff6b81" opacity="0.18" />
      <ellipse cx="74" cy="68" rx="5" ry="3" fill="#ff6b81" opacity="0.18" />

      {/* hair front */}
      {style === "short" && <path d="M35 54 C32 30 50 24 60 24 C72 24 88 30 85 54 C82 42 72 36 60 36 C48 36 38 42 35 54Z" fill={`url(#h-${id})`} />}
      {style === "slick" && (
        <>
          <path d="M34 56 C30 28 60 20 80 30 C90 36 88 48 86 56 C82 40 66 34 52 37 C44 39 37 46 34 56Z" fill={`url(#h-${id})`} />
          <path d="M44 31 C54 26 68 26 76 31" stroke="#fff" strokeOpacity="0.28" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      )}
      {style === "bun" && (
        <>
          <circle cx="60" cy="20" r="9" fill={`url(#h-${id})`} />
          <path d="M35 56 C32 30 50 25 60 25 C72 25 88 30 85 56 C82 42 72 35 60 35 C48 35 38 42 35 56Z" fill={`url(#h-${id})`} />
        </>
      )}
      {style === "long" && <path d="M33 62 C26 30 48 22 60 22 C74 22 94 30 87 62 C84 44 74 34 60 34 C46 34 36 44 33 62Z" fill={`url(#h-${id})`} />}
      {style === "bald" && (
        <>
          <path d="M36 58 C34 50 35 44 38 41 L39 58Z" fill={hair} opacity="0.8" />
          <path d="M84 58 C86 50 85 44 82 41 L81 58Z" fill={hair} opacity="0.8" />
          <ellipse cx="52" cy="36" rx="9" ry="3.5" fill="#fff" opacity="0.18" />
        </>
      )}
      {style === "turban" && (
        <g>
          <path d="M30 50 C28 20 92 20 90 50 C86 38 74 30 60 30 C46 30 34 38 30 50Z" fill={`url(#t-${id})`} />
          <ellipse cx="60" cy="32" rx="31" ry="14" fill={`url(#t-${id})`} />
          <path d="M32 34 C48 24 72 24 88 34" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.5" fill="none" />
          <path d="M30 40 C50 30 74 30 92 42" stroke="#000" strokeOpacity="0.2" strokeWidth="1.5" fill="none" />
          <path d="M88 36 C102 38 104 52 98 64 C96 52 92 46 88 44Z" fill={`url(#t-${id})`} />
          <circle cx="60" cy="38" r="3.4" fill="#f6c453" stroke="#fff" strokeOpacity="0.6" />
        </g>
      )}
      {style === "cap" && (
        <g>
          <path d="M34 46 C34 22 86 22 86 46 L86 50 C70 44 50 44 34 50Z" fill={turban || outfit2} />
          <path d="M34 46 L86 46" stroke="#000" strokeOpacity="0.2" strokeWidth="2" />
          <path d="M40 34 C52 28 68 28 80 34" stroke="#fff" strokeOpacity="0.3" strokeWidth="1.6" fill="none" />
        </g>
      )}

      {/* brows + eyes */}
      <path d="M43 50.5 Q50 47 56 50.5" stroke={style === "bald" ? sk2 : hair} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M64 50.5 Q70 47 77 50.5" stroke={style === "bald" ? sk2 : hair} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <g className="eyes">
        {[50, 70].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="58" rx="4.6" ry="3.5" fill="#fff" />
            <circle cx={x + 0.4} cy="58.2" r="2.3" fill="#2b1a12" />
            <circle cx={x + 1.2} cy="57.3" r="0.8" fill="#fff" />
          </g>
        ))}
      </g>
      {glasses && (
        <g fill="#fff" fillOpacity="0.12" stroke="#2b2b2b" strokeWidth="1.7">
          <circle cx="50" cy="58" r="8" />
          <circle cx="70" cy="58" r="8" />
          <path d="M58 57 Q60 55 62 57" fill="none" />
        </g>
      )}
      {/* nose */}
      <path d="M60 60 Q56.5 68 61 69" fill="none" stroke={sk2} strokeWidth="1.8" strokeLinecap="round" />
      {bindi && <circle cx="60" cy="46" r="2.2" fill="#d90429" />}

      {/* beard / mustache */}
      {beard === "full" && <path d="M36 62 C36 94 84 94 84 62 C81 78 71 84 60 84 C49 84 39 78 36 62Z" fill={`url(#h-${id})`} />}
      {(beard === "mustache" || beard === "full") && <path d="M47 71 Q54 65 60 69 Q66 65 73 71 Q66 75 60 72.5 Q54 75 47 71Z" fill={hair} />}
      {/* mouth */}
      <g className={talking ? "mouth-talk" : ""} style={{ transformOrigin: "60px 77px" }}>
        {talking ? (
          <ellipse cx="60" cy="77" rx="5" ry="3.4" fill="#5b1a1a" />
        ) : (
          <path d="M53 76 Q60 82 67 76" fill="none" stroke={beard === "full" ? "#f1c9c0" : "#8a2f2f"} strokeWidth="2" strokeLinecap="round" />
        )}
      </g>
    </svg>
  );
}
