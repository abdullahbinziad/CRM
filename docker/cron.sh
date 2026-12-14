#!/bin/sh
# Calls the CRM's daily automation endpoint once a day at CRON_TIME (UTC, "HH:MM").
: "${CRON_TIME:=03:00}"
echo "CRM cron: calling ${APP_INTERNAL_URL}/api/cron/daily every day at ${CRON_TIME} UTC"
while true; do
  if [ "$(date -u +%H:%M)" = "$CRON_TIME" ]; then
    curl -fsS -H "Authorization: Bearer ${CRON_SECRET}" "${APP_INTERNAL_URL}/api/cron/daily" || echo "cron call failed"
    echo
    sleep 61
  fi
  sleep 30
done
