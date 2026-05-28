"use client";

import { useState } from "react";
import { supabase } from "../../../lib/supabaseClient";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Mail, Lock } from "lucide-react";
import { useAppSettings } from "@/lib/useAppSettings";

export default function LoginPage() {
  const router = useRouter();
  const { settings, loading: settingsLoading } = useAppSettings();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  /* ---------------- PASSWORD LOGIN ---------------- */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data?.user) {
      setError("Incorrect email or password.");
      setLoading(false);
      return;
    }

    fetch("/api/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: data.user.id,
        action: "LOGIN_PASSWORD",
        entity: "auth",
        entityId: email,
      }),
    }).catch(() => {});

    router.replace("/dashboard");
  };

  /* ---------------- MAGIC LINK LOGIN ---------------- */
  const handleMagicLink = async () => {
    if (!email) {
      setError("Enter your email to receive a login link.");
      return;
    }

    setLoading(true);
    setError(null);
    setInfo(null);

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setLoading(false);

    if (error) {
      setError(error.message);
    } else {
      setInfo("Check your email for the login link.");
    }
  };

  if (settingsLoading) return null;

  return (
    <div
      className="min-h-screen bg-cover bg-center flex items-center justify-center px-4"
      style={{ backgroundImage: "url('/auth-bg.jpg')" }}
    >
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md bg-white/95 backdrop-blur rounded-2xl shadow-xl p-8"
      >
        <div className="flex justify-center mb-6">
          <img
            src={settings?.logo_url || "/logo.png"}
            alt={settings?.app_name || "Logo"}
            className="h-24 w-auto"
          />
        </div>

        <h2 className="text-2xl font-bold text-center mb-2">Welcome Back</h2>
        <p className="text-center text-gray-600 mb-6">
          Sign in to your account
        </p>

        {error && <p className="text-red-600 text-sm text-center mb-3">{error}</p>}
        {info && <p className="text-green-600 text-sm text-center mb-3">{info}</p>}

        <form onSubmit={handleLogin} className="space-y-4">
          <Input
            icon={Mail}
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e: any) => setEmail(e.target.value)}
            required
          />

          <Input
            icon={Lock}
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e: any) => setPassword(e.target.value)}
            required
          />

          <Button disabled={loading} className="w-full">
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <div className="flex-1 h-px bg-gray-200" />
          <span className="text-xs text-gray-500">OR</span>
          <div className="flex-1 h-px bg-gray-200" />
        </div>

        <Button
          variant="outline"
          onClick={handleMagicLink}
          disabled={loading}
          className="w-full"
        >
          Sign in with Email Link
        </Button>

        <div className="flex justify-between mt-6 text-sm text-indigo-600">
          <Link href="/auth/signup">Create account</Link>
          <Link href="/auth/forgot-password">Forgot password?</Link>
        </div>

        {process.env.NODE_ENV === "development" && (
          <div className="mt-6 text-center">
            <button
              className="text-xs underline text-gray-500"
              onClick={async () => {
                await supabase.auth.signInWithPassword({
                  email: "admin@demo.com",
                  password: "Admin123!",
                });
                router.replace("/dashboard");
              }}
            >
              Login as Demo Admin
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

/* ---------------- INPUT ---------------- */
function Input({ icon: Icon, ...props }: any) {
  return (
    <div className="relative">
      <Icon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
      <input
        {...props}
        className="w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
      />
    </div>
  );
}
