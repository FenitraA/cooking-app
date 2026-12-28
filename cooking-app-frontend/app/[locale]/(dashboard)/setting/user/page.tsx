"use client";

import React, { useEffect, useState } from "react";
import Field from "@/components/forms/Field";
import { getErrorMessage, UnauthorizedError } from "@/lib/errors";
import { changeUsername, changeUserPassword } from "@/lib/users/api";
import { subscribeToPush } from "@/lib/notifications/subscribe";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useUser } from "@/components/layout/dashboardShell";
import { Bell, BellOff } from "lucide-react";
import { pushSubscription } from "@/lib/notifications/api";
import { toPushSubscriptionData } from "@/lib/notifications/types";

export default function AccountSettingsForm() {
  const router = useRouter();
  const translations = useTranslations("User");
  const generalTranslations = useTranslations("General");

  const { user, setUser } = useUser();

  const [newUsername, setNewUsername] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [savingUsername, setSavingUsername] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Notification states
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [notificationsSupported, setNotificationsSupported] = useState(true);
  const [loadingNotifications, setLoadingNotifications] = useState(true);
  const [notificationError, setNotificationError] = useState<string | null>(
    null,
  );

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const passwordConfirmed = newPassword === confirmNewPassword;
  const usernameUnchanged = newUsername === user?.username;

  // Initialize notification status
  useEffect(() => {
    async function checkNotificationStatus() {
      try {
        if (
          !("Notification" in window) ||
          !("serviceWorker" in navigator) ||
          !("PushManager" in window)
        ) {
          setNotificationsSupported(false);
          return;
        }

        const registration =
          await navigator.serviceWorker.getRegistration("/");

        if (!registration) {
          setNotificationsEnabled(false);
          return;
        }

        const subscription =
          await registration.pushManager.getSubscription();

        setNotificationsEnabled(
          Notification.permission === "granted" && !!subscription,
        );
      } catch {
        setNotificationsSupported(false);
      } finally {
        setLoadingNotifications(false);
      }
    }

    checkNotificationStatus();
  }, []);

  useEffect(() => {
    setNewUsername(user?.username || "");
  }, [user]);

  async function toggleNotifications() {
    setNotificationError(null);

    try {
      setLoadingNotifications(true);

      if (notificationsEnabled) {
        const registration =
          await navigator.serviceWorker.getRegistration("/");

        const subscription =
          await registration?.pushManager.getSubscription();

        if (subscription) {
          // Remove subscription from backend first
          const response = await fetch(
            "/api/notifications/unsubscribe",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                endpoint: subscription.endpoint,
              }),
            },
          );

          if (!response.ok) {
            throw new Error("Unable to disable notifications.");
          }

          // Remove local browser subscription
          await subscription.unsubscribe();
        }

        setNotificationsEnabled(false);
      } else {
        // Request permission and create browser subscription
        const subscription = await subscribeToPush();

        // Register subscription with backend
        const response = await pushSubscription(toPushSubscriptionData(subscription)) 

        setNotificationsEnabled(true);
      }
    } catch (e: unknown) {
      if (e instanceof UnauthorizedError) {
        router.replace("/login");
        return;
      }

      const msg = getErrorMessage(e);
      setNotificationError(translations("errors.createFailed", { message: msg }));
    } finally {
      setLoadingNotifications(false);
    }
  }

  async function submitUsername(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (user == null) {
      setError(translations("errors.noUser"));
      return;
    }

    if (!newUsername.trim()) {
      setError(translations("errors.usernameRequired"));
      return;
    }

    setSavingUsername(true);

    try {
      const userRes = await changeUsername({
        id: user.id,
        newUsername: newUsername.trim(),
      });

      setSuccess(translations("success.usernameUpdated"));
      setUser(userRes);
    } catch (e: unknown) {
      if (e instanceof UnauthorizedError) {
        router.replace("/login");
        return;
      }

      setError(getErrorMessage(e));
    } finally {
      setSavingUsername(false);
    }
  }

  async function submitPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (user == null) {
      setError(translations("errors.noUser"));
      return;
    }

    if (!oldPassword.trim()) {
      setError(translations("errors.oldPasswordRequired"));
      return;
    }

    if (!newPassword.trim()) {
      setError(translations("errors.newPasswordRequired"));
      return;
    }

    if (newPassword.length < 6) {
      setError(translations("errors.passwordMinLength"));
      return;
    }

    if (!passwordConfirmed) {
      setError(translations("errors.passwordsNotMatch"));
      return;
    }

    setSavingPassword(true);

    try {
      await changeUserPassword({
        id: user.id,
        oldPassword,
        newPassword,
      });

      setSuccess(translations("success.passwordUpdated"));
      setOldPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch (e: unknown) {
      if (e instanceof UnauthorizedError) {
        router.replace("/login");
        return;
      }

      setError(getErrorMessage(e));
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="rounded-xl border h-auto bg-white/10 border-white/20 p-6 shadow-hard-br space-y-6 lg:w-1/2 w-full mt-6">
      <header className="relative mb-4 mx-1 flex items-center justify-center rounded-xl border border-custom-sand-dune/30 bg-custom-sand-dune/5 px-6 py-3 shadow-sm">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold tracking-tight text-custom-sand-dune">
            {translations("settingTitle")}
          </h1>
        </div>
      </header>

      <div>
        <p className="mt-1 text-sm text-gray-500">
          {translations("description")}
        </p>
      </div>

      {success && (
        <div className="rounded-lg bg-white/10 px-3 py-2 text-sm text-green-500">
          {success}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Username */}
      <form onSubmit={submitUsername} className="space-y-4">
        <Field
          id="newUsername"
          label={translations("fields.newUsername")}
          value={newUsername}
          onChange={setNewUsername}
          placeholder={translations("placeholders.username")}
        />

        <div className="flex flex-row-reverse items-center justify-between gap-2">
          <button
            type="submit"
            disabled={usernameUnchanged || savingUsername}
            className="h-10 rounded-lg bg-custom-validation-green px-5 text-sm text-white disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {savingUsername
              ? generalTranslations("actions.saving")
              : translations("actions.updateUsername")}
          </button>
        </div>
      </form>

      <div className="border-t" />

      {/* Notifications */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-custom-sand-dune" />

          <h2 className="text-base font-semibold text-custom-sand-dune">
            {translations("notifications.title")}
          </h2>
        </div>

        <p className="text-sm text-gray-500">
          {translations("notifications.description")}
        </p>

        {!notificationsSupported ? (
          <p className="text-sm text-red-500">
            {translations("notifications.notSupported")}
          </p>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm">
              {notificationsEnabled ? (
                <>
                  <Bell className="h-4 w-4 text-green-500" />
                  <span className="text-green-500">
                    {translations("notifications.enabled")}
                  </span>
                </>
              ) : (
                <>
                  <BellOff className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-500">
                    {translations("notifications.disabled")}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={toggleNotifications}
              disabled={loadingNotifications}
              className={`h-10 rounded-lg px-5 text-sm text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${
                notificationsEnabled
                  ? "bg-gray-500 hover:bg-gray-600"
                  : "bg-custom-validation-green hover:opacity-90"
              }`}
            >
              {loadingNotifications
                ? generalTranslations("actions.loading")
                : notificationsEnabled
                  ? translations("notifications.disable")
                  : translations("notifications.enable")}
            </button>
          </div>
        )}

        {notificationError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {notificationError}
          </div>
        )}
      </section>

      <div className="border-t" />

      {/* Password */}
      <form onSubmit={submitPassword} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field
            id="oldPassword"
            label={translations("fields.oldPassword")}
            value={oldPassword}
            onChange={setOldPassword}
            placeholder={translations("placeholders.password")}
            type="password"
          />

          <Field
            id="newPassword"
            label={translations("fields.newPassword")}
            value={newPassword}
            onChange={setNewPassword}
            placeholder={translations("placeholders.password")}
            type="password"
          />

          <Field
            id="confirmNewPassword"
            label={translations("fields.confirmNewPassword")}
            value={confirmNewPassword}
            onChange={setConfirmNewPassword}
            placeholder={translations("placeholders.password")}
            type="password"
          />
        </div>

        <div className="flex flex-row-reverse items-center justify-between gap-2">
          <button
            type="submit"
            disabled={!passwordConfirmed || savingPassword || !newPassword}
            className="h-10 rounded-lg bg-custom-validation-green px-5 text-sm text-white disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {savingPassword
              ? generalTranslations("actions.saving")
              : translations("actions.updatePassword")}
          </button>
        </div>
      </form>
    </div>
  );
}