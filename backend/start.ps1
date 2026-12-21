param([switch]$WithModel)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
if (!(Test-Path frontend/dist/index.html)) { throw 'Build the frontend first with npm.cmd --prefix frontend run build' }
if ($WithModel) {
    Write-Host 'Loading local Llama 3.2 on CPU...'
    try {
        $config = '{"model":"llama3.2:3b","stream":false,"options":{"num_ctx":2048,"num_gpu":0}}'
        Invoke-RestMethod -Uri http://127.0.0.1:11434/api/generate -Method Post -Body $config -ContentType application/json -TimeoutSec 150 | Out-Null
    } catch {
        Write-Warning 'Ollama preload failed. Browser review and phrase matching remain available.'
    }
}
& backend/.venv/Scripts/python.exe -m uvicorn backend.app:app --host 127.0.0.1 --port 8010 --no-access-log