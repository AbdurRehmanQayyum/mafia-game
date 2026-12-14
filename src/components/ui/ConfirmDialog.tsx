"use client";

import { useAsyncTask } from "@/components/hooks/useAsyncTask";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { Modal } from "@/components/ui/Modal";

type ConfirmDialogProps = Readonly<{
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}>;

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const confirming = useAsyncTask();

  return (
    <Modal title={title} onDismiss={onClose}>
      <p className="text-center text-sm">{message}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={confirming.isPending}
          onClick={() =>
            confirming.run(async () => {
              await onConfirm();
              onClose();
            })
          }
        >
          {confirmLabel}
        </Button>
      </div>
      <ErrorText message={confirming.error} />
    </Modal>
  );
}
