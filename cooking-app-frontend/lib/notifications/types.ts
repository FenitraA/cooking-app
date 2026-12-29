import { CamelCasedPropertiesDeep } from "../case-types";

// Push notification subscription

export interface PushSubscriptionDataApiRequest {
  endpoint: string;
  expirationTime?: number | null;
  keys: Record<string, string>;
}

export type PushSubscriptionData =
  CamelCasedPropertiesDeep<PushSubscriptionDataApiRequest>;

// Push notification unsubscription

export interface PushUnsubscriptionDataApiRequest {
  endpoint: string;
}

export type PushUnsubscriptionData =
  CamelCasedPropertiesDeep<PushUnsubscriptionDataApiRequest>;

export function toPushSubscriptionData(
  subscription: PushSubscriptionJSON
): PushSubscriptionData {
  if (!subscription.endpoint || !subscription.keys?.p256dh || !subscription.keys?.auth) {
    throw new Error("Invalid push subscription");
  }

  return {
    endpoint: subscription.endpoint,
    expirationTime: subscription.expirationTime,
    keys: {
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    },
  };
}
export function toPushUnSubscriptionData(
  subscription: PushSubscriptionJSON
): PushUnsubscriptionData {
  if (!subscription.endpoint ) {
    throw new Error("Invalid data");
  }

  return {
    endpoint: subscription.endpoint
  };
}