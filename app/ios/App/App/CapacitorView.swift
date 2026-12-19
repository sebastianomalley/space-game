import SwiftUI
import Capacitor
import GameKit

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
        bridge?.registerPluginInstance(GameCenterPlugin())
        bridge?.registerPluginInstance(AppIconPlugin())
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

// Game Center: sign-in, the worldwide leaderboards and achievements. The game
// decides what to send and when (beta/scripts/gamecenter.js). Needs the
// Game Center capability in Xcode, and the leaderboards and achievements set
// up in App Store Connect (docs/GAME-CENTER.md).
@objc(GameCenterPlugin)
public class GameCenterPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "GameCenterPlugin"
    public let jsName = "GameCenter"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "submitScore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unlock", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise),
    ]

    @objc func signIn(_ call: CAPPluginCall) {
        let player = GKLocalPlayer.local
        if player.isAuthenticated { call.resolve(["signedIn": true]); return }
        var answered = false
        player.authenticateHandler = { [weak self] viewController, error in
            DispatchQueue.main.async {
                if let vc = viewController {
                    self?.bridge?.viewController?.present(vc, animated: true)
                    return
                }
                if !answered { answered = true; call.resolve(["signedIn": player.isAuthenticated]) }
            }
        }
    }

    @objc func submitScore(_ call: CAPPluginCall) {
        guard GKLocalPlayer.local.isAuthenticated, let board = call.getString("board") else { call.resolve(); return }
        let value = call.getInt("value") ?? 0
        GKLeaderboard.submitScore(value, context: 0, player: GKLocalPlayer.local, leaderboardIDs: [board]) { _ in call.resolve() }
    }

    @objc func unlock(_ call: CAPPluginCall) {
        guard GKLocalPlayer.local.isAuthenticated, let id = call.getString("id") else { call.resolve(); return }
        let achievement = GKAchievement(identifier: id)
        achievement.percentComplete = 100
        achievement.showsCompletionBanner = true
        GKAchievement.report([achievement]) { _ in call.resolve() }
    }

    @objc func show(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if #available(iOS 14.0, *) {
                GKAccessPoint.shared.trigger(state: .leaderboards) {}
            }
            call.resolve()
        }
    }
}

// App icon: lets the player pick which icon shows on their Home Screen
// (beta/scripts/appicon.js). An empty name means the main icon, Midnight. The
// other icons are the AppIcon... sets in Assets.xcassets.
@objc(AppIconPlugin)
public class AppIconPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AppIconPlugin"
    public let jsName = "AppIcon"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise),
    ]

    @objc func get(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["name": UIApplication.shared.alternateIconName ?? ""])
        }
    }

    @objc func set(_ call: CAPPluginCall) {
        let name = call.getString("name") ?? ""
        DispatchQueue.main.async {
            UIApplication.shared.setAlternateIconName(name.isEmpty ? nil : name) { error in
                if let error = error { call.reject(error.localizedDescription) } else { call.resolve() }
            }
        }
    }
}
