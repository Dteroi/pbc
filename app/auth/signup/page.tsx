"use client";

import { useState } from "react";
import { supabase } from "../../../lib/supabaseClient";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useAppSettings } from "@/lib/useAppSettings";
import {
  Mail,
  Lock,
  User,
  Phone,
  Calendar,
  MapPin,
  Globe,
  CheckCircle,
} from "lucide-react";

const GENDERS = ["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"];
const MEETING_DAYS = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

const COUNTRIES = [
  "KENYA",
  "UGANDA",
  "TANZANIA",
  "RWANDA",
  "SOUTH_AFRICA",
  "UNITED_KINGDOM",
  "UNITED_STATES",
  "CANADA",
  "GERMANY",
  "AUSTRALIA",
];

export default function SignupPage() {
  const router = useRouter();
  const { settings, loading: settingsLoading } = useAppSettings();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    first_name: "",
    middle_name: "",
    last_name: "",
    email: "",
    password: "",
    confirmPassword: "",
    mobile_phone: "",
    date_of_birth: "",
    gender: "",
    area_of_residence: "",
    nearest_landmark: "",
    meeting_day: "",
    country: "",
    consent_to_data: false,
  });

  const update = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (form.password !== form.confirmPassword) {
      return setError("Passwords do not match");
    }

    if (!form.consent_to_data) {
      return setError("Consent is required to continue");
    }

    try {
      setLoading(true);

      const { error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            first_name: form.first_name.trim(),
            middle_name: form.middle_name.trim() || null,
            last_name: form.last_name.trim(),
            date_of_birth: form.date_of_birth,
            gender: form.gender,
            mobile_phone: form.mobile_phone,
            area_of_residence: form.area_of_residence,
            nearest_landmark: form.nearest_landmark,
            meeting_day: form.meeting_day,
            country: form.country,
            consent_to_data: true,
          },
        },
      });

      if (error) throw error;

      setSuccess(true);
    } catch (err: any) {
      setError(err.message ?? "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  if (settingsLoading) return null;

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded-xl shadow max-w-md text-center">
          <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold">Registration Submitted</h2>
          <p className="mt-3 text-gray-600">
            Your account is pending administrator approval.
          </p>
          <Button className="mt-6 w-full" onClick={() => router.push("/auth/login")}>
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-cover bg-center flex items-center justify-center px-4"
      style={{ backgroundImage: "url('/auth-bg.jpg')" }}
    >
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-2xl bg-white/95 backdrop-blur rounded-2xl shadow-xl p-8"
      >
        <h1 className="text-3xl font-bold text-center mb-6">
          Create Your Account
        </h1>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input icon={User} name="first_name" placeholder="First Name" required onChange={update} />
          <Input icon={User} name="middle_name" placeholder="Middle Name (optional)" onChange={update} />
          <Input icon={User} name="last_name" placeholder="Last Name" required onChange={update} />
          <Input icon={Mail} name="email" type="email" placeholder="Email" required onChange={update} />
          <Input icon={Phone} name="mobile_phone" placeholder="Phone Number" required onChange={update} />
          <Input icon={Calendar} name="date_of_birth" type="date" required onChange={update} />

          <Select name="gender" required onChange={update}>
            <option value="">Select Gender</option>
            {GENDERS.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </Select>

          <Select name="meeting_day" required onChange={update}>
            <option value="">Preferred Meeting Day</option>
            {MEETING_DAYS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </Select>

          <Select name="country" required onChange={update}>
            <option value="">Country</option>
            {COUNTRIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>

          <Input icon={MapPin} name="area_of_residence" placeholder="Area of Residence" required onChange={update} />
          <Input icon={MapPin} name="nearest_landmark" placeholder="Nearest Landmark" required onChange={update} />

          <Input icon={Lock} name="password" type="password" placeholder="Password" required onChange={update} />
          <Input icon={Lock} name="confirmPassword" type="password" placeholder="Confirm Password" required onChange={update} />

          <div className="md:col-span-2 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.consent_to_data}
              onChange={(e) =>
                setForm({ ...form, consent_to_data: e.target.checked })
              }
            />
            <span>I consent to data usage</span>
          </div>

          {error && (
            <p className="md:col-span-2 text-red-600 text-sm">{error}</p>
          )}

          <div className="md:col-span-2">
            <Button disabled={loading} className="w-full">
              {loading ? "Creating Account..." : "Create Account"}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

/* ----------------------- */
/* Small reusable helpers */
/* ----------------------- */

function Input({ icon: Icon, ...props }: any) {
  return (
    <div className="relative">
      <Icon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
      <input
        {...props}
        className="w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
      />
    </div>
  );
}

function Select(props: any) {
  return (
    <select
      {...props}
      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
    />
  );
}
