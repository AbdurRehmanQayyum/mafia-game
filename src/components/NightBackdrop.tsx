/** Decorative night sky: stars, moon, drifting fog and a vignette. */
export function NightBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="bg-starfield absolute inset-0 opacity-60" />
      <svg
        viewBox="0 0 100 100"
        className="absolute top-3 right-[6%] size-14 rotate-[-20deg] drop-shadow-[0_0_18px_rgb(233_236_243/0.35)] sm:top-12 sm:size-28"
      >
        <path d="M70 15A40 40 0 1 0 70 85A36 36 0 0 1 70 15Z" className="fill-ink/80" />
      </svg>
      <div className="animate-fog absolute -bottom-40 -left-1/4 h-96 w-full rounded-full bg-slate-400/10 blur-3xl motion-reduce:animate-none" />
      <div className="animate-fog absolute -right-1/4 -bottom-52 h-96 w-full rounded-full bg-accent/10 blur-3xl [animation-delay:-14s] motion-reduce:animate-none" />
      <div className="bg-vignette absolute inset-0" />
    </div>
  );
}
