#!/bin/bash
# Uruchamia aplikację Next.js na porcie 3100 w sesji tmux.
# Bezpieczne do wywołania z cron: gdy aplikacja już odpowiada, nic nie robi.
# Użycie: start.sh            – uruchom, jeśli nie działa
#         start.sh --restart  – zawsze zrestartuj (używa tego deploy)
set -u

APP_DIR="$HOME/apps/tanie-loty"
LOG="$HOME/apps/tanie-loty.log"
PORT=3100
SESSION=tanie-loty
export PATH="/opt/alt/alt-nodejs22/root/usr/bin:$PATH"

if [ "${1:-}" != "--restart" ] && curl -s -m 3 -o /dev/null "http://127.0.0.1:$PORT/tanieloty/"; then
  exit 0
fi

tmux kill-session -t "$SESSION" 2>/dev/null
sleep 2
tmux new-session -d -s "$SESSION" "cd '$APP_DIR' && npm start -- -p $PORT >> '$LOG' 2>&1"
echo "tanie-loty: uruchomiono na porcie $PORT"
