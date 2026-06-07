Write-Output 'Searching for mongod.exe under C:\...';
Get-ChildItem -Path 'C:\' -Filter 'mongod.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 40 -ExpandProperty FullName | ForEach-Object { Write-Output $_ }
Write-Output 'Done.'
