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
        print("AppleRegression OK: Range/headers, cancelamento, API offline, merge atômico, reabertura e escape.")
    }
}
