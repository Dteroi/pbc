"use client";

import "./globals.css";
import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabaseClient";
import { usePathname, useRouter } from "next/navigation";

interface LayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: LayoutProps) {
  const pathname = usePathname();
  const router = useRouter();

  const isAuthRoute = pathname.startsWith("/auth");

  const [user, setUser] = useState<any>(null);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  /* ----------------------- */
  /* Load authenticated user */
  /* ----------------------- */
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  /* ----------------------- */
  /* Fetch unread messages   */
  /* ----------------------- */
  useEffect(() => {
    if (!user) return;

    supabase
      .from("messages")
      .select("message_id", { count: "exact" })
      .is("sent_at", null)
      .eq("sent_by", user.id)
      .then(({ data }) => {
        setUnreadMessages(data?.length ?? 0);
      });
  }, [user]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace("/auth/login");
  };

  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">
        {/* HEADER — ONLY when logged in AND not auth pages */}
        {!isAuthRoute && user && (
          <header className="bg-indigo-600 text-white">
            <div className="max-w-7xl mx-auto flex justify-between items-center p-4">
              <Link href="/dashboard" className="text-xl font-bold">
                Church CMS
              </Link>

              <nav className="hidden md:flex space-x-6 items-center">
                <Link href="/dashboard">Dashboard</Link>
                <Link href="/attendance">Attendance</Link>
                <Link href="/events">Events</Link>

                <Link href="/messages" className="relative">
                  Messages
                  {unreadMessages > 0 && (
                    <span className="absolute -top-1 -right-3 bg-red-500 text-xs w-5 h-5 rounded-full flex items-center justify-center">
                      {unreadMessages}
                    </span>
                  )}
                </Link>

                <Link href="/polls">Polls</Link>
                <Link href="/settings">Settings</Link>

                <button
                  onClick={handleLogout}
                  className="ml-4 bg-red-500 px-3 py-1 rounded hover:bg-red-600"
                >
                  Logout
                </button>
              </nav>

              <button
                className="md:hidden"
                onClick={() => setMenuOpen(!menuOpen)}
              >
                ☰
              </button>
            </div>

            {menuOpen && (
              <div className="md:hidden bg-indigo-700 px-4 pb-4">
                <Link href="/dashboard" className="block py-2">Dashboard</Link>
                <Link href="/attendance" className="block py-2">Attendance</Link>
                <Link href="/events" className="block py-2">Events</Link>
                <Link href="/messages" className="block py-2">
                  Messages {unreadMessages > 0 && `(${unreadMessages})`}
                </Link>
                <Link href="/polls" className="block py-2">Polls</Link>
                <Link href="/settings" className="block py-2">Settings</Link>
                <button
                  onClick={handleLogout}
                  className="block w-full text-left py-2 text-red-300"
                >
                  Logout
                </button>
              </div>
            )}
          </header>
        )}

        <main className={!isAuthRoute ? "max-w-7xl mx-auto p-6" : ""}>
          {children}
        </main>
      </body>
    </html>
  );
}
