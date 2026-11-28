using System;
using System.ComponentModel;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

static class WorkstationDesktop
{
    internal const string Title = "Local AI 工作站";
    internal const int RestartExitCode = 73;
    internal static string BackendPath(string root)
    {
        return Path.Combine(root, "workstation", "packages", "web", "server.mjs");
    }

    [STAThread]
    static int Main(string[] args)
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try {
            if (args.Length > 0 && args[0] == "--restart-admin") {
                if (!AcceptElevatedRestart(args)) return 1;
                BuildWithProgress(FindRoot());
                return 0;
            }
            var root = FindRoot();
            var portText = Environment.GetEnvironmentVariable("PORT") ?? "3000";
            int port;
            if (!Int32.TryParse(portText, NumberStyles.None, CultureInfo.InvariantCulture, out port) || port < 1 || port > 65535)
                throw new InvalidOperationException("PORT 必须在 1–65535 之间。");
            string key;
            using (var hash = SHA256.Create()) {
                key = BitConverter.ToString(hash.ComputeHash(Encoding.UTF8.GetBytes(root.ToUpperInvariant())), 0, 8).Replace("-", "");
            }
            var name = @"Local\LocalAIWorkstation-" + key;
            bool first;
            using (var activate = new EventWaitHandle(false, EventResetMode.AutoReset, name + "-Activate"))
            using (var instance = new Mutex(true, name, out first)) {
                if (!first) { activate.Set(); return 0; }
                var profile = ProfileDirectory(key);
                using (var form = new WorkstationWindow(root, port, profile)) {
                    // Create the UI handle before registering the callback for a second launch.
                    var handle = form.Handle;
                    var wait = ThreadPool.RegisterWaitForSingleObject(activate,
                        (_, timedOut) => form.Post(form.ShowWindow), null, Timeout.Infinite, false);
                    try { Application.Run(form); }
                    finally { wait.Unregister(null); }
                }
            }
            return Environment.ExitCode;
        } catch (Exception error) {
            MessageBox.Show(error.Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    static void BuildWithProgress(string root)
    {
        Exception failure = null;
        using (var progress = new Form {
            Text = Title, Width = 420, Height = 130, ControlBox = false,
            FormBorderStyle = FormBorderStyle.FixedDialog, StartPosition = FormStartPosition.CenterScreen
        }) {
            progress.Controls.Add(new Label {
                Text = "正在编译工作站，完成后会自动打开…",
                TextAlign = ContentAlignment.MiddleCenter, Dock = DockStyle.Fill
            });
            progress.Controls.Add(new ProgressBar { Dock = DockStyle.Bottom, Style = ProgressBarStyle.Marquee });
            progress.Shown += async (_, ignored) => {
                try { await Task.Run(() => BuildAndLaunch(root)); }
                catch (Exception error) { failure = error; }
                finally { progress.Close(); }
            };
            Application.Run(progress);
        }
        if (failure != null) throw failure;
    }

    static void BuildAndLaunch(string root)
    {
        var script = Path.Combine(root, "workstation", "packages", "desktop", "start.ps1");
        var start = new ProcessStartInfo("powershell.exe",
            "-NoProfile -ExecutionPolicy Bypass -File \"" + script +
            "\" -RestartFrom \"" + Application.ExecutablePath + "\"") {
            WorkingDirectory = root, UseShellExecute = false, CreateNoWindow = true,
            RedirectStandardOutput = true, RedirectStandardError = true
        };
        var dist = Path.Combine(Path.GetDirectoryName(script), "dist");
        Directory.CreateDirectory(dist);
        var logFile = Path.Combine(dist, "restart-build.log");
        using (var log = new StreamWriter(logFile, false, Encoding.UTF8))
        using (var child = Process.Start(start)) {
            Action<string> append = line => {
                if (line == null) return;
                lock (log) { log.WriteLine(line); log.Flush(); }
            };
            child.OutputDataReceived += (_, e) => append(e.Data);
            child.ErrorDataReceived += (_, e) => append(e.Data);
            child.BeginOutputReadLine();
            child.BeginErrorReadLine();
            child.WaitForExit();
            if (child.ExitCode != 0) throw new InvalidOperationException("重启构建失败。日志：" + logFile);
        }
    }

    static bool AcceptElevatedRestart(string[] args)
    {
        int previousId;
        Guid handoff;
        if (args.Length != 5 || !Int32.TryParse(args[1], out previousId) || previousId <= 0 ||
            !Guid.TryParseExact(args[4], "N", out handoff)) return false;
        if (!IsAdministrator()) return false;
        try {
            using (var previous = Process.GetProcessById(previousId)) {
                if (previous.HasExited ||
                    !String.Equals(previous.MainModule.FileName, Application.ExecutablePath, StringComparison.OrdinalIgnoreCase)) return false;
                // Keep a process handle through the handoff so ExitCode is readable after the PID is gone.
                if (previous.Handle == IntPtr.Zero) return false;
                using (var ready = EventWaitHandle.OpenExisting(RestartEventName(handoff))) ready.Set();
                if (!previous.WaitForExit(65000) || previous.ExitCode != RestartExitCode) return false;
            }
        } catch (ArgumentException) { return false; }
        catch (WaitHandleCannotBeOpenedException) { return false; }
        Environment.SetEnvironmentVariable("PORT", args[2]);
        Environment.SetEnvironmentVariable("LOCAL_AI_SOURCE_ROOT", args[3]);
        return true;
    }

    internal static bool IsAdministrator()
    {
        using (var identity = WindowsIdentity.GetCurrent()) {
            return new WindowsPrincipal(identity).IsInRole(WindowsBuiltInRole.Administrator);
        }
    }

    internal static string RestartEventName(Guid id)
    {
        return @"Local\LocalAIWorkstation-Restart-" + id.ToString("N");
    }

    static string FindRoot()
    {
        var configured = Environment.GetEnvironmentVariable("LOCAL_AI_SOURCE_ROOT");
        if (!String.IsNullOrWhiteSpace(configured)) {
            var root = new DirectoryInfo(configured).FullName.TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
            if (File.Exists(BackendPath(root))) return root;
            throw new InvalidOperationException("LOCAL_AI_SOURCE_ROOT 未指向工作站项目目录。");
        }
        for (var dir = new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory); dir != null; dir = dir.Parent) {
            if (File.Exists(BackendPath(dir.FullName))) return dir.FullName;
        }
        throw new InvalidOperationException("找不到工作站项目。请从项目内启动，或设置 LOCAL_AI_SOURCE_ROOT。");
    }

    static string ProfileDirectory(string key)
    {
        var local = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "LocalAIWorkstation", key);
        try {
            Directory.CreateDirectory(local);
            using (File.Open(Path.Combine(local, "workstation.log"), FileMode.Append, FileAccess.Write, FileShare.ReadWrite)) {}
            return local;
        } catch (UnauthorizedAccessException) {
            // Windows permits low-integrity desktop processes to store data in LocalLow.
            var id = new Guid("A520A1A4-1780-4FF6-BD18-167343C5AF16");
            IntPtr path;
            var code = SHGetKnownFolderPath(ref id, 0, IntPtr.Zero, out path);
            if (code != 0) Marshal.ThrowExceptionForHR(code);
            try {
                return Path.Combine(Marshal.PtrToStringUni(path), "LocalAIWorkstation", key);
            } finally {
                Marshal.FreeCoTaskMem(path);
            }
        }
    }

    [DllImport("shell32.dll")]
    static extern int SHGetKnownFolderPath(ref Guid id, uint flags, IntPtr token, out IntPtr path);
}

sealed class WorkstationWindow : Form
{
    enum Listener { Free, Starting, Existing }
    public sealed class InstanceInfo { public string root { get; set; } public int pid { get; set; } }

    static string DataRoot(string sourceRoot)
    {
        var configured = Environment.GetEnvironmentVariable("LOCAL_AI_HOME");
        return String.IsNullOrWhiteSpace(configured) ? sourceRoot : Path.GetFullPath(configured);
    }

    readonly string root;
    readonly Uri origin;
    readonly string profile;
    readonly string logFile;
    readonly object logLock = new object();
    readonly HttpClient http = new HttpClient(new HttpClientHandler { UseProxy = false, AllowAutoRedirect = false })
        { Timeout = TimeSpan.FromSeconds(2.5) };
    readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill, Visible = false };
    readonly Label status = new Label { Dock = DockStyle.Fill, TextAlign = ContentAlignment.MiddleCenter };
    readonly NotifyIcon tray;
    readonly MenuItem exitItem;
    readonly MenuItem trayExit;
    readonly CancellationTokenSource lifetime = new CancellationTokenSource();
    readonly TaskCompletionSource<int> backendExited = new TaskCompletionSource<int>(TaskCreationOptions.RunContinuationsAsynchronously);
    Process backend;
    Process verifiedListener;
    volatile TaskCompletionSource<bool> shutdownBlocked;
    bool allowClose;
    bool exiting;

    internal WorkstationWindow(string root, int port, string profile)
    {
        this.root = root;
        this.profile = profile;
        origin = new Uri("http://127.0.0.1:" + port);
        Directory.CreateDirectory(profile);
        logFile = Path.Combine(profile, "workstation.log");
        File.AppendAllText(logFile, "");
        Text = WorkstationDesktop.Title;
        Icon = new Icon(GetType().Assembly.GetManifestResourceStream("Workstation.ico"));
        Size = new Size(1440, 900);
        MinimumSize = new Size(860, 600);
        StartPosition = FormStartPosition.CenterScreen;
        status.Text = "正在连接工作站…";
        status.Font = new Font("Microsoft YaHei UI", 12);
        Controls.Add(web);
        Controls.Add(status);
        var menu = new MenuItem("工作站", Items(out exitItem));
        menu.MenuItems.Add(new MenuItem("立即以管理员模式重启", async (_, ignored) => await ExitClient(true)));
        menu.MenuItems.Add(new MenuItem("停止后台工作站", async (_, ignored) => await StopBackground()));
        Menu = new MainMenu(new[] { menu });
        tray = new NotifyIcon {
            Icon = Icon, Text = WorkstationDesktop.Title, Visible = true,
            ContextMenu = new ContextMenu(Items(out trayExit))
        };
        tray.DoubleClick += (_, ignored) => ShowWindow();
        Shown += async (_, ignored) => await StartClient();
    }

    MenuItem[] Items(out MenuItem exit)
    {
        exit = new MenuItem("退出客户端", async (_, ignored) => await ExitClient());
        return new[] {
            new MenuItem("显示工作站", (_, ignored) => ShowWindow()),
            new MenuItem("重新加载页面", (_, ignored) => { if (web.CoreWebView2 != null) web.Reload(); }),
            new MenuItem("打开桌面日志", (_, ignored) => Process.Start(logFile)),
            new MenuItem("-"), exit
        };
    }

    internal void Post(Action action)
    {
        if (!IsHandleCreated || IsDisposed) return;
        try { BeginInvoke(action); }
        catch (InvalidOperationException) { /* The native window is closing. */ }
    }

    internal void ShowWindow()
    {
        Show();
        if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
        Activate();
    }

    async Task StartClient()
    {
        try {
            await ConnectBackend();
            if (lifetime.IsCancellationRequested) return;
            exitItem.Text = trayExit.Text = backend == null ? "退出客户端" : "停止工作站并退出";
            var ownership = backend == null ? "已连接现有实例" : "桌面托管";
            Text = tray.Text = WorkstationDesktop.Title + "（" + ownership +
                (WorkstationDesktop.IsAdministrator() ? " · 管理员" : "") + "）";
            var environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(profile, "WebView2"));
            if (lifetime.IsCancellationRequested) return;
            await web.EnsureCoreWebView2Async(environment);
            var core = web.CoreWebView2;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsWebMessageEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            core.NavigationStarting += (_, args) => {
                if (IsWorkstationUrl(args.Uri)) return;
                args.Cancel = true;
                OpenLink(args.Uri);
            };
            core.NewWindowRequested += (_, args) => {
                args.Handled = true;
                OpenLink(args.Uri);
            };
            core.NavigationCompleted += (_, args) => {
                if (!args.IsSuccess && args.WebErrorStatus != CoreWebView2WebErrorStatus.OperationCanceled)
                    Log("页面加载失败：" + args.WebErrorStatus);
            };
            web.Source = origin;
            status.Hide();
            web.Show();
        } catch (OperationCanceledException) {
            if (!lifetime.IsCancellationRequested) ShowError("连接工作站超时。");
        } catch (Exception error) {
            if (lifetime.IsCancellationRequested) return;
            status.Text = "工作站连接失败";
            Log(error.ToString());
            ShowError(error.Message);
        }
    }

    bool IsWorkstationUrl(string value)
    {
        Uri uri;
        return Uri.TryCreate(value, UriKind.Absolute, out uri) &&
            uri.GetLeftPart(UriPartial.Authority) == origin.GetLeftPart(UriPartial.Authority);
    }

    static void OpenLink(string value)
    {
        Uri uri;
        if (Uri.TryCreate(value, UriKind.Absolute, out uri) && (uri.Scheme == "http" || uri.Scheme == "https"))
            Process.Start(uri.AbsoluteUri);
    }

    async Task ConnectBackend()
    {
        var state = await InspectListener(false);
        if (state == Listener.Existing) return;
        if (state == Listener.Free) StartBackend();
        var deadline = DateTime.UtcNow.AddSeconds(45);
        while (DateTime.UtcNow < deadline) {
            await Task.Delay(250, lifetime.Token);
            if (backend != null && backend.HasExited)
                throw new InvalidOperationException("工作站进程已退出，退出码 " + backend.ExitCode + "。");
            if (await InspectListener(backend != null) == Listener.Existing) return;
        }
        throw new TimeoutException("等待工作站就绪超时。");
    }

    async Task<Listener> InspectListener(bool requireOwned)
    {
        HttpResponseMessage response;
        try {
            response = await http.GetAsync(new Uri(origin, "/api/workstation-instance"), lifetime.Token);
        } catch (HttpRequestException error) {
            for (Exception candidate = error; candidate != null; candidate = candidate.InnerException) {
                var socket = candidate as SocketException;
                if (socket != null && socket.SocketErrorCode == SocketError.ConnectionRefused) return Listener.Free;
            }
            throw;
        }
        if (!requireOwned && response.StatusCode == HttpStatusCode.NotFound) {
            response.Dispose();
            response = await http.GetAsync(new Uri(origin, "/api/services"), lifetime.Token);
        }
        using (response) {
            if (response.StatusCode == HttpStatusCode.ServiceUnavailable) return Listener.Starting;
            InstanceInfo info = null;
            if (response.IsSuccessStatusCode) {
                try {
                    info = new JavaScriptSerializer().Deserialize<InstanceInfo>(await response.Content.ReadAsStringAsync());
                } catch (ArgumentException) { /* A different program may be listening on the port. */ }
            }
            if (info == null || !String.Equals(info.root, root, StringComparison.OrdinalIgnoreCase)
                || (requireOwned && info.pid != backend.Id))
                throw new InvalidOperationException("端口 " + origin.Port + " 已被其他程序或项目使用。");
            if (!requireOwned && info.pid > 0 && verifiedListener == null) {
                int lockId;
                var lockFile = Path.Combine(DataRoot(root), ".workstation-web.lock");
                if (File.Exists(lockFile) && Int32.TryParse(File.ReadAllText(lockFile), out lockId) && lockId == info.pid) {
                    try {
                        var candidate = Process.GetProcessById(info.pid);
                        try {
                            // Hold the actual process handle even if the server later stops answering.
                            if (candidate.Handle != IntPtr.Zero &&
                                String.Equals(candidate.ProcessName, "node", StringComparison.OrdinalIgnoreCase))
                                verifiedListener = candidate;
                        } finally {
                            if (verifiedListener != candidate) candidate.Dispose();
                        }
                    } catch (ArgumentException) { }
                    catch (InvalidOperationException) { }
                    catch (Win32Exception error) { Log("无法获取后台进程句柄：" + error.Message); }
                }
            }
            return Listener.Existing;
        }
    }

    void StartBackend()
    {
        var script = WorkstationDesktop.BackendPath(root);
        var webRoot = Path.GetDirectoryName(script);
        if (!File.Exists(Path.Combine(webRoot, ".next", "BUILD_ID")) ||
            !File.Exists(Path.Combine(webRoot, ".runtime", "index.js")))
            throw new InvalidOperationException("缺少工作站构建产物。请运行项目根目录中的 start_desktop.cmd。");
        var start = new ProcessStartInfo("node.exe", "\"" + script + "\" --desktop-stdio") {
            WorkingDirectory = Path.Combine(root, "workstation"), UseShellExecute = false, CreateNoWindow = true,
            RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true,
            StandardOutputEncoding = Encoding.UTF8, StandardErrorEncoding = Encoding.UTF8
        };
        start.EnvironmentVariables["LOCAL_AI_HOME"] = DataRoot(root);
        start.EnvironmentVariables["PORT"] = origin.Port.ToString(CultureInfo.InvariantCulture);
        var child = new Process { StartInfo = start, EnableRaisingEvents = true };
        child.OutputDataReceived += (_, args) => {
            if (args.Data == "[desktop] shutdown-blocked") {
                var pending = shutdownBlocked;
                if (pending != null) pending.TrySetResult(true);
            } else if (args.Data != null) Log(args.Data);
        };
        child.ErrorDataReceived += (_, args) => { if (args.Data != null) Log(args.Data); };
        child.Exited += (_, ignored) => {
            var code = child.ExitCode;
            backendExited.TrySetResult(code);
            Log("工作站退出，退出码 " + code);
            Post(() => {
                if (!exiting && web.Visible) ShowError("工作站已退出，退出码 " + code + "。");
            });
        };
        if (!child.Start()) throw new InvalidOperationException("无法启动 Node.js。");
        backend = child;
        exitItem.Text = trayExit.Text = "停止工作站并退出";
        child.StandardInput.AutoFlush = true;
        child.BeginOutputReadLine();
        child.BeginErrorReadLine();
        Log("桌面启动工作站，PID " + child.Id);
    }

    async Task StopBackground()
    {
        if (exiting) return;
        if (backend != null) { await ExitClient(); return; }
        var target = verifiedListener;
        if (target == null) {
            ShowError("无法核实当前后台进程的身份。请从原启动入口停止。");
            return;
        }
        try {
            if (target.HasExited) { CloseClient(); return; }
            if (MessageBox.Show(this, "强制停止已核实的后台工作站（PID " + target.Id +
                "）？未完成的任务可能中断，单独启动的服务需要从原入口管理。",
                WorkstationDesktop.Title, MessageBoxButtons.YesNo, MessageBoxIcon.Warning,
                MessageBoxDefaultButton.Button2) != DialogResult.Yes) return;
            exiting = true;
            if (!target.HasExited) target.Kill();
            if (!await Task.Run(() => target.WaitForExit(10000))) {
                ShowError("后台工作站没有在等待时间内退出。");
                return;
            }
            CloseClient();
        } catch (Win32Exception error) {
            ShowError("Windows 拒绝停止后台工作站：" + error.Message);
        } catch (InvalidOperationException error) {
            ShowError(error.Message);
        } finally { exiting = false; }
    }

    async Task ExitClient(bool restartElevated = false)
    {
        if (exiting) return;
        var ownsRunningBackend = backend != null && !backend.HasExited;
        if (restartElevated && backend == null) {
            ShowError("当前连接的是外部工作站。请从原入口停止后，再启动桌面客户端进行构建。");
            return;
        }
        if (!restartElevated && !ownsRunningBackend) { CloseClient(); return; }
        if (!restartElevated && MessageBox.Show(this, "停止本客户端启动的工作站并退出？GPU 操作进行时会暂缓退出。",
                WorkstationDesktop.Title, MessageBoxButtons.YesNo, MessageBoxIcon.Question,
                MessageBoxDefaultButton.Button2) != DialogResult.Yes) return;
        exiting = true;
        Process replacement = null;
        try {
            if (restartElevated) {
                var handoff = Guid.NewGuid();
                var start = new ProcessStartInfo(Application.ExecutablePath,
                    String.Format(CultureInfo.InvariantCulture, "--restart-admin {0} {1} \"{2}\" {3:N}",
                        Process.GetCurrentProcess().Id, origin.Port, root, handoff)) {
                    UseShellExecute = true, Verb = "runas", WorkingDirectory = root
                };
                using (var ready = new EventWaitHandle(false, EventResetMode.AutoReset, WorkstationDesktop.RestartEventName(handoff))) {
                    replacement = await Task.Run(() => Process.Start(start));
                    if (replacement == null || !await Task.Run(() => ready.WaitOne(8000))) {
                        ShowError("没有收到管理员实例的启动结果。"); return;
                    }
                }
                if (!ownsRunningBackend || backend.HasExited) { CloseClient(true); return; }
            }
            shutdownBlocked = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
            await backend.StandardInput.WriteLineAsync("shutdown");
            var completed = await Task.WhenAny(backendExited.Task, shutdownBlocked.Task, Task.Delay(50000));
            if (completed == shutdownBlocked.Task) {
                ShowError("工作站还在执行 GPU 操作。任务结束后可再次退出。");
                return;
            }
            if (completed != backendExited.Task) {
                ShowError("尚未收到工作站退出结果。请查看日志。");
                return;
            }
            if (backendExited.Task.Result != 0) {
                ShowError("工作站退出码：" + backendExited.Task.Result + "。");
                if (restartElevated) return;
            }
            CloseClient(restartElevated);
        } catch (Win32Exception error) {
            if (error.NativeErrorCode != 1223) ShowError(error.Message);
        } catch (IOException error) {
            if (backend != null && backend.HasExited && !restartElevated) CloseClient();
            else ShowError(error.Message);
        } finally {
            if (replacement != null) replacement.Dispose();
            shutdownBlocked = null;
            exiting = false;
        }
    }

    void CloseClient(bool forElevatedRestart = false)
    {
        if (forElevatedRestart) Environment.ExitCode = WorkstationDesktop.RestartExitCode;
        allowClose = true;
        Close();
    }

    protected override void OnFormClosing(FormClosingEventArgs args)
    {
        if (!allowClose && args.CloseReason != CloseReason.WindowsShutDown) {
            args.Cancel = true;
            Hide();
        }
        base.OnFormClosing(args);
    }

    void Log(string text)
    {
        try {
            lock (logLock) File.AppendAllText(logFile, DateTime.Now.ToString("s") + " " + text + Environment.NewLine);
        } catch (IOException) { /* I/O errors must not break child process cleanup. */ }
    }

    void ShowError(string message)
    {
        var details = message + Environment.NewLine + "日志：" + logFile;
        MessageBox.Show(this, details, WorkstationDesktop.Title, MessageBoxButtons.OK, MessageBoxIcon.Error);
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing) {
            lifetime.Cancel();
            tray.Dispose();
            http.Dispose();
            if (backend != null) backend.Dispose();
            if (verifiedListener != null) verifiedListener.Dispose();
        }
        base.Dispose(disposing);
    }
}
