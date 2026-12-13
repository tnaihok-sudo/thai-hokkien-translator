@echo off
cd /d "%~dp0"
echo กำลังเปิดเว็บแอปแปลไทย-ฮกเกี้ยน...
start "" http://127.0.0.1:8791/index.html
python -m http.server 8791
pause
