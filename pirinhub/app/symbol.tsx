const paths = [
  "M4 23 24 6l20 17M9 19v22h12V28h7v13h11V19M32 12V8h6v9",
  "M28 8a11 11 0 0 0-13 14L5 33a5 5 0 0 0 7 7l11-11a11 11 0 0 0 14-13l-8 7-7-7zM29 30l11 11M8 7l9 9M6 5l5 2-3 3z",
  "M24 22c-6 0-15 10-15 15 0 8 10 3 15 3s15 5 15-3c0-5-9-15-15-15ZM5 23a4 5 0 1 0 8-2 4 5 0 1 0-8 2M35 21a4 5 0 1 0 8 2 4 5 0 1 0-8-2M14 12a4 6 0 1 0 8 0 4 6 0 1 0-8 0M26 12a4 6 0 1 0 8 0 4 6 0 1 0-8 0",
  "M24 42 8 26C-4 12 13 0 24 13 35 0 52 12 40 26ZM13 24h6l4-7 4 14 3-7h5",
  "M6 34V23l5-12q1-2 4-2h18q3 0 4 2l5 12v11H6ZM8 21h32M6 18H3m39 0h3M8 34v5h6v-5m20 0v5h6v-5M11 27h5m16 0h5",
  "M9 34V11q0-5 6-5h18q6 0 6 5v23q0 3-4 3H13q-4 0-4-3ZM9 13h30M9 25h30M24 13v12M14 31h3m14 0h3M13 37v5m22-5v5M5 16v6m38-6v6",
  "M24 40Q7 24 24 5q17 19 0 35ZM24 40Q4 38 5 16l11 5m16 0 11-5q1 22-19 24ZM4 29Q7 43 24 41q17 2 20-12",
  "M5 19v10m5-16v22m6-25v28m0-14h16m0-14v28m6-25v22m5-16v10",
  "M5 14h38v25H5zM17 14V8h14v6M5 24l16 3h6l16-3M21 25v6h6v-6",
  "M3 39 21 7l19 32H3M13 22l7 4 5-6 6 5M30 21l5-7 10 20",
  "M7 8h34v25H7ZM3 39h42M20 15l-6 6 6 5m8-11 6 6-6 5",
  "M9 15a6 6 0 1 0 12 0 6 6 0 1 0-12 0M28 22a5 5 0 1 0 10 0 5 5 0 1 0-10 0M3 39q0-13 12-13t12 13m-2-5q10-11 18 5",
  "M8 5h32v38H8zM8 14h32M14 10h1m5 0h1M14 28a10 10 0 1 0 20 0 10 10 0 1 0-20 0m0 0q5-4 10 0t10 0",
  "M23 42V27Q21 5 43 5q0 23-20 22l12-13M23 36Q4 36 4 15q18 0 19 21L12 24",
];
export function SymbolArt({ icon }: { icon: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      width="38"
      height="38"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[icon % 14]} />
    </svg>
  );
}
export function Marker() {
  return (
    <svg
      viewBox="0 0 22 24"
      width="18"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M11 22C8 19 3 14 3 10a8 8 0 0 1 16 0c0 4-5 9-8 12Z" />
      <circle cx="11" cy="10" r="2.8" />
    </svg>
  );
}
