// Server component: decorative labels drawn in the artwork's own coordinates.
// "slice" matches the image's object-fit: cover, so each dot stays on the helix at any size.
const CALLOUTS = [
  { dot: [1560, 408], line: "M1560 408V350Q1560 330 1580 330H1925", y: 330 },
  { dot: [1352, 630], line: "M1352 630H1925", y: 630 },
  { dot: [1440, 1032], line: "M1440 1032V925Q1440 905 1460 905H1925", y: 905 },
];

function twoLines(label: string) {
  const words = label.split(" ");
  if (label.length < 18) return [label];
  const middle = Math.ceil(words.length / 2);
  return [words.slice(0, middle).join(" "), words.slice(middle).join(" ")];
}

export default function HeroCallouts({ labels }: { labels: string[] }) {
  return <svg className="home-hero-callouts" viewBox="0 0 2400 1350" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {CALLOUTS.slice(0, labels.length).map(({ dot, line, y }, index) => {
      const lines = twoLines(labels[index]);
      return <g key={line}>
        <path d={line} />
        <circle className="home-hero-callout-halo" cx={dot[0]} cy={dot[1]} r="15" />
        <circle cx={dot[0]} cy={dot[1]} r="6" /><circle cx="1928" cy={y} r="4" />
        <text y={y + 8 - (lines.length - 1) * 15}>{lines.map((text, row) => <tspan key={text} x="1946" dy={row ? 30 : 0}>{text}</tspan>)}</text>
      </g>;
    })}
  </svg>;
}
