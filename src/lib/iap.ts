import { App } from "@capacitor/app";
import { registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import { t } from "./i18n";
import { isNativeApp } from "./native";
import { isLocalTestApp, setProEntitlement, unlockPro } from "./product";

export type StoreProduct = { price: string; title: string };
export type PurchaseResult = { ok: boolean; owned?: boolean; cancelled?: boolean; simulated?: boolean; message?: string };

type LifetimeStorePlugin = {
  getProduct(): Promise<StoreProduct>;
  purchase(): Promise<PurchaseResult>;
  restore(): Promise<PurchaseResult>;
  status(): Promise<{ owned: boolean }>;
  addListener(event: "entitlementChanged", listener: (state: { owned: boolean }) => void): Promise<PluginListenerHandle>;
};

const LifetimeStore = registerPlugin<LifetimeStorePlugin>("LifetimeStore");
let entitlementRevision = 0;
let statusRequest = 0;
let storeSubscription: Promise<PluginListenerHandle | undefined> | undefined;
let foregroundSubscription: Promise<PluginListenerHandle | undefined> | undefined;

function applyStoreEntitlement(owned: boolean): void {
  entitlementRevision += 1;
  setProEntitlement(owned);
}

function monitorEntitlement(): void {
  storeSubscription ??= LifetimeStore.addListener("entitlementChanged", (state) => {
    if (typeof state.owned === "boolean") applyStoreEntitlement(state.owned);
  }).catch(() => {
    storeSubscription = undefined;
    return undefined;
  });
  foregroundSubscription ??= App.addListener("appStateChange", (state) => {
    if (state.isActive) void hydrateEntitlement();
  }).catch(() => {
    foregroundSubscription = undefined;
    return undefined;
  });
}

export async function loadStorePrice(): Promise<string | null> {
  if (!isNativeApp()) return null;
  try {
    const p = await LifetimeStore.getProduct();
    return p.price.trim() || null;
  } catch {
    return null;
  }
}

export async function purchaseLifetime(): Promise<PurchaseResult> {
  if (isNativeApp()) {
    try {
      const r = await LifetimeStore.purchase();
      if (typeof r.owned === "boolean") applyStoreEntitlement(r.owned);
      else if (r.ok) applyStoreEntitlement(true);
      return r;
    } catch {
      return {
        ok: false,
        message: t("暂时无法连接 App Store，请稍后重试。", "Could not connect to the App Store. Please try again later."),
      };
    }
  }
  if (isLocalTestApp()) {
    unlockPro();
    return { ok: true, simulated: true };
  }
  return { ok: false, message: t("购买需要在 iPhone App 内完成。", "Purchases are available inside the iPhone app.") };
}

export async function restoreLifetime(): Promise<PurchaseResult> {
  if (!isNativeApp()) {
    return { ok: false, message: t("请在 iPhone 的 App 里恢复。", "Restore inside the iPhone app.") };
  }
  try {
    const r = await LifetimeStore.restore();
    if (typeof r.owned === "boolean") applyStoreEntitlement(r.owned);
    else if (r.ok) applyStoreEntitlement(true);
    return r.ok
      ? r
      : { ok: false, message: r.message ?? t("没有找到可恢复的购买。", "No restorable purchase found.") };
  } catch {
    return {
      ok: false,
      message: t("恢复失败。确认用的是购买时的 Apple ID。", "Restore failed. Check you are using the Apple ID that bought it."),
    };
  }
}

export async function hydrateEntitlement(): Promise<void> {
  if (!isNativeApp()) return;
  monitorEntitlement();
  const request = ++statusRequest;
  const revision = entitlementRevision;
  try {
    const s = await LifetimeStore.status();
    if (request === statusRequest && revision === entitlementRevision && typeof s.owned === "boolean") {
      applyStoreEntitlement(s.owned);
    }
  } catch {
    /* An unavailable StoreKit check must not revoke a cached purchase. */
  }
}
