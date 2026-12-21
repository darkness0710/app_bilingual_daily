#!/usr/bin/env bash
# Mở app học: chạy server local + tự mở trình duyệt ở http://localhost:8765/app/
# Dùng:  ./start.sh      (Git Bash)   ·   Windows: bấm đúp start.bat
# Giữ cửa sổ này mở trong lúc học. Ctrl+C để tắt.
cd "$(dirname "$0")" || exit 1
exec python server.py "$@"
