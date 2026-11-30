#Requires -Version 7.2

[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidatePattern('^[0-9A-Fa-f]{40}$')]
    [string] $CertificateThumbprint,

    [Parameter(Mandatory)]
    [uri] $TimestampUrl
)

$ErrorActionPreference = 'Stop'

if (-not $IsWindows) {
    throw 'Run this build on Windows with the Windows SDK and access to the signing certificate.'
}
if (-not $TimestampUrl.IsAbsoluteUri -or $TimestampUrl.Scheme -notin @('http', 'https')) {
    throw 'Use the HTTP or HTTPS RFC 3161 timestamp URL supplied by your certificate provider.'
}

$certificate = Get-Item -LiteralPath "Cert:\CurrentUser\My\$CertificateThumbprint"
if (-not $certificate.HasPrivateKey) {
    throw 'The selected signing certificate has no accessible private key in the current user store.'
}

$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$tauriConfig = Get-Content -Raw -LiteralPath (Join-Path $repo 'apps/learner/src-tauri/tauri.conf.json') | ConvertFrom-Json
$target = 'x86_64-pc-windows-msvc'
$buildRoot = Join-Path $repo 'target/signed-windows' ([guid]::NewGuid().ToString('N'))
$configPath = Join-Path $buildRoot 'signing.json'
$cargoTarget = Join-Path $buildRoot 'cargo'

New-Item -ItemType Directory -Path $buildRoot -Force | Out-Null
@{
    bundle = @{
        windows = @{
            certificateThumbprint = $certificate.Thumbprint
            digestAlgorithm = 'sha256'
            timestampUrl = $TimestampUrl.AbsoluteUri
            tsp = $true
        }
    }
} | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $configPath -Encoding utf8

$previousCargoTarget = $env:CARGO_TARGET_DIR
Push-Location -LiteralPath $repo
try {
    $env:CARGO_TARGET_DIR = $cargoTarget
    & pnpm desktop:build --target $target --bundles nsis --config $configPath -- --locked
    if ($LASTEXITCODE -ne 0) {
        throw "The signed Windows build exited with code $LASTEXITCODE."
    }
} finally {
    $env:CARGO_TARGET_DIR = $previousCargoTarget
    Pop-Location
}

$releaseBuild = Join-Path $cargoTarget $target 'release'
$application = Join-Path $releaseBuild 'srpski.exe'
$installerName = '{0}_{1}_x64-setup.exe' -f $tauriConfig.productName, $tauriConfig.version
$installer = Join-Path $releaseBuild 'bundle/nsis' $installerName
foreach ($file in @($application, $installer)) {
    $signature = Get-AuthenticodeSignature -LiteralPath $file
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Thumbprint -ne $certificate.Thumbprint) {
        throw "Expected a valid signature from the selected publisher on ${file}. Status: $($signature.Status)."
    }
    if ($null -eq $signature.TimeStamperCertificate) {
        throw "Missing trusted signature timestamp on $file."
    }
}

$assets = Join-Path $buildRoot 'assets'
New-Item -ItemType Directory -Path $assets | Out-Null
Copy-Item -LiteralPath $installer, (Join-Path $repo 'apps/learner/public/licenses/Inter-OFL.txt') -Destination $assets
$hash = (Get-FileHash -LiteralPath (Join-Path $assets $installerName) -Algorithm SHA256).Hash.ToLowerInvariant()
"$hash  $installerName" | Set-Content -LiteralPath (Join-Path $assets 'SHA256SUMS.txt') -Encoding ascii
Write-Output "Publisher: $($certificate.Subject)"
Write-Output "Verified Windows release assets: $assets"
