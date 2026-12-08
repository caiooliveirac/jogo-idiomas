import Foundation
import WebKit
#if os(iOS)
import UIKit
#endif

/// Configuração imutável lida do `Info.plist` do bundle atual.
struct GameAppConfig {
    let plataforma: String
    let perfil: String
    let versao: String
    let bundleId: String
    let cloudAPIBase: String?

    static func fromMainBundle() -> GameAppConfig {
        let info = Bundle.main.infoDictionary ?? [:]

        #if os(macOS)
        let defaultPlatform = "macos"
        let defaultProfile = "desktop"
        let defaultBundleId = "br.com.mnrs.idiomas.jogo.macos"
        #else
        let defaultPlatform = "ios"
        let defaultProfile = "leve"
        let defaultBundleId = "br.com.mnrs.idiomas.jogo.ios"
        #endif

        let plataforma = (info["JOGO_PLATFORM"] as? String)
            .flatMap { $0.isEmpty ? nil : $0 } ?? defaultPlatform
        let perfil = (info["JOGO_PROFILE"] as? String)
            .flatMap { $0.isEmpty ? nil : $0 } ?? defaultProfile
        let versao = (info["CFBundleShortVersionString"] as? String)
            .flatMap { $0.isEmpty ? nil : $0 } ?? "1.0.0"
        let bundleId = Bundle.main.bundleIdentifier
            .flatMap { $0.isEmpty ? nil : $0 } ?? defaultBundleId
        let cloudAPIBase = (info["JOGO_CLOUD_API_BASE"] as? String)
            .flatMap { $0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : $0 }

        return GameAppConfig(
            plataforma: plataforma,
            perfil: perfil,
            versao: versao,
            bundleId: bundleId,
            cloudAPIBase: cloudAPIBase
        )
    }
}

/// Ponte de persistência durável em `Application Support/<bundleId>/dados-locais-v1.json`.
/// Injeta `window.__JOGO_APP__` e `window.__JOGO_DADOS_INICIAIS__` no carregamento inicial
/// e grava atualizações vindas de `jogoDadosLocais` de forma atômica em fila serial dedicada,
/// nunca apagando automaticamente o progresso salvo pelo jogador.
final class GameStorageBridge: NSObject, WKScriptMessageHandler {
    static let messageHandlerName = "jogoDadosLocais"
    static let schemeName = GameSchemeHandler.scheme
    static let apiBasePath = GameSchemeHandler.apiPathPrefix
    static let flushEventName = "jogo:flush-dados"
    static let fileName = "dados-locais-v1.json"
    static let schemaVersion = 1

    static let maxPayloadBytes = 4 * 1024 * 1024
    static let maxValueBytes = 2 * 1024 * 1024

    /// Conjunto fechado das 5 chaves locais usadas pelo jogo web.
    static let allowedKeys: Set<String> = [
        "freiburg-memoria-v1",
        "jogo-idiomas:conversa",
        "jogo-idiomas:camadas",
        "jogo-idiomas:carimbosVistos",
        "jogo-idiomas:estiloAndar",
    ]

    private struct ValidatedPayload {
        let data: Data
        let keyCount: Int
    }

    let config: GameAppConfig
    let directoryURL: URL
    let fileURL: URL

    private let writeQueue = DispatchQueue(
        label: "br.com.mnrs.idiomas.jogo.storage",
        qos: .utility
    )

    init(config: GameAppConfig = .fromMainBundle()) {
        self.config = config
        let resolvedDir = Self.resolveStorageDirectory(bundleId: config.bundleId)
        self.directoryURL = resolvedDir
        self.fileURL = resolvedDir.appendingPathComponent(Self.fileName, isDirectory: false)
        super.init()
        ensureStorageDirectoryExists()
    }

    // MARK: - Caminho estável em Application Support

    private static func resolveStorageDirectory(bundleId: String) -> URL {
        let fileManager = FileManager.default
        if let appSupport = try? fileManager.url(
            for: .applicationSupportDirectory,
            in: .userDomainMask,
            appropriateFor: nil,
            create: true
        ) {
            return appSupport.appendingPathComponent(bundleId, isDirectory: true)
        }

        let fallbackBase = fileManager.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
            ?? fileManager.temporaryDirectory
        return fallbackBase.appendingPathComponent(bundleId, isDirectory: true)
    }

    private func ensureStorageDirectoryExists() {
        let fileManager = FileManager.default
        do {
            try fileManager.createDirectory(
                at: directoryURL,
                withIntermediateDirectories: true,
                attributes: nil
            )
            Self.ensureIncludedInBackup(directoryURL)
            if fileManager.fileExists(atPath: fileURL.path) {
                Self.ensureIncludedInBackup(fileURL)
            }
        } catch {
            // Se falhar na criação inicial, novas tentativas ocorrerão na escrita atômica.
        }
    }

    private static func ensureIncludedInBackup(_ url: URL) {
        var mutableURL = url
        var values = URLResourceValues()
        values.isExcludedFromBackup = false
        try? mutableURL.setResourceValues(values)
    }

    // MARK: - Leitura inicial e WKUserScript

    func loadInitialData() -> [String: Any]? {
        writeQueue.sync {
            readValidatedFileOnQueue()
        }
    }

    private func readValidatedFileOnQueue() -> [String: Any]? {
        guard FileManager.default.fileExists(atPath: fileURL.path) else {
            return nil
        }

        do {
            let data = try Data(contentsOf: fileURL)
            guard data.count <= Self.maxPayloadBytes else {
                return nil
            }
            let rawObject = try JSONSerialization.jsonObject(with: data, options: [])
            return Self.extractValidatedObject(from: rawObject, allowUnknownKeysFiltered: true)
        } catch {
            // Nunca apaga nem sobrescreve o arquivo se houver falha transitória de leitura.
            return nil
        }
    }

    /// Serializa objeto JSON e escapa caracteres que podem quebrar `<script>` / sintaxe JS.
    static func serializeForJavaScript(_ object: Any) -> String? {
        guard JSONSerialization.isValidJSONObject(object),
              let data = try? JSONSerialization.data(withJSONObject: object, options: [.sortedKeys]),
              var json = String(data: data, encoding: .utf8) else {
            return nil
        }

        json = json
            .replacingOccurrences(of: "<", with: "\\u003c")
            .replacingOccurrences(of: ">", with: "\\u003e")
            .replacingOccurrences(of: "&", with: "\\u0026")
            .replacingOccurrences(of: "\u{2028}", with: "\\u2028")
            .replacingOccurrences(of: "\u{2029}", with: "\\u2029")
        return json
    }

    func makeBootstrapUserScript() -> WKUserScript {
        let appInfo: [String: Any] = [
            "plataforma": config.plataforma,
            "perfil": config.perfil,
            "versao": config.versao,
            "bundleId": config.bundleId,
            "esquema": Self.schemeName,
            "apiBase": Self.apiBasePath,
            "dadosLocaisCaminho": fileURL.path,
        ]

        let appJSON = Self.serializeForJavaScript(appInfo) ?? "{}"
        let initialDataJSON: String
        if let initialData = loadInitialData(),
           let encoded = Self.serializeForJavaScript(initialData) {
            initialDataJSON = encoded
        } else {
            initialDataJSON = "null"
        }

        let source = """
        window.__JOGO_APP__ = \(appJSON);
        window.__JOGO_DADOS_INICIAIS__ = \(initialDataJSON);
        """

        return WKUserScript(
            source: source,
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        )
    }

    // MARK: - WKScriptMessageHandler (jogoDadosLocais)

    func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage
    ) {
        guard message.name == Self.messageHandlerName else { return }
        guard message.frameInfo.isMainFrame else { return }

        let origin = message.frameInfo.securityOrigin
        guard origin.protocol.lowercased() == Self.schemeName,
              origin.host.lowercased() == GameSchemeHandler.host else {
            return
        }

        guard let payload = Self.validateAndEncodePayload(message.body) else {
            return
        }

        persistAtomically(payload)
    }

    /// Aguarda escritas assíncronas já enfileiradas concluírem (usado no encerramento do app).
    func flushPendingWrites() {
        writeQueue.sync {}
    }

    private func persistAtomically(_ payload: ValidatedPayload) {
        #if os(iOS)
        let backgroundTask = OneShotBackgroundTask(name: "JogoIdiomasSalvarDadosLocais")
        #endif

        writeQueue.async { [self] in
            #if os(iOS)
            defer { backgroundTask.end() }
            #endif

            // Proteção extra: nunca sobrescreve um save já preenchido com um snapshot vazio.
            if payload.keyCount == 0,
               let existing = self.readValidatedFileOnQueue(),
               let existingKeys = existing["chaves"] as? [String: String],
               !existingKeys.isEmpty {
                return
            }

            do {
                try FileManager.default.createDirectory(
                    at: self.directoryURL,
                    withIntermediateDirectories: true,
                    attributes: nil
                )
                Self.ensureIncludedInBackup(self.directoryURL)
                try payload.data.write(to: self.fileURL, options: [.atomic])
                Self.ensureIncludedInBackup(self.fileURL)
            } catch {
                // Falha isolada de I/O não interrompe a sessão em andamento.
            }
        }
    }

    // MARK: - Validação estrita do contrato v1

    private static func isBoolean(_ number: NSNumber) -> Bool {
        CFGetTypeID(number) == CFBooleanGetTypeID()
    }

    private static func extractValidatedObject(
        from raw: Any,
        allowUnknownKeysFiltered: Bool
    ) -> [String: Any]? {
        guard let dict = raw as? [String: Any] else {
            return nil
        }

        guard let versionNumber = dict["v"] as? NSNumber,
              !isBoolean(versionNumber),
              versionNumber.intValue == schemaVersion,
              versionNumber.doubleValue == Double(schemaVersion) else {
            return nil
        }

        guard let timestampNumber = dict["atualizadoEm"] as? NSNumber,
              !isBoolean(timestampNumber) else {
            return nil
        }
        let atualizadoEm = timestampNumber.doubleValue
        guard atualizadoEm.isFinite, atualizadoEm >= 0 else {
            return nil
        }

        guard let rawKeys = dict["chaves"] as? [String: Any] else {
            return nil
        }

        var validatedKeys: [String: String] = [:]
        for (key, value) in rawKeys {
            if !allowedKeys.contains(key) {
                if allowUnknownKeysFiltered {
                    continue
                }
                return nil
            }
            guard let stringValue = value as? String else {
                return nil
            }
            guard stringValue.utf8.count <= maxValueBytes else {
                return nil
            }
            validatedKeys[key] = stringValue
        }

        return [
            "v": schemaVersion,
            "atualizadoEm": Int64(atualizadoEm.rounded(.towardZero)),
            "chaves": validatedKeys,
        ]
    }

    private static func validateAndEncodePayload(_ body: Any) -> ValidatedPayload? {
        guard let validated = extractValidatedObject(from: body, allowUnknownKeysFiltered: false),
              let keys = validated["chaves"] as? [String: String],
              let encoded = try? JSONSerialization.data(
                  withJSONObject: validated,
                  options: [.sortedKeys]
              ),
              encoded.count <= maxPayloadBytes else {
            return nil
        }

        return ValidatedPayload(data: encoded, keyCount: keys.count)
    }
}

#if os(iOS)
/// Encapsula `UIBackgroundTaskIdentifier` com encerramento único e seguro entre threads.
private final class OneShotBackgroundTask {
    private let lock = NSLock()
    private var taskID: UIBackgroundTaskIdentifier = .invalid

    init(name: String) {
        let id = UIApplication.shared.beginBackgroundTask(withName: name) { [weak self] in
            self?.end()
        }
        lock.lock()
        taskID = id
        lock.unlock()
    }

    func end() {
        lock.lock()
        let idToEnd = taskID
        taskID = .invalid
        lock.unlock()

        guard idToEnd != .invalid else { return }
        DispatchQueue.main.async {
            UIApplication.shared.endBackgroundTask(idToEnd)
        }
    }
}
#endif
