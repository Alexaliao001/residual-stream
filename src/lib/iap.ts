import { registerPlugin, WebPlugin } from "@capacitor/core";
import { t } from "./i18n";
import { isNativeApp } from "./native";
import { PRICE, unlockPro } from "./product";

export type StoreProduct = { price: string; title: string };
export type PurchaseResult = { ok: boolean; cancelled?: boolean; message?: string };

type LifetimeStorePlugin = {
  getProduct(): Promise<StoreProduct>;
  purchase(): Promise<PurchaseResult>;
  restore(): Promise<PurchaseResult>;
  status(): Promise<{ owned: boolean }>;
};

class LifetimeStoreWeb extends WebPlugin implements LifetimeStorePlugin {
  async getProduct(): Promise<StoreProduct> {
    return { price: `${PRICE.cny} · ${PRICE.usd}`, title: t("终身解锁", "Lifetime unlock") };
  }
  async purchase(): Promise<PurchaseResult> {
    return { ok: true };
  }
  async restore(): Promise<PurchaseResult> {
    return { ok: false, message: t("网页没有可恢复的票据。", "The web build has no receipt to restore.") };
  }
  async status(): Promise<{ owned: boolean }> {
    return { owned: false };
  }
}

const LifetimeStore = registerPlugin<LifetimeStorePlugin>("LifetimeStore", {
  web: () => new LifetimeStoreWeb(),
});

export async function loadStorePrice(): Promise<string> {
  try {
    const p = await LifetimeStore.getProduct();
    if (p.price) return p.price;
  } catch {
    /* StoreKit not wired yet */
  }
  return `${PRICE.cny} · ${PRICE.usd}`;
}

export async function purchaseLifetime(): Promise<PurchaseResult> {
  if (isNativeApp()) {
    try {
      const r = await LifetimeStore.purchase();
      if (r.ok) unlockPro();
      return r;
    } catch {
      return {
        ok: false,
        message: t("内购暂时打不开。可先点恢复购买。", "Purchase could not open. Try Restore Purchases first."),
      };
    }
  }
  unlockPro();
  return { ok: true };
}

export async function restoreLifetime(): Promise<PurchaseResult> {
  if (!isNativeApp()) {
    return { ok: false, message: t("请在 iPhone 的 App 里恢复。", "Restore inside the iPhone app.") };
  }
  try {
    const r = await LifetimeStore.restore();
    if (r.ok) unlockPro();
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
  try {
    const s = await LifetimeStore.status();
    if (s.owned) unlockPro();
  } catch {
    /* first launch has no StoreKit session yet */
  }
}
