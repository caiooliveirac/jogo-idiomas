import Foundation
import CoreFoundation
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
    let accessClientId: String?
    let accessClientSecret: String?

    init(
        plataforma: String,
        perfil: String,
        versao: String,
        bundleId: String,
        cloudAPIBase: String? = nil,
        accessClientId: String? = nil,
        accessClientSecret: String? = nil
    ) {
        self.plataforma = plataforma
        self.perfil = perfil
        self.versao = versao
        self.bundleId = bundleId
        self.cloudAPIBase = Self.parseOptionalInfoValue(cloudAPIBase)
        self.accessClientId = Self.parseOptionalInfoValue(accessClientId)
        self.accessClientSecret = Self.parseOptionalInfoValue(accessClientSecret)
    }

    /// Normaliza valores do Info.plist, ignorando vazios, quebras de linha e placeholders `$(...)` não expandidos.
    static func parseOptionalInfoValue(_ raw: String?) -> String? {
        guard let value = raw else { return nil }
        let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty,
              !trimmed.contains("\r"),
              !trimmed.contains("\n"),
              !trimmed.contains("$("),
              !trimmed.contains("${") else {
            return nil
        }
        return trimmed
    }

    static func fromMainBundle() -> GameAppConfig {
        fromInfoDictionary(
            Bundle.main.infoDictionary ?? [:],
            bundleIdentifier: Bundle.main.bundleIdentifier
        )
    }

    static func fromInfoDictionary(
        _ info: [String: Any],
        bundleIdentifier: String? = nil
    ) -> GameAppConfig {
        #if os(macOS)
        let defaultPlatform = "macos"
        let defaultProfile = "desktop"
        let defaultBundleId = "br.com.mnrs.idiomas.jogo.macos"
        #else
        let defaultPlatform = "ios"
        let defaultProfile = "leve"
        let defaultBundleId = "br.com.mnrs.idiomas.jogo.ios"
        #endif

        let plataforma = Self.parseOptionalInfoValue(info["JOGO_PLATFORM"] as? String) ?? defaultPlatform
        let perfil = Self.parseOptionalInfoValue(info["JOGO_PROFILE"] as? String) ?? defaultProfile
        let versao = Self.parseOptionalInfoValue(info["CFBundleShortVersionString"] as? String) ?? "1.0.0"
        let bundleId = Self.parseOptionalInfoValue(bundleIdentifier) ?? defaultBundleId
        let cloudAPIBase = Self.parseOptionalInfoValue(info["JOGO_CLOUD_API_BASE"] as? String)
        let accessClientId = Self.parseOptionalInfoValue(info["JOGO_ACCESS_CLIENT_ID"] as? String)
        let accessClientSecret = Self.parseOptionalInfoValue(info["JOGO_ACCESS_CLIENT_SECRET"] as? String)

        return GameAppConfig(
            plataforma: plataforma,
            perfil: perfil,
            versao: versao,
            bundleId: bundleId,
            cloudAPIBase: cloudAPIBase,
            accessClientId: accessClientId,
            accessClientSecret: accessClientSecret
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
    static let appActiveEventName = "jogo:app-ativo"
    static let fileName = "dados-locais-v1.json"
    static let schemaVersion = 1

    static let maxPayloadBytes = 4 * 1024 * 1024
    static let maxValueBytes = 2 * 1024 * 1024

    /// Conjunto fechado das chaves fixas locais usadas pelo jogo web.
    static let allowedKeys: Set<String> = [
        "freiburg-memoria-v1",
        "jogo-idiomas:conversa",
        "jogo-idiomas:camadas",
        "jogo-idiomas:carimbosVistos",
        "jogo-idiomas:estiloAndar",
        "jogo-idiomas:conversa-continua",
        "jogo-idiomas:fila",
        "jogo-idiomas:conta",
    ]

    /// Prefixo das chaves dinâmicas do livro local do Caderno por idioma (`jogo-idiomas:livro:<lang>`).
    static let livroKeyPrefix = "jogo-idiomas:livro:"

    static func isAllowedKey(_ key: String) -> Bool {
        if allowedKeys.contains(key) {
            return true
        }
        guard key.hasPrefix(livroKeyPrefix) else { return false }
        let lang = key.dropFirst(livroKeyPrefix.count)
        return (2...3).contains(lang.count) && lang.utf8.allSatisfy { $0 >= 97 && $0 <= 122 }
    }

    let config: GameAppConfig
    let directoryURL: URL
    let fileURL: URL

    private let writeQueue = DispatchQueue(
        label: "br.com.mnrs.idiomas.jogo.storage",
        qos: .utility
    )

    init(config: GameAppConfig = .fromMainBundle(), storageDirectory: URL? = nil) {
        self.config = config
        let resolvedDir = storageDirectory ?? Self.resolveStorageDirectory(bundleId: config.bundleId)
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
            ?? URL(fileURLWithPath: NSHomeDirectory()).appendingPathComponent("Library/Application Support", isDirectory: true)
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
        // Segurança: nunca incluir accessClientId nem accessClientSecret em window.__JOGO_APP__.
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
        if (location.protocol === 'jogo-idiomas:' && location.hostname === 'app' &&
            ['/', '/jogo/', '/jogo/index.html'].includes(location.pathname)) {
            window.__JOGO_APP__ = \(appJSON);
            window.__JOGO_DADOS_INICIAIS__ = \(initialDataJSON);
        }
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
        guard message.frameInfo.isMainFrame,
              let url = message.frameInfo.request.url,
              Self.isGameDocument(url) else { return }
        // Defense in depth: bot nunca escreve sequer se o JS enviar uma mensagem.
        guard !(URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems ?? [])
            .contains(where: { $0.name == "bot" && $0.value == "1" }) else { return }

        let origin = message.frameInfo.securityOrigin
        guard origin.protocol.lowercased() == Self.schemeName,
              origin.host.lowercased() == GameSchemeHandler.host else {
            return
        }

        persist(message.body)
    }

    /// Aguarda escritas assíncronas já enfileiradas concluírem (usado no encerramento do app).
    func flushPendingWrites() {
        writeQueue.sync {}
    }

    static func isGameDocument(_ url: URL) -> Bool {
        url.scheme == schemeName && url.host == GameSchemeHandler.host
            && url.user == nil && url.password == nil && url.port == nil
            && ["/", "/jogo/", "/jogo/index.html"].contains(url.path)
    }

    /// Filtro e merge no disco na mesma fila. Ausência de chave nunca significa apagar.
    func persist(_ body: Any) {
        guard let incoming = Self.extractValidatedObject(from: body, allowUnknownKeysFiltered: false),
              let incomingKeys = incoming["chaves"] as? [String: String], !incomingKeys.isEmpty,
              let timestamp = incoming["atualizadoEm"] as? Int64,
              let encoded = try? JSONSerialization.data(withJSONObject: incoming),
              encoded.count <= Self.maxPayloadBytes else { return }
        #if os(iOS)
        let backgroundTask = OneShotBackgroundTask(name: "JogoIdiomasSalvarDadosLocais")
        #endif

        writeQueue.async { [self] in
            #if os(iOS)
            defer { backgroundTask.end() }
            #endif

            var keys: [String: String] = [:]
            if FileManager.default.fileExists(atPath: self.fileURL.path) {
                // Não destruir arquivo existente em caso de leitura inválida ou versão futura.
                guard let existing = self.readValidatedFileOnQueue(),
                      let oldKeys = existing["chaves"] as? [String: String],
                      let oldTimestamp = existing["atualizadoEm"] as? Int64,
                      timestamp >= oldTimestamp else { return }
                keys = oldKeys
            }
            keys.merge(incomingKeys) { _, newer in newer }
            let merged: [String: Any] = ["v": Self.schemaVersion, "atualizadoEm": timestamp, "chaves": keys]
            guard let data = try? JSONSerialization.data(withJSONObject: merged, options: [.sortedKeys]),
                  data.count <= Self.maxPayloadBytes else { return }
            do {
                try FileManager.default.createDirectory(
                    at: self.directoryURL, withIntermediateDirectories: true, attributes: nil
                )
                Self.ensureIncludedInBackup(self.directoryURL)
                try data.write(to: self.fileURL, options: [.atomic])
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
        guard atualizadoEm.isFinite, atualizadoEm >= 0, atualizadoEm <= 9_007_199_254_740_991,
              atualizadoEm.rounded(.towardZero) == atualizadoEm else {
            return nil
        }

        guard let rawKeys = dict["chaves"] as? [String: Any] else {
            return nil
        }

        var validatedKeys: [String: String] = [:]
        for (key, value) in rawKeys {
            if !isAllowedKey(key) {
                if allowUnknownKeysFiltered {
                    continue
                }
                return nil
            }
            guard let stringValue = value as? String,
                  stringValue.utf8.count <= maxValueBytes, isValidValue(key, stringValue) else {
                // Um snapshot da versão anterior podia guardar uma preferência inválida.
                // Recuperar as demais chaves dele; mensagens novas continuam estritas.
                if allowUnknownKeysFiltered { continue }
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

    // Mesmo contrato de src/ui/dados-locais.ts (não aceitar JSON arbitrário nem string vazia).
    static func isValidValue(_ key: String, _ value: String) -> Bool {
        func counter(_ raw: Any?) -> Bool {
            guard let n = raw as? NSNumber, !isBoolean(n) else { return false }
            let v = n.doubleValue
            return v.isFinite && v >= 0 && v <= 9_007_199_254_740_991 && v.rounded(.towardZero) == v
        }
        func boolean(_ raw: Any?) -> Bool {
            guard let n = raw as? NSNumber else { return false }
            return isBoolean(n)
        }
        if key == "jogo-idiomas:estiloAndar" {
            guard !value.isEmpty, value.utf8.allSatisfy({ $0 >= 48 && $0 <= 57 }),
                  let n = Int64(value) else { return false }
            return n <= 9_007_199_254_740_991
        }
        if key == "jogo-idiomas:conversa-continua" {
            return value == "0" || value == "1"
        }
        guard let data = value.data(using: .utf8),
              let rawJSON = try? JSONSerialization.jsonObject(with: data) else { return false }
        if key == "jogo-idiomas:fila" {
            guard let arr = rawJSON as? [Any] else { return false }
            return arr.allSatisfy { $0 is [String: Any] }
        }
        guard let o = rawJSON as? [String: Any] else { return false }
        if key.hasPrefix(livroKeyPrefix) {
            let lang = String(key.dropFirst(livroKeyPrefix.count))
            guard (2...3).contains(lang.count),
                  lang.utf8.allSatisfy({ $0 >= 97 && $0 <= 122 }) else { return false }
            return counter(o["v"]) && (o["v"] as? NSNumber)?.intValue == 1
                && (o["lang"] as? String) == lang
                && o["itens"] is [String: Any] && o["dias"] is [String: Any]
                && o["episodios"] is [Any] && o["vistos"] is [Any]
                && o["hab"] is [String: Any]
                && counter(o["evidencias"]) && counter(o["tentativas"])
        }
        switch key {
        case "freiburg-memoria-v1":
            if let v = o["v"] {
                guard counter(v), let n = v as? NSNumber, (1...3).contains(n.intValue) else { return false }
            }
            let fields = ["lex", "hero", "profile", "vocab", "progresso", "world", "diary", "orders", "discoveries", "interiors"]
            guard counter(o["visitas"]) || boolean(o["lenaAmiga"]) || fields.contains(where: { o[$0] is [String: Any] }),
                  o["visitas"] == nil || counter(o["visitas"]),
                  o["lenaAmiga"] == nil || boolean(o["lenaAmiga"]) else { return false }
            return fields.allSatisfy { o[$0] == nil || o[$0] is [String: Any] }
        case "jogo-idiomas:conversa":
            return counter(o["v"]) && (o["v"] as? NSNumber)?.intValue == 1
                && o["registro"] is [String: Any] && o["relacoes"] is [String: Any]
                && o["conversas"] is [Any] && o["turnos"] is [String: Any]
        case "jogo-idiomas:camadas":
            return ["orig", "rom", "pt"].allSatisfy { boolean(o[$0]) }
        case "jogo-idiomas:carimbosVistos":
            return !o.isEmpty && o.values.allSatisfy { counter($0) }
        case "jogo-idiomas:conta":
            return o["id"] is String && counter(o["sincronizadoEm"])
                && boolean(o["legadoEnviado"]) && boolean(o["partidaSuja"])
                && o["vocab"] is String
        default: return false
        }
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
