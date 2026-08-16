"use client";

import { useEffect, type ReactNode } from "react";
import { Icon } from "@/components/icon";

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  width = "max-w-2xl",
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-primary/40 p-0 backdrop-blur-sm sm:items-center sm:p-md">
      <button aria-label="Tutup" className="absolute inset-0 animate-fade-in" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative flex max-h-[92vh] w-full ${width} animate-pop-in flex-col overflow-hidden rounded-t-xl border border-outline-variant bg-surface-container-lowest shadow-2xl sm:rounded-xl`}
      >
        <div className="flex items-start justify-between gap-md border-b border-outline-variant bg-surface-container-low px-lg py-md">
          <div>
            <h2 className="font-headline-sm text-headline-sm text-primary">{title}</h2>
            {subtitle ? (
              <p className="mt-0.5 font-body-sm text-body-sm text-on-surface-variant">{subtitle}</p>
            ) : null}
          </div>
          <button onClick={onClose} className="icon-btn" aria-label="Tutup dialog">
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
