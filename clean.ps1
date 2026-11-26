$ErrorActionPreference = "Stop"

# Zatrzymaj ewentualnie uruchomiony proces, zeby nie blokowal plikow
Get-Process -Name "TorrentHelper" -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Milliseconds 200

$Targets = @(
  "node_modules",
  ".next",
  "out",
  "dist",
  "TorrentHelper",
  ".build-slim",
  ".tools",
  "deno.lock",
  "next-env.d.ts",
  "tsconfig.tsbuildinfo",
  "test_desktop.ts",
  "test_log.txt",
  "desktop_log.txt",
  "paczka.txt"
)

# Zlap rowniez ewentualne pozostalosci po przerwanych kompilacjach
$PatternTargets = Get-ChildItem -Path . -Force -ErrorAction SilentlyContinue | Where-Object {
  $_.Name -like ".deno_desktop_entry-*.ts" -or $_.Name -like "*.WebView2"
}
foreach ($item in $PatternTargets) {
  $Targets += $item.Name
}

$RemovedCount = 0
foreach ($target in ($Targets | Select-Object -Unique)) {
  if (Test-Path -LiteralPath $target) {
    Write-Host "Usuwam: $target" -ForegroundColor Yellow
    Remove-Item -LiteralPath $target -Recurse -Force
    $RemovedCount++
  }
}

Write-Host ""
if ($RemovedCount -eq 0) {
  Write-Host "Projekt jest juz czysty — brak wygenerowanych plikow do usuniecia." -ForegroundColor Green
} else {
  Write-Host "Gotowe! Usunieto pozycji: $RemovedCount." -ForegroundColor Green
  Write-Host "Zostaly tylko pliki zrodlowe i konfiguracja budowania." -ForegroundColor Cyan
}