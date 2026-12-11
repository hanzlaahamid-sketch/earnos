import { Icon, type IconName } from "./Icon";

/** The card picture: a painted rosette, the flower on the side of a Pakistani truck, with the card's icon at its heart. */
const ring = (n: number, r: number, size: number, fill: string, turn = 0) =>
  Array.from({ length: n }, (_, i) => <ellipse key={i} cx="60" cy={60 - r} rx={size * 0.55} ry={size} fill={fill} transform={`rotate(${(360 / n) * i + turn} 60 60)`} />);

export const Art = ({ name }: { name: IconName }) => (
  <span className="art" aria-hidden="true">
    <svg viewBox="0 0 120 120" focusable="false">
      {ring(16, 44, 13, "var(--petal-a)")}
      {ring(16, 36, 11, "var(--petal-b)", 11.25)}
      <circle cx="60" cy="60" r="34" fill="var(--petal-c)" />
      <circle cx="60" cy="60" r="27" fill="var(--heart)" />
      {Array.from({ length: 12 }, (_, i) => <circle key={i} cx="60" cy="29.5" r="1.8" fill="var(--heart)" transform={`rotate(${i * 30} 60 60)`} />)}
    </svg>
    <Icon name={name} size={30} />
  </span>
);

/** The mark: a small rosette in the current theme's colours. */
export const Mark = ({ size = 34 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
    {ring(10, 38, 21, "var(--mark-a)")}
    <circle cx="60" cy="60" r="27" fill="var(--mark-b)" />
    <circle cx="60" cy="60" r="11" fill="var(--mark-c)" />
  </svg>
);
