import Capacitor
import StoreKit

@objc(LifetimeStorePlugin)
public class LifetimeStorePlugin: CAPPlugin, CAPBridgedPlugin {
  public let identifier = "LifetimeStorePlugin"
  public let jsName = "LifetimeStore"
  public let pluginMethods: [CAPPluginMethod] = [
    CAPPluginMethod(name: "getProduct", returnType: CAPPluginReturnPromise),
    CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
    CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise),
    CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
  ]

  private let sku = "unlock.lifetime"
  private var updatesTask: Task<Void, Never>?

  public override func load() {
    updatesTask = Task { @MainActor [weak self] in
      for await result in Transaction.updates {
        guard let self else { return }
        do {
          let transaction = try self.unwrap(result)
          guard transaction.productID == self.sku else { continue }
          let isOwned = try await self.owned()
          await transaction.finish()
          self.notifyListeners("entitlementChanged", data: ["owned": isOwned])
        } catch {
          CAPLog.print("LifetimeStore transaction verification failed: \(error.localizedDescription)")
        }
      }
    }
  }

  deinit {
    updatesTask?.cancel()
  }

  @objc func getProduct(_ call: CAPPluginCall) {
    Task { @MainActor in
      do {
        let products = try await Product.products(for: [sku])
        guard let product = products.first(where: { $0.id == sku }) else {
          call.reject("StoreKit 里还没有 \(sku)")
          return
        }
        call.resolve(["price": product.displayPrice, "title": product.displayName])
      } catch {
        call.reject(error.localizedDescription)
      }
    }
  }

  @objc func purchase(_ call: CAPPluginCall) {
    Task { @MainActor in
      do {
        let products = try await Product.products(for: [sku])
        guard let product = products.first(where: { $0.id == sku }) else {
          call.reject("StoreKit 里还没有 \(sku)")
          return
        }
        switch try await product.purchase() {
        case .success(let verification):
          let transaction = try self.unwrap(verification)
          guard self.isActiveEntitlement(transaction) else {
            call.reject("购买未返回有效的终身解锁权益。")
            return
          }
          let isOwned = try await self.owned()
          await transaction.finish()
          self.notifyListeners("entitlementChanged", data: ["owned": isOwned])
          if isOwned {
            call.resolve(["ok": true, "owned": true])
          } else {
            call.resolve(["ok": false, "owned": false, "message": "还未找到有效的购买权益，请尝试恢复购买。"])
          }
        case .userCancelled:
          call.resolve(["ok": false, "cancelled": true])
        case .pending:
          call.resolve(["ok": false, "message": "购买待确认"])
        @unknown default:
          call.resolve(["ok": false])
        }
      } catch {
        call.reject(error.localizedDescription)
      }
    }
  }

  @objc func restore(_ call: CAPPluginCall) {
    Task { @MainActor in
      do {
        try await AppStore.sync()
        let isOwned = try await self.owned()
        self.notifyListeners("entitlementChanged", data: ["owned": isOwned])
        if isOwned {
          call.resolve(["ok": true, "owned": true])
        } else {
          call.resolve(["ok": false, "owned": false, "message": "没有找到可恢复的购买。"])
        }
      } catch {
        call.reject(error.localizedDescription)
      }
    }
  }

  @objc func status(_ call: CAPPluginCall) {
    Task { @MainActor in
      do {
        call.resolve(["owned": try await self.owned()])
      } catch {
        call.reject(error.localizedDescription)
      }
    }
  }

  private func owned() async throws -> Bool {
    var isOwned = false
    for await item in Transaction.currentEntitlements {
      let transaction = try unwrap(item)
      if isActiveEntitlement(transaction) {
        isOwned = true
      }
    }
    return isOwned
  }

  private func isActiveEntitlement(_ transaction: Transaction) -> Bool {
    transaction.productID == sku && transaction.revocationDate == nil && !transaction.isUpgraded
  }

  private func unwrap<T>(_ result: VerificationResult<T>) throws -> T {
    switch result {
    case .verified(let value):
      return value
    case .unverified(_, let error):
      throw error
    }
  }
}
