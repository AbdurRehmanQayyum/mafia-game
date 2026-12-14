import { HeartPulse, Search, Skull, User, type LucideIcon } from "lucide-react";
import type { Role } from "@/game/types";

type RoleStyle = Readonly<{ Icon: LucideIcon; text: string; border: string; selected: string }>;

export const ROLE_STYLES: Readonly<Record<Role, RoleStyle>> = {
  mafia: {
    Icon: Skull,
    text: "text-mafia",
    border: "border-mafia/50",
    selected: "border-mafia bg-mafia/20",
  },
  doctor: {
    Icon: HeartPulse,
    text: "text-doctor",
    border: "border-doctor/50",
    selected: "border-doctor bg-doctor/20",
  },
  detective: {
    Icon: Search,
    text: "text-detective",
    border: "border-detective/50",
    selected: "border-detective bg-detective/20",
  },
  civilian: {
    Icon: User,
    text: "text-civilian",
    border: "border-civilian/50",
    selected: "border-civilian bg-civilian/20",
  },
};
