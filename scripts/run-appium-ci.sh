#!/usr/bin/env bash
set -euo pipefail

appium --port 4723 --allow-insecure uiautomator2:chromedriver_autodownload >/tmp/appium.log 2>&1 &
APPIUM_PID=$!

READY=0
for _ in $(seq 1 30); do
  if curl -sf http://127.0.0.1:4723/status >/dev/null; then
    READY=1
    break
  fi
  sleep 1
done

if [ "$READY" -ne 1 ]; then
  echo "Appium failed to start within 30s"
  cat /tmp/appium.log || true
  kill "$APPIUM_PID" >/dev/null 2>&1 || true
  exit 1
fi

set +e
npm run test:appium
TEST_EXIT=$?
set -e

kill "$APPIUM_PID" >/dev/null 2>&1 || true

if [ "$TEST_EXIT" -ne 0 ]; then
  echo "=== APPIUM LOGS ==="
  tail -n 100 /tmp/appium.log || true
fi

exit "$TEST_EXIT"
