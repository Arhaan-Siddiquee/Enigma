using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: System.Reflection.AssemblyVersion("1.0.1.0")]
[assembly: System.Reflection.AssemblyProduct("Enigma Studio")]
[assembly: System.Reflection.AssemblyTitle("Enigma Studio")]

sealed class Enigma : Form {
    const string Origin = "https://test-enigma-nine.vercel.app";
    const string Home = Origin + "/editor";
    readonly WebView2 browser = new WebView2 { Dock = DockStyle.Fill };
    readonly string assets = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "web");
    string pending;
    CoreWebView2 core;

    [System.Runtime.InteropServices.DllImport("user32.dll")]
    static extern bool SetProcessDPIAware();

    [STAThread]
    static void Main(string[] args) {
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Enigma(args));
    }

    Enigma(string[] args) {
        Text = "Enigma Studio";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        MinimumSize = new Size(900,600);
        WindowState = FormWindowState.Maximized;
        BackColor = Color.FromArgb(16,14,13);
        browser.DefaultBackgroundColor = BackColor;
        Controls.Add(browser);
        if (args.Length == 1) pending = args[0];
        Shown += Start;
    }

    async void Start(object sender, EventArgs args) {
        try {
            var profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "Enigma Studio", "Profile");
            var env = await CoreWebView2Environment.CreateAsync(null, profile);
            await browser.EnsureCoreWebView2Async(env);
            core = browser.CoreWebView2;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.AreBrowserAcceleratorKeysEnabled = false;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.IsZoomControlEnabled = false;
            core.AddWebResourceRequestedFilter(Origin + "/*", CoreWebView2WebResourceContext.All,
                CoreWebView2WebResourceRequestSourceKinds.All);
            core.WebResourceRequested += Serve;
            core.NavigationStarting += (s,e) => {
                if (Editor(e.Uri)) return;
                e.Cancel = true;
                if (e.IsUserInitiated) External(e.Uri);
            };
            core.NewWindowRequested += (s,e) => {
                e.Handled = true;
                if (e.IsUserInitiated) External(e.Uri);
            };
            core.NavigationCompleted += (s,e) => {
                if (!e.IsSuccess || !Editor(core.Source) || pending == null) return;
                string path = pending;
                pending = null;
                try {
                    var f = new FileInfo(path);
                    if (new Uri(f.FullName).IsUnc || !f.Extension.Equals(".enigma",StringComparison.OrdinalIgnoreCase)
                        || !f.Exists || f.Length > 16000000) throw new IOException();
                    core.PostWebMessageAsString(File.ReadAllText(f.FullName));
                } catch {
                    MessageBox.Show(this,"Open a local .enigma file up to 16 MB.","Enigma Studio");
                }
            };
            core.DownloadStarting += Save;
            core.Navigate(Home);
        } catch (WebView2RuntimeNotFoundException) {
            if (MessageBox.Show("Enigma needs Microsoft Edge WebView2. Open Microsoft's download page?",
                Text, MessageBoxButtons.YesNo) == DialogResult.Yes)
                External("https://developer.microsoft.com/microsoft-edge/webview2/");
            Close();
        } catch (Exception error) {
            MessageBox.Show(error.Message,Text);
            Close();
        }
    }

    static bool Editor(string raw) {
        Uri uri;
        return Uri.TryCreate(raw,UriKind.Absolute,out uri) &&
            uri.GetLeftPart(UriPartial.Authority) == Origin && uri.AbsolutePath == "/editor";
    }

    static void External(string raw) {
        Uri u;
        if (!Uri.TryCreate(raw,UriKind.Absolute,out u) || u.Scheme != "https" || u.UserInfo != "") return;
        try { Process.Start(new ProcessStartInfo(u.AbsoluteUri) { UseShellExecute = true }); }
        catch { MessageBox.Show("Unable to open the link in your browser."); }
    }

    void Serve(object sender, CoreWebView2WebResourceRequestedEventArgs e) {
        var u = new Uri(e.Request.Uri);
        if (u.GetLeftPart(UriPartial.Authority) != Origin) return;
        string path = u.AbsolutePath;
        if (path.StartsWith("/api/",StringComparison.Ordinal)) return;
        string name = path == "/editor" ? "index.html" :
            path.StartsWith("/desktop/",StringComparison.Ordinal) ? path.Substring(9) : "";
        if (name.Length == 0 || name != Path.GetFileName(name) || !File.Exists(Path.Combine(assets,name))) {
            e.Response = core.Environment.CreateWebResourceResponse(null,404,"Not Found","");
            return;
        }
        string type;
        switch(Path.GetExtension(name)) {
            case ".html": type = "text/html; charset=utf-8"; break;
            case ".js": type = "text/javascript; charset=utf-8"; break;
            case ".css": type = "text/css; charset=utf-8"; break;
            case ".svg": type = "image/svg+xml"; break;
            case ".woff2": type = "font/woff2"; break;
            default: type = "text/plain"; break;
        }
        e.Response = core.Environment.CreateWebResourceResponse(
            new MemoryStream(File.ReadAllBytes(Path.Combine(assets,name))),200,"OK",
            "Content-Type: " + type + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nContent-Security-Policy: script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; object-src 'none'; frame-src 'none'; base-uri 'none'");
    }

    void Save(object sender, CoreWebView2DownloadStartingEventArgs e) {
        if (!e.DownloadOperation.Uri.StartsWith("blob:" + Origin + "/", StringComparison.Ordinal)) {
            e.Cancel = true;
            return;
        }
        var deferral = e.GetDeferral();
        BeginInvoke(new Action(() => {
            try {
                using (var dialog = new SaveFileDialog()) {
                    dialog.FileName = Path.GetFileName(e.ResultFilePath);
                    dialog.OverwritePrompt = true;
                    dialog.Filter = "All files|*.*";
                    if (dialog.ShowDialog(this) == DialogResult.OK) {
                        e.ResultFilePath = dialog.FileName;
                        e.Handled = true;
                    } else e.Cancel = true;
                }
            } catch { e.Cancel = true; }
            finally { deferral.Complete(); }
        }));
    }
}
