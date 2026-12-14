import { hueFromSeed, initialsOf } from "@/game/avatar";

type AvatarProps = Readonly<{ name: string; seed: string }>;

export function Avatar({ name, seed }: AvatarProps) {
  const hue = hueFromSeed(seed);
  return (
    <span
      aria-hidden
      className="flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
      style={{
        backgroundColor: `hsl(${hue} 45% 28%)`,
        boxShadow: `inset 0 0 0 2px hsl(${hue} 70% 60%)`,
      }}
    >
      {initialsOf(name)}
    </span>
  );
}
