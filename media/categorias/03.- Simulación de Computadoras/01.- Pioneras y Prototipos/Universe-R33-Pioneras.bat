@echo off
chcp 65001 >nul
setlocal EnableExtensions DisableDelayedExpansion
title Universe R33 - Pioneras y Prototipos
set "base=C:\wamp64\www\Universe\media\categorias\03.- Simulación de Computadoras\01.- Pioneras y Prototipos"
if not exist "%base%\" (
 echo No se encuentra "%base%"
 pause
 exit /b 1
)
set /a ok=0
call :crear "001.- 1941 - Zuse Z3"
call :crear "002.- 1944 - Harvard Mark I"
call :crear "003.- 1946 - ENIAC"
call :crear "004.- 1948 - Manchester Baby SSEM"
call :crear "005.- 1949 - CSIR Mk 1 - CSIRAC"
call :crear "006.- 1949 - EDSAC"
call :crear "007.- 1949 - Manchester Mark I"
call :crear "008.- 1950 - MESM"
call :crear "009.- 1950 - Pilot ACE"
call :crear "010.- 1950 - SEAC"
call :crear "011.- 1950 - SWAC"
call :crear "012.- 1951 - EDVAC"
call :crear "013.- 1951 - Harwell Dekatron - WITCH"
call :crear "014.- 1951 - UTEC"
call :crear "015.- 1951 - Whirlwind I"
call :crear "016.- 1952 - ARRA I"
call :crear "017.- 1952 - IAS Computer"
call :crear "018.- 1953 - BESK"
call :crear "019.- 1953 - JOHNNIAC"
call :crear "020.- 1953 - Manchester Transistor Computer"
call :crear "021.- 1954 - NUSSE"
call :crear "022.- 1955 - APEXC"
call :crear "023.- 1955 - WEIZAC"
call :crear "024.- 1956 - ERMETH"
call :crear "025.- 1956 - FUJIC"
call :crear "026.- 1956 - MIT TX-0"
call :crear "027.- 1956 - SILLIAC"
call :crear "028.- 1957 - CIFA-1"
call :crear "029.- 1957 - SAPO"
call :crear "030.- 1958 - DASK"
call :crear "031.- 1958 - EDSAC 2"
call :crear "032.- 1958 - Mailüfterl"
call :crear "033.- 1958 - MESZ-1"
call :crear "034.- 1958 - MIT TX-2"
call :crear "035.- 1958 - Modelo 103"
call :crear "036.- 1958 - PC-1 Universidad de Tokio"
call :crear "037.- 1958 - Setun"
call :crear "038.- 1958 - XYZ"
call :crear "039.- 1960 - CER-10"
call :crear "040.- 1960 - ESKO"
call :crear "041.- 1960 - TIFRAC"
call :crear "042.- 1961 - CEP de Pisa"
call :crear "043.- 1961 - Zezinho (ITA)"
call :crear "044.- 1962 - CEFIBA"
call :crear "045.- 1962 - LINC"
call :crear "046.- 1972 - Patinho Feio"
call :crear "047.- 1973 - IBM SCAMP"
call :crear "048.- 1973 - Sac State 8008"
call :crear "049.- 1978 - Xerox NoteTaker"
call :crear "050.- 2018 - Gigatron TTL"
echo Carpetas verificadas: %ok% de 50
pause
if not "%ok%"=="50" exit /b 1
exit /b 0

:crear
set "d=%base%\%~1"
if not exist "%d%\" md "%d%"
if not exist "%d%\" goto fallo
if not exist "%d%\.gitkeep" type nul > "%d%\.gitkeep"
if not exist "%d%\.gitkeep" goto fallo
if exist "%d%\.gitkeep\" goto fallo
set /a ok+=1 >nul
echo OK %~1
exit /b 0
:fallo
echo ERROR "%d%"
exit /b 1
