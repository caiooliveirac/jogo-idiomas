import SwiftUI
import WebKit
#if os(iOS)
import AVFoundation
import UIKit
#elseif os(macOS)
import AppKit
#endif

/// Wrapper fraco para evitar ciclo de retenção forte no `WKUserContentController`.
private final class WeakScriptMessageHandler: NSObject, WKScriptMessageHandler {
    private weak var target: WKScriptMessageHandler?

    init(_ target: WKScriptMessageHandler) {
        self.target = target
        super.init()
    }

    func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage
    ) {
        target?.userContentController(userContentController, didReceive: message)
    }
}

#if os(macOS)
/// `WKWebView` que solicita foco de teclado automaticamente ao entrar na janela,
/// garantindo resposta imediata a WASD, setas e atalhos sem exigir clique extra.
private final class FocusableGameWebView: WKWebView {
    override var acceptsFirstResponder: Bool { true }

    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        guard let targetWindow = window else { return }
        targetWindow.collectionBehavior.insert(.fullScreenPrimary)
        DispatchQueue.main.async { [weak self, weak targetWindow] in
            guard let self = self, let targetWindow = targetWindow else { return }
            targetWindow.makeFirstResponder(self)
        }
    }
}
#endif

/// Controlador multiplataforma do `WKWebView` offline do Jogo de Idiomas.
@MainActor
final class GameWebViewController: NSObject, ObservableObject, WKNavigationDelegate, WKUIDelegate {
    let config: GameAppConfig
    let storageBridge: GameStorageBridge
    let schemeHandler: GameSchemeHandler
    let webView: WKWebView

    private let userContentController: WKUserContentController
    private var didFlushOnTerminate = false

    override init() {
        let appConfig = GameAppConfig.fromMainBundle()
        let bridge = GameStorageBridge(config: appConfig)
        let handler = GameSchemeHandler(
            cloudAPIBaseString: appConfig.cloudAPIBase,
            accessClientId: appConfig.accessClientId,
            accessClientSecret: appConfig.accessClientSecret
        )

        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = WKWebsiteDataStore.default()
        configuration.setURLSchemeHandler(handler, forURLScheme: GameSchemeHandler.scheme)
        configuration.mediaTypesRequiringUserActionForPlayback = []
        configuration.defaultWebpagePreferences.allowsContentJavaScript = true
        configuration.preferences.isElementFullscreenEnabled = true

        #if os(iOS)
        configuration.allowsInlineMediaPlayback = true
        configuration.allowsPictureInPictureMediaPlayback = false
        #endif

        let ucc = configuration.userContentController
        ucc.addUserScript(bridge.makeBootstrapUserScript())
        ucc.add(WeakScriptMessageHandler(bridge), name: GameStorageBridge.messageHandlerName)

        #if os(macOS)
        let view = FocusableGameWebView(frame: .zero, configuration: configuration)
        #else
        let view = WKWebView(frame: .zero, configuration: configuration)
        #endif

        #if DEBUG
        if #available(iOS 16.4, macOS 13.3, *) {
            view.isInspectable = true
        }
        #endif

        self.config = appConfig
        self.storageBridge = bridge
        self.schemeHandler = handler
        self.userContentController = ucc
        self.webView = view

        super.init()

        view.navigationDelegate = self
        view.uiDelegate = self

        #if os(iOS)
        configureAudioSession()
        let paperColor = UIColor(red: 232.0 / 255.0, green: 217.0 / 255.0, blue: 192.0 / 255.0, alpha: 1.0)
        view.isOpaque = false
        view.backgroundColor = paperColor
        view.scrollView.backgroundColor = paperColor
        view.scrollView.isScrollEnabled = false
        view.scrollView.bounces = false
        view.scrollView.alwaysBounceVertical = false
        view.scrollView.alwaysBounceHorizontal = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        #endif

        loadGame()
    }

    deinit {
        let ucc = userContentController
        DispatchQueue.main.async {
            ucc.removeScriptMessageHandler(forName: GameStorageBridge.messageHandlerName)
        }
    }

    func loadGame() {
        let request = URLRequest(
            url: GameSchemeHandler.initialURL,
            cachePolicy: .reloadIgnoringLocalCacheData,
            timeoutInterval: 30
        )
        webView.load(request)
    }

    private func refreshBootstrapUserScript() {
        userContentController.removeAllUserScripts()
        userContentController.addUserScript(storageBridge.makeBootstrapUserScript())
    }

    /// Solicita ao jogo web que descarregue o estado local para a ponte nativa.
    func flushLocalData() {
        let script = "window.dispatchEvent(new CustomEvent('\(GameStorageBridge.flushEventName)'));"
        webView.evaluateJavaScript(script, completionHandler: nil)
    }

    /// Notifica o jogo web quando o app volta ao primeiro plano para sincronizar a conta.
    func notifyAppActive() {
        let script = "window.dispatchEvent(new CustomEvent('jogo:app-ativo'));"
        webView.evaluateJavaScript(script, completionHandler: nil)
    }

    /// Garante envio do evento de flush e conclusão das escritas atômicas ao encerrar.
    func flushLocalDataBeforeTerminate() {
        guard !didFlushOnTerminate else { return }
        didFlushOnTerminate = true

        var jsFinished = false
        let script = "window.dispatchEvent(new CustomEvent('\(GameStorageBridge.flushEventName)'));"
        webView.evaluateJavaScript(script) { _, _ in
            jsFinished = true
        }

        let deadline = Date(timeIntervalSinceNow: 0.35)
        while !jsFinished && Date() < deadline {
            RunLoop.current.run(mode: .default, before: Date(timeIntervalSinceNow: 0.02))
        }

        storageBridge.flushPendingWrites()
    }

    #if os(iOS)
    func configureAudioSession() {
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .default, options: [])
            try session.setActive(true)
        } catch {
            // Mantém o jogo funcional mesmo se a sessão de áudio falhar ao ativar.
        }
    }
    #endif

    #if os(macOS)
    func focusWebView() {
        guard let window = webView.window else { return }
        window.makeFirstResponder(webView)
    }
    #endif

    private func openExternally(_ url: URL) {
        #if os(macOS)
        NSWorkspace.shared.open(url)
        #elseif os(iOS)
        UIApplication.shared.open(url, options: [:], completionHandler: nil)
        #endif
    }

    // MARK: - WKNavigationDelegate

    func webView(
        _ webView: WKWebView,
        decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        guard let url = navigationAction.request.url else {
            decisionHandler(.cancel)
            return
        }

        let scheme = url.scheme?.lowercased() ?? ""
        if GameStorageBridge.isGameDocument(url) {
            if navigationAction.targetFrame?.isMainFrame == true {
                refreshBootstrapUserScript()
            }
            decisionHandler(.allow)
            return
        }

        if url.absoluteString == "about:blank" {
            decisionHandler(.allow)
            return
        }

        if scheme == "http" || scheme == "https" || scheme == "mailto" {
            let isUserActivated = navigationAction.navigationType == .linkActivated
            if isUserActivated {
                openExternally(url)
            }
            decisionHandler(.cancel)
            return
        }

        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        #if os(macOS)
        focusWebView()
        #endif
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        // Re-injeta o snapshot mais recente salvo em disco antes de recarregar.
        refreshBootstrapUserScript()
        loadGame()
    }

    // MARK: - WKUIDelegate

    func webView(
        _ webView: WKWebView,
        createWebViewWith configuration: WKWebViewConfiguration,
        for navigationAction: WKNavigationAction,
        windowFeatures: WKWindowFeatures
    ) -> WKWebView? {
        guard let url = navigationAction.request.url else { return nil }
        let scheme = url.scheme?.lowercased() ?? ""

        if GameStorageBridge.isGameDocument(url) {
            webView.load(navigationAction.request)
        } else if navigationAction.navigationType == .linkActivated && ["http", "https", "mailto"].contains(scheme) {
            openExternally(url)
        }
        return nil
    }

    func webView(
        _ webView: WKWebView,
        requestMediaCapturePermissionFor origin: WKSecurityOrigin,
        initiatedByFrame frame: WKFrameInfo,
        type: WKMediaCaptureType,
        decisionHandler: @escaping (WKPermissionDecision) -> Void
    ) {
        let isLocalGame = origin.protocol.lowercased() == GameSchemeHandler.scheme
            && origin.host.lowercased() == GameSchemeHandler.host
        if isLocalGame && type == .microphone {
            decisionHandler(.prompt)
        } else {
            decisionHandler(.deny)
        }
    }
}

// MARK: - SwiftUI Representable

#if os(macOS)
struct GameWebView: NSViewRepresentable {
    @ObservedObject var controller: GameWebViewController

    func makeNSView(context: Context) -> WKWebView {
        controller.webView
    }

    func updateNSView(_ nsView: WKWebView, context: Context) {
        if let window = nsView.window, window.firstResponder !== nsView {
            window.makeFirstResponder(nsView)
        }
    }
}
#elseif os(iOS)
struct GameWebView: UIViewRepresentable {
    @ObservedObject var controller: GameWebViewController

    func makeUIView(context: Context) -> WKWebView {
        controller.webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
#endif
