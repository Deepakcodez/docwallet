internal import Foundation
internal import NitroModules
internal import UIKit

/// Retains the document-picker delegate for the duration of an export.
private final class DownloadPickerDelegate: NSObject, UIDocumentPickerDelegate {
  var onDone: ((String) -> Void)?

  func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
    onDone?("exported")
    onDone = nil
  }

  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
    onDone?("cancelled")
    onDone = nil
  }
}

final class HybridDocShare: HybridDocShareSpec {
  private static var retainedDelegate: DownloadPickerDelegate?

  static func shareFile(fileUri: String, mimeType: String, title: String) throws -> any Promise<String> {
    let promise: any Promise<String> = .pending()
    guard let url = URL(string: fileUri), url.scheme?.isEmpty == false else {
      promise.reject(error: RuntimeError("\(fileUri) is not a valid URL."))
      return promise
    }
    DispatchQueue.main.async {
      guard let presenter = topViewController() else {
        promise.reject(error: RuntimeError("No visible view controller can present the share sheet."))
        return
      }
      // A file URL item attaches the file itself (vs. the text-only Android
      // intent in nitro-ui-share, which is why Android uses EXTRA_STREAM).
      let controller = UIActivityViewController(activityItems: [url, title], applicationActivities: nil)
      controller.completionWithItemsHandler = { activityType, completed, _, error in
        if let error {
          promise.reject(error: RuntimeError(error.localizedDescription))
        } else {
          promise.resolve(result: completed ? "completed" : "dismissed")
        }
      }
      if let popover = controller.popoverPresentationController {
        popover.sourceView = presenter.view
        popover.sourceRect = CGRect(x: presenter.view.bounds.midX, y: presenter.view.bounds.midY, width: 0, height: 0)
        popover.permittedArrowDirections = []
      }
      presenter.present(controller, animated: true)
    }
    return promise
  }

  static func downloadFile(fileUri: String, fileName: String, mimeType: String) throws -> any Promise<String> {
    let promise: any Promise<String> = .pending()
    guard let url = URL(string: fileUri), url.scheme?.isEmpty == false else {
      promise.reject(error: RuntimeError("\(fileUri) is not a valid URL."))
      return promise
    }
    DispatchQueue.main.async {
      guard let presenter = topViewController() else {
        promise.reject(error: RuntimeError("No visible view controller can present the save picker."))
        return
      }
      let picker = UIDocumentPickerViewController(forExporting: [url], asCopy: true)
      let delegate = DownloadPickerDelegate()
      delegate.onDone = { result in
        promise.resolve(result: result)
        HybridDocShare.retainedDelegate = nil
      }
      picker.delegate = delegate
      HybridDocShare.retainedDelegate = delegate
      presenter.present(picker, animated: true)
    }
    return promise
  }

  private static func topViewController() -> UIViewController? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    let scene = scenes.first { $0.activationState == .foregroundActive } ?? scenes.first
    let window = scene?.windows.first { $0.isKeyWindow } ?? scene?.windows.first
    var top = window?.rootViewController
    while let presented = top?.presentedViewController, presented.isBeingDismissed == false {
      top = presented
    }
    return top
  }
}
