// Testes do código Swift REAL (macOS/Xcode, sem janela nem navegação).
// swiftc -swift-version 5 apple/Shared/GameSchemeHandler.swift apple/Shared/GameStorageBridge.swift apple/Tests/AppleRegression.swift -o /tmp/apple-regressoes
import Foundation
import WebKit

private final class RecordingTask: NSObject, WKURLSchemeTask {
    let request: URLRequest
    var response: HTTPURLResponse?
    var data = Data()
    var finished = false
    var failed = false
    var onResponse: (() -> Void)?
    init(_ request: URLRequest) { self.request = request }
    func didReceive(_ response: URLResponse) {
        self.response = response as? HTTPURLResponse
        onResponse?()
    }
    func didReceive(_ data: Data) { self.data.append(data) }
    func didFinish() { finished = true }
    func didFailWithError(_ error: Error) { failed = true }
}

private final class MockCloudURLProtocol: URLProtocol {
    struct RecordedRequest {
        let method: String
        let url: URL
        let headers: [String: String]
        let body: Data
    }

    struct StubResponse {
        let statusCode: Int
        let headers: [String: String]
        let body: Data
        let redirectLocation: String?
    }

    private static let lock = NSLock()
    private static var _recorded: [RecordedRequest] = []
    private static var _handler: ((RecordedRequest) -> StubResponse)?

    static func reset(handler: @escaping (RecordedRequest) -> StubResponse) {
        lock.lock()
        _recorded = []
        _handler = handler
        lock.unlock()
    }

    static func recordedRequests() -> [RecordedRequest] {
        lock.lock()
        let copy = _recorded
        lock.unlock()
        return copy
    }

    override class func canInit(with request: URLRequest) -> Bool {
        true
    }

    override class func canonicalRequest(for request: URLRequest) -> URLRequest {
        request
    }

    override func startLoading() {
        guard let url = request.url else {
            client?.urlProtocol(self, didFailWithError: URLError(.badURL))
            return
        }

        let bodyData: Data
        if let httpBody = request.httpBody {
            bodyData = httpBody
        } else if let stream = request.httpBodyStream {
            stream.open()
            defer { stream.close() }
            var acc = Data()
            var buf = [UInt8](repeating: 0, count: 4096)
            while true {
                let n = stream.read(&buf, maxLength: buf.count)
                if n <= 0 { break }
                acc.append(buf, count: n)
            }
            bodyData = acc
        } else {
            bodyData = Data()
        }

        var normalizedHeaders: [String: String] = [:]
        for (k, v) in request.allHTTPHeaderFields ?? [:] {
            normalizedHeaders[k.lowercased()] = v
        }
        let recorded = RecordedRequest(
            method: request.httpMethod ?? "GET",
            url: url,
            headers: normalizedHeaders,
            body: bodyData
        )

        Self.lock.lock()
        Self._recorded.append(recorded)
        let handler = Self._handler
        Self.lock.unlock()

        guard let handler = handler else {
            client?.urlProtocol(self, didFailWithError: URLError(.cannotConnectToHost))
            return
        }

        let stub = handler(recorded)
        var headers = stub.headers
        if let location = stub.redirectLocation {
            headers["Location"] = location
        }
        guard let response = HTTPURLResponse(
            url: url,
            statusCode: stub.statusCode,
            httpVersion: "HTTP/1.1",
            headerFields: headers
        ) else {
            client?.urlProtocol(self, didFailWithError: URLError(.badServerResponse))
            return
        }

        if (300..<400).contains(stub.statusCode),
           let location = stub.redirectLocation,
           let redirectURL = URL(string: location, relativeTo: url)?.absoluteURL {
            var redirected = URLRequest(url: redirectURL)
            redirected.httpMethod = "GET"
            client?.urlProtocol(self, wasRedirectedTo: redirected, redirectResponse: response)
        }

        client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
        if !stub.body.isEmpty {
            client?.urlProtocol(self, didLoad: stub.body)
        }
        client?.urlProtocolDidFinishLoading(self)
    }

    override func stopLoading() {}
}

@main
struct AppleRegression {
    static func waitFor(_ condition: () -> Bool) {
        let deadline = Date(timeIntervalSinceNow: 3)
        while !condition() && Date() < deadline {
            _ = RunLoop.current.run(mode: .default, before: Date(timeIntervalSinceNow: 0.01))
        }
        precondition(condition(), "timeout")
    }

    @MainActor
    static func main() throws {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: dir) }

        // Range: verifica respostas reais do handler e seus headers, não só parser duplicado.
        let file = dir.appendingPathComponent("fala.mp3")
        let bytes = Data((0..<1000).map { UInt8($0 % 256) })
        try bytes.write(to: file)
        let handler = GameSchemeHandler(webBundleURL: dir, cloudAPIBaseString: "")
        func task(_ path: String, _ range: String? = nil, method: String = "GET") -> RecordingTask {
            var request = URLRequest(url: URL(string: "jogo-idiomas://app/jogo/" + path)!)
            request.httpMethod = method
            request.setValue(range, forHTTPHeaderField: "Range")
            return RecordingTask(request)
        }
        for (header, start, end) in [("bytes=0-1", 0, 1), ("bytes=100-", 100, 999), ("bytes=-500", 500, 999), ("bytes=-2000", 0, 999), ("bytes=900-2000", 900, 999)] {
            let t = task("fala.mp3", header)
            handler.startTask(t)
            waitFor { t.finished }
            precondition(t.response?.statusCode == 206)
            precondition(t.response?.value(forHTTPHeaderField: "Content-Range") == "bytes \(start)-\(end)/1000")
            precondition(t.response?.value(forHTTPHeaderField: "Content-Length") == "\(end - start + 1)")
            precondition(t.response?.value(forHTTPHeaderField: "Accept-Ranges") == "bytes")
            precondition(t.data == bytes.subdata(in: start..<(end + 1)))
        }
        for range in ["bytes=-", "bytes=-0", "bytes=1000-", "bytes=9-2", "bytes=+1-2", "bytes=0-1,2-3", "items=0-1"] {
            let t = task("fala.mp3", range)
            handler.startTask(t); waitFor { t.finished }
            precondition(t.response?.statusCode == 416 && t.data.isEmpty)
            precondition(t.response?.value(forHTTPHeaderField: "Content-Range") == "bytes */1000")
        }
        let head = task("fala.mp3", "bytes=0-1", method: "HEAD")
        handler.startTask(head); waitFor { head.finished }
        precondition(head.response?.statusCode == 206 && head.data.isEmpty)
        let forbidden = task("%2e%2e/fora")
        handler.startTask(forbidden); waitFor { forbidden.finished }
        precondition(forbidden.response?.statusCode == 403)
        let canceled = task("fala.mp3")
        canceled.onResponse = { [weak canceled] in
            if let canceled = canceled { handler.stopTask(canceled) }
        }
        handler.startTask(canceled); waitFor { canceled.response != nil }
        precondition(!canceled.finished && canceled.data.isEmpty && !canceled.failed)
        let offline = task("api/conta")
        handler.startTask(offline); waitFor { offline.finished }
        precondition(offline.response?.statusCode == 503 && String(data: offline.data, encoding: .utf8) == "{\"erro\":\"offline\"}")
        precondition(!GameStorageBridge.isGameDocument(URL(string: "jogo-idiomas://app/jogo/api/conta")!))

        // Snapshot: testa escrita/merge/flush e reabertura no diretório temporário.
        let storage = dir.appendingPathComponent("support")
        let bridge = GameStorageBridge(storageDirectory: storage)
        let chaves = [
            "freiburg-memoria-v1": "{\"v\":2,\"visitas\":5,\"lenaAmiga\":true}",
            "jogo-idiomas:conversa": "{\"v\":1,\"registro\":{},\"relacoes\":{},\"conversas\":[],\"turnos\":{}}",
            "jogo-idiomas:camadas": "{\"orig\":true,\"rom\":true,\"pt\":false}",
            "jogo-idiomas:carimbosVistos": "{\"freiburg\":2}",
            "jogo-idiomas:estiloAndar": "1",
            "jogo-idiomas:conversa-continua": "1",
            "jogo-idiomas:fila": "[{\"item\":\"de.lex.Brezel\"}]",
            "jogo-idiomas:conta": "{\"id\":\"\",\"sincronizadoEm\":0,\"legadoEnviado\":false,\"partidaSuja\":true,\"vocab\":\"\"}",
            "jogo-idiomas:livro:de": "{\"v\":1,\"lang\":\"de\",\"itens\":{},\"dias\":{},\"episodios\":[],\"vistos\":[],\"hab\":{},\"evidencias\":0,\"tentativas\":0}",
        ]
        func message(_ timestamp: Double, _ keys: [String: String]) -> [String: Any] {
            ["v": 1, "atualizadoEm": timestamp, "chaves": keys]
        }
        bridge.persist(message(100, chaves)); bridge.flushPendingWrites()
        precondition(bridge.loadInitialData()?["chaves"] as? [String: String] == chaves)
        bridge.persist(message(101, ["jogo-idiomas:estiloAndar": "2"])); bridge.flushPendingWrites()
        var expected = chaves
        expected["jogo-idiomas:estiloAndar"] = "2"
        let saved = try Data(contentsOf: bridge.fileURL)
        for bad in [
            message(102, [:]), message(99, chaves), message(102, ["freiburg-memoria-v1": "{}"]),
            message(102, ["jogo-idiomas:camadas": "{\"orig\":\"true\"}"]), message(102, ["jogo-idiomas:conversa-continua": "2"]),
            message(102, ["jogo-idiomas:fila": "{}"]), message(102, ["jogo-idiomas:livro:de": "{\"v\":1,\"lang\":\"fr\"}"]),
            message(102, ["jogo-idiomas:livro:INVALIDO": "{}"]), message(Double.greatestFiniteMagnitude, chaves),
        ] {
            bridge.persist(bad)
            bridge.flushPendingWrites()
            let after = try Data(contentsOf: bridge.fileURL)
            precondition(after == saved)
        }
        let reopened = GameStorageBridge(storageDirectory: storage)
        precondition(reopened.loadInitialData()?["chaves"] as? [String: String] == expected)
        var antiga = expected
        antiga["jogo-idiomas:camadas"] = "{}"
        try JSONSerialization.data(withJSONObject: message(101, antiga)).write(to: bridge.fileURL, options: .atomic)
        let recuperada = reopened.loadInitialData()?["chaves"] as? [String: String]
        precondition(recuperada?["freiburg-memoria-v1"] == expected["freiburg-memoria-v1"])
        precondition(recuperada?["jogo-idiomas:camadas"] == nil)

        let unsafe = "</script> \" \\ & \u{2028}\u{2029}"
        let escaped = GameStorageBridge.serializeForJavaScript(["fala": unsafe])!
        precondition(!escaped.contains("<") && !escaped.contains("&") && !escaped.contains("\u{2028}") && !escaped.contains("\u{2029}"))
        let decoded = try JSONSerialization.jsonObject(with: Data(escaped.utf8)) as? [String: String]
        precondition(decoded?["fala"] == unsafe)

        // (a) Repasse /jogo/api/* com Service Token do Access + sessão via cookie jogo_sessao.
        let cloudConfig = URLSessionConfiguration.ephemeral
        cloudConfig.protocolClasses = [MockCloudURLProtocol.self]
        cloudConfig.httpShouldSetCookies = true
        cloudConfig.httpCookieAcceptPolicy = .always
        let testCookieStorage = cloudConfig.httpCookieStorage
        precondition(testCookieStorage != nil)

        let accessId = "test-client-id-741.access"
        let accessSecret = "test-client-secret-741-nao-expor"
        MockCloudURLProtocol.reset { req in
            if req.method == "POST" && req.url.path == "/jogo/api/conta" {
                return MockCloudURLProtocol.StubResponse(
                    statusCode: 200,
                    headers: [
                        "Content-Type": "application/json; charset=utf-8",
                        "Set-Cookie": "jogo_sessao=sessao-apple-741; Path=/jogo/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600",
                    ],
                    body: Data("{\"conta\":\"c-apple\",\"aparelhos\":1}".utf8),
                    redirectLocation: nil
                )
            }
            if req.method == "GET" && req.url.path == "/jogo/api/conta/partida" {
                let temSessao = (req.headers["cookie"] ?? "").contains("jogo_sessao=sessao-apple-741")
                let status = temSessao ? 200 : 401
                let payload = temSessao ? "{\"conta\":\"c-apple\",\"partida\":{\"v\":1}}" : "{\"erro\":\"sem sessao\"}"
                return MockCloudURLProtocol.StubResponse(
                    statusCode: status,
                    headers: ["Content-Type": "application/json; charset=utf-8"],
                    body: Data(payload.utf8),
                    redirectLocation: nil
                )
            }
            return MockCloudURLProtocol.StubResponse(
                statusCode: 404,
                headers: ["Content-Type": "application/json; charset=utf-8"],
                body: Data("{\"erro\":\"nao encontrado\"}".utf8),
                redirectLocation: nil
            )
        }

        let cloudHandler = GameSchemeHandler(
            webBundleURL: dir,
            cloudAPIBaseString: "https://idiomas.mnrs.com.br/jogo/api",
            accessClientId: accessId,
            accessClientSecret: accessSecret,
            urlSessionConfiguration: cloudConfig
        )

        var contaReq = URLRequest(url: URL(string: "jogo-idiomas://app/jogo/api/conta")!)
        contaReq.httpMethod = "POST"
        contaReq.httpBody = Data("{\"aparelho\":\"Mac\"}".utf8)
        contaReq.setValue("application/json", forHTTPHeaderField: "Content-Type")
        contaReq.setValue("forjado-id", forHTTPHeaderField: "CF-Access-Client-Id")
        contaReq.setValue("forjado-secret", forHTTPHeaderField: "CF-Access-Client-Secret")
        contaReq.setValue("forjado-jwt", forHTTPHeaderField: "CF-Access-Jwt-Assertion")
        contaReq.setValue("jogo_sessao=forjado", forHTTPHeaderField: "Cookie")

        let contaTask = RecordingTask(contaReq)
        cloudHandler.startTask(contaTask)
        waitFor { contaTask.finished }
        precondition(contaTask.response?.statusCode == 200)
        precondition(contaTask.response?.value(forHTTPHeaderField: "Set-Cookie") == nil)
        precondition(String(data: contaTask.data, encoding: .utf8)?.contains("\"conta\":\"c-apple\"") == true)

        var partidaReq = URLRequest(url: URL(string: "jogo-idiomas://app/jogo/api/conta/partida")!)
        partidaReq.httpMethod = "GET"
        let partidaTask = RecordingTask(partidaReq)
        cloudHandler.startTask(partidaTask)
        waitFor { partidaTask.finished }
        precondition(partidaTask.response?.statusCode == 200)
        precondition(String(data: partidaTask.data, encoding: .utf8)?.contains("\"partida\"") == true)

        let cloudRequests = MockCloudURLProtocol.recordedRequests()
        precondition(cloudRequests.count == 2)
        precondition(cloudRequests[0].url.absoluteString == "https://idiomas.mnrs.com.br/jogo/api/conta")
        precondition(cloudRequests[0].headers["cf-access-client-id"] == accessId)
        precondition(cloudRequests[0].headers["cf-access-client-secret"] == accessSecret)
        precondition(cloudRequests[0].headers["cf-access-jwt-assertion"] == nil)
        precondition(cloudRequests[0].headers["cookie"] == nil)
        precondition(cloudRequests[1].url.absoluteString == "https://idiomas.mnrs.com.br/jogo/api/conta/partida")
        precondition(cloudRequests[1].headers["cf-access-client-id"] == accessId)
        precondition(cloudRequests[1].headers["cf-access-client-secret"] == accessSecret)
        precondition((cloudRequests[1].headers["cookie"] ?? "").contains("jogo_sessao=sessao-apple-741"))

        // (b) Recusa de 302 do Cloudflare Access -> 503 offline sem seguir redirect nem vazar tokens/cookies.
        let redirectConfig = URLSessionConfiguration.ephemeral
        redirectConfig.protocolClasses = [MockCloudURLProtocol.self]
        redirectConfig.httpShouldSetCookies = true
        redirectConfig.httpCookieAcceptPolicy = .always
        let redirectCookieStorage = redirectConfig.httpCookieStorage
        precondition(redirectCookieStorage != nil)

        MockCloudURLProtocol.reset { _ in
            MockCloudURLProtocol.StubResponse(
                statusCode: 302,
                headers: [
                    "Content-Type": "text/html; charset=utf-8",
                    "Set-Cookie": "CF_AppSession=nao-guardar; Path=/; Secure",
                ],
                body: Data(),
                redirectLocation: "https://team.cloudflareaccess.com/cdn-cgi/access/login"
            )
        }

        let redirectHandler = GameSchemeHandler(
            webBundleURL: dir,
            cloudAPIBaseString: "https://idiomas.mnrs.com.br/jogo/api",
            accessClientId: accessId,
            accessClientSecret: accessSecret,
            urlSessionConfiguration: redirectConfig
        )
        let redirectTask = task("api/conta/partida")
        redirectHandler.startTask(redirectTask)
        waitFor { redirectTask.finished }
        precondition(redirectTask.response?.statusCode == 503)
        precondition(String(data: redirectTask.data, encoding: .utf8) == "{\"erro\":\"offline\"}")
        let redirectRequests = MockCloudURLProtocol.recordedRequests()
        precondition(redirectRequests.count == 1)
        precondition(redirectRequests[0].url.host == "idiomas.mnrs.com.br")
        precondition((redirectCookieStorage?.cookies ?? []).isEmpty)

        // (c) GameAppConfig ignora vazios/placeholders $(...) e makeBootstrapUserScript() nunca expõe tokens.
        let placeholderCfg = GameAppConfig.fromInfoDictionary([
            "JOGO_PLATFORM": "macos",
            "JOGO_PROFILE": "desktop",
            "JOGO_CLOUD_API_BASE": "https://idiomas.mnrs.com.br/jogo/api",
            "JOGO_ACCESS_CLIENT_ID": "$(JOGO_ACCESS_CLIENT_ID)",
            "JOGO_ACCESS_CLIENT_SECRET": "   ",
        ])
        precondition(placeholderCfg.accessClientId == nil)
        precondition(placeholderCfg.accessClientSecret == nil)

        let secretCfg = GameAppConfig.fromInfoDictionary([
            "JOGO_PLATFORM": "macos",
            "JOGO_PROFILE": "desktop",
            "JOGO_CLOUD_API_BASE": "https://idiomas.mnrs.com.br/jogo/api",
            "JOGO_ACCESS_CLIENT_ID": accessId,
            "JOGO_ACCESS_CLIENT_SECRET": accessSecret,
        ])
        precondition(secretCfg.accessClientId == accessId)
        precondition(secretCfg.accessClientSecret == accessSecret)

        let secretBridge = GameStorageBridge(config: secretCfg, storageDirectory: storage)
        let bootstrapSource = secretBridge.makeBootstrapUserScript().source
        precondition(bootstrapSource.contains("window.__JOGO_APP__"))
        precondition(!bootstrapSource.contains(accessId))
        precondition(!bootstrapSource.contains(accessSecret))
        precondition(!bootstrapSource.contains("accessClientId"))
        precondition(!bootstrapSource.contains("accessClientSecret"))
        precondition(!bootstrapSource.contains("JOGO_ACCESS_CLIENT"))
        precondition(!bootstrapSource.contains("CF-Access"))

        print("AppleRegression OK: Range/headers, cancelamento, API offline, Access/sessão, bloqueio 3xx, bootstrap sem segredos, merge atômico, reabertura e escape.")
    }
}
