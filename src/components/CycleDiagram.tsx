import type { CycleResult } from "@/lib/thermo";

interface Props {
  result: CycleResult;
}

export function CycleDiagram({ result }: Props) {
  const [s1, s2, s3, s4] = result.states;

  // Build a simplified P-h-style schematic of the 4 components.
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl border border-border bg-card p-4">
      <svg viewBox="0 0 600 340" className="h-full w-full">
        <defs>
          <linearGradient id="hotPipe" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="oklch(0.78 0.15 200)" />
            <stop offset="100%" stopColor="oklch(0.65 0.22 25)" />
          </linearGradient>
          <linearGradient id="coldPipe" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="oklch(0.65 0.22 25)" />
            <stop offset="100%" stopColor="oklch(0.78 0.15 200)" />
          </linearGradient>
          <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="oklch(0.78 0.15 200)" />
          </marker>
        </defs>

        {/* Condenser top */}
        <rect x="120" y="40" width="360" height="50" rx="8" fill="oklch(0.65 0.22 25 / 0.15)" stroke="oklch(0.65 0.22 25)" />
        <text x="300" y="70" textAnchor="middle" fill="oklch(0.65 0.22 25)" fontSize="14" fontWeight="600">CONDENSER</text>
        <text x="300" y="30" textAnchor="middle" fill="oklch(0.72 0.02 240)" fontSize="11">Q̇c = {result.condenserKW.toFixed(2)} kW</text>

        {/* Evaporator bottom */}
        <rect x="120" y="250" width="360" height="50" rx="8" fill="oklch(0.78 0.15 200 / 0.15)" stroke="oklch(0.78 0.15 200)" />
        <text x="300" y="280" textAnchor="middle" fill="oklch(0.78 0.15 200)" fontSize="14" fontWeight="600">EVAPORATOR</text>
        <text x="300" y="320" textAnchor="middle" fill="oklch(0.72 0.02 240)" fontSize="11">Q̇e = {result.refrigerationKW.toFixed(2)} kW</text>

        {/* Compressor right */}
        <circle cx="500" cy="170" r="36" fill="oklch(0.72 0.18 165 / 0.15)" stroke="oklch(0.72 0.18 165)" />
        <text x="500" y="168" textAnchor="middle" fill="oklch(0.72 0.18 165)" fontSize="12" fontWeight="600">COMP</text>
        <text x="500" y="184" textAnchor="middle" fill="oklch(0.72 0.02 240)" fontSize="10">{result.compressorPowerKW.toFixed(2)} kW</text>

        {/* Expansion valve left */}
        <polygon points="100,150 130,170 100,190 130,190 100,210 130,170" fill="oklch(0.82 0.17 80 / 0.2)" stroke="oklch(0.82 0.17 80)" />
        <text x="60" y="174" textAnchor="middle" fill="oklch(0.82 0.17 80)" fontSize="11" fontWeight="600">TXV</text>

        {/* Pipes */}
        {/* 1->2 evap to compressor (cold suction line) */}
        <path d="M480,250 L480,206" stroke="url(#coldPipe)" strokeWidth="3" fill="none" markerEnd="url(#arrow)" />
        {/* 2->3 compressor to condenser (hot discharge) */}
        <path d="M500,134 L500,90 L480,90" stroke="url(#hotPipe)" strokeWidth="3" fill="none" markerEnd="url(#arrow)" />
        {/* 3->4 condenser to TXV */}
        <path d="M120,90 L120,170" stroke="oklch(0.78 0.15 200)" strokeWidth="3" fill="none" markerEnd="url(#arrow)" />
        {/* 4->1 TXV to evaporator */}
        <path d="M120,210 L120,250" stroke="oklch(0.78 0.15 200)" strokeWidth="3" fill="none" markerEnd="url(#arrow)" />

        {/* State markers */}
        {[
          { x: 460, y: 240, n: "1", s: s1 },
          { x: 460, y: 100, n: "2", s: s2 },
          { x: 140, y: 100, n: "3", s: s3 },
          { x: 140, y: 240, n: "4", s: s4 },
        ].map((p) => (
          <g key={p.n}>
            <circle cx={p.x} cy={p.y} r="11" fill="oklch(0.16 0.03 250)" stroke="oklch(0.78 0.15 200)" strokeWidth="2" />
            <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="11" fill="oklch(0.96 0.01 230)" fontWeight="700">{p.n}</text>
            <text x={p.x} y={p.y - 18} textAnchor="middle" fontSize="9" fill="oklch(0.72 0.02 240)">{p.s.T.toFixed(1)}°C</text>
          </g>
        ))}
      </svg>
    </div>
  );
}