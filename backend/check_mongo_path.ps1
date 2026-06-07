Write-Output 'Listing C:\Program Files...';
if (Test-Path 'C:\Program Files') {
  Get-ChildItem 'C:\Program Files' -Directory | Where-Object Name -Like '*Mongo*' | Select-Object Name,FullName | Format-Table -AutoSize
} else {
  Write-Output 'C:\Program Files does not exist'
}
Write-Output '---'
Write-Output 'Listing C:\Program Files (x86)...';
if (Test-Path 'C:\Program Files (x86)') {
  Get-ChildItem 'C:\Program Files (x86)' -Directory | Where-Object Name -Like '*Mongo*' | Select-Object Name,FullName | Format-Table -AutoSize
} else {
  Write-Output 'C:\Program Files (x86) does not exist'
}
Write-Output '---'
Write-Output 'Testing path to mongod.exe...';
Write-Output (Test-Path 'C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe');
Write-Output '---'
Write-Output 'Listing detected MongoDB Server bin folders...';
$paths = @('C:\Program Files\MongoDB\Server', 'C:\Program Files (x86)\MongoDB\Server', 'C:\mongodb');
foreach ($p in $paths) {
  Write-Output "Path: $p";
  if (Test-Path $p) {
    Get-ChildItem $p -Directory | Select-Object Name,FullName | Format-Table -AutoSize
  } else {
    Write-Output 'Missing';
  }
  Write-Output '---';
}
