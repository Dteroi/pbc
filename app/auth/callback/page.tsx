"use client";

import { useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const handleSession = async () => {
      const { data } = await supabase.auth.getSession();

      if (data.session) {
        await fetch("/api/audit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: data.session.user.id,
            action: "LOGIN_MAGIC_LINK",
            entity: "auth",
          }),
        });

        router.replace("/dashboard");
      } else {
        router.replace("/auth/login");
      }
    };

    handleSession();
  }, [router]);

  return <p className="text-center mt-20">Signing you in…</p>;
}
