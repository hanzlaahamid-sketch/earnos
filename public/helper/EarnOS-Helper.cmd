<# :
@echo off
title EarnOS Helper
set "EARNOS_SELF=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "iex (Get-Content -Raw -LiteralPath $env:EARNOS_SELF)"
pause
exit /b
#>
# EarnOS Helper: lets Brain, on the EarnOS website, do a fixed list of things on this computer.
# It listens to this computer only, answers only the EarnOS site, and only after pairing with the code below.
# It cannot delete anything or run typed commands. Close the window to stop it.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
$port = 47831
$origins = @('https://earnos-sand.vercel.app')
if ($env:EARNOS_ORIGIN) { $origins += $env:EARNOS_ORIGIN }
$dry = [bool]$env:EARNOS_DRY   # for testing: nothing is launched and nothing is approved
$home0 = Join-Path $env:LOCALAPPDATA 'EarnOSHelper'
if ($env:EARNOS_HOME) { $home0 = $env:EARNOS_HOME }
New-Item -ItemType Directory -Force $home0 | Out-Null
$keyFile = Join-Path $home0 'paired'
$script:found = @()
$script:tries = 0

function Get-Random64([int]$n) { $b = New-Object byte[] $n; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); return $b }
function Get-Hash([string]$s) { $h = [System.Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes($s)); return [Convert]::ToBase64String($h) }
function New-Code { $script:tries = 0; $script:code = '{0:D6}' -f ([BitConverter]::ToUInt32((Get-Random64 4), 0) % 1000000); Write-Host ""; Write-Host "  Pairing code:  $script:code" -ForegroundColor Yellow; Write-Host "  Type it into Brain on the EarnOS website." }

function Confirm-Action([string]$what) {
  if ($dry) { return $false }
  $top = New-Object System.Windows.Forms.Form -Property @{ TopMost = $true }
  $r = [System.Windows.Forms.MessageBox]::Show($top, "Brain wants to:`n`n$what`n`nAllow it?", 'EarnOS Helper', 'YesNo', 'Question')
  $top.Dispose()
  return $r -eq 'Yes'
}
function Start-It([string]$file, [string]$arg) { if (-not $dry) { if ($arg) { Start-Process -FilePath $file -ArgumentList $arg } else { Start-Process -FilePath $file } } }
function Get-Folder([string]$name) {
  switch ($name) {
    'desktop' { [Environment]::GetFolderPath('Desktop') }
    'documents' { [Environment]::GetFolderPath('MyDocuments') }
    'pictures' { [Environment]::GetFolderPath('MyPictures') }
    'music' { [Environment]::GetFolderPath('MyMusic') }
    'videos' { [Environment]::GetFolderPath('MyVideos') }
    'downloads' { Join-Path $env:USERPROFILE 'Downloads' }
  }
}
function Say([bool]$ok, [string]$text, $more) { $r = @{ ok = $ok; text = $text }; if ($more) { foreach ($k in $more.Keys) { $r[$k] = $more[$k] } }; return $r }

function Invoke-Order([string]$action, [string]$value) {
  switch ($action) {
    'open_app' {
      $want = $value.Trim().ToLower()
      if ($want.Length -lt 2) { return Say $false 'Which app?' @{ notFound = $true } }
      $apps = @(Get-StartApps)
      $hit = $apps | Where-Object { $_.Name.ToLower() -eq $want } | Select-Object -First 1
      if (-not $hit) { $hit = $apps | Where-Object { $_.Name.ToLower().StartsWith($want) } | Sort-Object { $_.Name.Length } | Select-Object -First 1 }
      if (-not $hit) { $hit = $apps | Where-Object { (' ' + $_.Name.ToLower() + ' ').Contains(" $want ") } | Sort-Object { $_.Name.Length } | Select-Object -First 1 }
      if (-not $hit) { return Say $false "There is no app called $value on this computer." @{ notFound = $true } }
      # the id comes from Windows' own list, never from the website
      Start-It 'explorer.exe' ('"shell:AppsFolder\' + $hit.AppID + '"')
      return Say $true "Opened $($hit.Name)."
    }
    'open_folder' {
      $path = Get-Folder $value
      if (-not $path) { return Say $false 'I open only Desktop, Documents, Downloads, Pictures, Music and Videos.' }
      Start-It 'explorer.exe' ('"' + $path + '"')
      return Say $true "Opened your $value folder."
    }
    'find_file' {
      if ($value.Trim().Length -lt 2) { return Say $false 'Give me at least two letters of the name.' }
      $like = '*' + [System.Management.Automation.WildcardPattern]::Escape($value.Trim()) + '*'
      $places = 'desktop', 'documents', 'downloads', 'pictures' | ForEach-Object { Get-Folder $_ }
      $script:found = @($places | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | ForEach-Object { Get-ChildItem -LiteralPath $_ -File -Recurse -Depth 3 -ErrorAction SilentlyContinue } | Where-Object { $_.Name -like $like } | Sort-Object LastWriteTime -Descending | Select-Object -First 8)
      if (-not $script:found.Count) { return Say $true "No file named like $value." @{ files = @() } }
      return Say $true 'Found these:' @{ files = @($script:found | ForEach-Object { "$($_.Name)  ($($_.Directory.Name))" }) }
    }
    'open_file' {
      $n = 0
      if (-not [int]::TryParse($value, [ref]$n) -or $n -lt 1 -or $n -gt $script:found.Count) { return Say $false 'Find the file first, then say its number.' }
      $f = $script:found[$n - 1]
      $safe = '.txt', '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.csv', '.rtf', '.odt', '.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.mp3', '.wav', '.m4a', '.mp4', '.mov', '.mkv'
      if ($safe -notcontains $f.Extension.ToLower()) { return Say $false "I open documents, pictures, music and video, not $($f.Extension) files." }
      if (-not $dry) { Invoke-Item -LiteralPath $f.FullName }
      return Say $true "Opened $($f.Name)."
    }
    'write_note' {
      if (-not $value.Trim()) { return Say $false 'What should the note say?' }
      if (-not (Confirm-Action "Save a note in your Documents folder:`n$value")) { return Say $false 'You said no, so nothing was saved.' }
      $dir = Join-Path (Get-Folder 'documents') 'EarnOS Notes'
      New-Item -ItemType Directory -Force $dir | Out-Null
      $file = Join-Path $dir ('note-' + (Get-Date -Format 'yyyy-MM-dd-HHmmss') + '.txt')
      Set-Content -LiteralPath $file -Value $value -Encoding UTF8
      Start-It 'notepad.exe' ('"' + $file + '"')
      return Say $true 'Saved the note and opened it in Notepad.'
    }
    'new_folder' {
      $name = $value.Trim()
      if (-not $name -or $name.Length -gt 60 -or $name.IndexOfAny([IO.Path]::GetInvalidFileNameChars()) -ge 0 -or $name.Trim('.') -eq '') { return Say $false 'That is not a folder name Windows accepts.' }
      $path = Join-Path (Get-Folder 'desktop') $name
      if (Test-Path -LiteralPath $path) { return Say $false "$name is already on your Desktop." }
      if (-not (Confirm-Action "Create a folder called $name on your Desktop")) { return Say $false 'You said no, so nothing was created.' }
      New-Item -ItemType Directory -Path $path | Out-Null
      return Say $true "Created $name on your Desktop."
    }
    'web_search' {
      Start-It ('https://www.google.com/search?q=' + [Uri]::EscapeDataString($value)) ''
      return Say $true "Searched the web for $value."
    }
    'volume' {
      $key = @{ down = 174; up = 175; mute = 173 }[$value]
      if (-not $key) { return Say $false 'Say up, down or mute.' }
      if (-not $dry) { $sh = New-Object -ComObject WScript.Shell; $times = 5; if ($value -eq 'mute') { $times = 1 }; 1..$times | ForEach-Object { $sh.SendKeys([string][char]$key) } }
      return Say $true "Volume $value."
    }
    'lock' {
      if (-not (Confirm-Action 'Lock this computer')) { return Say $false 'You said no, so it stays unlocked.' }
      Start-It 'rundll32.exe' 'user32.dll,LockWorkStation'
      return Say $true 'Locked.'
    }
    'info' {
      $lines = @()
      $b = Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue | Select-Object -First 1
      if ($b) { $lines += "Battery $($b.EstimatedChargeRemaining)%" }
      $d = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='$env:SystemDrive'"
      $lines += 'Free space on {0} {1:N0} GB of {2:N0} GB' -f $env:SystemDrive, ($d.FreeSpace / 1GB), ($d.Size / 1GB)
      return Say $true 'Your computer:' @{ files = @($lines) }
    }
    default { return Say $false 'I do not know that action.' }
  }
}

function Send-Reply($res, [int]$status, $body) {
  $res.StatusCode = $status
  if ($null -ne $body) {
    $bytes = [Text.Encoding]::UTF8.GetBytes((ConvertTo-Json $body -Compress -Depth 4))
    $res.ContentType = 'application/json; charset=utf-8'
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
  }
  $res.Close()
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
try { $listener.Start() } catch { Write-Host "Could not start. Is the helper already open in another window?" -ForegroundColor Red; return }
Write-Host "EarnOS Helper is running. Keep this window open while you use Brain."
New-Code

while ($listener.IsListening) {
  $context = $listener.GetContext()
  $req = $context.Request; $res = $context.Response
  try {
    $origin = $req.Headers['Origin']
    # only the EarnOS site, and only when asked for by this computer's own name
    if ($req.UserHostName -ne "localhost:$port" -or -not $origin -or $origins -cnotcontains $origin) { Send-Reply $res 403 $null; continue }
    $res.Headers.Add('Access-Control-Allow-Origin', $origin)
    $res.Headers.Add('Vary', 'Origin')
    $res.Headers.Add('Cache-Control', 'no-store')
    if ($req.HttpMethod -eq 'OPTIONS') {
      $res.Headers.Add('Access-Control-Allow-Methods', 'POST')
      $res.Headers.Add('Access-Control-Allow-Headers', 'authorization, content-type')
      $res.Headers.Add('Access-Control-Allow-Private-Network', 'true')
      Send-Reply $res 204 $null; continue
    }
    if ($req.HttpMethod -ne 'POST' -or "$($req.ContentType)" -notlike 'application/json*' -or $req.ContentLength64 -lt 0 -or $req.ContentLength64 -gt 8192) { Send-Reply $res 400 $null; continue }
    $reader = New-Object IO.StreamReader($req.InputStream, [Text.Encoding]::UTF8)
    $sent = $reader.ReadToEnd() | ConvertFrom-Json

    if ($req.Url.AbsolutePath -eq '/pair') {
      if ([string]$sent.code -cne $script:code) {
        $script:tries++
        Start-Sleep -Milliseconds 600
        if ($script:tries -ge 5) { New-Code }
        Send-Reply $res 401 @{ ok = $false; text = 'That code is not right. Read it again from the helper window.' }; continue
      }
      $token = [Convert]::ToBase64String((Get-Random64 32))
      Set-Content -LiteralPath $keyFile -Value (Get-Hash $token)
      New-Code
      Write-Host "  A browser paired just now." -ForegroundColor Green
      Send-Reply $res 200 @{ ok = $true; token = $token }; continue
    }

    $auth = [string]$req.Headers['Authorization']
    if (-not (Test-Path -LiteralPath $keyFile) -or -not $auth.StartsWith('Bearer ') -or (Get-Hash $auth.Substring(7)) -cne (Get-Content -LiteralPath $keyFile -TotalCount 1)) { Send-Reply $res 401 @{ ok = $false; text = 'Pair this browser again.' }; continue }
    if ($req.Url.AbsolutePath -ne '/do') { Send-Reply $res 404 $null; continue }
    $answer = Invoke-Order ([string]$sent.action) ([string]$sent.value)
    Write-Host ("  {0}  {1}  {2}" -f (Get-Date -Format 'HH:mm'), $sent.action, $answer.text)
    Send-Reply $res 200 $answer
  } catch {
    Write-Host "  $($_.Exception.Message)" -ForegroundColor DarkGray
    try { Send-Reply $res 500 @{ ok = $false; text = 'The computer could not do that.' } } catch {}
  }
}
