"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    /**
     * Supabase automatically sets a recovery session
     * when user lands on this page from email link
     */
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace("/auth/login");
      }
      setLoading(false);
    });
  }, [router]);

  const handleReset = async () => {
    if (password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password,
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("✅ Password updated successfully.");
      setTimeout(() => router.push("/dashboard"), 1500);
    }
  };

  if (loading) {
    return <p className="text-center mt-10">Loading…</p>;
  }

  return (
    <div className="mt-10 max-w-md mx-auto bg-white p-6 rounded shadow">
      <h1 className="text-xl font-semibold mb-4">Reset Password</h1>

      <input
        type="password"
        placeholder="New password"
        className="p-2 border rounded w-full mb-3"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <input
        type="password"
        placeholder="Confirm password"
        className="p-2 border rounded w-full mb-4"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
      />

      <button
        onClick={handleReset}
        className="bg-indigo-600 text-white p-2 w-full rounded hover:bg-indigo-700"
      >
        Update Password
      </button>

      {message && (
        <p className="mt-3 text-center text-sm">{message}</p>
      )}
    </div>
  );

//resetfunction()
await fetch("/api/audit", {
  method: "POST",
  body: JSON.stringify({
    action: "PASSWORD_RESET_SUCCESS",
    userId: session.user.id,
  }),
});
  
}
