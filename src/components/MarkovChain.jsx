const transitions = [
  { path: 'M40 140 Q44 68 104 40', x: 40, y: 80, probability: '0.8' },
  { path: 'M116 64 Q92 112 64 148', x: 72, y: 100, probability: '0.4' },
  { path: 'M152 40 Q212 68 216 140', x: 216, y: 80, probability: '0.6' },
  { path: 'M192 148 Q164 112 140 64', x: 184, y: 100, probability: '0.3' },
  { path: 'M64 164 Q128 132 192 164', x: 128, y: 136, probability: '0.2' },
  { path: 'M216 188 Q128 232 40 188', x: 128, y: 192, probability: '0.7' },
]

export function MarkovChain() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 256 224"
      className="w-full fill-signal font-mono text-detail text-signal"
      textAnchor="middle"
      dominantBaseline="central"
    >
      <defs>
        <marker id="arrow" viewBox="0 0 8 6" refX="8" refY="3" markerWidth="8" markerHeight="6" orient="auto">
          <path d="M0 0 8 3 0 6Z" />
        </marker>
      </defs>
      <path
        d="M8 40H248M8 164H248M40 8V216M128 8V216M216 8V216"
        className="hidden stroke-border md:block"
        strokeDasharray="4 4"
      />
      {transitions.map(({ path, x, y, probability }) => (
        <g key={path}>
          <path d={path} markerEnd="url(#arrow)" className="fill-none stroke-current stroke-2 md:stroke-1" />
          <text x={x} y={y} className="hidden stroke-background stroke-4 [paint-order:stroke] md:block">{probability}</text>
        </g>
      ))}
      <g className="stroke-current stroke-2 md:stroke-1">
        <path d="M16 140h48v48H16Z" />
        <path d="M104 16h48v48h-48ZM192 140h48v48h-48Z" className="fill-background" />
      </g>
      <g className="text-subhead font-medium md:text-body">
        <text x="40" y="164" className="fill-background">A</text>
        <text x="128" y="40">B</text>
        <text x="216" y="164">C</text>
      </g>
    </svg>
  )
}
