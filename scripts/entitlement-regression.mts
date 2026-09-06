import assert from "node:assert/strict";
import { build } from "esbuild";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let bundleId = 0;
let checks = 0;
const check = (name: string, actual: unknown, expected: unknown) => {
  assert.deepEqual(actual, expected, name);
  checks += 1;
};

async function fixture(mode = "production", native = true, hostname = "localhost") {
  const data = new Map<string, string>();
  const classes = new Set<string>();
  const state = {
    owned: false,
    price: "US$17.99",
    statusFails: false,
    priceFails: false,
    restoreFails: false,
    purchaseFails: false,
    purchaseResult: { ok: false } as Record<string, unknown>,
    restoreResult: { ok: false, owned: false } as Record<string, unknown>,
    statusCalls: 0,
    storeListeners: 0,
    appListeners: 0,
    changed: (_value: { owned: boolean }) => {},
    foreground: (_value: { isActive: boolean }) => {},
  };
  const store = {
    async status() {
      state.statusCalls += 1;
      if (state.statusFails) throw new Error("StoreKit verification failed");
      return { owned: state.owned };
    },
    async getProduct() {
      if (state.priceFails) throw new Error("Product unavailable");
      return { price: state.price, title: "Lifetime Unlock" };
    },
    async purchase() {
      if (state.purchaseFails) throw new Error("StoreKit unavailable");
      return state.purchaseResult;
    },
    async restore() {
      if (state.restoreFails) throw new Error("Restore unavailable");
      return state.restoreResult;
    },
    async addListener(name: string, callback: typeof state.changed) {
      assert.equal(name, "entitlementChanged");
      state.storeListeners += 1;
      state.changed = callback;
      return { async remove() {} };
    },
  };
  const location = { hostname, search: "", hash: "#/" };
  const document = { documentElement: { dataset: {} as Record<string, string>, classList: { add: (name: string) => classes.add(name), contains: (name: string) => classes.has(name) } } };
  Object.assign(globalThis, {
    location,
    document,
    localStorage: { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => data.set(key, value), removeItem: (key: string) => data.delete(key) },
    window: { Capacitor: { isNativePlatform: () => native } },
    __auditStore: store,
    __auditApp: { async addListener(name: string, callback: typeof state.foreground) {
      assert.equal(name, "appStateChange");
      state.appListeners += 1;
      state.foreground = callback;
      return { async remove() {} };
    } },
  });
  const result = await build({
    stdin: { contents: 'export * as product from "./src/lib/product.ts"; export * as iap from "./src/lib/iap.ts"; export * as shot from "./src/lib/shot.ts";', resolveDir: root, loader: "ts" },
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    define: { "import.meta.env.DEV": String(mode === "development"), "import.meta.env.MODE": JSON.stringify(mode) },
    plugins: [{ name: "mock-native-boundary", setup(b) {
      b.onResolve({ filter: /^@capacitor\/(core|app)$/ }, (args) => ({ path: args.path, namespace: "audit" }));
      b.onResolve({ filter: /\/i18n$/ }, () => ({ path: "i18n", namespace: "audit" }));
      b.onLoad({ filter: /.*/, namespace: "audit" }, (args) => ({ contents: args.path === "@capacitor/core"
        ? "export function registerPlugin(){return globalThis.__auditStore;}"
        : args.path === "@capacitor/app" ? "export const App=globalThis.__auditApp;"
          : "export function t(zh,en){return en;}" }));
    } }],
  });
  const modules = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0]!.text).toString("base64")}#${++bundleId}`);
  return { ...modules, data, state, store, location, document };
}

const entitlementKey = "residual-stream-lab/entitlement";
const web = await fixture("production", false, "example.com");
check("four complete free lessons", web.product.FREE_CHAPTERS, ["predict", "token", "embed", "loom"]);
check("QKV remains paid", web.product.isFreeChapter("qkv"), false);
check("App Store remains unreleased", web.product.APP_STORE_RELEASED, false);
web.location.search = "?shot=modern&store-preview=0";
check("production ignores screenshot URL", web.shot.bootShot(), null);
web.document.documentElement.dataset.shot = "modern";
web.data.set(entitlementKey, "pro");
check("production web ignores manual and old simulated entitlements", web.product.hasPro(), false);
check("production web cannot simulate a purchase", (await web.iap.purchaseLifetime()).ok, false);
check("web has no invented StoreKit price", await web.iap.loadStorePrice(), null);
const localProduction = await fixture("production", false);
check("production on localhost is not a test unlock", localProduction.product.hasPro(), false);
check("production localhost purchase is refused", (await localProduction.iap.purchaseLifetime()).ok, false);

const native = await fixture();
let notifications = 0;
native.product.subscribeEntitlement(() => { notifications += 1; });
native.product.unlockPro();
await native.iap.hydrateEntitlement();
check("authoritative false revokes cached Pro", native.product.hasPro(), false);
check("revocation notifies UI", notifications, 2);
native.product.unlockPro();
native.state.statusFails = true;
await native.iap.hydrateEntitlement();
check("failed verification preserves existing Pro", native.product.hasPro(), true);
native.state.statusFails = false;
await native.iap.restoreLifetime();
check("authoritative empty restore revokes Pro", native.product.hasPro(), false);
native.product.unlockPro();
native.state.restoreFails = true;
await native.iap.restoreLifetime();
check("failed restore preserves existing Pro", native.product.hasPro(), true);
native.state.restoreFails = false;
native.state.restoreResult = { ok: true, owned: true };
native.product.setProEntitlement(false);
await native.iap.restoreLifetime();
check("verified restore grants Pro", native.product.hasPro(), true);
native.product.setProEntitlement(false);
native.state.purchaseResult = { ok: false, cancelled: true };
await native.iap.purchaseLifetime();
check("cancelled purchase grants nothing", native.product.hasPro(), false);
native.state.purchaseResult = { ok: false, message: "Pending" };
await native.iap.purchaseLifetime();
check("pending purchase grants nothing", native.product.hasPro(), false);
native.state.purchaseResult = { ok: true, owned: true };
await native.iap.purchaseLifetime();
check("verified purchase grants Pro", native.product.hasPro(), true);
native.state.purchaseFails = true;
await native.iap.purchaseLifetime();
check("purchase failure preserves existing Pro", native.product.hasPro(), true);
native.state.purchaseFails = false;
native.state.purchaseResult = { ok: false, owned: false };
await native.iap.purchaseLifetime();
check("verified unavailable purchase entitlement removes stale Pro", native.product.hasPro(), false);
check("real StoreKit display price is retained", await native.iap.loadStorePrice(), "US$17.99");
native.state.priceFails = true;
check("unavailable product does not fabricate a price", await native.iap.loadStorePrice(), null);
native.state.changed({ owned: false });
check("transaction revocation event locks Pro", native.product.hasPro(), false);
native.state.changed({ owned: true });
check("delayed approval event unlocks Pro", native.product.hasPro(), true);
native.state.foreground({ isActive: true });
await new Promise((resolve) => setTimeout(resolve, 0));
check("returning to foreground refreshes and revokes stale Pro", native.product.hasPro(), false);
check("transaction listener is installed only once", native.state.storeListeners, 1);
check("foreground listener is installed only once", native.state.appListeners, 1);
let finishStatus: (value: { owned: boolean }) => void = () => {};
native.store.status = () => new Promise((resolve) => { finishStatus = resolve; });
const staleStatus = native.iap.hydrateEntitlement();
native.state.changed({ owned: true });
finishStatus({ owned: false });
await staleStatus;
check("stale status cannot overwrite a newer transaction", native.product.hasPro(), true);

const development = await fixture("development", false);
development.product.setStorePreview(true);
check("local developer preview can show paid gate", development.product.hasPro(), false);
check("local simulated unlock is explicitly labelled", await development.iap.purchaseLifetime(), { ok: true, simulated: true });
check("local simulated unlock continues developer workflow", development.product.hasPro(), true);
const screenshots = await fixture("screenshots", false, "example.com");
screenshots.location.search = "?shot=modern";
check("dedicated screenshot build accepts a known scene", screenshots.shot.bootShot(), "modern");
check("dedicated screenshot scene can view paid lesson", screenshots.product.hasPro(), true);
check("screenshot build never pretends to purchase", (await screenshots.iap.purchaseLifetime()).ok, false);
console.log(`ENTITLEMENT OK — ${checks} assertions against real modules with mocked native boundaries.`);
