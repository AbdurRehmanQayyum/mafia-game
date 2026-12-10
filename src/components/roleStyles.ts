import { HeartPulse, Search, Skull, User, type LucideIcon } from "lucide-react";
import type { Role } from "@/game/types";

type RoleStyle = Readonly<{ Icon: LucideIcon; text: string; border: string }>;

export const ROLE_STYLES: Readonly<Record<Role, RoleStyle>> = {
  mafia: { Icon: Skull, text: "text-mafia", border: "border-mafia/50" },
  doctor: { Icon: HeartPulse, text: "text-doctor", border: "border-doctor/50" },
  detective: { Icon: Search, text: "text-detective", border: "border-detective/50" },
  civilian: { Icon: User, text: "text-civilian", border: "border-civilian/50" },
};
