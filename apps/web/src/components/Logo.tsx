// The name is a brand, not a translatable text.
export function Logo() {
  return (
    <span className="flex items-center gap-2 font-display text-[1.375rem] font-bold tracking-wide">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6">
        <circle cx="12" cy="12" r="11" className="fill-surface" />
        <path
          d="M5.5 3.5Q11 12 5.5 20.5M18.5 3.5Q13 12 18.5 20.5"
          className="fill-none stroke-stitch"
          strokeWidth="1.5"
          strokeDasharray="2.5 1.5"
        />
      </svg>
      <span>
        <span className="text-stitch">FB</span>Utils
      </span>
    </span>
  );
}
