"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAppSettings } from "@/lib/useAppSettings";
import { Clock, Mail, CheckCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MemberStatus {
  first_name: string;
  last_name: string;
  email_address: string;
  status: string;
  is_active: boolean;
  created_at: string;
  email_verified: boolean;
}

export default function PendingPage() {
  const router = useRouter();
  const { settings, loading: settingsLoading } = useAppSettings();
  const [memberStatus, setMemberStatus] = useState<MemberStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    checkMemberStatus();
  }, []);

  const checkMemberStatus = async () => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      
      if (!userData.user) {
        router.push("/auth/signin");
        return;
      }

      const { data: member, error } = await supabase
        .from("members")
        .select("first_name, last_name, email_address, status, is_active, created_at, email_verified")
        .eq("user_id", userData.user.id)
        .single();

      if (error) {
        console.error("Error fetching member status:", error);
        // If member doesn't exist, redirect to signup
        router.push("/auth/signup");
        return;
      }

      setMemberStatus(member);

      // If user is now active, redirect to dashboard
      if (member.is_active && member.status === "ACTIVE") {
        router.push("/dashboard");
        return;
      }

    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await checkMemberStatus();
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/auth/signin");
  };

  if (loading || settingsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const getStatusInfo = () => {
    if (!memberStatus) return { icon: Clock, color: "text-gray-500", message: "Unknown status" };

    switch (memberStatus.status) {
      case "PENDING":
        return {
          icon: Clock,
          color: "text-yellow-500",
          message: "Your account is pending approval",
          description: "An administrator will review your registration within 24-48 hours."
        };
      case "INACTIVE":
        return {
          icon: Mail,
          color: "text-red-500",
          message: "Your account has been deactivated",
          description: "Please contact an administrator for assistance."
        };
      default:
        return {
          icon: Clock,
          color: "text-gray-500",
          message: "Account status unknown",
          description: "Please contact an administrator for assistance."
        };
    }
  };

  const statusInfo = getStatusInfo();
  const StatusIcon = statusInfo.icon;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10"
        >
          {/* Logo */}
          <div className="text-center mb-8">
            {settings.logo_url && (
              <img
                src={settings.logo_url}
                alt={`${settings.app_name} Logo`}
                className="h-16 w-auto mx-auto mb-4"
              />
            )}
            <h1 className="text-2xl font-bold text-gray-900">
              {settings.app_name}
            </h1>
          </div>

          {/* Status Icon */}
          <div className="text-center mb-6">
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-gray-100">
              <StatusIcon className={`h-8 w-8 ${statusInfo.color}`} />
            </div>
          </div>

          {/* Status Message */}
          <div className="text-center mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              {statusInfo.message}
            </h2>
            <p className="text-gray-600 mb-4">
              {statusInfo.description}
            </p>

            {memberStatus && (
              <div className="bg-gray-50 rounded-lg p-4 text-left">
                <h3 className="text-sm font-medium text-gray-900 mb-2">Account Details</h3>
                <div className="space-y-1 text-sm text-gray-600">
                  <p><span className="font-medium">Name:</span> {memberStatus.first_name} {memberStatus.last_name}</p>
                  <p><span className="font-medium">Email:</span> {memberStatus.email_address}</p>
                  <p><span className="font-medium">Status:</span> {memberStatus.status}</p>
                  <p><span className="font-medium">Registered:</span> {new Date(memberStatus.created_at).toLocaleDateString()}</p>
                  <div className="flex items-center space-x-2">
                    <span className="font-medium">Email verified:</span>
                    {memberStatus.email_verified ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <span className="text-red-500 text-xs">Not verified</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="space-y-4">
            <Button
              onClick={handleRefresh}
              disabled={refreshing}
              className="w-full flex items-center justify-center"
              style={{ backgroundColor: settings.primary_color }}
            >
              {refreshing ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Check Status
                </>
              )}
            </Button>

            <Button
              onClick={handleSignOut}
              className="w-full bg-gray-600 hover:bg-gray-700 text-white"
            >
              Sign Out
            </Button>
          </div>

          {/* Help Text */}
          <div className="mt-8 text-center">
            <p className="text-xs text-gray-500">
              Need help? Contact your church administrator.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}