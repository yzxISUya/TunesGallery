param(
  [Parameter(Mandatory)][string]$Space,      # e.g. facebook-sapiens2-pointmap
  [Parameter(Mandatory)][string]$Image,      # local image path
  [Parameter(Mandatory)][string]$OutDir,
  [string]$ExtraJson = '',                   # extra data args, e.g. ',"1B"'
  [string]$Endpoint = 'predict'
)
$ErrorActionPreference = 'Stop'
$base = "https://$Space.hf.space/gradio_api"
New-Item -ItemType Directory -Force $OutDir | Out-Null

# HF token (for ZeroGPU quota): $env:HF_TOKEN, else the token saved by `hf auth login`
$token = $env:HF_TOKEN
if (-not $token -and (Get-Command hf -ErrorAction SilentlyContinue)) { $token = (hf auth token 2>$null | Select-Object -Last 1) }
$auth = @()
if ($token) { $auth = @('-H', "Authorization: Bearer $($token.Trim())") } else { Write-Warning 'No HF token: anonymous ZeroGPU quota is likely 0' }

# 1. upload
$up = curl.exe @auth -s -X POST "$base/upload" -F "files=@$Image" | ConvertFrom-Json
$remote = $up[0]
Write-Host "uploaded -> $remote"

# 2. call
$name = [IO.Path]::GetFileName($Image)
$body = '{"data":[{"path":"' + $remote + '","orig_name":"' + $name + '","meta":{"_type":"gradio.FileData"}}' + $ExtraJson + ']}'
$tmp = New-TemporaryFile
[IO.File]::WriteAllText($tmp, $body)
$ev = curl.exe @auth -s -X POST "$base/call/$Endpoint" -H "Content-Type: application/json" --data-binary "@$tmp" | ConvertFrom-Json
Write-Host "event_id -> $($ev.event_id)"

# 3. wait for SSE result
$sse = curl.exe @auth -s -N --max-time 900 "$base/call/$Endpoint/$($ev.event_id)"
$sse | Set-Content -Encoding utf8 (Join-Path $OutDir 'sse.txt')
$lines = $sse -split "`n"
$idx = [Array]::FindLastIndex($lines, [Predicate[string]]{ param($l) $l -like 'event: complete*' })
if ($idx -lt 0) { Write-Host ($sse | Out-String); throw 'no complete event' }
$data = $lines[$idx + 1].Substring(6) | ConvertFrom-Json

# 4. download every file url found in result
function Get-Urls($o) {
  if ($null -eq $o) { return }
  if ($o -is [System.Array]) { foreach ($x in $o) { Get-Urls $x }; return }
  if ($o -is [psobject]) {
    if ($o.PSObject.Properties.Name -contains 'url' -and $o.url) { $o.url }
    foreach ($p in $o.PSObject.Properties) { if ($p.Name -ne 'url') { Get-Urls $p.Value } }
  }
}
$i = 0
foreach ($u in (Get-Urls $data | Select-Object -Unique)) {
  $fn = "{0:D2}_{1}" -f $i, [IO.Path]::GetFileName(([uri]$u).AbsolutePath)
  curl.exe @auth -s -L -o (Join-Path $OutDir $fn) $u
  Write-Host "saved $fn"
  $i++
}

