@echo off
REM 开发：native server (3000) + web (vite) 并行。等价 pnpm dev。
cd /d "%~dp0.."
pnpm dev
