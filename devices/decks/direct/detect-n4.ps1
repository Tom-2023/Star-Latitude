# Local inventory only. Do not open USB/HID handles, install drivers, initialize
# a panel, probe ports, or change a running manufacturer's application.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$known = @('1008','1023','1021')
$detected = @{}
foreach ($pidSuffix in $known) {
    $detected[$pidSuffix] = [ordered]@{ vid = '5548'; pid = $pidSuffix; usbParents = 0; hidInterfaces = 0; faulted = 0 }
}
$state = 'unknown'
$backend = 'none'
try {
    $rows = @(Get-PnpDevice -PresentOnly -Class USB,HIDClass -ErrorAction Stop)
    $backend = 'PnpDevice'
} catch {
    try {
        $rows = @(Get-CimInstance -ClassName Win32_PnPEntity -Filter "Present = TRUE AND (PNPClass = 'USB' OR PNPClass = 'HIDClass')" -Property PNPDeviceID,Status -ErrorAction Stop)
        $backend = 'CIM'
    } catch {
        $rows = @()
    }
}
if ($rows.Count -gt 0) {
    foreach ($node in $rows) {
        $identifier = if ($backend -eq 'PnpDevice') { $node.InstanceId } else { $node.PNPDeviceID }
        if ($identifier -notmatch '^(USB|HID)\\VID_5548&PID_(1008|1023|1021)(&[^\\]*)?\\') { continue }
        $entry = $detected[$Matches[2]]
        if ($Matches[1] -eq 'USB') {
            if ($Matches[3] -match '&MI_') { continue }
            $entry.usbParents++
        } else {
            $entry.hidInterfaces++
        }
        if ($node.Status -ne 'OK') { $entry.faulted++ }
    }
    $state = 'not-detected'
    foreach ($entry in $detected.Values) {
        if ($entry.usbParents -or $entry.hidInterfaces) { $state = 'candidate' }
    }
}
$vendor = 'unknown'
try {
    $vendorApps = @(Get-Process -ErrorAction Stop | Where-Object { $_.ProcessName -match '^(Stream[\s_-]?Dock|MiraBox[\s_-]?Stream[\s_-]?Dock|MiraboxDock|妙联宝)(Service|Helper|Server|Host)?$' })
    $vendor = if ($vendorApps.Count) { 'process-visible' } else { 'no-known-name' }
} catch { $vendor = 'unknown' }
[ordered]@{
    model = 'MiraBox N4 Pro'; state = $state; backend = $backend; modelIds = @($known | ForEach-Object { $detected[$_] })
    vendorHint = $vendor; deviceOpened = $false; accessVerified = $false; writes = 0
} | ConvertTo-Json -Depth 4
if ($state -eq 'unknown') { exit 2 }
