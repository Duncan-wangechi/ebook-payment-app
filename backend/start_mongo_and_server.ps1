$mongodPath = 'C:\Progra~1\MongoDB\Server\8.3\bin\mongod.exe'
if (-not (Test-Path $mongodPath)) {
  Write-Error "mongod binary missing at $mongodPath"
  exit 1
}
if (-Not (Test-Path 'C:\data\db')) {
  New-Item -ItemType Directory -Path 'C:\data\db' -Force | Out-Null
}
$mongod = Start-Process -FilePath $mongodPath -ArgumentList '--dbpath','C:\data\db','--bind_ip','127.0.0.1' -WindowStyle Hidden -PassThru
Start-Sleep -Seconds 5
Write-Output "mongod pid: $($mongod.Id)"
Get-Process -Id $mongod.Id -ErrorAction SilentlyContinue | Select-Object Id,ProcessName,Path | Format-Table -AutoSize
Get-NetTCPConnection -LocalPort 27017 -ErrorAction SilentlyContinue | Select-Object LocalAddress,LocalPort,State,OwningProcess | Format-Table -AutoSize
Write-Output '---'
Set-Location 'C:\Users\admin\OneDrive\Desktop\ebook-payment-app\backend'
$node = Start-Process -FilePath 'node' -ArgumentList 'server.js' -WorkingDirectory (Get-Location) -WindowStyle Hidden -PassThru
Start-Sleep -Seconds 5
Write-Output "node server pid: $($node.Id)"
Get-Process -Id $node.Id -ErrorAction SilentlyContinue | Select-Object Id,ProcessName,Path | Format-Table -AutoSize
Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | Select-Object LocalAddress,LocalPort,State,OwningProcess | Format-Table -AutoSize
Write-Output '---'
curl.exe -I http://127.0.0.1:5000/
