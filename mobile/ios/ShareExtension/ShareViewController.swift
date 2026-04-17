import UIKit
import UniformTypeIdentifiers
import MobileCoreServices

class ShareViewController: UIViewController {

    private let appGroupId = "group.io.echo.app"

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black.withAlphaComponent(0.3)
        handleSharedContent()
    }

    private func handleSharedContent() {
        guard let item = extensionContext?.inputItems.first as? NSExtensionItem,
              let attachments = item.attachments else {
            completeRequest()
            return
        }

        let userDefaults = UserDefaults(suiteName: appGroupId)
        let timestamp = Date().timeIntervalSince1970
        userDefaults?.set(timestamp, forKey: "shared_timestamp")

        let dispatch = DispatchGroup()

        for attachment in attachments {
            if attachment.hasItemConformingToTypeIdentifier(UTType.text.identifier) {
                dispatch.enter()
                attachment.loadItem(forTypeIdentifier: UTType.text.identifier, options: nil) { data, _ in
                    if let text = data as? String {
                        userDefaults?.set(text, forKey: "shared_content")
                        userDefaults?.set("text", forKey: "shared_type")
                    }
                    dispatch.leave()
                }
            } else if attachment.hasItemConformingToTypeIdentifier(UTType.url.identifier) {
                dispatch.enter()
                attachment.loadItem(forTypeIdentifier: UTType.url.identifier, options: nil) { data, _ in
                    if let url = data as? URL {
                        userDefaults?.set(url.absoluteString, forKey: "shared_content")
                        userDefaults?.set("url", forKey: "shared_type")
                    }
                    dispatch.leave()
                }
            } else if attachment.hasItemConformingToTypeIdentifier(UTType.image.identifier) {
                dispatch.enter()
                attachment.loadItem(forTypeIdentifier: UTType.image.identifier, options: nil) { data, _ in
                    if let url = data as? URL, let imageData = try? Data(contentsOf: url) {
                        userDefaults?.set(imageData, forKey: "shared_content")
                        userDefaults?.set("image", forKey: "shared_type")
                    } else if let image = data as? UIImage, let imageData = image.jpegData(compressionQuality: 0.85) {
                        userDefaults?.set(imageData, forKey: "shared_content")
                        userDefaults?.set("image", forKey: "shared_type")
                    }
                    dispatch.leave()
                }
            }
        }

        dispatch.notify(queue: .main) { [weak self] in
            self?.completeRequest()
        }
    }

    private func completeRequest() {
        extensionContext?.completeRequest(returningItems: nil, completionHandler: nil)
    }
}
