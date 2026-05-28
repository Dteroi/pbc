"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabaseClient";
import { useRouter, useSearchParams } from "next/navigation";

export default function VerifyOtpPage() {
  const router = useRouter();
  const params = useSearchParams();

  const queryEmail = params.get("email");
  const [email, setEmail] = useState<string>("");
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Persist email across reloads
   */
  useEffect(() => {
    if (queryEmail) {
      setEmail(queryEmail);
      sessionStorage.setItem("otp_email", queryEmail);
    } else {
      const stored = sessionStorage.getItem("otp_email");
      if (stored) setEmail(stored);
    }
  }, [queryEmail]);

  const handleVerify = async () => {
    if (!email || !token) {
      setError("Email or verification code missing.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: "magiclink", // ✅ correct for email OTP
      });

      if (error || !data?.user) {
        setError(error?.message || "Invalid or expired verification code.");
        return;
      }

      // ✅ audit log (non-blocking)
      fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: data.user.id,
          action: "LOGIN_OTP_VERIFY",
          entity: "auth",
        }),
      });

      sessionStorage.removeItem("otp_email");
      router.replace("/dashboard");
    } catch (err: any) {
      setError(err.message || "Verification failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full p-6 bg-white shadow rounded-lg">
        <h2 className="text-xl font-bold mb-2 text-center">
          Verify One-Time Code
        </h2>

        <p className="text-sm text-gray-600 text-center mb-4">
          Code sent to <strong>{email || "your email"}</strong>
        </p>

        {error && (
          <p className="text-red-600 mb-3 text-sm text-center">{error}</p>
        )}

        <input
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Enter 6-digit code"
          className="w-full p-3 border rounded mb-4 text-center tracking-widest"
        />

        <button
          onClick={handleVerify}
          disabled={loading}
          className="w-full bg-indigo-600 text-white p-3 rounded hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? "Verifying..." : "Verify & Continue"}
        </button>
      </div>
    </div>
  );
}
