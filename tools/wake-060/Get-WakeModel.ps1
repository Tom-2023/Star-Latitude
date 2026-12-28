# Optional Windows x64 offline name spotter. Stages six verified files only.
# Does not load DLLs, run downloaded code, change permissions, or start an app.
[CmdletBinding(DefaultParameterSetName = 'Local')]
param(
    [Parameter(Mandatory = $true)]
    [string]$OutputParent,
    [Parameter(ParameterSetName = 'Online', Mandatory = $true)]
    [switch]$Download,
    [Parameter(ParameterSetName = 'Local', Mandatory = $true)]
    [string]$ModelArchive,
    [Parameter(ParameterSetName = 'Local', Mandatory = $true)]
    [string]$RuntimeArchive
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT -or -not [Environment]::Is64BitProcess) {
    throw 'Run in 64-bit PowerShell on Windows.'
}
$base = (Get-Item -LiteralPath $OutputParent -Force).FullName
if (-not [IO.Directory]::Exists($base)) { throw 'Choose an existing output folder.' }
$target = Join-Path $base 'wake-kws'
$bundle = 'sherpa-onnx-kws-zipformer-zh-en-3M-2025-12-20'
$runtimeUrl = 'https://files.pythonhosted.org/packages/17/1c/c257f40d17c228c627961f7d65fbb2aa4397c7393cb6779b99eeb32f9947/sherpa_onnx_core-2.0.4-py3-none-win_amd64.whl'
$modelUrl = "https://github.com/k2-fsa/sherpa-onnx/releases/download/kws-models/$bundle.tar.bz2"
$hashes = [ordered]@{
    'onnxruntime.dll' = '7F66F939A881BAF4F46A2216496798EDF4A1429878B646D12674AA62F27D8A25'
    'sherpa-onnx-c-api.dll' = 'ED3560D8ABD22766F97C873C00E51701FA92BE2A2B9A20646E21A8CDE681FB6A'
    'encoder-epoch-13-avg-2-chunk-8-left-64.int8.onnx' = '2CA84D6BFE73E1EA3C9C49F600F7CAD1C9DDD423C53C906B8BFE802444DD78D5'
    'decoder-epoch-13-avg-2-chunk-8-left-64.onnx' = '63A22DD60F40FFF082AC3E09AFA507F6787DA36DF76DED2FBE145FA233E22C21'
    'joiner-epoch-13-avg-2-chunk-8-left-64.int8.onnx' = '190D4067B4CC20B72A42A1916E69D92052000FB7051A427EBB1BC72A69207DC1'
    'tokens.txt' = '2D3F32311F9B692B964DA3C90E830258D3E78E013CB0C992DBFB15CD5A1A71B0'
}
function Assert-WakeFileDigest([string]$Item, [string]$Expected) {
    $file = Get-Item -LiteralPath $Item -Force
    if ($file.PSIsContainer -or ($file.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw "Expected a regular file: $Item"
    }
    if ((Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash -ne $Expected) {
        throw "SHA-256 mismatch: $Item"
    }
}
function Assert-WakeFolder([string]$Folder) {
    if (((Get-Item -LiteralPath $Folder -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) -or
       @(Get-ChildItem -LiteralPath $Folder -Force).Count -ne $hashes.Count) {
        throw 'Unexpected contents or redirected folder. Use a clean output location.'
    }
    foreach ($name in $hashes.Keys) { Assert-WakeFileDigest (Join-Path $Folder $name) $hashes[$name] }
}
if (Test-Path -LiteralPath $target) {
    Assert-WakeFolder $target
    Write-Output "Already verified: $target"
    return
}
$tar = Join-Path $env:SystemRoot 'System32\tar.exe'
if (-not (Test-Path -LiteralPath $tar -PathType Leaf)) { throw 'Windows tar.exe is required.' }
$private = Join-Path $base ('.wake-import-' + [Guid]::NewGuid().ToString('N'))
$stage = Join-Path $private 'checked'
[void][IO.Directory]::CreateDirectory($stage)
try {
    if ($PSCmdlet.ParameterSetName -eq 'Online') {
        if (-not $Download) { throw 'Explicit -Download permission is required.' }
        $ModelArchive = Join-Path $private 'model.tar.bz2'
        $RuntimeArchive = Join-Path $private 'runtime.whl'
        Invoke-WebRequest -UseBasicParsing -Uri $modelUrl -OutFile $ModelArchive -TimeoutSec 180
        Invoke-WebRequest -UseBasicParsing -Uri $runtimeUrl -OutFile $RuntimeArchive -TimeoutSec 180
    }
    $model = (Get-Item -LiteralPath $ModelArchive).FullName
    $runtime = (Get-Item -LiteralPath $RuntimeArchive).FullName
    Assert-WakeFileDigest $model '68447F4FBC67E70EEE3A93961F36E81E98F47AEF73CE7E7CA00885C6CD3616A6'
    Assert-WakeFileDigest $runtime 'C4AE7A06BEDC35B52F1278C2DBDDD5D33758AE0573A11357BCF87577C8502574'
    $members = @($hashes.Keys | Where-Object { $_ -notlike '*.dll' } | ForEach-Object { "$bundle/$_" })
    & $tar -xf $model -C $stage --strip-components 1 -- @members
    if ($LASTEXITCODE -ne 0) { throw 'Model extraction failed.' }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive = [IO.Compression.ZipFile]::OpenRead($runtime)
    try {
        foreach ($dll in @('onnxruntime.dll', 'sherpa-onnx-c-api.dll')) {
            $member = $archive.GetEntry("sherpa_onnx/lib/$dll")
            if (-not $member) { throw "Missing runtime file: $dll" }
            [IO.Compression.ZipFileExtensions]::ExtractToFile($member, (Join-Path $stage $dll), $false)
        }
    } finally { $archive.Dispose() }
    Assert-WakeFolder $stage
    [IO.Directory]::Move($stage, $target)
    Write-Output "Staged and verified: $target"
} finally {
    # Clean only expected files written in our own unique directory.
    foreach ($name in $hashes.Keys) {
        $own = Join-Path $stage $name
        if ([IO.File]::Exists($own)) { [IO.File]::Delete($own) }
    }
    foreach ($name in @('model.tar.bz2','runtime.whl')) {
        $own = Join-Path $private $name
        if ([IO.File]::Exists($own)) { [IO.File]::Delete($own) }
    }
    if ([IO.Directory]::Exists($stage)) { [IO.Directory]::Delete($stage, $false) }
    [IO.Directory]::Delete($private, $false)
}
