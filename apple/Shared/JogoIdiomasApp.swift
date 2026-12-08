import SwiftUI
#if os(macOS)
import AppKit
#elseif os(iOS)
import UIKit
#endif

#if os(macOS)
@MainActor
final class MacAppDelegate: NSObject, NSApplicationDelegate {
    weak var controller: GameWebViewController?

    func applicationDidBecomeActive(_ notification: Notification) {
        controller?.focusWebView()
        controller?.notifyAppActive()
    }

    func applicationWillTerminate(_ notification: Notification) {
        controller?.flushLocalDataBeforeTerminate()
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        true
    }
}
#endif

@main
@MainActor
struct JogoIdiomasApp: App {
    @Environment(\.scenePhase) private var scenePhase
    @StateObject private var controller = GameWebViewController()

    #if os(macOS)
    @NSApplicationDelegateAdaptor(MacAppDelegate.self) private var appDelegate
    #endif

    private let paperBackground = Color(
        red: 232.0 / 255.0,
        green: 217.0 / 255.0,
        blue: 192.0 / 255.0
    )

    var body: some Scene {
        #if os(macOS)
        Window("Jogo de Idiomas", id: "jogo") {
            GameWebView(controller: controller)
                .background(paperBackground)
                .frame(minWidth: 960, minHeight: 640)
                .onAppear {
                    appDelegate.controller = controller
                    controller.focusWebView()
                }
                .onChange(of: scenePhase) { newPhase in
                    switch newPhase {
                    case .inactive, .background:
                        controller.flushLocalData()
                    case .active:
                        controller.focusWebView()
                        controller.notifyAppActive()
                    @unknown default:
                        break
                    }
                }
                .onReceive(
                    NotificationCenter.default.publisher(for: NSApplication.willTerminateNotification)
                ) { _ in
                    controller.flushLocalDataBeforeTerminate()
                }
        }
        .defaultSize(width: 1280, height: 800)
        #elseif os(iOS)
        WindowGroup {
            ZStack {
                paperBackground.ignoresSafeArea()
                // Há painéis HTML de tela inteira sem env(safe-area-inset-*).
                // Protege todos os controles e o teclado nativo, não só o HUD.
                GameWebView(controller: controller)
            }
            .onChange(of: scenePhase) { newPhase in
                switch newPhase {
                case .inactive, .background:
                    controller.flushLocalData()
                case .active:
                    controller.configureAudioSession()
                    controller.notifyAppActive()
                @unknown default:
                    break
                }
            }
            .onReceive(
                NotificationCenter.default.publisher(for: UIApplication.willTerminateNotification)
            ) { _ in
                controller.flushLocalDataBeforeTerminate()
            }
        }
        #endif
    }
}
