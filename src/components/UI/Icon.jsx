// One consistent icon set: 24px grid, 1.75 stroke, round caps.
const PATHS = {
  plus: <><path d="M12 5v14M5 12h14" /></>,
  arrowRight: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  arrowLeft: <><path d="M19 12H5M11 6l-6 6 6 6" /></>,
  check: <><path d="M5 12.5l4.5 4.5L19 7.5" /></>,
  x: <><path d="M6 6l12 12M18 6L6 18" /></>,
  camera: <><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.2-2h5.6L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" /><circle cx="12" cy="13" r="3.5" /></>,
  qr: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><path d="M14 14h2v2h-2zM18 14h2v2M14 18h2M18 18h2v2h-2" /></>,
  copy: <><rect x="8" y="8" width="11" height="11" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
  crown: <><path d="M4 8l4 4 4-6 4 6 4-4-1.5 10h-13z" /></>,
  users: <><circle cx="9" cy="8" r="3.2" /><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" /><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M18 14c1.8.6 3 2.2 3 5" /></>,
  timer: <><circle cx="12" cy="13" r="7" /><path d="M12 9.5V13l2.5 1.5M9.5 3h5" /></>,
  eyeOff: <><path d="M4 4l16 16M10.6 6.2A9.6 9.6 0 0 1 12 6c5 0 8.5 4 9.5 6a14 14 0 0 1-3 3.8M6.3 7.8A14 14 0 0 0 2.5 12c1 2 4.5 6 9.5 6 1.3 0 2.5-.3 3.5-.8" /><path d="M9.9 10A3 3 0 0 0 14 14" /></>,
  radar: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.5" /><path d="M12 12l5.5-5.5" /></>,
  signal: <><path d="M5 12a10 10 0 0 1 14 0M8 15a6 6 0 0 1 8 0" /><circle cx="12" cy="18" r="1" /></>,
  pencil: <><path d="M5 19l1-4L16.5 4.5a2 2 0 0 1 3 3L9 18z" /><path d="M14.5 6.5l3 3" /></>,
  play: <><path d="M8 5.5v13l11-6.5z" /></>,
  folder: <><path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z" /></>,
  trophy: <><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4" /></>,
  route: <><circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M8 18h6a3.5 3.5 0 0 0 0-7h-4a3.5 3.5 0 0 1 0-7h6" /></>,
  flame: <><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .2 1.5 1 2 1.5 2C10 8 11 5.5 12 3z" /></>,
  logout: <><path d="M10 5H6a1.5 1.5 0 0 0-1.5 1.5v11A1.5 1.5 0 0 0 6 19h4M14 8l4 4-4 4M18 12H9" /></>,
  user: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c0-3.6 3-6 7-6s7 2.4 7 6" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8v.01" /></>,
  gamepad: <><rect x="3" y="7" width="18" height="11" rx="4" /><path d="M8 10.5v4M6 12.5h4M15.5 11.5v.01M17.5 13.5v.01" /></>,
  skull: <><path d="M12 4C7.6 4 5 7 5 10.5c0 2.2 1 3.5 2.5 4.5V18h9v-3c1.5-1 2.5-2.300 2.5-4.500C19 7 16.400 4 12 4z" /><path d="M9.500 11v.01M14.500 11v.01M10 18v2M14 18v2" /></>,
  shrink: <><path d="M4 4h6M4 4v6M20 20h-6M20 20v-6M4 20h6M4 20v-6M20 4h-6M20 4v6" /><rect x="9" y="9" width="6" height="6" rx="1" /></>,
  ghost: <><path d="M6 20V11a6 6 0 0 1 12 0v9l-2.250-2-1.750 2-2-2-2 2-1.750-2z" /><path d="M10 11v.01M14 11v.01" /></>,
  bolt: <><path d="M13 3L5 13.500h6L10 21l8-10.500h-6z" /></>,
  trash: <><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" /></>,
  share: <><path d="M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" /></>,
  warn: <><path d="M12 4l9 15.500H3z" /><path d="M12 10v4M12 16.800v.01" /></>,
  map: <><path d="M9 5L3.500 7v12L9 17l6 2 5.500-2V5L15 7z" /><path d="M9 5v12M15 7v12" /></>,
  mail: <><rect x="3.500" y="5.500" width="17" height="13" rx="2" /><path d="M4 7.500l8 6 8-6" /></>,
};

export default function Icon({ name, size = 20, strokeWidth = 1.75, style, className }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0, display: 'block', ...style }}
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}
