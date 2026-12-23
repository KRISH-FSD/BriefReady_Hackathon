import type React from "react";
import { X } from "lucide-react";

/** Close a modal <dialog> when the user clicks outside its content box. */
export function closeOnBackdrop(
  e: React.MouseEvent<HTMLDialogElement>,
  close: () => void,
) {
  if (e.detail === 0) return;
  const rect = e.currentTarget.getBoundingClientRect();
  if (
    e.clientX < rect.left ||
    e.clientX > rect.right ||
    e.clientY < rect.top ||
    e.clientY > rect.bottom
  ) {
    close();
  }
}

/** Shared modal header with a clear top-right close button. */
export function DialogHeader({
  title,
  titleId,
  onClose,
}: {
  title: string;
  titleId?: string;
  onClose: () => void;
}) {
  return (
    <div className="dialogHead">
      <h2 id={titleId}>{title}</h2>
      <button
        type="button"
        className="dialogClose"
        aria-label="Close"
        onClick={onClose}
      >
        <X aria-hidden="true" />
      </button>
    </div>
  );
}
