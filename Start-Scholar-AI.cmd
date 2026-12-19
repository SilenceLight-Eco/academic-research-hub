@echo off
cd /d "%~dp0"
python -X utf8 local_scholar.py
if errorlevel 1 pause
