// Square icons for the three ways a multi-business profile can be laid out.
// Each one draws the arrangement itself, so no words are needed:
//   tabs      – a row of tabs (one chosen) over a single panel
//   stacked   – full sections, one under another, each with its own logo
//   combined  – all logos side by side over one shared panel
// Drawn in currentColor on a 32×32 grid, so they work on light and dark.

type IconProps = { size?: number };

function Frame({ size = 28, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      {children}
    </svg>
  );
}

const line = { stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" } as const;

export function TabsLayoutIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <rect x="3" y="3.5" width="8" height="4.5" rx="1.5" fill="currentColor" />
      <rect x="12.5" y="3.5" width="8" height="4.5" rx="1.5" fill="currentColor" opacity="0.35" />
      <rect x="22" y="3.5" width="7" height="4.5" rx="1.5" fill="currentColor" opacity="0.35" />
      <rect x="3.8" y="10.8" width="24.4" height="17.4" rx="2.2" {...line} />
      <path d="M8 16h16M8 20h16M8 24h10" {...line} />
    </Frame>
  );
}

export function StackedLayoutIcon(p: IconProps) {
  return (
    <Frame {...p}>
      {[3, 12, 21].map((y) => (
        <g key={y}>
          <rect x="3.8" y={y + 0.8} width="24.4" height="6.6" rx="1.8" {...line} />
          <rect x="6.5" y={y + 2.6} width="3" height="3" rx="0.8" fill="currentColor" />
          <path d={`M12.5 ${y + 4.1}h12`} {...line} />
        </g>
      ))}
    </Frame>
  );
}

export function CombinedLayoutIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <rect x="3" y="3" width="7" height="7" rx="1.6" fill="currentColor" />
      <rect x="12.5" y="3" width="7" height="7" rx="1.6" fill="currentColor" />
      <rect x="22" y="3" width="7" height="7" rx="1.6" fill="currentColor" />
      <rect x="3.8" y="13.3" width="24.4" height="14.9" rx="2.2" {...line} />
      <path d="M8 18h16M8 22h16M8 25.5h10" {...line} />
    </Frame>
  );
}
