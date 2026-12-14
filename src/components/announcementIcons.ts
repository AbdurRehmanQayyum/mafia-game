import { Gavel, Heart, Megaphone, Moon, Search, Skull, Sun, type LucideIcon } from "lucide-react";
import type { AnnouncementIcon } from "@/game/types";

type IconStyle = Readonly<{ Icon: LucideIcon; color: string }>;

export const ANNOUNCEMENT_ICONS: Readonly<Record<AnnouncementIcon, IconStyle>> = {
  kill: { Icon: Skull, color: "text-mafia" },
  save: { Icon: Heart, color: "text-doctor" },
  detective: { Icon: Search, color: "text-detective" },
  day: { Icon: Sun, color: "text-detective" },
  night: { Icon: Moon, color: "text-civilian" },
  vote: { Icon: Gavel, color: "text-ink" },
  info: { Icon: Megaphone, color: "text-ink" },
};
