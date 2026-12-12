/** One icon family: 24px grid, 1.75 stroke, round joins. Decorative; the label next to it carries the meaning. */
const PATHS = {
  today: "M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  plus: "M12 5v14M5 12h14",
  pipeline: "M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v6h-4z",
  money: "M3 7h18v11H3zM12 10a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 12.5h.01M18 12.5h.01",
  sources: "M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4",
  people: "M9 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 5a3 3 0 0 1 0 6M17.5 15c2.1.7 3.5 2.5 3.5 5",
  chat: "M4 5h16v11H9l-5 4zM8 10h8",
  mail: "M3 6h18v12H3zM3 7l9 6 9-6",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1.5 1.5 0 0 1-1.5 1.5A15 15 0 0 1 3.5 5.5 1.5 1.5 0 0 1 5 4z",
  chevron: "M6 9l6 6 6-6",
  settings: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM10.3 3h3.4l.5 2.4 1.5.9 2.3-.8 1.7 3-1.8 1.6v1.8l1.8 1.6-1.7 3-2.3-.8-1.5.9-.5 2.4h-3.4l-.5-2.4-1.5-.9-2.3.8-1.7-3 1.8-1.6v-1.8L4.3 8.5l1.7-3 2.3.8 1.5-.9z",
  bulb: "M12 3a6 6 0 0 1 4 10.500c-.800.700-1 1.500-1 2.500H9c0-1-.200-1.800-1-2.500A6 6 0 0 1 12 3zM9.500 19h5M10.500 21.500h3",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9h.01",
  mic: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6",
  bookmark: "M7 4h10v16l-5-3.500L7 20z",
  check: "M5 12.500l4.500 4.500L19 7.500",
  signin: "M14 5h5v14h-5M11 8l4 4-4 4M15 12H4",
  user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 20c0-3.6 3.600-6 8-6s8 2.4 8 6",
  lock: "M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3",
  send: "M4 12l16-8-6 17-2.500-6.500z",
  ghost: "M5 20V11a7 7 0 0 1 14 0v9l-2.300-1.700L14.300 20 12 18.300 9.700 20l-2.400-1.700zM9.500 11h.01M14.500 11h.01",
  clip: "M20 11l-8.500 8.500a5 5 0 0 1-7-7L13 4a3.300 3.300 0 0 1 4.700 4.700L9.500 17a1.700 1.700 0 0 1-2.400-2.400L14.500 7",
  signout: "M10 5H5v14h5M15 8l4 4-4 4M19 12H9",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
  draft: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5",
} as const;
export type IconName = keyof typeof PATHS;
export const Icon = ({ name, size = 18 }: { name: IconName; size?: number }) => (
  <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={PATHS[name]} /></svg>
);
