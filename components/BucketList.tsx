// components/BucketList.tsx
"use client";

import { useState } from "react";
import {
  Sparkles,
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  Utensils,
  Plane,
  Tv,
  ShoppingBag,
  Palette,
  AlertTriangle,
} from "lucide-react";

export interface BucketItem {
  id: string;
  title: string;
  category: "Kuliner" | "Jalan-jalan" | "Hiburan" | "Belanja" | "Kegiatan";
  completed: boolean;
}

interface BucketListProps {
  items?: BucketItem[];
  onAddItem?: (newItem: BucketItem) => void;
  onToggleItem?: (id: string) => void;
  onDeleteItem?: (id: string) => void;
}

const CATEGORY_META: {
  value: BucketItem["category"];
  icon: typeof Utensils;
  chip: string;
}[] = [
  {
    value: "Kuliner",
    icon: Utensils,
    chip: "border-amber-300/30 bg-amber-400/10 text-amber-100",
  },
  {
    value: "Jalan-jalan",
    icon: Plane,
    chip: "border-sky-300/30 bg-sky-400/10 text-sky-100",
  },
  {
    value: "Hiburan",
    icon: Tv,
    chip: "border-violet-300/30 bg-violet-400/10 text-violet-100",
  },
  {
    value: "Belanja",
    icon: ShoppingBag,
    chip: "border-emerald-300/30 bg-emerald-400/10 text-emerald-100",
  },
  {
    value: "Kegiatan",
    icon: Palette,
    chip: "border-indigo-300/30 bg-indigo-400/10 text-indigo-100",
  },
];

const getCategoryMeta = (category: BucketItem["category"]) =>
  CATEGORY_META.find((c) => c.value === category) ?? CATEGORY_META[0];

export default function BucketList({
  items = [],
  onAddItem,
  onToggleItem,
  onDeleteItem,
}: BucketListProps) {
  const [newTitle, setNewTitle] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<BucketItem["category"]>("Kuliner");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const safeItems = items || [];
  const completedCount = safeItems.filter((i) => i?.completed).length;
  const progress =
    safeItems.length > 0
      ? Math.round((completedCount / safeItems.length) * 100)
      : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newItem: BucketItem = {
      id: Date.now().toString(),
      title: newTitle.trim(),
      category: selectedCategory,
      completed: false,
    };

    if (onAddItem) onAddItem(newItem);
    setNewTitle("");
  };

  const handleConfirmDelete = () => {
    if (deleteId && onDeleteItem) {
      onDeleteItem(deleteId);
    }
    setDeleteId(null);
  };

  return (
    <div className="w-full space-y-4 pb-4">
      {/* HEADER HALAMAN */}
      <div className="flex items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="page-eyebrow">Rencana Berdua</p>
          <h1 className="page-title">To-Do List</h1>
          <p className="page-subtitle">
            Mimpi & rencana kencan yang mau kita wujudkan.
          </p>
        </div>
      </div>

      {/* KARTU PROGRES */}
      <div className="glass-shell specular relative overflow-hidden rounded-[30px] p-4">
        <div
          className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.25),transparent_70%)]"
          aria-hidden="true"
        />
        <div className="relative flex items-end justify-between gap-3">
          <div>
            <p className="section-label">Sudah Terwujud</p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold leading-none tracking-tight text-white tabular-nums">
                {completedCount}
              </span>
              <span className="text-sm font-bold text-[var(--ink-muted)] tabular-nums">
                / {safeItems.length}
              </span>
            </p>
          </div>
          <span className="badge-aurora px-2.5 py-1 text-[10px]">
            {progress}% selesai
          </span>
        </div>
        <div
          className="relative mt-3 h-2 w-full overflow-hidden rounded-full bg-white/[0.07]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-label="Progres rencana yang sudah terwujud"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-300 to-teal-300 transition-[width] duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* FORM TAMBAH IMPIAN */}
      <form
        onSubmit={handleSubmit}
        className="glass-panel specular space-y-3 rounded-[28px] p-4"
      >
        <label
          htmlFor="bucket-title"
          className="block text-[11px] font-bold text-[var(--ink-soft)]"
        >
          Tambah Impian Baru
        </label>
        <input
          id="bucket-title"
          type="text"
          placeholder="Contoh: coba cafe baru, jalan sore..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          className="field-base text-[13px]"
        />

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pilih kategori">
          {CATEGORY_META.map((cat) => {
            const Icon = cat.icon;
            const isActive = selectedCategory === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => setSelectedCategory(cat.value)}
                aria-pressed={isActive}
                className={`flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11px] font-bold transition active:scale-95 ${
                  isActive
                    ? "border-transparent bg-gradient-to-r from-sky-300 to-teal-300 text-[#041018] shadow-[0_8px_20px_-10px_rgba(56,189,248,0.8)]"
                    : "border-white/10 bg-white/[0.04] text-[var(--ink-muted)] hover:bg-white/[0.08] hover:text-[var(--ink)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {cat.value}
              </button>
            );
          })}
        </div>

        <button
          type="submit"
          disabled={!newTitle.trim()}
          className="btn-primary min-h-12 w-full px-4 text-xs"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Impian
        </button>
      </form>

      {/* DAFTAR IMPIAN */}
      <div className="space-y-2.5">
        {safeItems.length === 0 ? (
          <div className="glass-card flex flex-col items-center gap-2 rounded-[28px] border-dashed px-6 py-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-300/25 bg-sky-400/10 text-sky-200">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="text-[13px] font-bold text-white">
              Belum ada rencana di To-Do list
            </p>
            <p className="text-[11px] text-[var(--ink-muted)]">
              Yuk tulis wishlist kencan kita di atas!
            </p>
          </div>
        ) : (
          safeItems.map((item) => {
            const meta = getCategoryMeta(item.category);
            const Icon = meta.icon;
            const toggle = () => onToggleItem && onToggleItem(item.id);

            return (
              <div
                key={item.id}
                className="glass-list flex items-center gap-1.5 rounded-[22px] p-2 transition-colors"
              >
                <button
                  type="button"
                  onClick={toggle}
                  aria-label={
                    item.completed
                      ? `Tandai ${item.title} belum selesai`
                      : `Tandai ${item.title} selesai`
                  }
                  aria-pressed={item.completed}
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition active:scale-90"
                >
                  {item.completed ? (
                    <CheckCircle2
                      className="h-6 w-6 text-emerald-300"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="h-6 w-6 text-[var(--ink-faint)]"
                      aria-hidden="true"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={toggle}
                  className="min-w-0 flex-1 cursor-pointer py-1 text-left"
                >
                  <span
                    className={`block break-words text-[13px] font-semibold leading-snug ${
                      item.completed
                        ? "text-[var(--ink-muted)] line-through decoration-white/25"
                        : "text-[var(--ink)]"
                    }`}
                  >
                    {item.title}
                  </span>
                  <span
                    className={`mt-1.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-bold ${meta.chip}`}
                  >
                    <Icon className="h-2.5 w-2.5" aria-hidden="true" />
                    {item.category}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteId(item.id)}
                  aria-label={`Hapus ${item.title}`}
                  title="Hapus"
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--ink-faint)] transition hover:bg-rose-400/10 hover:text-rose-300 active:scale-90"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* MODAL KONFIRMASI HAPUS */}
      {deleteId && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#02040c]/75 p-4 backdrop-blur-md">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label="Hapus rencana ini"
            className="glass-elevated specular w-full max-w-xs space-y-4 rounded-[30px] p-5 text-center"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-300/35 bg-rose-400/15 text-rose-300">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-white">Hapus Rencana Ini?</h3>
              <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
                Impian atau to-do list ini akan dihapus dari daftar.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteId(null)}
                className="btn-ghost min-h-11 w-full px-3 text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="btn-danger min-h-11 w-full px-3 text-xs"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
