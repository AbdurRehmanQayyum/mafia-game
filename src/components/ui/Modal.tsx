"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

type ModalProps = Readonly<{
  title: string;
  /** Called when the player dismisses it, for instance with Escape. */
  onDismiss: () => void;
  children: ReactNode;
}>;

/** A native modal dialog: focus stays inside it until it closes. */
export function Modal({ title, onDismiss, children }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (dialog.current?.open === false) dialog.current.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onDismiss}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border-2 border-accent bg-[#161a25] p-5 text-ink backdrop:bg-black/70"
    >
      <div className="flex flex-col gap-4">
        <h2 id={titleId} className="text-center font-display text-xl font-bold">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
