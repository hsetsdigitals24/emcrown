// Shared presentation: line icons for workspace destinations and controls.
const paths = {
  overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  calendar: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2",
  bell: "M10 20a2 2 0 0 0 4 0M5 17h14l-2-3V9a5 5 0 1 0-10 0v5l-2 3Z",
  physicians: "M12 14H7a4 4 0 0 0-4 4v2m10-13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Zm5 6v8m-4-4h8",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-5v5l3 2",
  inbox: "M3 13 6 5h12l3 8v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Zm0 0h5l2 3h4l2-3h5",
  mail: "M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm-2 3 9 6 9-6",
  check: "m5 12 4 4L19 6",
  pause: "M9 5v14m6-14v14",
  filter: "M4 5h16l-6 7v6l-4 2v-8Z",
  fileText: "M14 3H6v18h12V7Zm0 0v4h4M9 12h6m-6 4h6",
  edit: "m14 6 4 4M4 20l4-1L20 7l-4-4L4 15Z",
  alert: "M12 4 3 20h18Zm0 6v4m0 3h.01",
  undo: "m9 5-5 5 5 5m-5-5h10a5 5 0 0 1 0 10h-2",
  redo: "m15 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10h2",
  save: "M5 3h12l4 4v14H3V3h2Zm2 0v6h10V3M7 21v-8h10v8",
  upload: "M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5",
  more: "M5 12h.25m6.5 0h.25m6.5 0h.25",
  eye: "M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  fit: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5",
  phone: "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm4 16h.01",
  tablet: "M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm6 14h.01",
  desktop: "M3 4h18v13H3Zm9 13v4m-4 0h8",
  sliders: "M4 7h4m4 0h8M4 17h9m4 0h3M8 5v4m4-4v4m1 6v4m4-4v4",
  search: "M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1.5 4.5L20 20",
  copy: "M9 8h12v13H9ZM5 16H3V3h12v2",
  website: "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM3 9h18m-13 4h8m-8 3h4",
  location: "M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  activity: "M3 12h4l3-7 4 14 3-7h4",
  shield: "M12 22s7-3.8 7-9.4V6l-7-3-7 3v6.6C5 18.2 12 22 12 22Zm-3-10 2 2 4-4",
  lock: "M7 11V8a5 5 0 1 1 10 0v3M5 11h14v10H5Zm7 4v2",
  key: "M21 7a5 5 0 0 1-6.4 4.8L9 17.4V20H4v-4l7.2-7.2A5 5 0 1 1 21 7Zm-5 0h.01",
  userPlus: "M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm10-3v6m-3-3h6",
  external: "M6 18 18 6M8 6h10v10",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  arrowLeft: "M20 12H5m6-6-6 6 6 6",
  chevronDown: "m6 9 6 6 6-6",
  plus: "M12 5v14M5 12h14",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "m6 6 12 12M18 6 6 18",
  signOut: "M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4m-1-8h12m-4-4 4 4-4 4",
  refresh: "M20 11a8 8 0 1 0-1.9 6.2M20 5v6h-6",
};

export type WorkspaceIconName = keyof typeof paths;

export default function WorkspaceIcon({ name, size = 20 }: { name: WorkspaceIconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={paths[name]} />
    </svg>
  );
}
