"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabaseClient";

export default function SignOutPage() {
  const router = useRouter();

  useEffect(() => {
    const logout = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      await supabase.auth.signOut();

      await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id,
          action: "LOGOUT",
          entity: "auth",
        }),
      });

      router.replace("/auth/login");
    };

    logout();
  }, [router]);

  return <p>Signing you out…</p>;
}
