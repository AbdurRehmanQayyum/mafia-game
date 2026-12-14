import { Avatar } from "@/components/Avatar";
import type { Player } from "@/game/types";

type PlayerCardProps = Readonly<{
  player: Player;
  isSelf: boolean;
  isSelected: boolean;
  isTeammate: boolean;
  disabled: boolean;
  /** A short line under the name, such as why the card is blocked. */
  caption: string | null;
  selectedClasses: string;
  onSelect: () => void;
}>;

export function PlayerCard({
  player,
  isSelf,
  isSelected,
  isTeammate,
  disabled,
  caption,
  selectedClasses,
  onSelect,
}: PlayerCardProps) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      disabled={disabled}
      onClick={onSelect}
      className={`flex min-h-28 w-full min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 p-3 text-center transition disabled:cursor-not-allowed ${
        isSelected ? selectedClasses : "border-line bg-black/30 enabled:hover:bg-white/10"
      } ${isTeammate ? "ring-2 ring-mafia" : ""} ${disabled && !isSelected ? "opacity-60" : ""}`}
    >
      <Avatar name={player.name} seed={player.avatarSeed} />
      <span className="w-full truncate text-sm font-semibold">
        {player.name}
        {isSelf && " (you)"}
      </span>
      {caption !== null && <span className="text-xs leading-tight text-muted">{caption}</span>}
    </button>
  );
}
