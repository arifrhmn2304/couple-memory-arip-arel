// app/page.tsx
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import DashboardHeader from "@/components/DashboardHeader";
import MemoryFeed from "@/components/MemoryFeed";
import BucketList, { BucketItem } from "@/components/BucketList";
import MemoryMap from "@/components/MemoryMap";
import BottomNav from "@/components/BottomNav";
import Toast from "@/components/Toast";
import CalendarTimeline from "@/components/CalendarTimeLine";
import CameraHome from "@/components/CameraHome";
import { MemoryItem } from "@/components/AddMemoryModal";
import { supabase } from "@/lib/supabase";
import { deleteMemoryImage } from "@/lib/imageUpload";

interface DbMemoryRow {
  id: string;
  author: string;
  avatar: string;
  date: string;
  location: string;
  image_url: string;
  caption: string;
  lat: number | null;
  lng: number | null;
}

export default function Home() {
  const [activeTab, setActiveTab] = useState("feed");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [bucketItems, setBucketItems] = useState<BucketItem[]>([]);
  const [isAppReady, setIsAppReady] = useState(false);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Setiap pindah tab, halaman selalu mulai dari atas (kecuali kalender yang punya auto-scroll sendiri)
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [activeTab]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3000);
  }, []);

  const fetchAllData = useCallback(async () => {
    try {
      const [memRes, bucketRes] = await Promise.all([
        supabase
          .from("memories")
          .select("id, author, avatar, date, location, image_url, caption, lat, lng, created_at")
          .order("created_at", { ascending: false }),
        supabase
          .from("bucket_list")
          .select("id, title, category, completed, created_at")
          .order("created_at", { ascending: false }),
      ]);

      if (memRes.error) {
        console.error("Gagal memuat memories:", memRes.error.message);
      } else if (memRes.data) {
        const formattedMemories: MemoryItem[] = (memRes.data as DbMemoryRow[]).map((m) => ({
          id: m.id,
          author: m.author,
          avatar: m.avatar,
          date: m.date,
          location: m.location,
          imageUrl: m.image_url,
          caption: m.caption,
          lat: m.lat ?? undefined,
          lng: m.lng ?? undefined,
        }));
        setMemories(formattedMemories);
      }

      if (bucketRes.error) {
        console.error("Gagal memuat bucket_list:", bucketRes.error.message);
      } else if (bucketRes.data) {
        setBucketItems(bucketRes.data as BucketItem[]);
      }
    } catch (err) {
      console.error("Gagal sinkronisasi data:", err);
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.removeItem("our_memories_cache");
      window.localStorage.removeItem("our_bucket_cache");
    } catch {
      // ignore
    }

    let finished = false;
    const finishLoading = () => {
      if (!finished) {
        finished = true;
        setIsAppReady(true);
      }
    };

    // Batas tunggu maksimal 2 detik biar splash screen nggak nyangkut kalau jaringan lambat
    const safetyTimer = setTimeout(finishLoading, 2000);

    fetchAllData().finally(() => {
      clearTimeout(safetyTimer);
      finishLoading();
    });

    const scheduleRefresh = () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = setTimeout(() => {
        fetchAllData();
      }, 250);
    };

    const channel = supabase
      .channel("schema-db-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "memories" },
        scheduleRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bucket_list" },
        scheduleRefresh
      )
      .subscribe();

    return () => {
      finished = true;
      clearTimeout(safetyTimer);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      supabase.removeChannel(channel);
    };
  }, [fetchAllData]);

  const handleAddMemory = async (newMemory: MemoryItem): Promise<boolean> => {
    setMemories((prev) => [newMemory, ...prev]);

    const { error } = await supabase.from("memories").insert([
      {
        id: newMemory.id,
        author: newMemory.author,
        avatar: newMemory.avatar,
        date: newMemory.date,
        location: newMemory.location,
        image_url: newMemory.imageUrl,
        caption: newMemory.caption,
        lat: newMemory.lat ?? null,
        lng: newMemory.lng ?? null,
      },
    ]);

    if (error) {
      setMemories((prev) => prev.filter((item) => item.id !== newMemory.id));
      showToast("⚠️ Gagal menyimpan ke server.");
      return false;
    }

    showToast("✨ Memory indah kalian berhasil disimpan!");
    return true;
  };

  const handleDeleteMemory = async (id: string) => {
    const target = memories.find((item) => item.id === id);
    setMemories((prev) => prev.filter((item) => item.id !== id));

    const { error } = await supabase.from("memories").delete().eq("id", id);

    if (error) {
      if (target) {
        setMemories((prev) => (prev.some((m) => m.id === id) ? prev : [target, ...prev]));
      }
      showToast("⚠️ Gagal menghapus kenangan dari server.");
      return;
    }

    await deleteMemoryImage(target?.imageUrl);
    showToast("🗑️ Kenangan berhasil dihapus!");
  };

  const handleAddItem = async (newItem: BucketItem) => {
    setBucketItems((prev) => [newItem, ...prev]);

    const { error } = await supabase.from("bucket_list").insert([
      {
        id: newItem.id,
        title: newItem.title,
        category: newItem.category,
        completed: newItem.completed,
      },
    ]);

    if (error) {
      setBucketItems((prev) => prev.filter((item) => item.id !== newItem.id));
      showToast("⚠️ Gagal menyimpan impian ke server.");
      return;
    }

    showToast("🎯 Impian baru berhasil ditambahkan!");
  };

  const handleToggleItem = async (id: string) => {
    const targetItem = bucketItems.find((item) => item.id === id);
    if (!targetItem) return;

    const updatedStatus = !targetItem.completed;

    setBucketItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: updatedStatus } : item
      )
    );

    const { error } = await supabase
      .from("bucket_list")
      .update({ completed: updatedStatus })
      .eq("id", id);

    if (error) {
      setBucketItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, completed: targetItem.completed } : item
        )
      );
      showToast("⚠️ Gagal memperbarui status impian.");
    }
  };

  const handleDeleteItem = async (id: string) => {
    const target = bucketItems.find((item) => item.id === id);
    setBucketItems((prev) => prev.filter((item) => item.id !== id));

    const { error } = await supabase.from("bucket_list").delete().eq("id", id);

    if (error) {
      if (target) {
        setBucketItems((prev) => (prev.some((i) => i.id === id) ? prev : [target, ...prev]));
      }
      showToast("⚠️ Gagal menghapus impian dari server.");
      return;
    }

    showToast("🗑️ Impian berhasil dihapus!");
  };

  return (
    <main className="relative z-10 flex min-h-screen flex-col items-center overflow-x-hidden text-[var(--ink)]">
      {/* SPLASH SCREEN / ANIMASI PEMBUKA */}
      <AnimatePresence>
        {!isAppReady && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeInOut" }}
            className="splash-backdrop fixed inset-0 z-[99999] flex select-none flex-col items-center justify-center p-6"
          >
            <div className="relative flex flex-col items-center gap-6">
              <div
                className="loading-orb absolute h-36 w-36 rounded-full animate-pulse-zoom"
                aria-hidden="true"
              />

              <motion.div
                animate={{ scale: [1, 1.06, 1], rotate: [0, 2, -2, 0] }}
                transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
                className="glass-elevated specular relative z-10 h-24 w-24 overflow-hidden rounded-[30px] p-1.5"
              >
                <div className="h-full w-full overflow-hidden rounded-[24px] bg-[#0b1220]">
                  <img
                    src="/icon-512.png"
                    alt="Our Memories Logo"
                    className="h-full w-full object-cover"
                  />
                </div>
              </motion.div>

              <div className="z-10 space-y-2 text-center">
                <h1 className="text-aurora text-[13px] font-extrabold uppercase tracking-[0.42em]">
                  Our Memories
                </h1>
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--ink-muted)]">
                  Loading Our Story...
                </p>
                <div className="mx-auto mt-3 h-[3px] w-28 overflow-hidden rounded-full bg-white/10">
                  <span className="splash-progress block h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-sky-300 to-transparent" />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Toast message={toastMessage} onClose={() => setToastMessage(null)} />

      <div className="pb-nav-safe relative z-10 mx-auto flex min-h-screen w-full max-w-md flex-col px-4">
        <DashboardHeader />

        <div className="mt-2 flex w-full flex-1 flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.985 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="flex w-full flex-1 flex-col"
            >
              {activeTab === "home" && (
                <div className="my-auto flex w-full flex-1 flex-col items-center justify-center">
                  <CameraHome
                    memories={memories}
                    onAddMemory={handleAddMemory}
                    onNavigateTab={(tab) => setActiveTab(tab)}
                    onShowToast={showToast}
                  />
                </div>
              )}

              {activeTab === "feed" && (
                <MemoryFeed
                  memories={memories}
                  onDeleteMemory={handleDeleteMemory}
                  onShowToast={showToast}
                />
              )}

              {activeTab === "calendar" && (
                <CalendarTimeline
                  memories={memories}
                  onShowToast={showToast}
                />
              )}

              {activeTab === "bucket" && (
                <BucketList
                  items={bucketItems}
                  onAddItem={handleAddItem}
                  onToggleItem={handleToggleItem}
                  onDeleteItem={handleDeleteItem}
                />
              )}

              {activeTab === "map" && <MemoryMap memories={memories} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </main>
  );
}
