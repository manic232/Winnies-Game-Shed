' ============================================================================
'  Winnie's Game Shed - launcher
'
'  Opens the game in its own window using Microsoft Edge, which comes with
'  Windows. Make a desktop shortcut to this file.
'
'  Portable: players, scores and settings are kept in the "saves" folder beside
'  this file, so the whole folder can be moved or copied to another PC.
'  While you play, Edge works in a temporary folder. When the window closes, the
'  save is copied back here and the temporary folder is deleted. If the PC goes
'  off in the middle of a game, the next start picks up from that folder.
' ============================================================================

Option Explicit
Const TITLE = "Winnie's Game Shed"
Const SAVE = "\Default\Local Storage\leveldb"   ' where Edge keeps the game's save
Dim shell, fso, here, page, edge, saves, work, p
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
here = fso.GetParentFolderName(WScript.ScriptFullName)
page = here & "\game\index.html"
saves = here & "\saves"
work = shell.ExpandEnvironmentStrings("%TEMP%") & "\Winnies-Game-Shed-playing"

edge = ""
For Each p In Array("%ProgramFiles(x86)%", "%ProgramFiles%", "%LOCALAPPDATA%")
    p = shell.ExpandEnvironmentStrings(p) & "\Microsoft\Edge\Application\msedge.exe"
    If edge = "" And fso.FileExists(p) Then edge = p
Next

If Not fso.FileExists(page) Then
    MsgBox "Can't find the games:" & vbCrLf & page, vbExclamation, TITLE
ElseIf edge = "" Then
    MsgBox "Microsoft Edge isn't installed, so the game will open in your normal browser. Scores will be kept by that browser, not in the game's folder.", vbInformation, TITLE
    shell.Run """" & page & """"
ElseIf InUse(work) Then
    MsgBox "Winnie's Game Shed is already open.", vbInformation, TITLE
ElseIf Prepare() Then
    page = Replace(Replace(Replace(Replace(page, "%", "%25"), "#", "%23"), " ", "%20"), "\", "/")
    shell.Run """" & edge & """ --app=""file:///" & page & """ --user-data-dir=""" & work & _
        """ --no-first-run --no-default-browser-check --disable-sync --disable-component-update" & _
        " --disable-background-networking --disable-background-mode --disable-features=HardwareMediaKeyHandling --window-size=1440,900", 1, True
    PutAway
End If

' Is Edge running in this folder? It holds "lockfile" open for as long as it is.
Function InUse(folder)
    Dim f
    InUse = False
    If Not fso.FileExists(folder & "\lockfile") Then Exit Function
    On Error Resume Next
    Set f = fso.OpenTextFile(folder & "\lockfile", 8)
    If Err.Number <> 0 Then InUse = True Else f.Close
    On Error GoTo 0
End Function

' When was the save in this folder last written? 0 if there isn't one.
Function Written(folder)
    Dim f
    Written = 0
    If fso.FolderExists(folder) Then
        For Each f In fso.GetFolder(folder).Files
            If CDbl(f.DateLastModified) > Written Then Written = CDbl(f.DateLastModified)
        Next
    End If
End Function

' The folder holding the newest whole save, or "" if there isn't one. There are
' two, written in turn, and "latest.txt" names the one that was finished last.
Function Latest()
    Dim f, n
    Latest = ""
    n = ""
    On Error Resume Next
    Set f = fso.OpenTextFile(saves & "\latest.txt", 1)
    If Err.Number = 0 Then n = Trim(f.ReadLine) : f.Close
    On Error GoTo 0
    If n <> "copy 1" And n <> "copy 2" Then
        n = "copy 1"
        If Written(saves & "\copy 2") > Written(saves & "\copy 1") Then n = "copy 2"
    End If
    If Written(saves & "\" & n) > 0 Then Latest = saves & "\" & n
End Function

' Sets up the temporary folder with a copy of the save.
Function Prepare()
    Dim from
    Prepare = True
    from = Latest()
    If fso.FolderExists(work) Then
        ' Left over from a session that was cut off: use it, unless the save here is newer.
        If Not fso.FileExists(work & "\put-away") And Written(work & SAVE) > 0 Then
            If Latest() = "" Or Written(work & SAVE) >= Written(from) Then Exit Function
        End If
        ClearWork
    End If
    If from <> "" Then Prepare = CopyFiles(from, work & SAVE)
    If Not Prepare Then
        ClearWork   ' so that half a copy is never mistaken for a save
        MsgBox "Your saved scores couldn't be read, so the game hasn't been started. Nothing has been changed. Please try again in a moment.", vbExclamation, TITLE
    End If
End Function

' Copies the save back beside the game, then removes the temporary folder.
Sub PutAway()
    Dim tries
    For tries = 1 To 20
        If Not InUse(work) Then Exit For
        WScript.Sleep 250
    Next
    If Written(work & SAVE) > 0 Then
        If Not Store(work & SAVE) Then
            MsgBox "Your scores couldn't be saved in:" & vbCrLf & saves & vbCrLf & vbCrLf & "They're safe on this PC, and the game will pick them up next time you start it here.", vbExclamation, TITLE
            Exit Sub
        End If
        If InUse(work) Then Exit Sub   ' already started again
        fso.CreateTextFile(work & "\put-away", True).Close
    End If
    ClearWork
End Sub

' Writes a save into the older of the two copies, then names it as the latest.
Function Store(from)
    Dim n, tries, f
    n = "copy 1"
    If Latest() = saves & "\copy 1" Then n = "copy 2"
    Store = CopyFiles(from, saves & "\" & n)
    If Not Store Then Exit Function
    On Error Resume Next
    For tries = 1 To 60
        Err.Clear
        Set f = fso.OpenTextFile(saves & "\latest.txt", 2, True)
        If Err.Number = 0 Then f.WriteLine n : f.Close
        If Err.Number = 0 Then Exit Function
        WScript.Sleep 250
    Next
    Store = False
End Function

' Makes one folder hold the same files as another. Dropbox, OneDrive and virus
' checkers briefly lock what has just changed, so this keeps trying for a while,
' and it never renames or deletes a folder, which is what they block most.
Function CopyFiles(from, dest)
    Dim tries
    For tries = 1 To 60
        CopyFiles = TryCopy(from, dest)
        If CopyFiles Then Exit Function
        WScript.Sleep 250
    Next
End Function

Function TryCopy(from, dest)
    Dim f
    On Error Resume Next
    MakeFolder dest
    For Each f In fso.GetFolder(dest).Files
        If Not fso.FileExists(from & "\" & f.Name) Then f.Delete True
    Next
    For Each f In fso.GetFolder(from).Files
        f.Copy dest & "\" & f.Name, True
        If fso.GetFile(dest & "\" & f.Name).Size <> f.Size Then Err.Raise 1
    Next
    If fso.GetFolder(dest).Files.Count <> fso.GetFolder(from).Files.Count Then Err.Raise 1
    TryCopy = (Err.Number = 0)
End Function

Sub MakeFolder(folder)
    If fso.FolderExists(folder) Then Exit Sub
    MakeFolder fso.GetParentFolderName(folder)
    fso.CreateFolder folder
End Sub

Sub ClearWork()
    Dim tries
    On Error Resume Next
    For tries = 1 To 20
        If fso.FolderExists(work) Then fso.DeleteFolder work, True
        If Not fso.FolderExists(work) Then Exit Sub
        WScript.Sleep 250
    Next
End Sub
