import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        StarhaltBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

// The game's own native pieces, registered when the app starts.
class StarhaltBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(ICloudSavePlugin())
    }
}

// iCloud saving: keeps a copy of the player's save in their iCloud
// (key-value storage, up to 1 MB), so it survives deleting the app or moving
// to a new phone. The game decides what to save and when
// (beta/scripts/cloudsave.js). Needs the iCloud capability with
// "Key-value storage" turned on in Xcode (docs/IOS-APP.md).
@objc(ICloudSavePlugin)
public class ICloudSavePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ICloudSavePlugin"
    public let jsName = "ICloudSave"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise),
    ]
    private let store = NSUbiquitousKeyValueStore.default
    private let key = "starhalt-save"

    override public func load() {
        store.synchronize()
    }

    @objc func get(_ call: CAPPluginCall) {
        store.synchronize()
        call.resolve(["value": store.string(forKey: key) ?? ""])
    }

    @objc func set(_ call: CAPPluginCall) {
        guard let value = call.getString("value") else {
            call.reject("Nothing to save")
            return
        }
        store.set(value, forKey: key)
        store.synchronize()
        call.resolve()
    }
}
