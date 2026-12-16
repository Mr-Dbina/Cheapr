# Starts the price worker in the background, then the Next.js dev server. Closing dev (Ctrl+C) stops the worker too.
# Run from the project folder: powershell -File scripts/dev.ps1
Set-Location (Split-Path $PSScriptRoot -Parent)
$worker = Start-Process node -ArgumentList 'worker/index.ts' -NoNewWindow -PassThru
try {
  npx next dev
} finally {
  if (-not $worker.HasExited) { Stop-Process -Id $worker.Id -Force }
}
