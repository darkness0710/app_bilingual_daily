@echo off
rem Tao bai hom nay ma khong can mo VS Code (can cai Claude Code CLI: lenh "claude").
rem Co the them yeu cau:  create-lesson.bat tieng Nhat ngay mai, chu de hop voi khach
cd /d "%~dp0"
where claude >nul 2>nul
if errorlevel 1 (
  echo Chua cai Claude Code CLI. Hay mo VS Code va noi voi Claude Code:
  echo   doc file prompts/create-lesson.md tao bai hoc hom nay
  pause
  exit /b 1
)
echo Dang tao bai... (1-3 phut)
claude -p "/create-lesson %*" --permission-mode acceptEdits --allowedTools "Read,Write,Edit,Glob,Grep,Bash(node:*),Bash(python:*),Bash(date:*)"
echo.
echo Xong. Bam F5 tren trang hoc (hoac mo start.bat).
pause
