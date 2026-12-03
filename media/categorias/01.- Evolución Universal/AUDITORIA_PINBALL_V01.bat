@echo off
setlocal DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $root=(Get-Location).Path; $out=Join-Path $root 'INVENTARIO_PINBALL.txt'; $dirs=@(Get-ChildItem -LiteralPath $root -Directory -Recurse -Force); $files=@(Get-ChildItem -LiteralPath $root -File -Recurse -Force | Where-Object {$_.FullName -ne $out}); $lines=New-Object 'System.Collections.Generic.List[string]'; $lines.Add('UNIVERSE - AUDITORIA PINBALL V01'); $lines.Add('RAIZ: '+$root); $lines.Add('FECHA: '+(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')); $lines.Add('DIRECTORIOS: '+$dirs.Count); $lines.Add('ARCHIVOS: '+$files.Count); $lines.Add(''); $lines.Add('=== RESUMEN POR CATEGORIA ==='); foreach($c in (Get-ChildItem -LiteralPath $root -Directory -Force | Sort-Object Name)){ $sub=@($dirs | Where-Object {$_.FullName.StartsWith($c.FullName+'\',[StringComparison]::OrdinalIgnoreCase)}); $models=@($sub | Where-Object {$_.Name -match '^\d{3}\.-\s'}); $lines.Add($c.Name+' | directorios='+$sub.Count+' | candidatos='+$models.Count) }; $lines.Add(''); $lines.Add('=== DIRECTORIOS ==='); foreach($d in ($dirs | Sort-Object FullName)){ $lines.Add($d.FullName.Substring($root.Length+1)) }; $lines.Add(''); $lines.Add('=== CARPETAS VACIAS ==='); foreach($d in ($dirs | Sort-Object FullName)){ if(-not (Get-ChildItem -LiteralPath $d.FullName -Force | Select-Object -First 1)){ $lines.Add($d.FullName.Substring($root.Length+1)) } }; $lines.Add(''); $lines.Add('=== ARCHIVOS ==='); foreach($f in ($files | Sort-Object FullName)){ $lines.Add($f.FullName.Substring($root.Length+1)+' | '+$f.Length+' bytes') }; $lines.Add(''); $lines.Add('=== FIN INVENTARIO ==='); [IO.File]::WriteAllLines($out,$lines,[Text.UTF8Encoding]::new($true)); Write-Host ('Informe generado: '+$out)"
if errorlevel 1 (
 echo ERROR: No se pudo completar el inventario.
) else (
 echo Inventario completado. Envie INVENTARIO_PINBALL.txt para revision.
)
popd
pause
