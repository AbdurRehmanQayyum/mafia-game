import { Minus, Plus } from "lucide-react";
import type { ReactNode } from "react";

type StepperProps = Readonly<{
  /** Used to name the two buttons for screen readers. */
  name: string;
  label: ReactNode;
  value: ReactNode;
  canDecrease: boolean;
  canIncrease: boolean;
  onStep: (delta: 1 | -1) => void;
}>;

const BUTTON_CLASSES =
  "flex size-11 items-center justify-center rounded-lg border border-line bg-white/5 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30";

export function Stepper({ name, label, value, canDecrease, canIncrease, onStep }: StepperProps) {
  return (
    <li className="flex items-center justify-between gap-3">
      {label}
      <span className="flex items-center gap-1">
        <button
          type="button"
          aria-label={`Decrease ${name}`}
          disabled={!canDecrease}
          onClick={() => onStep(-1)}
          className={BUTTON_CLASSES}
        >
          <Minus aria-hidden className="size-4" />
        </button>
        <output className="min-w-12 text-center text-lg font-semibold tabular-nums">{value}</output>
        <button
          type="button"
          aria-label={`Increase ${name}`}
          disabled={!canIncrease}
          onClick={() => onStep(1)}
          className={BUTTON_CLASSES}
        >
          <Plus aria-hidden className="size-4" />
        </button>
      </span>
    </li>
  );
}
