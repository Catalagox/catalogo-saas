const LUCES = ["#fbbf24", "#f04455", "#fff1b8", "#fbbf24", "#f04455", "#fff1b8"];

export default function LucesHeader() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-[101] flex h-px justify-evenly border-t border-amber-400/50"
    >
      {LUCES.map((_, indice) => (
        <span
          key={indice}
          className={`h-[5px] w-[5px] -translate-y-1/2 rounded-full lg:h-[6px] lg:w-[6px] ${indice % 2 === 0 ? "" : "hidden lg:block"}`}
          style={{ backgroundColor: LUCES[indice], boxShadow: `0 0 7px ${LUCES[indice]}` }}
        />
      ))}
    </div>
  );
}
