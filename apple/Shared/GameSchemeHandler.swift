import Foundation
import WebKit

/// Serve o jogo web 100% offline via esquema customizado `jogo-idiomas://app/...`
/// direto da pasta `WebBundle` embutida no `.app`, com suporte completo a HTTP 206
/// Partial Content (`Range`) para reprodução de áudio MP3 no iOS e encaminhamento
/// opcional das rotas `/jogo/api/*` para a nuvem sem nunca bloquear o modo offline.
final class GameSchemeHandler: NSObject, WKURLSchemeHandler {
    // A API opcional tem destino fixo. Um redirect não deve encaminhar dados a outro serviço.
    private final class CloudDelegate: NSObject, URLSessionTaskDelegate {
        func urlSession(_ session: URLSession, task: URLSessionTask,
                        willPerformHTTPRedirection response: HTTPURLResponse,
                        newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
            completionHandler(nil)
        }
    }
    static let scheme = "jogo-idiomas"
    static let host = "app"
    static let appPathPrefix = "/jogo/"
    static let apiPathPrefix = "/jogo/api"
    static let initialURL = URL(string: "jogo-idiomas://app/jogo/index.html")!

    private static let offlineBody = Data("{\"erro\":\"offline\"}".utf8)
    private static let maxForwardedBodyBytes = 1 * 1024 * 1024

    private static let mimeTypes: [String: String] = [
        "html": "text/html; charset=utf-8",
        "htm": "text/html; charset=utf-8",
        "js": "application/javascript; charset=utf-8",
        "mjs": "application/javascript; charset=utf-8",
        "css": "text/css; charset=utf-8",
        "json": "application/json; charset=utf-8",
        "glb": "model/gltf-binary",
        "gltf": "model/gltf+json",
        "bin": "application/octet-stream",
        "jpg": "image/jpeg",
        "jpeg": "image/jpeg",
        "png": "image/png",
        "webp": "image/webp",
        "svg": "image/svg+xml",
        "mp3": "audio/mpeg",
        "wav": "audio/wav",
        "m4a": "audio/mp4",
        "woff2": "font/woff2",
        "woff": "font/woff",
        "ttf": "font/ttf",
        "otf": "font/otf",
        "wasm": "application/wasm",
        "ico": "image/x-icon",
        "txt": "text/plain; charset=utf-8",
    ]

    private static let skippedRequestHeaders: Set<String> = [
        "host",
        "origin",
        "referer",
        "connection",
        "content-length",
        "cookie",
        "accept-encoding",
        "transfer-encoding",
        "keep-alive",
        "proxy-connection",
        "cf-access-client-id",
        "cf-access-client-secret",
        "cf-access-jwt-assertion",
    ]

    private static let skippedResponseHeaders: Set<String> = [
        "content-encoding",
        "transfer-encoding",
        "connection",
        "keep-alive",
        "set-cookie",
        "content-length",
    ]

    private enum BundleResolution {
        case file(URL)
        case missingBundle
        case forbidden
        case notFound
    }

    enum ByteRangeParseResult: Equatable {
        case none
        case range(start: Int64, end: Int64)
        case unsatisfiable
    }

    private let webBundleURL: URL?
    private let cloudAPIBaseURL: URL?
    private let accessClientId: String?
    private let accessClientSecret: String?
    private let cookieStorage: HTTPCookieStorage?
    private let cloudSession: URLSession
    private let fileQueue = DispatchQueue(
        label: "br.com.mnrs.idiomas.jogo.scheme.files",
        qos: .userInitiated,
        attributes: .concurrent
    )

    private let stateLock = NSLock()
    private var activeTaskIds = Set<ObjectIdentifier>()
    private var activeNetworkTasks: [ObjectIdentifier: URLSessionDataTask] = [:]

    init(
        webBundleURL: URL? = nil,
        cloudAPIBaseString: String? = nil,
        accessClientId: String? = nil,
        accessClientSecret: String? = nil,
        urlSessionConfiguration: URLSessionConfiguration? = nil
    ) {
        self.webBundleURL = webBundleURL
            ?? Bundle.main.url(forResource: "WebBundle", withExtension: nil)
            ?? Bundle.main.resourceURL?.appendingPathComponent("WebBundle", isDirectory: true)

        let rawAPIBase = cloudAPIBaseString
            ?? (Bundle.main.object(forInfoDictionaryKey: "JOGO_CLOUD_API_BASE") as? String)
        self.cloudAPIBaseURL = Self.parseCloudAPIBaseURL(rawAPIBase)

        let rawAccessClientId = accessClientId
            ?? (Bundle.main.object(forInfoDictionaryKey: "JOGO_ACCESS_CLIENT_ID") as? String)
        let rawAccessClientSecret = accessClientSecret
            ?? (Bundle.main.object(forInfoDictionaryKey: "JOGO_ACCESS_CLIENT_SECRET") as? String)
        self.accessClientId = Self.parseAccessCredential(rawAccessClientId)
        self.accessClientSecret = Self.parseAccessCredential(rawAccessClientSecret)

        let configuration: URLSessionConfiguration
        if let customConfiguration = urlSessionConfiguration {
            configuration = (customConfiguration.copy() as? URLSessionConfiguration) ?? customConfiguration
        } else {
            configuration = URLSessionConfiguration.default
            configuration.waitsForConnectivity = false
            configuration.timeoutIntervalForRequest = 5
            configuration.timeoutIntervalForResource = 15
            configuration.httpCookieAcceptPolicy = .always
            configuration.httpCookieStorage = HTTPCookieStorage.shared
        }
        // Cookies são tratados somente após resposta não redirecionada do destino fixo.
        configuration.httpShouldSetCookies = false
        configuration.urlCache = nil
        self.cookieStorage = configuration.httpCookieStorage
        self.cloudSession = URLSession(configuration: configuration, delegate: CloudDelegate(), delegateQueue: nil)

        super.init()
    }

    deinit {
        cloudSession.invalidateAndCancel()
    }

    // MARK: - WKURLSchemeHandler

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        startTask(urlSchemeTask)
    }

    // Entradas separadas para exercitar o ciclo de vida sem criar uma WKWebView no teste CLI.
    func startTask(_ urlSchemeTask: WKURLSchemeTask) {
        dispatchPrecondition(condition: .onQueue(.main))
        let taskId = ObjectIdentifier(urlSchemeTask)
        registerTask(taskId)

        let request = urlSchemeTask.request
        guard let url = request.url else {
            deliverTextError(
                to: urlSchemeTask,
                taskId: taskId,
                url: Self.initialURL,
                statusCode: 400,
                message: "URL invalida"
            )
            return
        }

        guard url.scheme?.lowercased() == Self.scheme,
              url.host?.lowercased() == Self.host, url.user == nil, url.password == nil, url.port == nil else {
            deliverTextError(
                to: urlSchemeTask,
                taskId: taskId,
                url: url,
                statusCode: 404,
                message: "Origem nao suportada"
            )
            return
        }

        guard Self.isSafePath(url) else {
            deliverTextError(to: urlSchemeTask, taskId: taskId, url: url, statusCode: 403, message: "Acesso negado")
            return
        }
        if Self.isAPIPath(url.path) {
            fileQueue.async { [weak self] in
                guard let self = self, self.isTaskActive(taskId) else { return }
                self.handleAPIRequest(urlSchemeTask, taskId: taskId, request: request, localURL: url)
            }
        } else {
            handleBundleRequest(urlSchemeTask, taskId: taskId, request: request, localURL: url)
        }
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
        stopTask(urlSchemeTask)
    }

    func stopTask(_ urlSchemeTask: WKURLSchemeTask) {
        dispatchPrecondition(condition: .onQueue(.main))
        let taskId = ObjectIdentifier(urlSchemeTask)
        let networkTask: URLSessionDataTask?

        stateLock.lock()
        activeTaskIds.remove(taskId)
        networkTask = activeNetworkTasks.removeValue(forKey: taskId)
        stateLock.unlock()

        networkTask?.cancel()
    }

    // MARK: - Servir arquivos locais do WebBundle (offline)

    private func handleBundleRequest(
        _ task: WKURLSchemeTask,
        taskId: ObjectIdentifier,
        request: URLRequest,
        localURL: URL
    ) {
        let method = (request.httpMethod ?? "GET").uppercased()
        guard method == "GET" || method == "HEAD" else {
            deliverTextError(to: task, taskId: taskId, url: localURL, statusCode: 405, message: "Metodo nao suportado")
            return
        }
        let rangeHeader = request.value(forHTTPHeaderField: "Range")

        fileQueue.async { [weak self] in
            guard let self = self, self.isTaskActive(taskId) else { return }

            switch self.resolveBundleFileURL(for: localURL) {
            case .missingBundle:
                self.deliverMissingBundleHTML(to: task, taskId: taskId, url: localURL)
            case .forbidden:
                self.deliverTextError(
                    to: task,
                    taskId: taskId,
                    url: localURL,
                    statusCode: 403,
                    message: "Acesso negado"
                )
            case .notFound:
                self.deliverTextError(
                    to: task,
                    taskId: taskId,
                    url: localURL,
                    statusCode: 404,
                    message: "Arquivo nao encontrado"
                )
            case .file(let fileURL):
                self.serveLocalFile(
                    fileURL,
                    to: task,
                    taskId: taskId,
                    localURL: localURL,
                    method: method,
                    rangeHeader: rangeHeader
                )
            }
        }
    }

    private func serveLocalFile(
        _ fileURL: URL,
        to task: WKURLSchemeTask,
        taskId: ObjectIdentifier,
        localURL: URL,
        method: String,
        rangeHeader: String?
    ) {
        do {
            let attributes = try FileManager.default.attributesOfItem(atPath: fileURL.path)
            let totalSize = (attributes[.size] as? NSNumber)?.int64Value ?? 0
            let mimeType = Self.mimeType(for: fileURL)

            switch Self.parseByteRange(header: rangeHeader, totalSize: totalSize) {
            case .unsatisfiable:
                let headers: [String: String] = [
                    "Content-Type": "text/plain; charset=utf-8",
                    "Accept-Ranges": "bytes",
                    "Content-Range": "bytes */\(totalSize)",
                    "Content-Length": "0",
                    "Cache-Control": "no-cache",
                ]
                if let response = HTTPURLResponse(
                    url: localURL,
                    statusCode: 416,
                    httpVersion: "HTTP/1.1",
                    headerFields: headers
                ) {
                    deliver(to: task, taskId: taskId, response: response, data: Data())
                }

            case .range(let start, let end):
                let expectedLength = Int(end - start + 1)
                let bodyData: Data
                if method == "HEAD" {
                    bodyData = Data()
                } else {
                    bodyData = try Self.readFileRange(url: fileURL, start: start, length: expectedLength)
                }

                guard method == "HEAD" || bodyData.count == expectedLength else {
                    deliverTextError(to: task, taskId: taskId, url: localURL, statusCode: 500, message: "Arquivo local incompleto")
                    return
                }
                let contentLength = expectedLength
                let headers: [String: String] = [
                    "Content-Type": mimeType,
                    "Accept-Ranges": "bytes",
                    "Content-Range": "bytes \(start)-\(end)/\(totalSize)",
                    "Content-Length": "\(contentLength)",
                    "Cache-Control": "no-cache",
                ]
                if let response = HTTPURLResponse(
                    url: localURL,
                    statusCode: 206,
                    httpVersion: "HTTP/1.1",
                    headerFields: headers
                ) {
                    deliver(to: task, taskId: taskId, response: response, data: bodyData)
                }

            case .none:
                let bodyData: Data
                if method == "HEAD" {
                    bodyData = Data()
                } else {
                    bodyData = try Data(contentsOf: fileURL, options: [.mappedIfSafe])
                }

                let contentLength = method == "HEAD" ? Int(totalSize) : bodyData.count
                let headers: [String: String] = [
                    "Content-Type": mimeType,
                    "Accept-Ranges": "bytes",
                    "Content-Length": "\(contentLength)",
                    "Cache-Control": "no-cache",
                ]
                if let response = HTTPURLResponse(
                    url: localURL,
                    statusCode: 200,
                    httpVersion: "HTTP/1.1",
                    headerFields: headers
                ) {
                    deliver(to: task, taskId: taskId, response: response, data: bodyData)
                }
            }
        } catch {
            deliverTextError(
                to: task,
                taskId: taskId,
                url: localURL,
                statusCode: 500,
                message: "Falha ao ler arquivo local"
            )
        }
    }

    private func resolveBundleFileURL(for localURL: URL) -> BundleResolution {
        guard let bundleRoot = webBundleURL else {
            return .missingBundle
        }

        var rootIsDir: ObjCBool = false
        guard FileManager.default.fileExists(atPath: bundleRoot.path, isDirectory: &rootIsDir),
              rootIsDir.boolValue else {
            return .missingBundle
        }

        guard Self.isSafePath(localURL) else { return .forbidden }
        let relativePath = Self.normalizeBundleRelativePath(localURL.path)

        let canonicalRoot = bundleRoot.resolvingSymlinksInPath().standardizedFileURL
        let rootPrefix = canonicalRoot.path.hasSuffix("/")
            ? canonicalRoot.path
            : canonicalRoot.path + "/"

        let candidateURL = bundleRoot.appendingPathComponent(relativePath, isDirectory: false)
        let canonicalCandidate = candidateURL.resolvingSymlinksInPath().standardizedFileURL

        guard canonicalCandidate.path.hasPrefix(rootPrefix) else {
            return .forbidden
        }

        var isDir: ObjCBool = false
        guard FileManager.default.fileExists(atPath: canonicalCandidate.path, isDirectory: &isDir) else {
            return .notFound
        }

        if isDir.boolValue {
            let indexCandidate = canonicalCandidate
                .appendingPathComponent("index.html", isDirectory: false)
                .resolvingSymlinksInPath()
                .standardizedFileURL
            guard indexCandidate.path.hasPrefix(rootPrefix) else {
                return .forbidden
            }
            var indexIsDir: ObjCBool = false
            guard FileManager.default.fileExists(atPath: indexCandidate.path, isDirectory: &indexIsDir),
                  !indexIsDir.boolValue else {
                return .notFound
            }
            return .file(indexCandidate)
        }

        return .file(canonicalCandidate)
    }

    static func isSafePath(_ url: URL) -> Bool {
        guard let encoded = URLComponents(url: url, resolvingAgainstBaseURL: false)?.percentEncodedPath,
              let decoded = encoded.removingPercentEncoding else { return false }
        // Não normalizar '..' antes de validar. Rejeitar também escapes residuais.
        let lowered = encoded.lowercased()
        return !lowered.contains("%2e%2e") && !decoded.contains("\0") && !decoded.contains("\\")
            && !decoded.contains("%") && !decoded.split(separator: "/").contains("..")
    }

    private static func normalizeBundleRelativePath(_ path: String) -> String {
        if path.isEmpty || path == "/" || path == "/jogo" || path == "/jogo/" {
            return "index.html"
        }

        var relative: String
        if path.hasPrefix(appPathPrefix) {
            relative = String(path.dropFirst(appPathPrefix.count))
        } else if path.hasPrefix("/") {
            relative = String(path.dropFirst())
        } else {
            relative = path
        }

        while relative.hasPrefix("/") {
            relative.removeFirst()
        }

        if relative.isEmpty || relative.hasSuffix("/") {
            relative += "index.html"
        }

        return relative
    }

    private static func mimeType(for fileURL: URL) -> String {
        let ext = fileURL.pathExtension.lowercased()
        return mimeTypes[ext] ?? "application/octet-stream"
    }

    static func parseByteRange(header: String?, totalSize: Int64) -> ByteRangeParseResult {
        guard let header = header else { return .none }
        let rawHeader = header.trimmingCharacters(in: .whitespacesAndNewlines)

        let lowered = rawHeader.lowercased()
        guard lowered.hasPrefix("bytes=") else {
            return .unsatisfiable
        }

        let spec = String(rawHeader.dropFirst("bytes=".count)).trimmingCharacters(in: .whitespaces)
        if spec.contains(",") {
            // Multi-range não é implementado; não confundir um intervalo inválido com resposta completa.
            return .unsatisfiable
        }

        guard totalSize > 0 else {
            return .unsatisfiable
        }

        let parts = spec.split(separator: "-", maxSplits: 1, omittingEmptySubsequences: false)
        guard parts.count == 2 else {
            return .unsatisfiable
        }

        let startText = parts[0].trimmingCharacters(in: .whitespaces)
        let endText = parts[1].trimmingCharacters(in: .whitespaces)

        guard [startText, endText].allSatisfy({ $0.utf8.allSatisfy { $0 >= 48 && $0 <= 57 } }) else {
            return .unsatisfiable
        }

        if startText.isEmpty && !endText.isEmpty {
            guard let suffixLength = Int64(endText), suffixLength > 0 else {
                return .unsatisfiable
            }
            let start = max(Int64(0), totalSize - suffixLength)
            return .range(start: start, end: totalSize - 1)
        }

        if !startText.isEmpty && endText.isEmpty {
            guard let start = Int64(startText), start >= 0, start < totalSize else {
                return .unsatisfiable
            }
            return .range(start: start, end: totalSize - 1)
        }

        if !startText.isEmpty && !endText.isEmpty {
            guard let start = Int64(startText),
                  let requestedEnd = Int64(endText),
                  start >= 0,
                  start < totalSize,
                  requestedEnd >= start else {
                return .unsatisfiable
            }
            let clampedEnd = min(requestedEnd, totalSize - 1)
            return .range(start: start, end: clampedEnd)
        }

        return .unsatisfiable
    }

    private static func readFileRange(url: URL, start: Int64, length: Int) throws -> Data {
        if length <= 0 {
            return Data()
        }
        let handle = try FileHandle(forReadingFrom: url)
        defer { try? handle.close() }
        try handle.seek(toOffset: UInt64(start))

        var buffer = Data()
        buffer.reserveCapacity(length)
        while buffer.count < length {
            let remaining = length - buffer.count
            guard let chunk = try handle.read(upToCount: remaining), !chunk.isEmpty else {
                break
            }
            buffer.append(chunk)
        }
        return buffer
    }

    // MARK: - Encaminhamento opcional /jogo/api/* (nuvem separada do modo offline)

    private static func isAPIPath(_ path: String) -> Bool {
        path == apiPathPrefix || path.hasPrefix(apiPathPrefix + "/")
    }

    private static func parseCloudAPIBaseURL(_ raw: String?) -> URL? {
        guard let trimmed = raw?.trimmingCharacters(in: .whitespacesAndNewlines),
              !trimmed.isEmpty,
              let url = URL(string: trimmed),
              url.scheme?.lowercased() == "https",
              let host = url.host,
              !host.isEmpty, url.user == nil, url.password == nil, url.query == nil, url.fragment == nil else {
            return nil
        }
        return url
    }

    private static func parseAccessCredential(_ raw: String?) -> String? {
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

    private func matchesCloudAPIBase(_ targetURL: URL) -> Bool {
        guard let baseURL = cloudAPIBaseURL,
              targetURL.scheme?.lowercased() == "https",
              baseURL.scheme?.lowercased() == "https",
              let targetHost = targetURL.host?.lowercased(),
              let baseHost = baseURL.host?.lowercased(),
              targetHost == baseHost,
              targetURL.port == baseURL.port,
              targetURL.user == nil,
              targetURL.password == nil else {
            return false
        }

        let basePath = baseURL.path.hasSuffix("/")
            ? String(baseURL.path.dropLast())
            : baseURL.path
        if basePath.isEmpty {
            return true
        }
        return targetURL.path == basePath || targetURL.path.hasPrefix(basePath + "/")
    }

    private func resolveCloudAPIURL(for localURL: URL) -> URL? {
        guard let baseURL = cloudAPIBaseURL,
              var components = URLComponents(url: baseURL, resolvingAgainstBaseURL: false) else {
            return nil
        }

        let localPath = localURL.path
        if !Self.isSafePath(localURL) {
            return nil
        }

        let suffix = String(localPath.dropFirst(Self.apiPathPrefix.count))
        let basePath = components.path.hasSuffix("/")
            ? String(components.path.dropLast())
            : components.path
        components.path = basePath + suffix

        if let localComponents = URLComponents(url: localURL, resolvingAgainstBaseURL: false) {
            components.percentEncodedQuery = localComponents.percentEncodedQuery
        }

        return components.url
    }

    private func handleAPIRequest(
        _ task: WKURLSchemeTask,
        taskId: ObjectIdentifier,
        request: URLRequest,
        localURL: URL
    ) {
        guard let targetURL = resolveCloudAPIURL(for: localURL), matchesCloudAPIBase(targetURL) else {
            deliverOfflineAPIResponse(to: task, taskId: taskId, url: localURL)
            return
        }

        var forwarded = URLRequest(url: targetURL)
        forwarded.httpMethod = request.httpMethod ?? "GET"
        forwarded.cachePolicy = .reloadIgnoringLocalCacheData
        forwarded.timeoutInterval = 5
        forwarded.httpShouldHandleCookies = false

        if let headers = request.allHTTPHeaderFields {
            for (name, value) in headers {
                if !Self.skippedRequestHeaders.contains(name.lowercased()) {
                    forwarded.setValue(value, forHTTPHeaderField: name)
                }
            }
        }

        if let storage = cookieStorage,
           let cookies = storage.cookies(for: targetURL)?.filter({ $0.name == "jogo_sessao" }),
           !cookies.isEmpty {
            let cookieHeaders = HTTPCookie.requestHeaderFields(with: cookies)
            for (name, value) in cookieHeaders {
                forwarded.setValue(value, forHTTPHeaderField: name)
            }
        }

        if let clientId = accessClientId,
           let clientSecret = accessClientSecret,
           matchesCloudAPIBase(targetURL) {
            forwarded.setValue(clientId, forHTTPHeaderField: "CF-Access-Client-Id")
            forwarded.setValue(clientSecret, forHTTPHeaderField: "CF-Access-Client-Secret")
        }

        if let body = request.httpBody {
            guard body.count <= Self.maxForwardedBodyBytes else {
                deliverTextError(to: task, taskId: taskId, url: localURL, statusCode: 413, message: "Corpo muito grande")
                return
            }
            forwarded.httpBody = body
        } else if let stream = request.httpBodyStream {
            guard let body = Self.readBodyStream(stream, maxBytes: Self.maxForwardedBodyBytes) else {
                deliverTextError(to: task, taskId: taskId, url: localURL, statusCode: 400, message: "Corpo invalido")
                return
            }
            forwarded.httpBody = body
        }

        let dataTask = cloudSession.dataTask(with: forwarded) { [weak self] data, response, error in
            guard let self = self else { return }
            self.clearNetworkTask(taskId)
            guard self.isTaskActive(taskId) else { return }

            guard error == nil, let httpResponse = response as? HTTPURLResponse,
                  !(300..<400).contains(httpResponse.statusCode),
                  let responseURL = httpResponse.url, self.matchesCloudAPIBase(responseURL) else {
                self.deliverOfflineAPIResponse(to: task, taskId: taskId, url: localURL)
                return
            }

            let responseData = data ?? Data()
            var rawResponseHeaders: [String: String] = [:]
            var responseHeaders: [String: String] = [:]
            for (rawKey, rawValue) in httpResponse.allHeaderFields {
                guard let key = rawKey as? String else { continue }
                let value = String(describing: rawValue)
                rawResponseHeaders[key] = value
                if !Self.skippedResponseHeaders.contains(key.lowercased()) && !key.lowercased().hasPrefix("cf-access-") {
                    responseHeaders[key] = value
                }
            }
            if let storage = self.cookieStorage {
                let cookieURL = httpResponse.url ?? targetURL
                let cookies = HTTPCookie.cookies(withResponseHeaderFields: rawResponseHeaders, for: cookieURL)
                    .filter { $0.name == "jogo_sessao" }
                if !cookies.isEmpty {
                    storage.setCookies(cookies, for: cookieURL, mainDocumentURL: cookieURL)
                }
            }
            responseHeaders["Content-Length"] = "\(responseData.count)"
            if responseHeaders["Cache-Control"] == nil && responseHeaders["cache-control"] == nil {
                responseHeaders["Cache-Control"] = "no-store"
            }

            guard let mappedResponse = HTTPURLResponse(
                url: localURL,
                statusCode: httpResponse.statusCode,
                httpVersion: "HTTP/1.1",
                headerFields: responseHeaders
            ) else {
                self.deliverOfflineAPIResponse(to: task, taskId: taskId, url: localURL)
                return
            }

            self.deliver(to: task, taskId: taskId, response: mappedResponse, data: responseData)
        }

        if attachNetworkTask(dataTask, for: taskId) {
            dataTask.resume()
        } else {
            dataTask.cancel()
        }
    }

    private static func readBodyStream(_ stream: InputStream, maxBytes: Int) -> Data? {
        stream.open()
        defer { stream.close() }

        var data = Data()
        let chunkSize = 16 * 1024
        var buffer = [UInt8](repeating: 0, count: chunkSize)

        while true {
            let bytesRead = stream.read(&buffer, maxLength: chunkSize)
            if bytesRead < 0 {
                return nil
            }
            if bytesRead == 0 {
                break
            }
            if data.count + bytesRead > maxBytes {
                return nil
            }
            data.append(buffer, count: bytesRead)
        }

        return data
    }

    // MARK: - Ciclo de vida seguro de tasks

    private func registerTask(_ taskId: ObjectIdentifier) {
        stateLock.lock()
        activeTaskIds.insert(taskId)
        stateLock.unlock()
    }

    private func isTaskActive(_ taskId: ObjectIdentifier) -> Bool {
        stateLock.lock()
        let active = activeTaskIds.contains(taskId)
        stateLock.unlock()
        return active
    }

    private func attachNetworkTask(_ networkTask: URLSessionDataTask, for taskId: ObjectIdentifier) -> Bool {
        stateLock.lock()
        let active = activeTaskIds.contains(taskId)
        if active {
            activeNetworkTasks[taskId] = networkTask
        }
        stateLock.unlock()
        return active
    }

    private func clearNetworkTask(_ taskId: ObjectIdentifier) {
        stateLock.lock()
        activeNetworkTasks.removeValue(forKey: taskId)
        stateLock.unlock()
    }

    private func finishTask(_ taskId: ObjectIdentifier) -> Bool {
        stateLock.lock()
        let wasActive = activeTaskIds.remove(taskId) != nil
        activeNetworkTasks.removeValue(forKey: taskId)
        stateLock.unlock()
        return wasActive
    }

    private func deliver(
        to task: WKURLSchemeTask,
        taskId: ObjectIdentifier,
        response: HTTPURLResponse,
        data: Data
    ) {
        let work = { [weak self] in
            dispatchPrecondition(condition: .onQueue(.main))
            guard let self = self else { return }
            guard self.isTaskActive(taskId) else { return }
            task.didReceive(response)
            guard self.isTaskActive(taskId) else { return }
            if !data.isEmpty {
                task.didReceive(data)
            }
            guard self.finishTask(taskId) else { return }
            task.didFinish()
        }

        if Thread.isMainThread {
            work()
        } else {
            DispatchQueue.main.async(execute: work)
        }
    }

    private func deliverOfflineAPIResponse(
        to task: WKURLSchemeTask,
        taskId: ObjectIdentifier,
        url: URL
    ) {
        let headers: [String: String] = [
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            "Content-Length": "\(Self.offlineBody.count)",
        ]
        guard let response = HTTPURLResponse(
            url: url,
            statusCode: 503,
            httpVersion: "HTTP/1.1",
            headerFields: headers
        ) else {
            _ = finishTask(taskId)
            return
        }
        deliver(to: task, taskId: taskId, response: response, data: Self.offlineBody)
    }

    private func deliverTextError(
        to task: WKURLSchemeTask,
        taskId: ObjectIdentifier,
        url: URL,
        statusCode: Int,
        message: String
    ) {
        let body = Data(message.utf8)
        let headers: [String: String] = [
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
            "Content-Length": "\(body.count)",
        ]
        guard let response = HTTPURLResponse(
            url: url,
            statusCode: statusCode,
            httpVersion: "HTTP/1.1",
            headerFields: headers
        ) else {
            _ = finishTask(taskId)
            return
        }
        deliver(to: task, taskId: taskId, response: response, data: body)
    }

    private func deliverMissingBundleHTML(
        to task: WKURLSchemeTask,
        taskId: ObjectIdentifier,
        url: URL
    ) {
        let html = """
        <!doctype html>
        <html lang="pt-BR">
        <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Jogo de Idiomas — WebBundle ausente</title>
        <style>
        body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #e8d9c0; color: #2b2420; font: 16px/1.5 -apple-system, BlinkMacSystemFont, sans-serif; padding: 24px; }
        main { max-width: 520px; background: #fbf5ea; border: 2px solid #d8c6a8; border-radius: 16px; padding: 20px 24px; }
        h1 { margin: 0 0 8px; font-size: 20px; color: #b8432f; }
        code { background: #f1e6d2; padding: 2px 6px; border-radius: 6px; }
        </style>
        </head>
        <body>
        <main>
        <h1>Pacote web ainda nao embutido</h1>
        <p>A pasta <code>WebBundle</code> nao foi encontrada dentro do aplicativo.</p>
        <p>Rode <code>npm run apple:pacote</code> na raiz do repositorio e recompile o target no Xcode.</p>
        </main>
        </body>
        </html>
        """
        let body = Data(html.utf8)
        let headers: [String: String] = [
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "Content-Length": "\(body.count)",
        ]
        guard let response = HTTPURLResponse(
            url: url,
            statusCode: 503,
            httpVersion: "HTTP/1.1",
            headerFields: headers
        ) else { return }
        deliver(to: task, taskId: taskId, response: response, data: body)
    }
}
