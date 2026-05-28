import React from 'react';
import { Mail, Lock, Eye, ArrowRight } from 'lucide-react';

interface LoginPreviewProps {
  settings: {
    logo_url: string;
    background_image_url: string;
    app_name: string;
    primary_color: string;
  };
}

export function LoginPreview({ settings }: LoginPreviewProps) {
  return (
    <div className="border rounded-lg overflow-hidden bg-white shadow-lg">
      <div className="flex h-64">
        {/* Left side - Background Image */}
        <div 
          className="w-1/2 bg-cover bg-center relative"
          style={{ backgroundImage: `url('${settings.background_image_url}')` }}
        >
          <div className="absolute inset-0 bg-black/40"></div>
          <div className="relative z-10 flex flex-col justify-end p-4 text-white h-full">
            <h3 className="text-lg font-bold mb-1">Welcome back</h3>
            <p className="text-sm opacity-90">
              Sign in to access your church community portal
            </p>
          </div>
        </div>

        {/* Right side - Login Form */}
        <div className="w-1/2 p-4 flex flex-col justify-center">
          {/* Logo and Title */}
          <div className="text-center mb-4">
            {settings.logo_url && (
              <img
                src={settings.logo_url}
                alt={`${settings.app_name} Logo`}
                className="h-8 w-auto mx-auto mb-2"
              />
            )}
            <h2 className="text-lg font-bold text-gray-900 mb-1">
              {settings.app_name}
            </h2>
            <p className="text-xs text-gray-600">
              Sign in to your account
            </p>
          </div>

          {/* Form Preview */}
          <div className="space-y-3">
            {/* Email Field */}
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                <Mail className="h-3 w-3 text-gray-400" />
              </div>
              <input
                className="block w-full pl-7 pr-2 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="Email"
                disabled
              />
            </div>

            {/* Password Field */}
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                <Lock className="h-3 w-3 text-gray-400" />
              </div>
              <input
                className="block w-full pl-7 pr-7 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="Password"
                type="password"
                disabled
              />
              <div className="absolute inset-y-0 right-0 pr-2 flex items-center">
                <Eye className="h-3 w-3 text-gray-400" />
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  className="h-3 w-3 text-blue-600 border-gray-300 rounded"
                  disabled
                />
                <label className="ml-1 text-gray-700">Remember me</label>
              </div>
              <button
                className="font-medium hover:underline"
                style={{ color: settings.primary_color }}
                disabled
              >
                Forgot password?
              </button>
            </div>

            {/* Submit Button */}
            <button
              className="w-full flex items-center justify-center py-2 px-3 border border-transparent rounded text-white text-xs font-medium"
              style={{ backgroundColor: settings.primary_color }}
              disabled
            >
              Sign in
              <ArrowRight className="ml-1 h-3 w-3" />
            </button>

            {/* Toggle Link */}
            <div className="text-center">
              <button
                className="text-xs font-medium hover:underline"
                style={{ color: settings.primary_color }}
                disabled
              >
                Sign in with email link
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}