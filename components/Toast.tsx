// components/Toast.tsx
"use client";

import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

interface ToastProps {
  message: string | null;
  type?: "success" | "error";
  onClose: () => void;
}

export default function Toast({ message, type, onClose }: ToastProps) {
  const lower = message?.toLowerCase() ?? "";
  const isError =
    type === "error" ||
    Boolean(
      message &&
        (message.includes("⚠️") ||
          message.includes("❌") ||
          message.includes("🚨") ||
          lower.includes("gagal") ||
          lower.includes("error"))
    );

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          role={isError ? "alert" : "status"}
          aria-live="polite"
          initial={{ opacity: 0, y: -25, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
          className="pointer-events-none fixed left-1/2 top-[calc(0.75rem+env(safe-area-inset-top))] z-[100000] w-[92%] max-w-sm -translate-x-1/2"
        >
          <div
            className={`glass-elevated specular pointer-events-auto flex items-center gap-3 rounded-[24px] p-3 pr-2 ${
              isError ? "border-rose-300/35" : "border-sky-300/30"
            }`}
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${
                isError
                  ? "border-rose-300/30 bg-rose-400/15 text-rose-300"
                  : "border-sky-300/30 bg-sky-400/15 text-sky-300"
              }`}
            >
              {isError ? (
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              )}
            </div>

            <p className="flex-1 text-xs font-semibold leading-snug tracking-wide text-[var(--ink)]">
              {message}
            </p>

            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--ink-muted)] transition hover:bg-white/10 hover:text-white"
              aria-label="Tutup notifikasi"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
