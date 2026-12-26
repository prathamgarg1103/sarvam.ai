/** Small line icons, drawn for the game on one 24-unit grid. */
const LINES = {
  mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3ZM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6',
  cup: 'M6 9.5h12l-1.3 9.7a2 2 0 0 1-2 1.8H9.3a2 2 0 0 1-2-1.8L6 9.5ZM6.7 14h10.6M10 6.2c-.9-1.2.9-1.9 0-3.2M14 6.2c-.9-1.2.9-1.9 0-3.2',
  photos: 'M4 8.5h12.5a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 19v-9A1.5 1.5 0 0 1 4 8.5ZM6 5h13.5A2 2 0 0 1 21.5 7v9.5M3 18l4-4.2 3 2.7 2.3-2 5.4 4',
  undo: 'M8.5 14.5 4 10l4.5-4.5M4 10h10.5a5 5 0 0 1 0 10H11',
  again: 'M19.5 12a7.5 7.5 0 1 1-2.3-5.4L19.5 9M19.5 4v5h-5',
  up: 'M12 19.5v-15M5.5 11 12 4.5l6.5 6.5',
  down: 'M12 4.5v15M5.5 13l6.5 6.5 6.5-6.5',
  out: 'M4.5 7h15M9 7V4.5h6V7M6.5 7l.9 12a1.5 1.5 0 0 0 1.5 1.5h6.2a1.5 1.5 0 0 0 1.5-1.5l.9-12M10.3 11v5.5M13.7 11v5.5',
  close: 'M6 6l12 12M18 6 6 18',
  keys: 'M4.5 6h15A1.5 1.5 0 0 1 21 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5v-9A1.5 1.5 0 0 1 4.5 6ZM7 10h.01M10.3 10h.01M13.7 10h.01M17 10h.01M8.5 14h7',
  send: 'M4.5 12h15M13 5.5l6.5 6.5-6.5 6.5',
  stop: 'M7.5 7.5h9v9h-9z',
  share: 'M12 14.5V3.5M7.5 8 12 3.5 16.5 8M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5',
  wrench: 'M20.2 7.4a5.2 5.2 0 0 1-6.9 6l-6.2 6.2a2 2 0 0 1-2.8-2.8l6.2-6.2a5.2 5.2 0 0 1 6-6.9l-3 3 .4 3.1 3.1.4 3.2-2.8Z',
  check: 'M5 12.5l4.7 4.7L19.5 7.3',
  phone: 'M6.5 3.5h3l1.5 4-2 1.6a11 11 0 0 0 5.9 5.9l1.6-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2Z',
} as const;
export type IconName = keyof typeof LINES;

export const Icon = ({ name, size = 22 }: { name: IconName; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={LINES[name]} /></svg>
);

export const Star = ({ on, size = 26 }: { on: boolean; size?: number }) => (
  <svg className="star" data-on={on} viewBox="0 0 24 24" width={size} height={size} strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.5l6-.8L12 3.2Z" /></svg>
);
