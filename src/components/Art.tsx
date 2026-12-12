import { Icon, type IconName } from "./Icon";

/** The card picture: the card's icon in a plain frame. */
export const Art = ({ name }: { name: IconName }) => <span className="art" aria-hidden="true"><Icon name={name} size={30} /></span>;

/** Demo logo: a solid block seen from a corner, in three greys (it reads on white), with two rising lines. */
export const Mark = ({ size = 34 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path d="M24 4l18 10.200L24 24.400 6 14.200z" fill="#a1a1aa" />
    <path d="M6 14.200l18 10.200V44L6 33.800z" fill="#18181b" />
    <path d="M42 14.200L24 24.400V44l18-10.200z" fill="#52525b" />
    <path d="M27.500 30.500l11-6.200M27.500 37l7-4" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" fill="none" />
  </svg>
);
