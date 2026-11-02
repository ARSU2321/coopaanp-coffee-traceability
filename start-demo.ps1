# ==============================================================================
# Arranque de demostración COOPAANP con PostgreSQL/PostGIS portátil
# ==============================================================================
# - Inicia el clúster aislado en el puerto 55434 si no está corriendo.
# - Configura DATABASE_URL con el rol de aplicación coopaanp_web.
# - Lanza el servidor Node.js en http://localhost:3000
#
# Uso:
#   .\start-demo.ps1
#
# Requisitos: los directorios C:\Proyecto-Cafe\.pgsql-portable y
# C:\Proyecto-Cafe\.pgdata-test (creados en la validación anterior).
# ==============================================================================

$ErrorActionPreference = 'Stop'

$root     = Split-Path -Parent $MyInvocation.MyCommand.Path
$pgBin    = 'C:\Proyecto-Cafe\.pgsql-portable\bin'
$pgData   = 'C:\Proyecto-Cafe\.pgdata-test'
$pgLog    = 'C:\Proyecto-Cafe\.pgdata-test.log'
$pgPort   = 55434
$appPort  = if ($env:PORT) { $env:PORT } else { '3000' }

if (-not (Test-Path (Join-Path $pgBin 'pg_ctl.exe'))) {
    throw "No se encontró pg_ctl.exe en $pgBin"
}
if (-not (Test-Path $pgData)) {
    throw "No se encontró el clúster en $pgData"
}

$listening = Get-NetTCPConnection -LocalPort $pgPort -State Listen -ErrorAction SilentlyContinue
if (-not $listening) {
    Write-Host "Iniciando PostgreSQL portátil en el puerto $pgPort..."
    & (Join-Path $pgBin 'pg_ctl.exe') -D $pgData -l $pgLog -o "-p $pgPort -c listen_addresses=127.0.0.1" -w start
} else {
    Write-Host "PostgreSQL ya está escuchando en el puerto $pgPort."
}

$env:DATABASE_URL = "postgresql://coopaanp_web@127.0.0.1:$pgPort/coopaanp"
$env:PORT = $appPort

Write-Host "COOPAANP: http://localhost:$appPort"
Write-Host "Base de datos: coopaanp_trace en 127.0.0.1:$pgPort (rol coopaanp_web)"

Set-Location $root
node server.js
