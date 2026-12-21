@echo off
rem Bam dup de mo app hoc: chay server local va mo trinh duyet.
rem Giu cua so nay mo trong luc hoc. Dong cua so = tat app.
cd /d "%~dp0"
python server.py
if errorlevel 1 pause
