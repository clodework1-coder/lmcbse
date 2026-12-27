"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Loader2, Lock, ShieldCheck } from "lucide-react";
import {
  createSupabaseBrowserClient,
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";

export function AdminLoginClient() {
  const router = useRouter();
  const configured = isSupabaseBrowserConfigured();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!configured) {
      setErrorMsg(
        "Supabase credentials are not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        setErrorMsg(error.message || "Invalid email or password.");
        return;
      }

      // Verify server-side admin allowlist by navigating to /admin
      const checkRes = await fetch("/api/admin/orders?status=pending", {
        cache: "no-store",
      });
      if (checkRes.status === 401 || checkRes.status === 403) {
        await supabase.auth.signOut();
        setErrorMsg(
          "This account is not authorized as an active LastMinuteCBSE admin or verifier."
        );
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setErrorMsg("Unable to sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F8F9F6] text-[#192822] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-[400px]">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#29483F] hover:opacity-75"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to store</span>
        </Link>

        <div className="mt-4 rounded-[24px] bg-white p-6 md:p-8 shadow-[0_18px_46px_-20px_rgba(25,40,34,0.18)] ring-1 ring-[#192822]/[0.05]">
          <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#29483F] text-[#E8F875]">
            <ShieldCheck className="h-5.5 w-5.5" />
          </div>

          <h1 className="mt-4 text-[22px] font-extrabold tracking-[-0.025em] text-[#192822]">
            Admin Sign In
          </h1>
          <p className="mt-1 text-[13px] text-[#52655D]">
            Protected access for Super Admins and Payment Verifiers.
          </p>

          {!configured ? (
            <div className="mt-4 flex items-start gap-2.5 rounded-[14px] border border-amber-300 bg-amber-50 px-3.5 py-3 text-[12px] text-amber-950">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                Supabase Auth is not connected yet. Follow{" "}
                <code className="font-mono font-semibold">SETUP.md</code> to add your keys and bootstrap the first Super Admin.
              </span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-[12.5px] font-semibold text-[#192822]"
              >
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@lastminutecbse.in"
                className="mt-1.5 h-[46px] w-full rounded-[12px] border border-[#192822]/[0.14] bg-[#F8F9F6] px-3.5 text-[14px] text-[#192822] focus:border-[#29483F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#29483F]/15"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-[12.5px] font-semibold text-[#192822]"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••"
                className="mt-1.5 h-[46px] w-full rounded-[12px] border border-[#192822]/[0.14] bg-[#F8F9F6] px-3.5 text-[14px] text-[#192822] focus:border-[#29483F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#29483F]/15"
              />
            </div>

            {errorMsg ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3 py-2.5 text-[12.5px] font-medium text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading || !configured}
              className="flex h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[13px] bg-[#29483F] text-[14.5px] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(41,72,63,0.48)] transition-colors hover:bg-[#203932] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in…</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
