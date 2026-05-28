"use client";

import { useState } from "react";
import { supabase } from "../../../lib/supabaseClient";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleForgot = async () => {
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });

     await fetch("/api/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "PASSWORD_RESET_REQUEST",
        entity: "auth",
        entityId: email,
      }),
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("✅ Password reset email sent. Check your inbox.");
    }

    setLoading(false);
  };

  return (
    <div className="mt-10 max-w-md mx-auto bg-white p-6 rounded shadow">
      <h1 className="text-xl font-semibold mb-4">Forgot Password</h1>

      <input
        type="email"
        placeholder="Your email"
        value={email}
        className="p-2 border rounded w-full mb-4"
        onChange={(e) => setEmail(e.target.value)}
        required
      />

      <button
        onClick={handleForgot}
        disabled={loading}
        className="bg-blue-600 text-white p-2 w-full rounded hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Sending..." : "Send Reset Email"}
      </button>

      {message && (
        <p className="mt-3 text-center text-sm">{message}</p>
      )}
    </div>
  );
 
}
