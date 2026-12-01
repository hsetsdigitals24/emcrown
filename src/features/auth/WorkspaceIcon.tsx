// Shared presentation: line icons for workspace destinations and controls.
const paths = {
  overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  calendar: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2",
  bell: "M10 20a2 2 0 0 0 4 0M5 17h14l-2-3V9a5 5 0 1 0-10 0v5l-2 3Z",
  physicians: "M12 14H7a4 4 0 0 0-4 4v2m10-13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Zm5 6v8m-4-4h8",
  website: "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM3 9h18m-13 4h8m-8 3h4",
  location: "M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  activity: "M3 12h4l3-7 4 14 3-7h4",
  shield: "M12 22s7-3.8 7-9.4V6l-7-3-7 3v6.6C5 18.2 12 22 12 22Zm-3-10 2 2 4-4",
  external: "M6 18 18 6M8 6h10v10",
  arrow: "M4 12h15m-6-6 6 6-6 6",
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
