// From Phosphor Icons (MIT): bold for actions, fill for the rest. The two speakers are drawn to match.
const paths = {
  copy: "M216,28H88A12,12,0,0,0,76,40V76H40A12,12,0,0,0,28,88V216a12,12,0,0,0,12,12H168a12,12,0,0,0,12-12V180h36a12,12,0,0,0,12-12V40A12,12,0,0,0,216,28ZM156,204H52V100H156Zm48-48H180V88a12,12,0,0,0-12-12H100V52H204Z",
  check:
    "M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z",
  refresh:
    "M228,48V96a12,12,0,0,1-12,12H168a12,12,0,0,1,0-24h19l-7.8-7.8a75.55,75.55,0,0,0-53.32-22.26h-.43A75.49,75.49,0,0,0,72.39,75.57,12,12,0,1,1,55.61,58.41a99.38,99.38,0,0,1,69.87-28.47H126A99.42,99.42,0,0,1,196.2,59.23L204,67V48a12,12,0,0,1,24,0ZM183.61,180.43a75.49,75.49,0,0,1-53.09,21.63h-.43A75.55,75.55,0,0,1,76.77,179.8L69,172H88a12,12,0,0,0,0-24H40a12,12,0,0,0-12,12v48a12,12,0,0,0,24,0V189l7.8,7.8A99.42,99.42,0,0,0,130,226.06h.56a99.38,99.38,0,0,0,69.87-28.47,12,12,0,0,0-16.78-17.16Z",
  undo: "M236,144a68.07,68.07,0,0,1-68,68H80a12,12,0,0,1,0-24h88a44,44,0,0,0,0-88H61l27.52,27.51a12,12,0,0,1-17,17l-48-48a12,12,0,0,1,0-17l48-48a12,12,0,1,1,17,17L61,76H168A68.08,68.08,0,0,1,236,144Z",
  edit: "M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM192,108.68,147.31,64l24-24L216,84.68Z",
  down: "M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z",
  back: "M168.49,199.51a12,12,0,0,1-17,17l-80-80a12,12,0,0,1,0-17l80-80a12,12,0,0,1,17,17L97,128Z",
  sound:
    "M132,30V226a10,10,0,0,1-16.3,7.7L60,188H28a12,12,0,0,1-12-12V80A12,12,0,0,1,28,68H60l55.7-45.7A10,10,0,0,1,132,30ZM162,106A34,34,0,0,1,162,150L178,165A56,56,0,0,0,178,91ZM193,78A76,76,0,0,1,193,178L210,193A98,98,0,0,0,210,63Z",
  mute: "M132,30V226a10,10,0,0,1-16.3,7.7L60,188H28a12,12,0,0,1-12-12V80A12,12,0,0,1,28,68H60l55.7-45.7A10,10,0,0,1,132,30ZM158,107L175,90L196,111L217,90L234,107L213,128L234,149L217,166L196,145L175,166L158,149L179,128Z",
  warning:
    "M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm-8,56a8,8,0,0,1,16,0v56a8,8,0,0,1-16,0Zm8,104a12,12,0,1,1,12-12A12,12,0,0,1,128,184Z",
};

export function Icon({ name, className = "size-5" }: { name: keyof typeof paths; className?: string }) {
  return (
    <svg
      viewBox="0 0 256 256"
      className={`icon icon-${name} shrink-0 ${className}`}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

/** A note that sways or a slate that claps, on hover and while a kit is being written. */
export function TypeIcon({
  type,
  busy = false,
  className = "size-6",
}: {
  type: "song" | "film";
  busy?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 overflow-visible ${busy ? "busy" : ""} ${className}`}
      fill="currentColor"
      aria-hidden="true"
    >
      {type === "song" ? (
        <g transform="scale(.09375)">
          <path
            className="note origin-[128px_128px]"
            d="M212.92,17.71a7.89,7.89,0,0,0-6.86-1.46l-128,32A8,8,0,0,0,72,56V166.1A36,36,0,1,0,88,196V102.25l112-28V134.1A36,36,0,1,0,216,164V24A8,8,0,0,0,212.92,17.71Z"
          />
        </g>
      ) : (
        <>
          <path
            className="slate-arm"
            fillRule="evenodd"
            d="M3.5 5h17a1 1 0 0 1 1 1v3.5h-19V6a1 1 0 0 1 1-1Zm3.7 0L5.4 9.5h2.4L9.6 5Zm5.6 0L11 9.5h2.4L15.2 5Zm5.6 0-1.8 4.5H19L20.8 5Z"
          />
          <path d="M2.5 10.7h19v8.6a1.7 1.7 0 0 1-1.7 1.7H4.2a1.7 1.7 0 0 1-1.7-1.7Z" />
        </>
      )}
    </svg>
  );
}

export function Tick() {
  return (
    <svg
      viewBox="0 0 26 26"
      className="tick size-5 sm:size-[26px] rounded-full"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="13" cy="13" r="12" stroke="currentColor" strokeWidth="1.75" />
      <circle className="tick-fill" cx="13" cy="13" r="12" fill="currentColor" />
      <path
        className="tick-mark"
        d="m7.8 13.4 3.6 3.6 6.9-7.6"
        pathLength={1}
        stroke="var(--color-ink)"
        strokeWidth="2.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}
