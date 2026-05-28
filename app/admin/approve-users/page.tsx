"use client";

const [loadingUserId, setLoadingUserId] = useState<string | null>(null);

import { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, Clock, User } from "lucide-react";

interface PendingUser {
  user_id: string;
  first_name: string;
  last_name: string;
  email_address: string;
  status: string;
  created_at: string;
  email_verified: boolean;
}

const PAGE_SIZE = 20;

export default function ApproveUsersPage() {
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchPendingUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const fetchPendingUsers = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from("members")
        .select("*")
        .neq("status", "APPROVED")
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

      if (error) throw error;

      if (page === 1) {
        setPendingUsers(data || []);
      } else {
        setPendingUsers((prev) => [...prev, ...(data || [])]);
      }
    } catch (err: any) {
      console.error("Error fetching pending users:", err);
      setMessage(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };
  
  async function handleAction(userId: string, action: "APPROVED" | "REJECTED") {
  setLoadingUserId(userId);

  try {
    const res = await fetch("/api/admin/approve-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, action }),
    });

    if (!res.ok) {
      throw new Error("Failed");
    }

    // Refresh list
    router.refresh();
  } catch (err) {
    alert("Action failed. Please retry.");
  } finally {
    setLoadingUserId(null);
  }
}


  const approveUser = async (userId: string) => {
    setActionLoading(userId);
    setMessage("");

    try {
      const { data: currentUser } = await supabase.auth.getUser();

      const { error } = await supabase
        .from("members")
        .update({
          status: "APPROVED",
          is_active: true,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId);

      if (error) throw error;

      if (currentUser.user) {
        await supabase.rpc("log_audit", {
          p_user_id: currentUser.user.id,
          p_action: "USER_APPROVED",
          p_entity: "members",
          p_entity_id: userId,
        });
      }

      setMessage("User approved successfully!");
      setPage(1);
    } catch (err: any) {
      console.error("Error approving user:", err);
      setMessage(`Error: ${err.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const rejectUser = async (userId: string) => {
    setActionLoading(userId);
    setMessage("");

    try {
      const { data: currentUser } = await supabase.auth.getUser();

      const { error } = await supabase
        .from("members")
        .update({
          status: "INACTIVE",
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId);

      if (error) throw error;

      if (currentUser.user) {
        await supabase.rpc("log_audit", {
          p_user_id: currentUser.user.id,
          p_action: "USER_REJECTED",
          p_entity: "members",
          p_entity_id: userId,
        });
      }

      setMessage("User rejected successfully!");
      setPage(1);
    } catch (err: any) {
      console.error("Error rejecting user:", err);
      setMessage(`Error: ${err.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading && page === 1) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">User Approval</h1>

      {message && (
        <div
          className={`mb-6 p-4 rounded-lg ${
            message.startsWith("Error")
              ? "bg-red-50 text-red-700 border border-red-200"
              : "bg-green-50 text-green-700 border border-green-200"
          }`}
        >
          {message}
        </div>
      )}

      {pendingUsers.length === 0 ? (
        <div className="text-center py-12">
          <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
          <p>No pending user approvals.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow divide-y">
          {pendingUsers.map((user) => (
            <div key={user.user_id} className="p-6 flex justify-between items-center">
              <div className="flex items-center space-x-4">
                <div className="h-12 w-12 bg-gray-200 rounded-full flex items-center justify-center">
                  <User className="h-6 w-6 text-gray-500" />
                </div>

                <div>
                  <h3 className="font-semibold">
                    {user.first_name} {user.last_name}
                  </h3>
                  <p className="text-sm text-gray-600">{user.email_address}</p>
                  <div className="flex items-center text-sm text-yellow-600">
                    <Clock className="h-4 w-4 mr-1" />
                    Pending
                  </div>
                </div>
              </div>

              <div className="flex space-x-2">
                <Button
                  onClick={() => rejectUser(user.user_id)}
                  disabled={actionLoading === user.user_id}
                  className="bg-red-600 text-white"
                >
                  <XCircle className="h-4 w-4 mr-1" />
                  Reject
                </Button>

                <Button
                  onClick={() => approveUser(user.user_id)}
                  disabled={actionLoading === user.user_id}
                  className="bg-green-600 text-white"
                >
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Approve
                </Button>
              </div>
            </div>
          ))}

          {pendingUsers.length >= PAGE_SIZE && (
            <div className="p-4 text-center">
              <button
                onClick={() => setPage((p) => p + 1)}
                className="text-blue-600 underline"
              >
                Load More
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
 <Button
  disabled={loadingUserId === user.user_id}
  onClick={() => handleAction(user.user_id, "APPROVED")}
>
  Approve
</Button>

<Button
  variant="destructive"
  disabled={loadingUserId === user.user_id}
  onClick={() => handleAction(user.user_id, "REJECTED")}
>
  Reject
</Button>
 
}
