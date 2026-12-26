@echo off
REM Chạy WebGIS qua máy chủ cục bộ (cần Python). Cách này giúp nền OpenStreetMap và các nền cần Referer hoạt động.
chcp 65001 >nul
cd /d "%~dp0"
start "" http://localhost:8000/index.html
python -m http.server 8000
