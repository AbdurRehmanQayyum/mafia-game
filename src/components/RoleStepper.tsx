import { ROLE_STYLES } from "@/components/roleStyles";
import { Stepper } from "@/components/ui/Stepper";
import { ROLE_DEFINITIONS } from "@/game/roles";
import type { Role } from "@/game/types";

type RoleStepperProps = Readonly<{
  role: Role;
  count: number;
  onStep: (delta: 1 | -1) => void;
}>;

export function RoleStepper({ role, count, onStep }: RoleStepperProps) {
  const { label, minCount, maxCount } = ROLE_DEFINITIONS[role];
  const { Icon, text } = ROLE_STYLES[role];

  return (
    <Stepper
      name={`${label} count`}
      label={
        <span className={`flex items-center gap-2 font-medium ${text}`}>
          <Icon aria-hidden className="size-5" />
          {label}
        </span>
      }
      value={count}
      canDecrease={count > minCount}
      canIncrease={count < maxCount}
      onStep={onStep}
    />
  );
}
