import Cocoa
class Studio: NSObject,NSApplicationDelegate {
    let server = Process(), pipe = Pipe()
    var address: URL?, item: NSStatusItem!
    let zh = Locale.preferredLanguages.first?.hasPrefix("zh") ?? false
    func text(_ chinese:String,_ english:String)->String{zh ? chinese : english}
    func applicationDidFinishLaunching(_ n: Notification) {
        let dir = Bundle.main.resourceURL!
        // build.sh records where this computer keeps node, ffmpeg and codex, because
        // apps opened from Finder do not inherit the Terminal's PATH.
        let found=(try? String(contentsOf:dir.appendingPathComponent("tool-path.txt"),encoding:.utf8))?.trimmingCharacters(in:.whitespacesAndNewlines) ?? ""
        let env = (found.isEmpty ? "" : found+":")+"/opt/homebrew/bin:/usr/local/bin:\(NSHomeDirectory())/.local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
        item=NSStatusBar.system.statusItem(withLength:NSStatusItem.variableLength)
        item.button?.title=text("口罩背后","MaskReveal")
        let menu = NSMenu()
        menu.addItem(withTitle:text("打开视频工作台","Open video studio"), action:#selector(show),keyEquivalent:"o").target=self
        menu.addItem(withTitle:text("退出并清理临时文件","Quit and remove temporary files"),action:#selector(quit),keyEquivalent:"q").target=self
        item.menu=menu
        var e=ProcessInfo.processInfo.environment
        e["PATH"]=env
        for k in ["OPENAI_API_KEY","CODEX_API_KEY","CODEX_THREAD_ID","CODEX_INTERNAL_ORIGINATOR_OVERRIDE"] { e.removeValue(forKey:k) }
        server.environment=e
        server.currentDirectoryURL=dir
        server.executableURL=URL(fileURLWithPath:"/usr/bin/env")
        server.arguments=["node","src/server.mjs","--no-open"]
        server.standardOutput=pipe
        pipe.fileHandleForReading.readabilityHandler={ [weak self] file in
            let data=file.availableData
            guard !data.isEmpty else{file.readabilityHandler=nil;return}
            let s=String(decoding:data,as:UTF8.self).trimmingCharacters(in:.whitespacesAndNewlines)
            if s.hasPrefix("http://127.0.0.1:") { DispatchQueue.main.async {self?.address=URL(string:s);self?.show()} }
        }
        server.terminationHandler={ process in DispatchQueue.main.async {
            if process.terminationStatus != 0 && process.terminationReason == .exit { self.error() }
            NSApp.terminate(nil)
        }}
        do{try server.run()}catch{self.error();NSApp.terminate(nil)}
    }
    func error(){
        let a=NSAlert()
        a.messageText=text("本地服务未能启动","The local service did not start")
        a.informativeText=text("请检查 Node.js 22 以上版本是否已安装，然后重新运行 scripts/install.sh。","Make sure Node.js 22 or later is installed, then run scripts/install.sh again.")
        NSApp.activate(ignoringOtherApps:true);a.runModal()
    }
    // The video composer needs canvas filters; keep this list in step with src/browser.mjs.
    let browsers = ["com.google.Chrome","com.microsoft.edgemac","com.brave.Browser","org.chromium.Chromium"]
    @objc func show(){
        guard let url=address else{return}
        let workspace=NSWorkspace.shared
        guard let app=browsers.lazy.compactMap({workspace.urlForApplication(withBundleIdentifier:$0)}).first else{workspace.open(url);return}
        workspace.open([url],withApplicationAt:app,configuration:NSWorkspace.OpenConfiguration()){ _,error in
            if error != nil { DispatchQueue.main.async{_ = workspace.open(url)} }
        }
    }
    @objc func quit(){NSApp.terminate(nil)}
    func applicationShouldHandleReopen(_ sender:NSApplication,hasVisibleWindows flag:Bool)->Bool{show();return true}
    func applicationWillTerminate(_ n:Notification){if server.isRunning{server.terminate();server.waitUntilExit()}}
}
let app=NSApplication.shared
let delegate=Studio()
app.delegate=delegate
app.setActivationPolicy(.accessory)
app.run()
