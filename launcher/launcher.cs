// Winnie's Game Shed - the program that starts it
//
// Opens the game in its own window using Microsoft Edge, which comes with Windows.
//
// Portable: players, scores and settings are kept in the "saves" folder beside the program, so the whole folder can be
// moved or copied to another PC. While you play, Edge works in a temporary folder. When the window closes, the save is
// copied back here and the temporary folder is deleted. If the PC goes off in the middle of a game, the next start picks up
// from that folder. What Edge has worked out for the graphics card is kept in a temporary folder of its own, or it would all have
// to be done again each time, and the shed would take more than twice as long to open. The size and place of the window are kept too, in "window.txt", unless that's been turned off in the settings.
//
// It's built with the compiler that comes with Windows, which knows C# up to version 5. In this folder:
//   C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /target:winexe /optimize /win32icon:icon.ico /win32manifest:launcher.manifest "/out:..\Winnie's Game Shed.exe" launcher.cs

using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("Winnie's Game Shed")]
[assembly: AssemblyProduct("Winnie's Game Shed")]
[assembly: AssemblyDescription("Winnie's Game Shed")]
[assembly: AssemblyCopyright("Copyright (c) 2026 Michael Winn")]
[assembly: AssemblyVersion("1.0.0.0")]

static class Launcher
{
    const string Title = "Winnie's Game Shed";
    const string Save = @"Default\Local Storage\leveldb"; // where Edge keeps the game's save
    static readonly string Here = AppDomain.CurrentDomain.BaseDirectory;
    static readonly string Saves = Path.Combine(Here, "saves");
    static readonly string Work = Path.Combine(Folder("TEMP"), "Winnies-Game-Shed-playing");
    static readonly string Graphics = Path.Combine(Folder("TEMP"), "Winnies-Game-Shed-graphics"); // it can be deleted at any time, and only makes the next start a slow one
    static readonly string[] Ready = { "GPUPersistentCache", "ShaderCache", "GrShaderCache", @"Default\GPUCache" }; // where Edge keeps it
    static string size = Middle(1440, 900);

    // The game opens in the middle of the screen, unless it's to be put back where it was. Edge wants its own units, which are bigger than dots on most screens.
    static string Middle(int wide, int high)
    {
        System.Drawing.Rectangle room = Screen.PrimaryScreen.WorkingArea; float scale; using (var g = System.Drawing.Graphics.FromHwnd(IntPtr.Zero)) scale = g.DpiX / 96;
        int across = (int)(room.Width / scale), down = (int)(room.Height / scale); wide = Math.Min(wide, across); high = Math.Min(high, down);
        return " --window-size=" + wide + "," + high + " --window-position=" + ((int)(room.Left / scale) + (across - wide) / 2) + "," + ((int)(room.Top / scale) + (down - high) / 2);
    }

    [STAThread]
    static void Main()
    {
        Application.EnableVisualStyles();
        string page = Path.Combine(Here, @"game\index.html"), edge = FindEdge();
        if (!File.Exists(page)) { Say("Can't find the games:\n" + page + "\n\nIf you opened this from inside a zip file, extract all of it to a folder first.", true); return; }
        if (edge == null)
        {
            Say("Microsoft Edge isn't installed, so the game will open in your normal browser. Scores will be kept by that browser, not in the game's folder.", false);
            Process.Start(page);
            return;
        }
        for (int tries = 0; tries < 10 && InUse(Work); tries++) Thread.Sleep(250); // it may only just have been closed
        if (InUse(Work)) { Say("Winnie's Game Shed is already open.", false); return; }
        // Only one of these runs at a time. A second one waits in case the first is still putting the save away, and
        // goes away quietly if it was only a double click too many.
        string trouble = null;
        using (var only = new Mutex(false, "Winnies-Game-Shed-" + Work.ToLowerInvariant().GetHashCode()))
        {
            bool mine = false;
            for (int tries = 0; tries < 120 && !mine; tries++)
            {
                try { mine = only.WaitOne(250); } catch (AbandonedMutexException) { mine = true; }
                if (InUse(Work)) { if (mine) only.ReleaseMutex(); return; }
            }
            if (!mine) return;
            try { trouble = Play(edge, page); }
            catch (Exception e) { trouble = "The game couldn't be started. Please try again in a moment.\n\n" + e.Message; }
            only.ReleaseMutex();
        }
        if (trouble != null) Say(trouble, true);
    }

    static void Say(string words, bool wrong) { MessageBox.Show(words, Title, MessageBoxButtons.OK, wrong ? MessageBoxIcon.Warning : MessageBoxIcon.Information); }

    static string Folder(string name) { return Environment.GetEnvironmentVariable(name) ?? ""; }

    static string FindEdge()
    {
        foreach (string name in new[] { "ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA" })
        {
            string file = Path.Combine(Folder(name), @"Microsoft\Edge\Application\msedge.exe");
            if (File.Exists(file)) return file;
        }
        return null;
    }

    // Plays the game from start to finish, and gives back anything that has to be said about it.
    static string Play(string edge, string page)
    {
        if (!Prepare()) return "Your saved scores couldn't be read, so the game hasn't been started. Nothing has been changed. Please try again in a moment.";
        page = Address(page);
        SetUpWindow(page);
        var watch = new Thread(Watch); watch.IsBackground = true; watch.Start();
        var start = new ProcessStartInfo(edge, "--app=\"file:///" + page + "#exe\" --user-data-dir=\"" + Work +
            "\" --no-first-run --no-default-browser-check --disable-sync --disable-component-update" +
            " --disable-background-networking --disable-background-mode --disable-features=HardwareMediaKeyHandling" +
            " --force_high_performance_gpu" + size); // on a laptop with two graphics chips, it uses the faster one
        start.UseShellExecute = false;
        // Edge sometimes hands over to another copy of itself as it starts, and the first one ends. So this goes by the folder
        // being in use, and not only by the program that was started.
        bool seen = false;
        using (Process game = Process.Start(start)) while (!game.WaitForExit(250)) { seen = seen || InUse(Work); Heed(); }
        for (int tries = 0; tries < 80 && !seen; tries++) { Thread.Sleep(250); seen = InUse(Work); }
        while (InUse(Work)) { Heed(); Thread.Sleep(250); if (!InUse(Work)) Thread.Sleep(500); }
        return PutAway();
    }

    // When the window's X is clicked, Edge asks its own question about leaving, and the game can't change what it says. The
    // game has a better one, the same as its Exit button's. So this answers no to Edge's the moment it comes up, and when the
    // game sees that, it asks its own. Edge's is a small window that belongs to the game's, which can't be used until it's gone.
    static readonly WinEventProc shown = Shown; // kept here so that it isn't thrown away while Windows is still using it
    static void Watch()
    {
        IntPtr hook = SetWinEventHook(ShowEvent, ShowEvent, IntPtr.Zero, shown, 0, 0, 0);
        if (hook != IntPtr.Zero) Application.Run(new Edging());
    }
    static void Shown(IntPtr hook, uint what, IntPtr window, int thing, int part, uint thread, uint time)
    {
        if (window == IntPtr.Zero || thing != 0 || part != 0) return;
        IntPtr game = GetWindow(window, OwnerOf);
        if (game == IntPtr.Zero || Text(window, true) != "Chrome_WidgetWin_1" || !Ours(game)) return;
        if (IsWindowEnabled(game)) { if (IsCross(window, game)) ShowWindow(window, 0); return; }
        ShowWindow(window, 0);
        PostMessage(window, CloseMessage, IntPtr.Zero, IntPtr.Zero);
    }
    // Edge's round X for leaving full screen: a small square with no name, in the middle near the top. The strip below keeps it from coming up,
    // and this is in case it ever does.
    static bool IsCross(IntPtr window, IntPtr game)
    {
        Box a, b; if ((GetWindowLong(game, -16) & 0xC00000) == 0xC00000 || Text(window, false) != "" || !GetWindowRect(window, out a) || !GetWindowRect(game, out b)) return false;
        int wide = a.Right - a.Left, high = a.Bottom - a.Top, whole = b.Bottom - b.Top;
        return wide > 0 && Math.Abs(wide - high) < 5 && high < whole / 8 && a.Top - b.Top < whole / 8 && Math.Abs(a.Left + a.Right - b.Left - b.Right) < 12;
    }
    static bool Ours(IntPtr window)
    {
        if (Text(window, true) != "Chrome_WidgetWin_1" || !Text(window, false).StartsWith("Winnie", StringComparison.Ordinal)) return false;
        // Other programs have windows of that kind too, and one could have a name like the game's: a browser with a page about it, for one. So it also has to
        // belong to the copy of Edge that was started here. Each copy has a window that's never seen, with the name of the folder it's working in.
        uint mine, its; IntPtr edge = FindWindowEx(new IntPtr(-3), IntPtr.Zero, "Chrome_MessageWindow", Work);
        if (edge == IntPtr.Zero) return false;
        GetWindowThreadProcessId(edge, out mine); GetWindowThreadProcessId(window, out its); return mine != 0 && mine == its;
    }
    // When the mouse gets to the very top of a full screen, Edge shows a round X for leaving it, which looks as if it would close the
    // game. The game has a button of its own there. So while it's in full screen, there's a strip along the top, a few dots high and too
    // faint to see, that keeps the mouse from Edge. What the mouse does there is passed on to the game as if it were just below.
    class Edging : ApplicationContext
    {
        readonly Strip strip = new Strip(); readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer();
        public Edging() { timer.Interval = 100; timer.Tick += delegate { strip.Follow(); }; timer.Start(); }
    }
    class Strip : Form
    {
        IntPtr game; bool here;
        public Strip() { FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; BackColor = System.Drawing.Color.Black; Text = ""; }
        protected override bool ShowWithoutActivation { get { return true; } }
        protected override CreateParams CreateParams { get { CreateParams p = base.CreateParams; p.ExStyle |= 0x80000 | 0x8000000 | 0x80 | 8; return p; } } // see-through, never in use, not in Alt+Tab, and on top
        public void Follow()
        {
            IntPtr found = IntPtr.Zero;
            EnumWindows(delegate(IntPtr window, IntPtr nothing) { if (!Ours(window)) return true; found = window; return false; }, IntPtr.Zero);
            Box all; bool full = found != IntPtr.Zero && (GetWindowLong(found, -16) & 0xC00000) != 0xC00000 && IsWindowVisible(found) && !IsIconic(found) && GetWindowRect(found, out all) && Clear(found, all);
            game = found; if (!full && found != IntPtr.Zero) KeepBig(found);
            if (!full) { if (here) { here = false; ShowWindow(Handle, 0); } return; }
            GetWindowRect(found, out all); int high = High;
            if (!here) SetLayeredWindowAttributes(Handle, 0, 1, 2);
            here = true; SetWindowPos(Handle, new IntPtr(-1), all.Left, all.Top, all.Right - all.Left, high, 0x50); // on top, shown, but not in use
        }
        // Is the game what you can see along the top of the screen? It needn't be the window that's in use: with two screens you may have just clicked on something in the other one.
        static bool Clear(IntPtr window, Box all)
        {
            for (int i = 0; i <= 8; i++)
            {
                Spot at; at.X = all.Left + 2 + (all.Right - all.Left - 5) * i / 8; at.Y = all.Top + High + 2;
                if (GetAncestor(WindowFromPoint(at), 2) != window) return false;
            }
            return true;
        }
        // The whole shed always shows, so in a very small window you couldn't read anything. When you let go of a window that's too small, it goes back to the smallest that works.
        static void KeepBig(IntPtr window)
        {
            Box now; if (IsZoomed(window) || IsIconic(window) || !IsWindowVisible(window) || GetAsyncKeyState(1) < 0 || GetAsyncKeyState(2) < 0 || !GetWindowRect(window, out now)) return;
            System.Drawing.Rectangle room = Screen.FromHandle(window).WorkingArea; float scale; using (var g = System.Drawing.Graphics.FromHwnd(IntPtr.Zero)) scale = g.DpiX / 96;
            int wide = now.Right - now.Left, high = now.Bottom - now.Top, w = Math.Max(wide, Math.Min(room.Width, (int)(1280 * scale))), h = Math.Max(high, Math.Min(room.Height, (int)(720 * scale))); if (w == wide && h == high) return;
            SetWindowPos(window, IntPtr.Zero, Math.Max(room.Left, Math.Min(now.Left, room.Right - w)), Math.Max(room.Top, Math.Min(now.Top, room.Bottom - h)), w, h, 0x14); // in the same place as far as possible, and still in front or behind
        }
        static int High { get { using (var g = System.Drawing.Graphics.FromHwnd(IntPtr.Zero)) return (int)Math.Ceiling(5 * g.DpiX / 96); } }
        protected override void WndProc(ref Message m)
        {
            const int Move = 0x200, Down = 0x201, Up = 0x202, Use = 0x21;
            if (m.Msg == Use) { m.Result = new IntPtr(3); return; } // clicking it doesn't take the game out of use
            if ((m.Msg == Move || m.Msg == Down || m.Msg == Up) && game != IntPtr.Zero) { PostMessage(game, (uint)m.Msg, m.WParam, new IntPtr((m.LParam.ToInt64() & 0xFFFF) | (long)(High + 1) << 16)); return; }
            base.WndProc(ref m);
        }
    }

    // Whether to keep the window's size and place is one of the game's settings, which can't be read from here. So when that's off, the game
    // puts a space with no width on the end of the window's name, and this makes a note of it in the temporary folder for KeepWindow.
    // Until the game has started and said one or the other, nothing's noted, and what was kept last time is left as it is.
    static string Forget { get { return Path.Combine(Work, "forget-window"); } }
    static string Hold { get { return Path.Combine(Work, "keep-window"); } }
    // It asks for the graphics folder to be cleared in the same way, with another of those. That's only ever noted, and done once the game's closed.
    static string Clear { get { return Path.Combine(Work, "forget-graphics"); } }
    static void Heed()
    {
        EnumWindows(delegate(IntPtr window, IntPtr nothing)
        {
            if (!Ours(window)) return true;
            string name = Text(window, false); bool forget = name.EndsWith("\u200B", StringComparison.Ordinal); if (name.IndexOf(" \u2013 v", StringComparison.Ordinal) < 0) return false; // it's still loading, and its name isn't finished
            try { if (name.IndexOf('\u200C') >= 0 && !File.Exists(Clear)) File.WriteAllText(Clear, ""); string note = forget ? Forget : Hold, other = forget ? Hold : Forget; if (File.Exists(other)) File.Delete(other); if (!File.Exists(note)) File.WriteAllText(note, ""); }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
            return false;
        }, IntPtr.Zero);
    }
    static string Text(IntPtr window, bool kind) { var text = new StringBuilder(200); if (kind) GetClassName(window, text, 200); else GetWindowText(window, text, 200); return text.ToString(); }

    const uint ShowEvent = 0x8002, OwnerOf = 4, CloseMessage = 0x10;
    delegate void WinEventProc(IntPtr hook, uint what, IntPtr window, int thing, int part, uint thread, uint time);
    [DllImport("user32.dll")] static extern IntPtr SetWinEventHook(uint first, uint last, IntPtr module, WinEventProc call, uint process, uint thread, uint flags);
    [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr window, uint which);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr inside, IntPtr after, string kind, string name);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window, out uint process);
    delegate bool EachWindow(IntPtr window, IntPtr nothing);
    [StructLayout(LayoutKind.Sequential)] struct Box { public int Left, Top, Right, Bottom; }
    [DllImport("user32.dll")] static extern bool EnumWindows(EachWindow call, IntPtr nothing);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr window, out Box box);
    [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr window, int which);
    [DllImport("user32.dll")] static extern bool IsWindowEnabled(IntPtr window);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
    [StructLayout(LayoutKind.Sequential)] struct Spot { public int X, Y; }
    [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Spot at);
    [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr window, uint which);
    [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr window);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr window);
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
    [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(IntPtr window, uint colour, byte solid, uint how);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr window, IntPtr after, int x, int y, int wide, int high, uint how);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr window, int how);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr window, uint message, IntPtr a, IntPtr b);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr window, StringBuilder text, int most);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr window, StringBuilder text, int most);

    // The file's name as it goes in a web address, where accents and a few signs have to be spelled out.
    static string Address(string file)
    {
        var text = new StringBuilder();
        foreach (byte b in Encoding.UTF8.GetBytes(file.Replace('\\', '/')))
            if (b > 126 || " %#{}`".IndexOf((char)b) >= 0) text.Append('%').Append(b.ToString("X2")); else text.Append((char)b);
        return text.ToString();
    }

    // Is Edge running in this folder? It holds "lockfile" open for as long as it is.
    static bool InUse(string folder)
    {
        string file = Path.Combine(folder, "lockfile");
        if (!File.Exists(file)) return false;
        try { using (new FileStream(file, FileMode.Open, FileAccess.Write, FileShare.ReadWrite)) return false; }
        catch (FileNotFoundException) { return false; }
        catch (DirectoryNotFoundException) { return false; }
        catch (Exception) { return true; }
    }

    // When was the save in this folder last written? The year 1 if there isn't one.
    static DateTime Written(string folder)
    {
        DateTime last = DateTime.MinValue;
        if (Directory.Exists(folder))
            foreach (string file in Directory.GetFiles(folder)) { DateTime t = File.GetLastWriteTimeUtc(file); if (t > last) last = t; }
        return last;
    }
    static bool Any(string folder) { return Written(folder) > DateTime.MinValue; }

    // The folder holding the newest whole save, or null if there isn't one. There are two, written in turn, and
    // "latest.txt" names the one that was finished last.
    static string Latest()
    {
        string name = "";
        try { name = (File.ReadAllLines(Path.Combine(Saves, "latest.txt"))[0]).Trim(); } catch (Exception) { }
        if (name != "copy 1" && name != "copy 2") name = Written(Path.Combine(Saves, "copy 2")) > Written(Path.Combine(Saves, "copy 1")) ? "copy 2" : "copy 1";
        string folder = Path.Combine(Saves, name);
        return Any(folder) ? folder : null;
    }

    // Sets up the temporary folder with a copy of the save.
    static bool Prepare()
    {
        string kept = Latest(), from = kept, working = Path.Combine(Work, Save);
        if (Directory.Exists(Work))
        {
            // Left over from a session that was cut off: use it, unless the save here is newer.
            if (!File.Exists(Path.Combine(Work, "put-away")) && Any(working) && (kept == null || Written(working) >= Written(from))) return true;
            ClearWork();
        }
        if (from == null || CopyFiles(from, working)) { MoveGraphics(Graphics, Work); return true; }
        ClearWork(); // so that half a copy is never mistaken for a save
        return false;
    }

    // Copies the save back beside the game, then removes the temporary folder.
    static string PutAway()
    {
        KeepWindow();
        string working = Path.Combine(Work, Save);
        if (Any(working))
        {
            if (!Store(working)) return "Your scores couldn't be saved in:\n" + Saves + "\n\nThey're safe on this PC, and the game will pick them up next time you start it here.";
            if (InUse(Work)) return null; // already started again
            try { File.WriteAllText(Path.Combine(Work, "put-away"), ""); } catch (IOException) { }
        }
        if (File.Exists(Clear)) { try { Directory.Delete(Graphics, true); } catch (IOException) { } catch (UnauthorizedAccessException) { } } // the rest of it goes with the temporary folder
        else if (!InUse(Work)) MoveGraphics(Work, Graphics);
        ClearWork();
        return null;
    }

    // Puts the window back where it was last time, and lets the game go to full screen by itself when it starts, which it
    // only does if that's turned on in its settings. This is for the temporary folder, and has nothing to do with your own Edge.
    static void SetUpWindow(string page)
    {
        KeepWindow(); // if the PC was switched off in the middle of a game, it's still in here
        string was = Placement(Path.Combine(Saves, "window.txt"), "^(\\{\"bottom\":[^{}]*\\})");
        string text = "{\"profile\":{\"content_settings\":{\"exceptions\":{\"automatic_fullscreen\":{\"file:///*,*\":{\"setting\":1}}}}}";
        if (was != null) text += ",\"browser\":{\"app_window_placement\":{\"_/" + page + "\":" + was + "}}";
        try
        {
            Directory.CreateDirectory(Path.Combine(Work, "Default"));
            File.WriteAllText(Path.Combine(Work, @"Default\Preferences"), text + "}", new UTF8Encoding(false));
            if (was != null) size = ""; // Edge would take this over the other
        }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }

    // Edge notes where its window was when it closed, but under a name that it can't find again. This keeps it for
    // SetUpWindow to put under the right one.
    static void KeepWindow()
    {
        if (File.Exists(Forget)) // or it's not to be kept, and the next one's the usual size
        {
            try { File.Delete(Path.Combine(Saves, "window.txt")); }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
            return;
        }
        if (!File.Exists(Hold)) return;
        string was = Placement(Path.Combine(Work, @"Default\Preferences"), "\"app_window_placement\":\\{.*?\"html\":(\\{\"bottom\":[^{}]*\\})");
        if (was == null) return;
        try { Directory.CreateDirectory(Saves); File.WriteAllText(Path.Combine(Saves, "window.txt"), was + "\r\n", new UTF8Encoding(false)); }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }

    // The size and place of the window from a file, or null if it isn't there.
    static string Placement(string file, string pattern)
    {
        try { Match found = Regex.Match(File.ReadAllText(file), pattern); return found.Success ? found.Groups[1].Value : null; }
        catch (IOException) { return null; }
        catch (UnauthorizedAccessException) { return null; }
    }

    // Writes a save into the older of the two copies, then names it as the latest.
    static bool Store(string from)
    {
        string name = Latest() == Path.Combine(Saves, "copy 1") ? "copy 2" : "copy 1";
        return CopyFiles(from, Path.Combine(Saves, name)) && Keep(delegate { File.WriteAllText(Path.Combine(Saves, "latest.txt"), name + "\r\n", new UTF8Encoding(false)); });
    }

    // Dropbox, OneDrive and virus checkers briefly lock what has just changed, so this keeps trying for a while.
    static bool Keep(Action job)
    {
        for (int tries = 0; tries < 60; tries++)
        {
            try { job(); return true; }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
            Thread.Sleep(250);
        }
        return false;
    }

    // Makes one folder hold the same files as another. It never renames or deletes a folder, which is what gets blocked most.
    static bool CopyFiles(string from, string dest)
    {
        return Keep(delegate
        {
            Directory.CreateDirectory(dest);
            foreach (string file in Directory.GetFiles(dest))
                if (!File.Exists(Path.Combine(from, Path.GetFileName(file)))) { File.SetAttributes(file, FileAttributes.Normal); File.Delete(file); }
            string[] files = Directory.GetFiles(from);
            foreach (string file in files)
            {
                string copy = Path.Combine(dest, Path.GetFileName(file));
                if (File.Exists(copy)) File.SetAttributes(copy, FileAttributes.Normal);
                File.Copy(file, copy, true);
                if (new FileInfo(copy).Length != new FileInfo(file).Length) throw new IOException();
            }
            if (Directory.GetFiles(dest).Length != files.Length) throw new IOException();
        });
    }

    // Moves what's ready for the graphics card out of one folder and into another, in place of any that's there. It doesn't matter if it can't.
    static void MoveGraphics(string from, string to)
    {
        foreach (string name in Ready)
        {
            string old = Path.Combine(from, name), now = Path.Combine(to, name);
            for (int tries = 0; tries < 8 && Directory.Exists(old); tries++) // Edge holds on to its files for a moment after it's closed
            {
                try { if (Directory.Exists(now)) Directory.Delete(now, true); Directory.CreateDirectory(Path.GetDirectoryName(now)); Directory.Move(old, now); }
                catch (IOException) { Thread.Sleep(250); }
                catch (UnauthorizedAccessException) { Thread.Sleep(250); }
            }
        }
    }

    static void ClearWork()
    {
        for (int tries = 0; tries < 20 && Directory.Exists(Work) && !InUse(Work); tries++)
        {
            try { Directory.Delete(Work, true); }
            catch (IOException) { Thread.Sleep(250); }
            catch (UnauthorizedAccessException) { Thread.Sleep(250); }
        }
    }
}
