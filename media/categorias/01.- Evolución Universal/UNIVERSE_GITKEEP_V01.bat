@echo off
setlocal DisableDelayedExpansion
set "GITKEEP_ROOT=%~dp0"
echo ==========================================
echo UNIVERSE - GITKEEP V01
echo ==========================================
echo Raiz: "%GITKEEP_ROOT%"
echo Se creara .gitkeep en cada subcarpeta.
choice /C SN /N /M "Continuar? [S/N]: "
if errorlevel 2 exit /b 0
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $root=$env:GITKEEP_ROOT; $q=New-Object 'System.Collections.Generic.Queue[string]'; $q.Enqueue($root); $created=0; $existing=0; $errors=0; while($q.Count -gt 0){$parent=$q.Dequeue(); try {$dirs=@(Get-ChildItem -LiteralPath $parent -Directory -Force -ErrorAction Stop)} catch {Write-Warning $_.Exception.Message; $errors++; continue}; foreach($d in $dirs){if($d.Name -eq '.git' -or ($d.Attributes -band [IO.FileAttributes]::ReparsePoint)){continue}; $q.Enqueue($d.FullName); $p=Join-Path $d.FullName '.gitkeep'; try {if(Test-Path -LiteralPath $p){$existing++}else{$f=[IO.File]::Open($p,[IO.FileMode]::CreateNew); $f.Dispose(); $created++}}catch{Write-Warning $_.Exception.Message; $errors++}}}; Write-Host ('Creados: '+$created); Write-Host ('Existentes: '+$existing); Write-Host ('Errores: '+$errors); if($errors -gt 0){exit 1}"
set "RC=%ERRORLEVEL%"
echo.
if not "%RC%"=="0" echo ATENCION: revisar errores.
echo No se ejecutaron comandos Git.
pause
exit /b %RC%
