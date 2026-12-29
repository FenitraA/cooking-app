import { apiFetch } from "../api-client";
import { BASE_URL } from "../variables";
import { PushSubscriptionData, PushUnsubscriptionData } from "./types";

export function pushSubscription(
  body: PushSubscriptionData,
): Promise<string> {
  return apiFetch<string>(`${BASE_URL}/proxy/notifications/subscribe`, {
    method: "POST",
    json: body,
  });
}


export function unsubscribe(
  body: PushUnsubscriptionData,
): Promise<string> {
  return apiFetch<string>(`${BASE_URL}/proxy/notifications/unsubscribe`, {
    method: "DELETE",
    json: body,
  });
}