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

  @objc func getProduct(_ call: CAPPluginCall) {
    Task {
      do {
        let products = try await Product.products(for: [sku])
        guard let product = products.first else {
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
    Task {
      do {
        let products = try await Product.products(for: [sku])
        guard let product = products.first else {
          call.reject("StoreKit 里还没有 \(sku)")
          return
        }
        switch try await product.purchase() {
        case .success(let verification):
          let transaction = try self.unwrap(verification)
          await transaction.finish()
          call.resolve(["ok": true])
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
    Task {
      do {
        try await AppStore.sync()
        if await self.owned() {
          call.resolve(["ok": true])
        } else {
          call.resolve(["ok": false, "message": "没有找到可恢复的购买。"])
        }
      } catch {
        call.reject(error.localizedDescription)
      }
    }
  }

  @objc func status(_ call: CAPPluginCall) {
    Task {
      call.resolve(["owned": await self.owned()])
    }
  }

  private func owned() async -> Bool {
    for await item in Transaction.currentEntitlements {
      if let transaction = try? unwrap(item), transaction.productID == sku {
        return true
      }
    }
    return false
  }

  private func unwrap<T>(_ result: VerificationResult<T>) throws -> T {
    switch result {
    case .verified(let value):
      return value
    default:
      throw NSError(domain: "LifetimeStore", code: 1)
    }
  }
}
