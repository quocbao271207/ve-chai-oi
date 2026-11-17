import { motion } from "motion/react";

/** Cây xanh lớn dần theo cấp độ (1..7) — biểu tượng tiến trình của người dùng. */
export function Plant({ level, size = 120 }: { level: number; size?: number }) {
  const L = Math.max(1, Math.min(7, level));
  const stemH = [0, 10, 22, 34, 44, 34, 40, 44][L];
  const baseY = 86;
  const topY = baseY - stemH;
  const leaves: { y: number; side: 1 | -1; s: number }[] = [];
  const nLeaves = [0, 2, 2, 4, 6, 6, 0, 0][L];
  for (let i = 0; i < nLeaves; i++) {
    const t = (i + 1) / (nLeaves + 1);
    leaves.push({ y: baseY - stemH * (0.25 + t * 0.7), side: i % 2 ? 1 : -1, s: 0.75 + t * 0.5 });
  }
  const tree = L >= 6;
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden>
      <ellipse cx="60" cy="108" rx="30" ry="5" fill="#000" opacity=".08" />
      <motion.g
        style={{ originX: "60px", originY: `${baseY}px` }}
        animate={{ rotate: [-2, 2, -2] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        {tree ? (
          <>
            <path d={`M57 ${baseY} C57 ${baseY - 14} 56 ${topY + 10} 58 ${topY}`} stroke="#8A5A2B" strokeWidth="7" strokeLinecap="round" fill="none" />
            <path d={`M58 ${topY + 18} l-12 -8`} stroke="#8A5A2B" strokeWidth="4" strokeLinecap="round" />
            <circle cx="60" cy={topY - 6} r={L === 7 ? 30 : 24} fill="#1FA06D" />
            <circle cx={L === 7 ? 38 : 44} cy={topY + 2} r={L === 7 ? 18 : 14} fill="#13855A" />
            <circle cx={L === 7 ? 82 : 76} cy={topY} r={L === 7 ? 19 : 15} fill="#13855A" />
            <circle cx="64" cy={topY - 18} r={L === 7 ? 16 : 12} fill="#3DBB85" />
            {L === 7 &&
              [
                [48, topY - 8],
                [72, topY - 14],
                [80, topY + 6],
                [56, topY + 8],
              ].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.6" fill="#F5B82E" />)}
          </>
        ) : (
          <>
            {L === 1 ? (
              <>
                <ellipse cx="60" cy={baseY - 1} rx="7" ry="4" fill="#C98B4A" />
                <path d="M60 84 C58 78 54 76 50 77 C52 81 56 83 60 84Z" fill="#3DBB85" />
                <path d="M60 84 C62 78 66 75 71 76 C68 81 64 83 60 84Z" fill="#1FA06D" />
              </>
            ) : (
              <path d={`M60 ${baseY} C60 ${baseY - stemH / 2} 61 ${topY + 8} 60 ${topY}`} stroke="#13855A" strokeWidth="3.2" strokeLinecap="round" fill="none" />
            )}
            {leaves.map((lf, i) => (
              <path
                key={i}
                transform={`translate(60 ${lf.y}) scale(${lf.side * lf.s} ${lf.s})`}
                d="M0 0 C6 -10 16 -12 24 -9 C19 -1 10 3 0 0Z"
                fill={i % 2 ? "#1FA06D" : "#3DBB85"}
              />
            ))}
            {L >= 2 && (
              <path transform={`translate(60 ${topY})`} d="M0 2 C-4 -6 -2 -12 0 -14 C2 -12 4 -6 0 2Z" fill="#3DBB85" />
            )}
            {L === 5 && (
              <g transform={`translate(60 ${topY - 14})`}>
                {[0, 72, 144, 216, 288].map((a) => (
                  <ellipse key={a} cx="0" cy="-6" rx="4" ry="6.5" fill="#F5B82E" transform={`rotate(${a})`} />
                ))}
                <circle r="3.6" fill="#D99A0B" />
              </g>
            )}
          </>
        )}
      </motion.g>
      {/* chậu tái chế */}
      <path d="M36 86 h48 l-5 22 a4 4 0 0 1 -4 3 H45 a4 4 0 0 1 -4 -3 Z" fill="#E07A4F" />
      <rect x="33" y="82" width="54" height="9" rx="4" fill="#C9603A" />
      <path d="M50 96 l4 4 l8 -8" stroke="#FDE6DC" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".9" />
    </svg>
  );
}
