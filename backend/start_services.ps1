Set-Location 'c:\Users\admin\OneDrive\Desktop\ebook-payment-app\backend'
$svc = Get-Service -Name MongoDB -ErrorAction SilentlyContinue
if ($svc) {
  Write-Output 'MongoDB service found'
  if ($svc.Status -ne 'Running') { Start-Service MongoDB; Start-Sleep -Seconds 2 }
  Get-Service -Name MongoDB | Select-Object Name,Status,DisplayName | Format-List
} else {
  Write-Output 'MongoDB service not found — attempting to start mongod directly'
  $mongod = 'C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe'
  if (Test-Path $mongod) {
    $p = Start-Process -FilePath $mongod -ArgumentList '--dbpath','C:\data\db','--bind_ip','127.0.0.1' -WindowStyle Hidden -PassThru
    Write-Output "Started mongod pid: $($p.Id)"
  } else {
    Write-Output 'mongod binary not found at expected path'
  }
}
Start-Sleep -Seconds 2
Get-NetTCPConnection -LocalPort 27017 -ErrorAction SilentlyContinue | Select-Object LocalAddress,LocalPort,State,OwningProcess | Format-Table -AutoSize
Write-Output '---'
$olds = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -ErrorAction SilentlyContinue
if ($olds -and $olds.Count -gt 0) {
  foreach ($pid in $olds) {
    if ($pid -and $pid -ne 0) {
      Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
      Write-Output "Stopped process $pid"
    }
  }
} else {
  Write-Output 'No existing process on port 5000'
}
Start-Sleep -Seconds 1
$node = Start-Process -FilePath 'node' -ArgumentList 'server.js' -WorkingDirectory (Get-Location) -PassThru
Start-Sleep -Seconds 3
Write-Output "Started node pid: $($node.Id)"
Get-Process -Id $node.Id -ErrorAction SilentlyContinue | Select-Object Id,ProcessName,Path | Format-Table -AutoSize
Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | Select-Object LocalAddress,LocalPort,State,OwningProcess | Format-Table -AutoSize
Write-Output '---'
curl.exe -I http://127.0.0.1:5000/
Write-Output '---'
curl.exe -I http://127.0.0.1:5000/api/ebooks/download-file
