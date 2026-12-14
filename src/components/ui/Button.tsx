import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary";
};

const VARIANT_CLASSES = {
  primary: "bg-accent-strong text-white hover:brightness-110",
  secondary: "border border-line bg-white/5 text-ink hover:bg-white/10",
} as const;

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 font-semibold transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}
