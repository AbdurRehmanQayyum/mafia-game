import { Minus, Plus } from "lucide-react";
import { ROLE_STYLES } from "@/components/roleStyles";
import { ROLE_DEFINITIONS } from "@/game/roles";
import type { Role } from "@/game/types";

type RoleStepperProps = Readonly<{
  role: Role;
  count: number;
  onStep: (delta: 1 | -1) => void;
}>;

const STEP_BUTTON_CLASSES =
  "flex size-11 items-center justify-center rounded-lg border border-line bg-white/5 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30";

export function RoleStepper({ role, count, onStep }: RoleStepperProps) {
  const { label, minCount, maxCount } = ROLE_DEFINITIONS[role];
  const { Icon, text } = ROLE_STYLES[role];

  return (
    <li className="flex items-center justify-between gap-3">
      <span className={`flex items-center gap-2 font-medium ${text}`}>
        <Icon aria-hidden className="size-5" />
        {label}
      </span>
      <span className="flex items-center gap-1">
        <button
          type="button"
          aria-label={`Remove one ${label}`}
          disabled={count <= minCount}
          onClick={() => onStep(-1)}
          className={STEP_BUTTON_CLASSES}
        >
          <Minus aria-hidden className="size-4" />
        </button>
        <output className="w-8 text-center text-lg font-semibold tabular-nums">{count}</output>
        <button
          type="button"
          aria-label={`Add one ${label}`}
          disabled={count >= maxCount}
          onClick={() => onStep(1)}
          className={STEP_BUTTON_CLASSES}
        >
          <Plus aria-hidden className="size-4" />
        </button>
      </span>
    </li>
  );
}
