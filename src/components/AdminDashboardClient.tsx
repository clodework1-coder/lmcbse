"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  LogOut,
  Mail,
  Package,
  QrCode,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Upload,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { formatInr } from "@/data/products";
import {
  formatDuration,
  formatIstDateTime,
  getDelaySeverity,
} from "@/lib/order-helpers";
import {
  createSupabaseBrowserClient,
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";
import type {
  AdminOrderView,
  AdminProductRow,
  AdminRole,
  AdminStats,
  AdminUserProfile,
  OrderEventRecord,
  StoreSettings,
} from "@/lib/types";

interface AdminProps {
  admin: {
    userId: string;
    email: string;
    displayName: string;
    role: AdminRole;
  };
}

type TabKey = "orders" | "products" | "settings" | "staff";
type StatusFilter =
  | "all"
  | "pending"
  | "verified"
  | "rejected"
  | "failed_delivery";

const EMPTY_STATS: AdminStats = {
  totalOrders: 0,
  pendingPayments: 0,
  delayed15Count: 0,
  overdue30Count: 0,
  verifiedPayments: 0,
  deliveredPdfs: 0,
  rejectedOrders: 0,
  avgProcessingSeconds: null,
};

export function AdminDashboardClient({ admin }: AdminProps) {
  const router = useRouter();
  const isSuperAdmin = admin.role === "super_admin";

  const [tab, setTab] = useState<TabKey>("orders");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    isSuperAdmin ? "all" : "pending"
  );
  const [search, setSearch] = useState("");

  const [orders, setOrders] = useState<AdminOrderView[]>([]);
  const [stats, setStats] = useState<AdminStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [toast, setToast] = useState<{ type: "ok" | "err" | "info"; text: string } | null>(
    null
  );
  const [realtimeActive, setRealtimeActive] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const prevPendingIdsRef = useRef<Set<string> | null>(null);

  // Action modals
  const [approveOrder, setApproveOrder] = useState<AdminOrderView | null>(null);
  const [approveChecked, setApproveChecked] = useState(false);
  const [approveNote, setApproveNote] = useState("");
  const [rejectOrder, setRejectOrder] = useState<AdminOrderView | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [actionBusy, setActionBusy] = useState(false);

  // Details drawer
  const [detailOrder, setDetailOrder] = useState<AdminOrderView | null>(null);
  const [detailEvents, setDetailEvents] = useState<OrderEventRecord[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);

  // Super Admin Settings / Products / Staff state
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [envApproved, setEnvApproved] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [qrUploading, setQrUploading] = useState(false);

  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [productEdits, setProductEdits] = useState<Record<string, { price_inr: string; active: boolean }>>({});
  const [productSavingId, setProductSavingId] = useState<string | null>(null);

  const [staff, setStaff] = useState<AdminUserProfile[]>([]);
  const [newStaffEmail, setNewStaffEmail] = useState("");
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffPassword, setNewStaffPassword] = useState("");
  const [newStaffRole, setNewStaffRole] = useState<AdminRole>("verifier");
  const [staffCreating, setStaffCreating] = useState(false);

  const showToast = useCallback(
    (type: "ok" | "err" | "info", text: string) => {
      setToast({ type, text });
      window.setTimeout(() => {
        setToast((cur) => (cur?.text === text ? null : cur));
      }, 4500);
    },
    []
  );

  const fetchOrders = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      try {
        const params = new URLSearchParams({ status: statusFilter });
        if (search.trim()) params.set("q", search.trim());
        const res = await fetch(`/api/admin/orders?${params.toString()}`, {
          cache: "no-store",
        });

        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        const data = (await res.json()) as {
          orders?: AdminOrderView[];
          stats?: AdminStats;
          serverNowIso?: string;
          error?: string;
        };

        if (!res.ok || !data.orders || !data.stats) {
          if (!silent) showToast("err", data.error || "Failed to load orders.");
          return;
        }

        // Detect brand-new incoming pending orders for live notification alert
        const currentPendingIds = new Set(
          data.orders
            .filter((o) => o.status === "pending_verification")
            .map((o) => o.id)
        );

        if (prevPendingIdsRef.current !== null) {
          let newCount = 0;
          currentPendingIds.forEach((id) => {
            if (!prevPendingIdsRef.current?.has(id)) newCount += 1;
          });
          if (newCount > 0) {
            const msg =
              newCount === 1
                ? "New pending UPI payment received!"
                : `${newCount} new pending UPI payments received!`;
            showToast("info", msg);
            if (
              notificationsEnabled &&
              typeof Notification !== "undefined" &&
              Notification.permission === "granted"
            ) {
              new Notification("LastMinuteCBSE Admin", { body: msg });
            }
          }
        }
        prevPendingIdsRef.current = currentPendingIds;

        setOrders(data.orders);
        setStats(data.stats);
        if (data.serverNowIso) {
          setNowMs(new Date(data.serverNowIso).getTime());
        }
        setLastUpdated(
          new Intl.DateTimeFormat("en-IN", {
            timeZone: "Asia/Kolkata",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true,
          }).format(new Date())
        );
      } catch {
        if (!silent) showToast("err", "Network error loading orders.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [statusFilter, search, router, showToast, notificationsEnabled]
  );

  const fetchSettings = useCallback(async () => {
    if (!isSuperAdmin) return;
    const res = await fetch("/api/admin/settings", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        settings: StoreSettings;
        envApproved: boolean;
      };
      setSettings(data.settings);
      setEnvApproved(data.envApproved);
    }
  }, [isSuperAdmin]);

  const fetchProducts = useCallback(async () => {
    if (!isSuperAdmin) return;
    const res = await fetch("/api/admin/products", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { products: AdminProductRow[] };
      setProducts(data.products);
      const map: Record<string, { price_inr: string; active: boolean }> = {};
      for (const p of data.products) {
        map[p.id] = { price_inr: String(p.price_inr), active: p.active };
      }
      setProductEdits(map);
    }
  }, [isSuperAdmin]);

  const fetchStaff = useCallback(async () => {
    if (!isSuperAdmin) return;
    const res = await fetch("/api/admin/staff", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { staff: AdminUserProfile[] };
      setStaff(data.staff);
    }
  }, [isSuperAdmin]);

  // Initial load & filter updates
  useEffect(() => {
    fetchOrders(false);
  }, [fetchOrders]);

  useEffect(() => {
    if (isSuperAdmin && tab === "settings") fetchSettings();
    if (isSuperAdmin && tab === "products") fetchProducts();
    if (isSuperAdmin && tab === "staff") fetchStaff();
  }, [isSuperAdmin, tab, fetchSettings, fetchProducts, fetchStaff]);

  // Update browser tab title with live pending count
  useEffect(() => {
    if (stats.pendingPayments > 0) {
      document.title = `(${stats.pendingPayments}) Pending • LastMinuteCBSE Admin`;
    } else {
      document.title = "Admin Dashboard • LastMinuteCBSE";
    }
  }, [stats.pendingPayments]);

  // Live ticking clock every 15s for delayed/overdue order escalation badges
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  // Real-time subscription on zero-PII order_pings + 10-second polling fallback
  useEffect(() => {
    const poll = window.setInterval(() => fetchOrders(true), 10_000);

    let cleanupChannel: (() => void) | undefined;
    if (isSupabaseBrowserConfigured()) {
      try {
        const supabase = createSupabaseBrowserClient();
        const channel = supabase
          .channel("lmc-order-pings")
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "order_pings" },
            () => {
              fetchOrders(true);
            }
          )
          .subscribe((status) => {
            setRealtimeActive(status === "SUBSCRIBED");
          });

        cleanupChannel = () => {
          supabase.removeChannel(channel);
        };
      } catch {
        setRealtimeActive(false);
      }
    }

    return () => {
      window.clearInterval(poll);
      cleanupChannel?.();
    };
  }, [fetchOrders]);

  const handleToggleBrowserNotifications = async () => {
    if (typeof Notification === "undefined") {
      showToast("err", "Browser notifications are not supported on this device.");
      return;
    }
    if (Notification.permission === "granted") {
      setNotificationsEnabled((v) => !v);
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      setNotificationsEnabled(true);
      showToast("ok", "Desktop alerts enabled for incoming orders.");
    } else {
      showToast("err", "Notification permission was denied.");
    }
  };

  const openDetails = async (order: AdminOrderView) => {
    setDetailOrder(order);
    setEventsLoading(true);
    setDetailEvents([]);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/events`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { events: OrderEventRecord[] };
        setDetailEvents(data.events);
      }
    } finally {
      setEventsLoading(false);
    }
  };

  const handleApproveSubmit = async () => {
    if (!approveOrder || !approveChecked) return;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/admin/orders/${approveOrder.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmManualCheck: true,
          adminNote: approveNote.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        delivery?: { status: string; error?: string };
      };
      if (!res.ok) {
        showToast("err", data.error || "Could not approve order.");
        setApproveOrder(null);
        fetchOrders(true);
        return;
      }

      if (data.delivery?.status === "sent") {
        showToast("ok", `Order ${approveOrder.order_code} verified & PDF emailed!`);
      } else {
        showToast(
          "info",
          `Order ${approveOrder.order_code} verified, but PDF email failed. Retry via Resend PDF.`
        );
      }
      setApproveOrder(null);
      setApproveChecked(false);
      setApproveNote("");
      fetchOrders(true);
    } catch {
      showToast("err", "Network error while approving order.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleRejectSubmit = async () => {
    if (!rejectOrder) return;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/admin/orders/${rejectOrder.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminNote: rejectNote.trim() || undefined }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        showToast("err", data.error || "Could not reject order.");
      } else {
        showToast("ok", `Order ${rejectOrder.order_code} marked rejected.`);
      }
      setRejectOrder(null);
      setRejectNote("");
      fetchOrders(true);
    } catch {
      showToast("err", "Network error while rejecting order.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleResendPdf = async (order: AdminOrderView) => {
    setActionBusy(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/resend`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        delivery?: { status: string; error?: string };
        error?: string;
      };
      if (res.ok && data.ok) {
        showToast("ok", `Fresh PDF link sent for ${order.order_code}.`);
      } else {
        showToast(
          "err",
          data.delivery?.error || data.error || "Failed to resend PDF email."
        );
      }
      fetchOrders(true);
    } catch {
      showToast("err", "Network error resending PDF.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSettingsSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verification_eta: settings.verification_eta,
          live_payments_enabled: settings.live_payments_enabled,
          upi_id: settings.upi_id,
          upi_recipient_name: settings.upi_recipient_name,
          upi_qr_image_url: settings.upi_qr_image_url,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        settings?: StoreSettings;
        envApproved?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        showToast("err", data.error || "Failed to save settings.");
      } else {
        if (data.settings) setSettings(data.settings);
        if (typeof data.envApproved === "boolean") setEnvApproved(data.envApproved);
        showToast("ok", "Payment settings saved.");
      }
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQrUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/settings/qr", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        qrImageUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.qrImageUrl) {
        showToast("err", data.error || "Failed to upload QR code.");
      } else {
        setSettings((cur) =>
          cur ? { ...cur, upi_qr_image_url: data.qrImageUrl! } : cur
        );
        showToast("ok", "Original unmodified QR code uploaded.");
      }
    } finally {
      setQrUploading(false);
      e.target.value = "";
    }
  };

  const handleSaveProduct = async (productId: string) => {
    const edit = productEdits[productId];
    if (!edit) return;
    const price = Number.parseInt(edit.price_inr, 10);
    if (!Number.isFinite(price) || price < 1) {
      showToast("err", "Enter a valid positive INR price.");
      return;
    }
    setProductSavingId(productId);
    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: productId,
          price_inr: price,
          active: edit.active,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        showToast("err", data.error || "Failed to update product.");
      } else {
        showToast("ok", "Product pricing updated live.");
        fetchProducts();
      }
    } finally {
      setProductSavingId(null);
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffCreating(true);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: newStaffEmail.trim().toLowerCase(),
          displayName: newStaffName.trim(),
          password: newStaffPassword,
          role: newStaffRole,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        showToast("err", data.error || "Failed to add staff member.");
      } else {
        showToast("ok", `Added ${newStaffName.trim()} (${newStaffRole}).`);
        setNewStaffEmail("");
        setNewStaffName("");
        setNewStaffPassword("");
        setNewStaffRole("verifier");
        fetchStaff();
      }
    } finally {
      setStaffCreating(false);
    }
  };

  const handleToggleStaffActive = async (member: AdminUserProfile) => {
    const res = await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: member.user_id,
        active: !member.active,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      showToast("err", data.error || "Could not update staff status.");
    } else {
      showToast("ok", `${member.display_name} updated.`);
      fetchStaff();
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  const computedAlerts = useMemo(() => {
    let delayed = 0;
    let overdue = 0;
    for (const o of orders) {
      if (o.status !== "pending_verification") continue;
      const { severity } = getDelaySeverity(o.created_at, nowMs);
      if (severity === "overdue") overdue += 1;
      else if (severity === "delayed") delayed += 1;
    }
    return { delayed: Math.max(delayed, stats.delayed15Count), overdue: Math.max(overdue, stats.overdue30Count) };
  }, [orders, nowMs, stats.delayed15Count, stats.overdue30Count]);

  const filterTabs: { key: StatusFilter; label: string }[] = isSuperAdmin
    ? [
        { key: "all", label: "All" },
        { key: "pending", label: "Pending" },
        { key: "verified", label: "Verified" },
        { key: "rejected", label: "Rejected" },
        { key: "failed_delivery", label: "Failed Delivery" },
      ]
    : [
        { key: "pending", label: "Pending Queue" },
        { key: "all", label: "Queue + My Processed" },
      ];

  return (
    <div className="min-h-dvh bg-[#F8F9F6] text-[#192822]">
      {/* Toast Notification */}
      {toast ? (
        <div
          role="status"
          className={`fixed right-4 top-4 z-[80] flex max-w-[360px] items-center gap-2.5 rounded-[14px] px-4 py-3 text-[13px] font-semibold shadow-lg ${
            toast.type === "ok"
              ? "bg-[#29483F] text-white"
              : toast.type === "err"
              ? "bg-rose-700 text-white"
              : "bg-amber-100 text-amber-950 ring-1 ring-amber-300"
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 opacity-75 hover:opacity-100"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 border-b border-[#192822]/[0.07] bg-white/92 backdrop-blur-md">
        <div className="mx-auto flex h-[64px] max-w-[1280px] items-center justify-between gap-3 px-4 md:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="text-[15.5px] font-extrabold tracking-[-0.025em] text-[#192822] shrink-0"
            >
              LastMinuteCBSE
            </Link>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.06em] ${
                isSuperAdmin
                  ? "bg-[#29483F] text-[#E8F875]"
                  : "bg-[#EBF2ED] text-[#29483F]"
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              {isSuperAdmin ? "Super Admin" : "Payment Verifier"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span
              title={realtimeActive ? "Supabase Realtime active" : "Auto-refresh every 10s"}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#F8F9F6] px-2.5 py-1 text-[11px] font-semibold text-[#52655D]"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  realtimeActive ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {realtimeActive ? "Live" : "Polling"} {lastUpdated ? `• ${lastUpdated}` : ""}
            </span>

            <button
              type="button"
              onClick={handleToggleBrowserNotifications}
              title="Toggle browser notifications"
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                notificationsEnabled
                  ? "border-[#29483F] bg-[#29483F] text-[#E8F875]"
                  : "border-[#192822]/[0.1] bg-white text-[#192822] hover:bg-[#F5F1E8]"
              }`}
            >
              {notificationsEnabled ? (
                <BellRing className="h-4 w-4" />
              ) : (
                <Bell className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => fetchOrders(false)}
              disabled={refreshing}
              title="Refresh orders"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#192822]/[0.1] bg-white text-[#192822] hover:bg-[#F5F1E8]"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#192822]/[0.1] bg-white px-3 text-[12px] font-semibold text-[#192822] hover:bg-[#F5F1E8]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 py-5 md:px-6 md:py-7">
        {/* Welcome + Delayed Alerts Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[20px] md:text-[24px] font-extrabold tracking-[-0.025em] text-[#192822]">
              {isSuperAdmin ? "Operations Dashboard" : "Verification Queue"}
            </h1>
            <p className="text-[12.5px] text-[#52655D]">
              Signed in as <strong className="text-[#192822]">{admin.displayName}</strong> • Always verify incoming funds in your UPI app before approving.
            </p>
          </div>

          {computedAlerts.overdue > 0 || computedAlerts.delayed > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {computedAlerts.overdue > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-3 py-1.5 text-[12px] font-bold text-rose-800">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {computedAlerts.overdue} Overdue (&gt;30m)
                </span>
              ) : null}
              {computedAlerts.delayed > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-[12px] font-bold text-amber-900">
                  <Clock className="h-3.5 w-3.5" />
                  {computedAlerts.delayed} Delayed (&gt;15m)
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Navigation Tabs (Super Admin gets full suite; Verifier gets Orders only) */}
        <nav className="mt-5 flex flex-wrap gap-2 border-b border-[#192822]/[0.07] pb-3">
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors ${
              tab === "orders"
                ? "bg-[#29483F] text-white"
                : "bg-white text-[#52655D] ring-1 ring-[#192822]/[0.08] hover:text-[#192822]"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Orders ({stats.pendingPayments} pending)
          </button>

          {isSuperAdmin ? (
            <>
              <button
                type="button"
                onClick={() => setTab("products")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors ${
                  tab === "products"
                    ? "bg-[#29483F] text-white"
                    : "bg-white text-[#52655D] ring-1 ring-[#192822]/[0.08] hover:text-[#192822]"
                }`}
              >
                <Package className="h-3.5 w-3.5" />
                Products & Pricing
              </button>
              <button
                type="button"
                onClick={() => setTab("settings")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors ${
                  tab === "settings"
                    ? "bg-[#29483F] text-white"
                    : "bg-white text-[#52655D] ring-1 ring-[#192822]/[0.08] hover:text-[#192822]"
                }`}
              >
                <QrCode className="h-3.5 w-3.5" />
                QR & Settings
              </button>
              <button
                type="button"
                onClick={() => setTab("staff")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors ${
                  tab === "staff"
                    ? "bg-[#29483F] text-white"
                    : "bg-white text-[#52655D] ring-1 ring-[#192822]/[0.08] hover:text-[#192822]"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Verification Staff
              </button>
            </>
          ) : null}
        </nav>

        {/* ---------------- ORDERS TAB ---------------- */}
        {tab === "orders" ? (
          <div className="mt-5 space-y-5">
            {/* Statistics Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <StatCard label="Total Orders" value={String(stats.totalOrders)} />
              <StatCard
                label="Pending Payments"
                value={String(stats.pendingPayments)}
                tone={
                  computedAlerts.overdue > 0
                    ? "red"
                    : computedAlerts.delayed > 0
                    ? "amber"
                    : "default"
                }
              />
              <StatCard
                label="Verified Payments"
                value={String(stats.verifiedPayments)}
                tone="green"
              />
              {isSuperAdmin ? (
                <StatCard
                  label="Verified Revenue"
                  value={formatInr(stats.totalVerifiedRevenue ?? 0)}
                  tone="green"
                />
              ) : (
                <StatCard
                  label="Overdue (>30m)"
                  value={String(computedAlerts.overdue)}
                  tone={computedAlerts.overdue > 0 ? "red" : "default"}
                />
              )}
              <StatCard
                label="Delivered PDFs"
                value={String(stats.deliveredPdfs)}
              />
              <StatCard
                label="Rejected Orders"
                value={String(stats.rejectedOrders)}
              />
            </div>

            {stats.avgProcessingSeconds !== null ? (
              <p className="text-[12px] font-medium text-[#52655D]">
                Average verification processing time:{" "}
                <strong className="text-[#192822]">
                  {formatDuration(stats.avgProcessingSeconds)}
                </strong>
              </p>
            ) : null}

            {/* Filters + Search */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {filterTabs.map((ft) => (
                  <button
                    key={ft.key}
                    type="button"
                    onClick={() => setStatusFilter(ft.key)}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                      statusFilter === ft.key
                        ? "bg-[#192822] text-white"
                        : "bg-white text-[#52655D] ring-1 ring-[#192822]/[0.08] hover:text-[#192822]"
                    }`}
                  >
                    {ft.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-[270px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78988E]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    isSuperAdmin
                      ? "Search Order ID, name, email, UTR…"
                      : "Search Order ID, name, UTR…"
                  }
                  className="h-[40px] w-full rounded-[12px] border border-[#192822]/[0.1] bg-white pl-9 pr-3 text-[13px] focus:border-[#29483F] focus:outline-none focus:ring-2 focus:ring-[#29483F]/15"
                />
              </div>
            </div>

            {/* Order Management Table */}
            <div className="overflow-hidden rounded-[20px] bg-white shadow-[0_12px_32px_-18px_rgba(25,40,34,0.14)] ring-1 ring-[#192822]/[0.05]">
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-16 text-[13.5px] text-[#78988E]">
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  <span>Loading orders…</span>
                </div>
              ) : orders.length === 0 ? (
                <div className="py-16 text-center px-4">
                  <p className="text-[14.5px] font-semibold text-[#192822]">
                    No orders found
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#78988E]">
                    Real customer UPI submissions will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[920px] border-collapse text-left text-[12.5px]">
                    <thead className="border-b border-[#192822]/[0.07] bg-[#F8F9F6] text-[11px] font-bold uppercase tracking-[0.06em] text-[#52655D]">
                      <tr>
                        <th className="px-4 py-3">Order ID</th>
                        <th className="px-3 py-3">Name</th>
                        {isSuperAdmin ? <th className="px-3 py-3">Email</th> : null}
                        <th className="px-3 py-3">UTR</th>
                        <th className="px-3 py-3">Amount</th>
                        <th className="px-3 py-3">Date &amp; Time (IST)</th>
                        <th className="px-3 py-3">Wait / Processing</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#192822]/[0.06]">
                      {orders.map((order) => {
                        const dt = formatIstDateTime(order.created_at);
                        const isPending = order.status === "pending_verification";
                        const delay = isPending
                          ? getDelaySeverity(order.created_at, nowMs)
                          : null;

                        const rowBg =
                          delay?.severity === "overdue"
                            ? "bg-rose-50/85"
                            : delay?.severity === "delayed"
                            ? "bg-amber-50/80"
                            : "hover:bg-[#F8F9F6]/65";

                        return (
                          <tr key={order.id} className={`transition-colors ${rowBg}`}>
                            <td className="px-4 py-3 font-mono font-bold text-[#192822] whitespace-nowrap">
                              {order.order_code}
                            </td>
                            <td className="px-3 py-3 font-medium text-[#192822]">
                              {order.customer_name}
                            </td>
                            {isSuperAdmin ? (
                              <td className="px-3 py-3 text-[#52655D]">
                                {order.customer_email || "—"}
                              </td>
                            ) : null}
                            <td className="px-3 py-3 font-mono font-semibold text-[#192822] whitespace-nowrap">
                              {order.utr}
                            </td>
                            <td className="px-3 py-3 font-bold tabular-nums text-[#192822] whitespace-nowrap">
                              {formatInr(order.amount_inr)}
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap text-[#52655D]">
                              <div>{dt.date}</div>
                              <div className="text-[11px] text-[#78988E]">
                                {dt.time}
                              </div>
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              {isPending && delay ? (
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                    delay.severity === "overdue"
                                      ? "bg-rose-200/90 text-rose-950"
                                      : delay.severity === "delayed"
                                      ? "bg-amber-200/90 text-amber-950"
                                      : "bg-[#EBF2ED] text-[#29483F]"
                                  }`}
                                >
                                  {delay.severity === "overdue" ? (
                                    <AlertTriangle className="h-3 w-3" />
                                  ) : (
                                    <Clock className="h-3 w-3" />
                                  )}
                                  {delay.severity === "overdue"
                                    ? `Overdue • ${delay.elapsedMinutes}m`
                                    : delay.severity === "delayed"
                                    ? `Delayed • ${delay.elapsedMinutes}m`
                                    : `Waiting ${delay.elapsedMinutes}m`}
                                </span>
                              ) : (
                                <span className="font-medium text-[#52655D]">
                                  {formatDuration(order.processing_seconds)}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <StatusPill order={order} />
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {isPending ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setApproveOrder(order);
                                        setApproveChecked(false);
                                        setApproveNote("");
                                      }}
                                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[9px] bg-[#29483F] px-2.5 text-[11.5px] font-semibold text-white hover:bg-[#203932]"
                                    >
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      Verify &amp; Approve
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRejectOrder(order);
                                        setRejectNote("");
                                      }}
                                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[9px] border border-rose-200 bg-white px-2.5 text-[11.5px] font-semibold text-rose-700 hover:bg-rose-50"
                                    >
                                      <XCircle className="h-3.5 w-3.5" />
                                      Reject
                                    </button>
                                  </>
                                ) : null}

                                {isSuperAdmin && order.status === "verified" ? (
                                  <button
                                    type="button"
                                    disabled={actionBusy}
                                    onClick={() => handleResendPdf(order)}
                                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[9px] border border-[#29483F]/20 bg-white px-2.5 text-[11.5px] font-semibold text-[#29483F] hover:bg-[#EBF2ED] disabled:opacity-50"
                                  >
                                    <Send className="h-3 w-3" />
                                    Resend PDF
                                  </button>
                                ) : null}

                                <button
                                  type="button"
                                  onClick={() => openDetails(order)}
                                  title="View Order Details"
                                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[9px] border border-[#192822]/[0.1] bg-white px-2.5 text-[11.5px] font-semibold text-[#192822] hover:bg-[#F5F1E8]"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Details
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {/* ---------------- PRODUCTS TAB (SUPER ADMIN ONLY) ---------------- */}
        {tab === "products" && isSuperAdmin ? (
          <div className="mt-5 space-y-4">
            {products.length === 0 ? (
              <div className="rounded-[20px] bg-white p-8 text-center text-[13.5px] text-[#78988E]">
                No products loaded yet. Ensure `supabase/schema.sql` has been executed.
              </div>
            ) : (
              products.map((p) => {
                const edit = productEdits[p.id] ?? {
                  price_inr: String(p.price_inr),
                  active: p.active,
                };
                return (
                  <div
                    key={p.id}
                    className="flex flex-col gap-4 rounded-[20px] bg-white p-5 shadow-[0_12px_32px_-18px_rgba(25,40,34,0.14)] ring-1 ring-[#192822]/[0.05] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-mono text-[11px] font-semibold text-[#78988E]">
                        {p.id}
                      </p>
                      <h2 className="mt-0.5 text-[17px] font-bold text-[#192822]">
                        {p.checkout_title}
                      </h2>
                      <p className="text-[12.5px] text-[#52655D]">
                        {p.metadata} • Private storage key:{" "}
                        <code className="rounded bg-[#F8F9F6] px-1 font-mono text-[11.5px]">
                          {p.storage_path}
                        </code>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div>
                        <label className="block text-[10.5px] font-bold uppercase text-[#78988E]">
                          Price (INR)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={edit.price_inr}
                          onChange={(e) =>
                            setProductEdits((cur) => ({
                              ...cur,
                              [p.id]: { ...edit, price_inr: e.target.value },
                            }))
                          }
                          className="mt-1 h-[40px] w-[104px] rounded-[10px] border border-[#192822]/[0.14] bg-[#F8F9F6] px-3 font-bold tabular-nums focus:border-[#29483F] focus:outline-none"
                        />
                      </div>

                      <label className="mt-4 flex items-center gap-2 text-[13px] font-semibold">
                        <input
                          type="checkbox"
                          checked={edit.active}
                          onChange={(e) =>
                            setProductEdits((cur) => ({
                              ...cur,
                              [p.id]: { ...edit, active: e.target.checked },
                            }))
                          }
                          className="h-4 w-4 accent-[#29483F]"
                        />
                        Active
                      </label>

                      <button
                        type="button"
                        disabled={productSavingId === p.id}
                        onClick={() => handleSaveProduct(p.id)}
                        className="mt-4 h-[40px] cursor-pointer rounded-[11px] bg-[#29483F] px-5 text-[13px] font-semibold text-white hover:bg-[#203932] disabled:opacity-50"
                      >
                        {productSavingId === p.id ? "Saving…" : "Save Price"}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : null}

        {/* ---------------- QR & SETTINGS TAB (SUPER ADMIN ONLY) ---------------- */}
        {tab === "settings" && isSuperAdmin ? (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1.15fr_0.85fr]">
            <form
              onSubmit={handleSaveSettings}
              className="space-y-4 rounded-[22px] bg-white p-6 shadow-[0_12px_32px_-18px_rgba(25,40,34,0.14)] ring-1 ring-[#192822]/[0.05]"
            >
              <h2 className="text-[17px] font-bold text-[#192822]">
                Payment &amp; Verification Settings
              </h2>

              {!envApproved ? (
                <div className="flex items-start gap-2.5 rounded-[14px] border border-amber-300 bg-amber-50 px-4 py-3 text-[12.5px] text-amber-950">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>
                    Environment gate is locked OFF. After confirming your business UPI QR approval, set both{" "}
                    <code className="font-mono font-semibold">NEXT_PUBLIC_PAYMENTS_ENABLED=true</code> and{" "}
                    <code className="font-mono font-semibold">UPI_PAYMENTS_APPROVED=true</code> in your server environment.
                  </span>
                </div>
              ) : null}

              <div>
                <label className="block text-[12.5px] font-semibold">
                  UPI ID
                </label>
                <input
                  type="text"
                  value={settings?.upi_id ?? ""}
                  onChange={(e) =>
                    setSettings((s) => (s ? { ...s, upi_id: e.target.value } : s))
                  }
                  placeholder="yourbusiness@okaxis"
                  className="mt-1 h-[44px] w-full rounded-[12px] border border-[#192822]/[0.14] bg-[#F8F9F6] px-3.5 font-mono text-[13.5px] focus:border-[#29483F] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-semibold">
                  Verified Recipient Name
                </label>
                <input
                  type="text"
                  value={settings?.upi_recipient_name ?? ""}
                  onChange={(e) =>
                    setSettings((s) =>
                      s ? { ...s, upi_recipient_name: e.target.value } : s
                    )
                  }
                  placeholder="LastMinuteCBSE"
                  className="mt-1 h-[44px] w-full rounded-[12px] border border-[#192822]/[0.14] bg-[#F8F9F6] px-3.5 text-[13.5px] focus:border-[#29483F] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-semibold">
                  Estimated Verification Time
                </label>
                <input
                  type="text"
                  value={settings?.verification_eta ?? "15–30 minutes"}
                  onChange={(e) =>
                    setSettings((s) =>
                      s ? { ...s, verification_eta: e.target.value } : s
                    )
                  }
                  className="mt-1 h-[44px] w-full rounded-[12px] border border-[#192822]/[0.14] bg-[#F8F9F6] px-3.5 text-[13.5px] focus:border-[#29483F] focus:outline-none"
                />
              </div>

              <label className="flex items-start gap-3 rounded-[14px] bg-[#F8F9F6] p-3.5 ring-1 ring-[#192822]/[0.06]">
                <input
                  type="checkbox"
                  checked={Boolean(settings?.live_payments_enabled)}
                  onChange={(e) =>
                    setSettings((s) =>
                      s
                        ? { ...s, live_payments_enabled: e.target.checked }
                        : s
                    )
                  }
                  className="mt-0.5 h-4 w-4 accent-[#29483F]"
                />
                <span className="text-[12.5px]">
                  <strong className="block text-[#192822]">
                    Enable live payments (database toggle)
                  </strong>
                  <span className="text-[#52655D]">
                    Only turn this on after confirming your UPI QR is approved for business collections.
                  </span>
                </span>
              </label>

              <button
                type="submit"
                disabled={settingsSaving || !settings}
                className="h-[46px] cursor-pointer rounded-[12px] bg-[#29483F] px-6 text-[14px] font-semibold text-white hover:bg-[#203932] disabled:opacity-50"
              >
                {settingsSaving ? "Saving…" : "Save Settings"}
              </button>
            </form>

            {/* Unmodified Original QR Upload */}
            <div className="rounded-[22px] bg-white p-6 shadow-[0_12px_32px_-18px_rgba(25,40,34,0.14)] ring-1 ring-[#192822]/[0.05]">
              <h2 className="text-[17px] font-bold text-[#192822]">
                Original UPI QR Code
              </h2>
              <p className="mt-1 text-[12.5px] text-[#52655D]">
                Uploaded files are stored raw without resizing, cropping, or re-encoding so every QR module remains crisp and unmodified.
              </p>

              <div className="mt-4 flex min-h-[220px] items-center justify-center rounded-[16px] bg-[#F8F9F6] p-4 ring-1 ring-[#192822]/[0.06]">
                {settings?.upi_qr_image_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={settings.upi_qr_image_url}
                    alt="Current UPI QR code"
                    className="h-auto w-[200px] max-w-full rounded-lg bg-white p-2 shadow-sm"
                  />
                ) : (
                  <p className="text-[12.5px] text-[#78988E]">No QR uploaded yet.</p>
                )}
              </div>

              <label className="mt-4 flex h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-[#29483F]/25 bg-[#EBF2ED] text-[13.5px] font-semibold text-[#29483F] hover:bg-[#DEE9E1]">
                <Upload className="h-4 w-4" />
                <span>{qrUploading ? "Uploading…" : "Upload Original QR Image"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleQrUpload}
                  disabled={qrUploading}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        ) : null}

        {/* ---------------- STAFF TAB (SUPER ADMIN ONLY) ---------------- */}
        {tab === "staff" && isSuperAdmin ? (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="overflow-hidden rounded-[22px] bg-white shadow-[0_12px_32px_-18px_rgba(25,40,34,0.14)] ring-1 ring-[#192822]/[0.05]">
              <div className="border-b border-[#192822]/[0.07] px-5 py-4">
                <h2 className="text-[16.5px] font-bold text-[#192822]">
                  Admin &amp; Verification Team
                </h2>
              </div>
              <div className="divide-y divide-[#192822]/[0.06]">
                {staff.map((m) => (
                  <div
                    key={m.user_id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div>
                      <p className="text-[14px] font-bold text-[#192822]">
                        {m.display_name}{" "}
                        <span
                          className={`ml-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            m.role === "super_admin"
                              ? "bg-[#29483F] text-[#E8F875]"
                              : "bg-[#EBF2ED] text-[#29483F]"
                          }`}
                        >
                          {m.role === "super_admin" ? "Super Admin" : "Verifier"}
                        </span>
                      </p>
                      <p className="text-[12px] text-[#52655D]">{m.email}</p>
                    </div>
                    {m.user_id !== admin.userId ? (
                      <button
                        type="button"
                        onClick={() => handleToggleStaffActive(m)}
                        className={`cursor-pointer rounded-full px-3 py-1 text-[11.5px] font-semibold ring-1 ${
                          m.active
                            ? "bg-white text-rose-700 ring-rose-200 hover:bg-rose-50"
                            : "bg-[#EBF2ED] text-[#29483F] ring-[#29483F]/20"
                        }`}
                      >
                        {m.active ? "Deactivate" : "Reactivate"}
                      </button>
                    ) : (
                      <span className="text-[11px] font-semibold text-[#78988E]">
                        You
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleCreateStaff}
              className="space-y-3.5 rounded-[22px] bg-white p-5 shadow-[0_12px_32px_-18px_rgba(25,40,34,0.14)] ring-1 ring-[#192822]/[0.05]"
            >
              <div className="flex items-center gap-2">
                <UserPlus className="h-4.5 w-4.5 text-[#29483F]" />
                <h2 className="text-[16px] font-bold text-[#192822]">
                  Add Verification Staff
                </h2>
              </div>
              <p className="text-[12px] text-[#52655D]">
                Payment Verifiers can only inspect pending UTRs/amounts and approve or reject. Customer emails, pricing, QR codes, and settings are blocked server-side.
              </p>

              <input
                type="text"
                required
                placeholder="Display name"
                value={newStaffName}
                onChange={(e) => setNewStaffName(e.target.value)}
                className="h-[42px] w-full rounded-[11px] border border-[#192822]/[0.14] bg-[#F8F9F6] px-3 text-[13.5px] focus:border-[#29483F] focus:outline-none"
              />
              <input
                type="email"
                required
                placeholder="staff@example.com"
                value={newStaffEmail}
                onChange={(e) => setNewStaffEmail(e.target.value)}
                className="h-[42px] w-full rounded-[11px] border border-[#192822]/[0.14] bg-[#F8F9F6] px-3 text-[13.5px] focus:border-[#29483F] focus:outline-none"
              />
              <input
                type="password"
                required
                minLength={10}
                placeholder="Password (min 10 chars)"
                value={newStaffPassword}
                onChange={(e) => setNewStaffPassword(e.target.value)}
                className="h-[42px] w-full rounded-[11px] border border-[#192822]/[0.14] bg-[#F8F9F6] px-3 text-[13.5px] focus:border-[#29483F] focus:outline-none"
              />
              <select
                value={newStaffRole}
                onChange={(e) => setNewStaffRole(e.target.value as AdminRole)}
                className="h-[42px] w-full rounded-[11px] border border-[#192822]/[0.14] bg-[#F8F9F6] px-3 text-[13.5px] focus:border-[#29483F] focus:outline-none"
              >
                <option value="verifier">Payment Verifier (Restricted)</option>
                <option value="super_admin">Super Admin (Full Access)</option>
              </select>

              <button
                type="submit"
                disabled={staffCreating}
                className="h-[44px] w-full cursor-pointer rounded-[12px] bg-[#29483F] text-[13.5px] font-semibold text-white hover:bg-[#203932] disabled:opacity-50"
              >
                {staffCreating ? "Creating account…" : "Create Staff Account"}
              </button>
            </form>
          </div>
        ) : null}
      </main>

      {/* ---------------- APPROVE CONFIRMATION MODAL ---------------- */}
      {approveOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#192822]/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-[430px] rounded-[22px] bg-white p-6 shadow-2xl">
            <h3 className="text-[18px] font-extrabold text-[#192822]">
              Verify &amp; Approve Payment
            </h3>
            <div className="mt-3 rounded-[14px] bg-[#F8F9F6] p-3.5 text-[13px] ring-1 ring-[#192822]/[0.06]">
              <div className="flex justify-between py-0.5">
                <span className="text-[#52655D]">Order</span>
                <span className="font-mono font-bold">{approveOrder.order_code}</span>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-[#52655D]">UTR</span>
                <span className="font-mono font-bold">{approveOrder.utr}</span>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-[#52655D]">Amount</span>
                <span className="font-bold tabular-nums">{formatInr(approveOrder.amount_inr)}</span>
              </div>
            </div>

            <label className="mt-4 flex items-start gap-2.5 rounded-[14px] border border-amber-300 bg-amber-50 p-3 text-[12.5px] text-amber-950 cursor-pointer">
              <input
                type="checkbox"
                checked={approveChecked}
                onChange={(e) => setApproveChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#29483F]"
              />
              <span>
                I have <strong>manually checked my actual UPI bank/app transaction history</strong> and confirmed{" "}
                <strong>{formatInr(approveOrder.amount_inr)}</strong> was received for UTR{" "}
                <strong className="font-mono">{approveOrder.utr}</strong>.
              </span>
            </label>

            <input
              type="text"
              placeholder="Optional note (e.g. Verified in GPay statement)"
              value={approveNote}
              onChange={(e) => setApproveNote(e.target.value)}
              className="mt-3 h-[40px] w-full rounded-[11px] border border-[#192822]/[0.14] px-3 text-[13px] focus:border-[#29483F] focus:outline-none"
            />

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setApproveOrder(null)}
                className="h-[42px] cursor-pointer rounded-[11px] border border-[#192822]/[0.12] px-4 text-[13px] font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!approveChecked || actionBusy}
                onClick={handleApproveSubmit}
                className="h-[42px] cursor-pointer rounded-[11px] bg-[#29483F] px-5 text-[13px] font-semibold text-white hover:bg-[#203932] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {actionBusy ? "Approving…" : "Confirm & Send PDF"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* ---------------- REJECT MODAL ---------------- */}
      {rejectOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#192822]/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-[400px] rounded-[22px] bg-white p-6 shadow-2xl">
            <h3 className="text-[18px] font-extrabold text-[#192822]">
              Reject Payment
            </h3>
            <p className="mt-1 text-[13px] text-[#52655D]">
              Order <strong className="font-mono">{rejectOrder.order_code}</strong> • UTR{" "}
              <strong className="font-mono">{rejectOrder.utr}</strong>
            </p>
            <textarea
              rows={3}
              placeholder="Reason (e.g. No matching credit found in UPI statement)"
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              className="mt-4 w-full rounded-[12px] border border-[#192822]/[0.14] p-3 text-[13px] focus:border-[#29483F] focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectOrder(null)}
                className="h-[40px] cursor-pointer rounded-[11px] border border-[#192822]/[0.12] px-4 text-[13px] font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleRejectSubmit}
                className="h-[40px] cursor-pointer rounded-[11px] bg-rose-700 px-5 text-[13px] font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
              >
                {actionBusy ? "Rejecting…" : "Reject Order"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* ---------------- ORDER DETAILS DRAWER ---------------- */}
      {detailOrder ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#192822]/45 backdrop-blur-[2px]">
          <div className="flex h-full w-full max-w-[440px] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#192822]/[0.07] px-5 py-4">
              <div>
                <p className="font-mono text-[14px] font-extrabold text-[#192822]">
                  {detailOrder.order_code}
                </p>
                <p className="text-[11.5px] text-[#78988E]">Order Details &amp; Audit Trail</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F8F9F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 text-[13px]">
              <div className="rounded-[16px] bg-[#F8F9F6] p-4 space-y-2 ring-1 ring-[#192822]/[0.06]">
                <DetailRow label="Product" value={detailOrder.product_title} />
                <DetailRow label="Customer" value={detailOrder.customer_name} />
                {isSuperAdmin ? (
                  <DetailRow label="Email" value={detailOrder.customer_email || "—"} />
                ) : null}
                <DetailRow label="UTR / Ref" value={detailOrder.utr} mono />
                <DetailRow label="Amount" value={formatInr(detailOrder.amount_inr)} />
                <DetailRow
                  label="Submitted"
                  value={`${formatIstDateTime(detailOrder.created_at).date} • ${formatIstDateTime(detailOrder.created_at).time}`}
                />
                <DetailRow
                  label="Processing Time"
                  value={formatDuration(detailOrder.processing_seconds)}
                />
                {detailOrder.verified_by_name ? (
                  <DetailRow
                    label="Verified By"
                    value={`${detailOrder.verified_by_name} (${detailOrder.verified_at ? formatIstDateTime(detailOrder.verified_at).time : ""})`}
                  />
                ) : null}
                {detailOrder.rejected_by_name ? (
                  <DetailRow
                    label="Rejected By"
                    value={`${detailOrder.rejected_by_name} (${detailOrder.rejected_at ? formatIstDateTime(detailOrder.rejected_at).time : ""})`}
                  />
                ) : null}
                {isSuperAdmin ? (
                  <>
                    <DetailRow
                      label="Delivery"
                      value={`${detailOrder.delivery_status} (${detailOrder.delivery_attempts} attempt${detailOrder.delivery_attempts === 1 ? "" : "s"})`}
                    />
                    <DetailRow
                      label="Downloads"
                      value={String(detailOrder.download_count ?? 0)}
                    />
                    {detailOrder.last_delivery_error ? (
                      <div className="rounded-lg bg-rose-50 p-2 text-[11.5px] text-rose-800">
                        <Mail className="mr-1 inline h-3 w-3" />
                        {detailOrder.last_delivery_error}
                      </div>
                    ) : null}
                  </>
                ) : null}
                {detailOrder.admin_note ? (
                  <DetailRow label="Note" value={detailOrder.admin_note} />
                ) : null}
              </div>

              <div>
                <h4 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#78988E]">
                  Audit Timeline
                </h4>
                {eventsLoading ? (
                  <p className="text-[12px] text-[#78988E]">Loading timeline…</p>
                ) : detailEvents.length === 0 ? (
                  <p className="text-[12px] text-[#78988E]">No events recorded.</p>
                ) : (
                  <ul className="space-y-2">
                    {detailEvents.map((ev) => {
                      const t = formatIstDateTime(ev.created_at);
                      return (
                        <li
                          key={ev.id}
                          className="rounded-[12px] border border-[#192822]/[0.07] px-3 py-2 text-[12px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#192822]">
                              {ev.event_type.replaceAll("_", " ")}
                            </span>
                            <span className="text-[11px] text-[#78988E]">
                              {t.date} {t.time}
                            </span>
                          </div>
                          {ev.actor_name ? (
                            <p className="mt-0.5 text-[11px] text-[#52655D]">
                              By {ev.actor_name} ({ev.actor_role})
                            </p>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function StatCard({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "default" | "green" | "amber" | "red";
}) {
  const toneClass =
    tone === "green"
      ? "ring-emerald-200 bg-emerald-50/60"
      : tone === "amber"
      ? "ring-amber-300 bg-amber-50/75"
      : tone === "red"
      ? "ring-rose-300 bg-rose-50/80"
      : "ring-[#192822]/[0.05] bg-white";

  return (
    <div
      className={`rounded-[16px] px-4 py-3.5 shadow-[0_6px_20px_-14px_rgba(25,40,34,0.12)] ring-1 ${toneClass}`}
    >
      <p className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#52655D]">
        {label}
      </p>
      <p className="mt-1 text-[22px] font-extrabold tracking-[-0.03em] text-[#192822] tabular-nums">
        {value}
      </p>
    </div>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-[#52655D] shrink-0">{label}</span>
      <span
        className={`text-right font-semibold text-[#192822] break-all ${
          mono ? "font-mono" : ""
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function StatusPill({ order }: { order: AdminOrderView }) {
  if (order.status === "pending_verification") {
    return (
      <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
        Pending
      </span>
    );
  }
  if (order.status === "rejected") {
    return (
      <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
        Rejected
      </span>
    );
  }
  return (
    <div className="inline-flex flex-col items-start gap-0.5">
      <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
        Verified
      </span>
      <span
        className={`text-[10px] font-semibold ${
          order.delivery_status === "sent"
            ? "text-emerald-700"
            : order.delivery_status === "failed"
            ? "text-rose-700"
            : "text-[#78988E]"
        }`}
      >
        {order.delivery_status === "sent"
          ? "PDF Delivered"
          : order.delivery_status === "failed"
          ? "Email Failed"
          : order.delivery_status === "sending"
          ? "Sending…"
          : "Not Sent"}
      </span>
    </div>
  );
}
