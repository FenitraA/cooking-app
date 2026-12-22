
export async function requestNotificationPermission() {
  if (!("Notification" in window)) {
    throw new Error("Notifications are not supported.");
  }

  return Notification.requestPermission();
}

export async function unsubscribeFromPush() {
  const registration = await navigator.serviceWorker.getRegistration("/");

  if (!registration) {
    return;
  }

  const subscription =
    await registration.pushManager.getSubscription();

  if (!subscription) {
    return;
  }

  const endpoint = subscription.endpoint;

  await subscription.unsubscribe();

  await fetch("/api/notifications/unsubscribe", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ endpoint }),
  });
}