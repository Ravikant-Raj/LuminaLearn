"use client";

import React, { useState } from "react";
import { useTheme } from "@/components/providers/theme-provider";
import { User, Palette, ShieldCheck, Save } from "lucide-react";
import type { Profile, ThemePreference } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, Input, Select } from "@/components/ui/primitives";

export function SettingsClient({ initialProfile }: { initialProfile: Profile }) {
  const { setTheme } = useTheme();
  const { toast } = useToast();

  const [fullName, setFullName] = useState(initialProfile.full_name ?? "");
  const [themePref, setThemePref] = useState<ThemePreference>(
    initialProfile.theme_preference ?? "system"
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          theme_preference: themePref,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update profile");
      setTheme(themePref);
      toast({ title: "Settings saved", variant: "success" });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to save settings",
        variant: "error",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast({
        title: "Password too short",
        description: "Minimum 6 characters required.",
        variant: "error",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "Passwords do not match", variant: "error" });
      return;
    }
    setUpdatingPassword(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword("");
      setConfirmPassword("");
      toast({ title: "Password updated", variant: "success" });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Could not update password",
        variant: "error",
      });
    } finally {
      setUpdatingPassword(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Manage your profile, workspace appearance, and account security.
        </p>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-2.5 mb-5">
          <User className="h-5 w-5 text-indigo-500" />
          <h2 className="text-base font-semibold">Profile &amp; Appearance</h2>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Email</label>
            <Input value={initialProfile.email ?? ""} disabled className="opacity-70" />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">Full Name</label>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium">
              <Palette className="h-3.5 w-3.5" />
              Theme Preference
            </label>
            <Select
              value={themePref}
              onChange={(e) => setThemePref(e.target.value as ThemePreference)}
            >
              <option value="system">System Default</option>
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </Select>
          </div>

          <Button type="submit" loading={savingProfile}>
            <Save className="h-4 w-4" />
            Save Preferences
          </Button>
        </form>
      </Card>

      <Card className="p-6">
        <div className="flex items-center gap-2.5 mb-5">
          <ShieldCheck className="h-5 w-5 text-emerald-500" />
          <h2 className="text-base font-semibold">Security</h2>
        </div>

        <form onSubmit={handleUpdatePassword} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">New Password</label>
            <Input
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Confirm Password</label>
            <Input
              type="password"
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
            />
          </div>
          <Button type="submit" variant="secondary" loading={updatingPassword}>
            Update Password
          </Button>
        </form>
      </Card>
    </div>
  );
}
