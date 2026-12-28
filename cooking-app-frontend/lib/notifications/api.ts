import { apiFetch } from "../api-client";
import { BASE_URL } from "../variables";
import { PushSubscriptionData } from "./types";

export function pushSubscription(
  body: PushSubscriptionData,
): Promise<PushSubscriptionData> {
  return apiFetch<PushSubscriptionData>(`${BASE_URL}/proxy/notifications/subscribe`, {
    method: "POST",
    json: body,
  });
}