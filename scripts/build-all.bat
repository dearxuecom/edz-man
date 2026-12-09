@echo off
REM 全链构建：wasm → mapper → sync-wasm → web → extension。等价 pnpm build。
cd /d "%~dp0.."
pnpm build
