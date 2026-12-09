@echo off
REM 全测试：cargo test + vitest。等价 pnpm test。
REM 样本在 crates/samples/（缺失时相关 Rust 测试自动跳过——看 SAMPLES DIR 行防假绿）。
cd /d "%~dp0.."
pnpm test
