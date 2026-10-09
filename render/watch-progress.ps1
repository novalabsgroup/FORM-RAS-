# Live progress of a frame render: counts WebP frames in public/frames/<folder>.
# Usage: powershell -ExecutionPolicy Bypass -File render\watch-progress.ps1 [-Folder bedroom-hd] [-Total 180]
param(
    [string]$Folder = "bedroom-hd",
    [int]$Total = 180
)

$dir = Join-Path $PSScriptRoot "..\public\frames\$Folder"
$start = Get-Date
$startCount = @(Get-ChildItem $dir -Filter *.webp -ErrorAction SilentlyContinue).Count

while ($true) {
    $files = @(Get-ChildItem $dir -Filter *.webp -ErrorAction SilentlyContinue | Sort-Object LastWriteTime)
    $done = $files.Count
    $pct = [math]::Floor($done * 100 / $Total)
    $bar = ("#" * [math]::Floor($pct / 2)).PadRight(50, ".")
    $rendered = $done - $startCount
    $elapsed = (Get-Date) - $start
    $eta = "..."
    if ($rendered -gt 0) {
        $perFrame = $elapsed.TotalSeconds / $rendered
        $left = [timespan]::FromSeconds($perFrame * ($Total - $done))
        $eta = "{0:hh\:mm\:ss} left, done at {1:HH:mm}" -f $left, ((Get-Date) + $left)
    }
    $last = if ($done) { $files[-1].Name } else { "-" }
    Write-Host ("`r[{0}] {1,3}/{2}  {3,3}%  latest {4}  {5}   " -f $bar, $done, $Total, $pct, $last, $eta) -NoNewline
    if ($done -ge $Total) { Write-Host "`nRender finished."; break }
    Start-Sleep -Seconds 5
}
