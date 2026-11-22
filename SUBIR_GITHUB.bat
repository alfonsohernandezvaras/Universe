@echo off
setlocal
title UNIVERSE - GITHUB
cd /d "%~dp0"

echo ==========================================
echo          UNIVERSE - GITHUB
echo ==========================================

git rev-parse --is-inside-work-tree >nul 2>&1
if errorlevel 1 goto error

git status --short
if errorlevel 1 goto error

git add -A
if errorlevel 1 goto error

git diff --cached --quiet
if errorlevel 2 goto error
if not errorlevel 1 (
    echo No hay cambios para subir.
    git push origin main
    if errorlevel 1 goto error
    goto fin
)

git commit -m "Actualizacion proyecto Universe"
if errorlevel 1 goto error

git push origin main
if errorlevel 1 goto error

echo.
echo GITHUB ACTUALIZADO CORRECTAMENTE
goto fin

:error
echo.
echo ERROR: Revisar operacion Git.

:fin
echo.
pause
endlocal
