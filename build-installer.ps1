$ErrorActionPreference = "Stop"

$RootDir = (Get-Location).Path
$ToolsDir = Join-Path $RootDir ".tools"
$SlimDir = Join-Path $RootDir ".build-slim"
$DistDir = Join-Path $RootDir "dist"
$AppOutDir = Join-Path $DistDir "TorrentHelper"
$IconIco = Join-Path $RootDir "icon.ico"
$IconPng = Join-Path $RootDir "icon.png"
$RceditExe = Join-Path $ToolsDir "rcedit-x64.exe"
$IssPath = Join-Path $SlimDir "installer.iss"

function Write-Utf8NoBom([string]$Path, [string]$Content) {
  $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText($Path, $Content, $utf8NoBom)
}

function Find-Iscc {
  $cmd = Get-Command "ISCC.exe" -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }

  $candidates = @(
    "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
    "$env:ProgramFiles\Inno Setup 6\ISCC.exe",
    "$env:LocalAppData\Programs\Inno Setup 6\ISCC.exe",
    "${env:ProgramFiles(x86)}\Inno Setup 7\ISCC.exe",
    "$env:ProgramFiles\Inno Setup 7\ISCC.exe",
    "$env:LocalAppData\Programs\Inno Setup 7\ISCC.exe"
  )
  foreach ($path in $candidates) {
    if ($path -and (Test-Path $path)) { return $path }
  }
  return $null
}

Write-Host "==> [1/7] Sprawdzanie procesow i ikony..." -ForegroundColor Cyan
Get-Process -Name "TorrentHelper" -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Milliseconds 300

if (-not (Test-Path $IconIco)) {
  if (-not (Test-Path $IconPng)) {
    throw "Brak pliku icon.ico oraz icon.png w katalogu projektu."
  }
  Write-Host "    Konwertuje icon.png -> icon.ico..."
  Add-Type -AssemblyName System.Drawing
  $src = [System.Drawing.Image]::FromFile($IconPng)
  $bmp = New-Object System.Drawing.Bitmap 256, 256
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.DrawImage($src, 0, 0, 256, 256)
  $ms = New-Object System.IO.MemoryStream
  $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
  $png = $ms.ToArray()
  $fs = [System.IO.File]::Create($IconIco)
  $bw = New-Object System.IO.BinaryWriter($fs)
  $bw.Write([byte[]]@(0,0, 1,0, 1,0, 0,0, 0,0, 1,0, 32,0))
  $bw.Write([int]$png.Length)
  $bw.Write([int]22)
  $bw.Write($png)
  $bw.Close(); $fs.Close(); $g.Dispose(); $bmp.Dispose(); $src.Dispose()
}

Write-Host "==> [2/7] Sprawdzanie rcedit-x64.exe..." -ForegroundColor Cyan
if (-not (Test-Path $ToolsDir)) { New-Item -ItemType Directory -Path $ToolsDir | Out-Null }
if (-not (Test-Path $RceditExe)) {
  Write-Host "    Pobieram rcedit-x64.exe z GitHub (electron/rcedit v2.0.0)..."
  Invoke-WebRequest `
    -Uri "https://github.com/electron/rcedit/releases/download/v2.0.0/rcedit-x64.exe" `
    -OutFile $RceditExe `
    -UseBasicParsing
}

Write-Host "==> [3/7] Sprawdzanie Inno Setup (ISCC.exe)..." -ForegroundColor Cyan
$IsccExe = Find-Iscc
if (-not $IsccExe) {
  Write-Host "    Instaluje Inno Setup przez winget..."
  winget install -e --id JRSoftware.InnoSetup --accept-package-agreements --accept-source-agreements --silent
  $IsccExe = Find-Iscc
  if (-not $IsccExe) {
    throw "Nie znaleziono ISCC.exe po instalacji Inno Setup. Uruchom ponownie terminal lub doinstaluj Inno Setup recznie."
  }
}
Write-Host "    Znaleziono: $IsccExe"

Write-Host "==> [4/7] Budowanie statycznego frontendu (Next.js out/)..." -ForegroundColor Cyan

if (-not (Test-Path (Join-Path $RootDir "node_modules"))) {
  Write-Host "    Brak node_modules — uruchamiam deno install..."
  deno install
  if ($LASTEXITCODE -ne 0) { throw "Blad podczas deno install." }
}
deno task build
if ($LASTEXITCODE -ne 0 -or -not (Test-Path (Join-Path $RootDir "out\index.html"))) {
  throw "Blad podczas deno task build."
}

Write-Host "==> [5/7] Przygotowanie odchudzonego srodowiska (.build-slim)..." -ForegroundColor Cyan
if (Test-Path $SlimDir) { Remove-Item -Recurse -Force $SlimDir }
if (Test-Path $AppOutDir) { Remove-Item -Recurse -Force $AppOutDir }
if (-not (Test-Path $DistDir)) { New-Item -ItemType Directory -Path $DistDir | Out-Null }

New-Item -ItemType Directory -Path (Join-Path $SlimDir "src\lib") -Force | Out-Null
Copy-Item (Join-Path $RootDir "desktop.ts") (Join-Path $SlimDir "desktop.ts")
Copy-Item (Join-Path $RootDir "deno.json") (Join-Path $SlimDir "deno.json")
Copy-Item $IconIco (Join-Path $SlimDir "icon.ico")
Copy-Item (Join-Path $RootDir "out") (Join-Path $SlimDir "out") -Recurse
Copy-Item (Join-Path $RootDir "src\lib\magnet.ts") (Join-Path $SlimDir "src\lib\magnet.ts")
Copy-Item (Join-Path $RootDir "src\lib\trackers.ts") (Join-Path $SlimDir "src\lib\trackers.ts")

$rootPkg = Get-Content (Join-Path $RootDir "package.json") -Raw | ConvertFrom-Json
$m2tVersion = $rootPkg.dependencies.'magnet2torrent-js'
if (-not $m2tVersion) { $m2tVersion = "latest" }

$slimPkg = @{
  name = "torrenthelper-runtime"
  private = $true
  dependencies = @{
    "magnet2torrent-js" = $m2tVersion
  }
} | ConvertTo-Json -Depth 4
Write-Utf8NoBom (Join-Path $SlimDir "package.json") $slimPkg

Push-Location $SlimDir
try {
  Write-Host "    Instaluje tylko magnet2torrent-js..."
  deno install
  if ($LASTEXITCODE -ne 0) { throw "Blad deno install w .build-slim." }

  Write-Host "==> [6/7] Budowanie odchudzonej aplikacji desktopowej..." -ForegroundColor Cyan
  deno desktop -A --no-check --include out -o $AppOutDir desktop.ts
  if ($LASTEXITCODE -ne 0) { throw "Blad deno desktop." }
}
finally {
  Pop-Location
}

$ExePath = Join-Path $AppOutDir "TorrentHelper.exe"
if (-not (Test-Path $ExePath)) {
  throw "Nie znaleziono zbudowanego pliku $ExePath."
}

Write-Host "==> [7/7] Wgrywanie ikony do EXE i tworzenie instalatora..." -ForegroundColor Cyan
& $RceditExe $ExePath `
  --set-icon $IconIco `
  --set-version-string "ProductName" "TorrentHelper" `
  --set-version-string "FileDescription" "TorrentHelper" `
  --set-file-version "1.0.0.0" `
  --set-product-version "1.0.0.0"
if ($LASTEXITCODE -ne 0) { throw "Blad rcedit-x64.exe." }

$IssContent = @"
[Setup]
AppId={{8D6B4B72-7C4E-4B19-9E2A-4D2B7A1F9C01}
AppName=TorrentHelper
AppVersion=1.0.0
AppVerName=TorrentHelper 1.0.0
DefaultDirName={localappdata}\Programs\TorrentHelper
DefaultGroupName=TorrentHelper
AllowNoIcons=yes
PrivilegesRequired=lowest
OutputDir=$DistDir
OutputBaseFilename=TorrentHelper-Setup
SetupIconFile=$IconIco
UninstallDisplayIcon={app}\TorrentHelper.exe
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern

[Languages]
Name: "polish"; MessagesFile: "compiler:Languages\Polish.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "$AppOutDir\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\TorrentHelper"; Filename: "{app}\TorrentHelper.exe"
Name: "{autodesktop}\TorrentHelper"; Filename: "{app}\TorrentHelper.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\TorrentHelper.exe"; Description: "{cm:LaunchProgram,TorrentHelper}"; Flags: nowait postinstall skipifsilent
"@
Write-Utf8NoBom $IssPath $IssContent

& $IsccExe $IssPath
if ($LASTEXITCODE -ne 0) { throw "Blad kompilacji Inno Setup (ISCC.exe)." }

Remove-Item -Recurse -Force $SlimDir -ErrorAction SilentlyContinue

$SetupPath = Join-Path $DistDir "TorrentHelper-Setup.exe"
$SetupSizeMb = [math]::Round((Get-Item $SetupPath).Length / 1MB, 1)
Write-Host ""
Write-Host "GOTOWE! Instalator utworzony:" -ForegroundColor Green
Write-Host "  $SetupPath ($SetupSizeMb MB)" -ForegroundColor Green