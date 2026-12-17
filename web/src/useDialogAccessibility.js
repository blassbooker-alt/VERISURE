import { useEffect, useRef } from "react";

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const activeDialogs = [];
let bodyOverflowBeforeDialogs = "";

export default function useDialogAccessibility(onClose, { active = true } = {}) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!active || !dialogRef.current) return undefined;

    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    const record = { dialog, onCloseRef };
    const focusableElements = () => [...dialog.querySelectorAll(FOCUSABLE_SELECTOR)]
      .filter(element => element.getClientRects().length > 0);

    if (!activeDialogs.length) bodyOverflowBeforeDialogs = document.body.style.overflow;
    activeDialogs.push(record);
    document.body.style.overflow = "hidden";
    (dialog.querySelector("[autofocus]") || focusableElements()[0] || dialog).focus();

    const handleKeyDown = event => {
      if (activeDialogs.at(-1) !== record) return;
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = focusableElements();
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
      } else if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      const wasTopDialog = activeDialogs.at(-1) === record;
      const index = activeDialogs.indexOf(record);
      if (index >= 0) activeDialogs.splice(index, 1);
      if (!activeDialogs.length) document.body.style.overflow = bodyOverflowBeforeDialogs;
      window.removeEventListener("keydown", handleKeyDown);
      if (wasTopDialog && previousFocus?.isConnected) previousFocus.focus?.();
    };
  }, [active]);

  return dialogRef;
}
