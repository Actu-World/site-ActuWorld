#!/usr/bin/env bash
# IndexNow : prévient Bing (donc Copilot et la recherche de ChatGPT) des pages
# nouvelles ou modifiées, sans attendre le passage du robot.
#
# Usage : indexnow.sh <sitemap-avant-deploiement.xml>
# Compare le sitemap d'avant le déploiement à celui en ligne et n'envoie que les
# <url> ajoutées ou dont le <lastmod> a changé (le protocole demande de ne pas
# renvoyer les pages inchangées). Sans fichier « avant » lisible, tout est envoyé.
#
# La clé n'est pas un secret : elle est publiée à la racine du site
# (actuworld-site/public/<clé>.txt), c'est ce qui prouve que le site est à nous.
set -euo pipefail

HOST="www.actuworld.fr"
SITE="https://${HOST}"
KEY="07312d42bbd2f6581516e13ce275905f"
BEFORE="${1:-/dev/null}"

AFTER="$(mktemp)"
curl -fsS --retry 5 --retry-delay 5 --retry-all-errors "${SITE}/sitemap.xml" -o "${AFTER}"

# La clé doit être en ligne, sinon l'envoi est refusé (403).
if [ "$(curl -fsS --retry 5 --retry-delay 5 --retry-all-errors "${SITE}/${KEY}.txt" | tr -d '[:space:]')" != "${KEY}" ]; then
  echo "[indexnow] fichier clé absent de ${SITE}/${KEY}.txt : rien envoyé." >&2
  exit 1
fi

entries() { grep -o '<url>.*</url>' "$1" 2>/dev/null | sort -u || true; }

URLS="$(comm -13 <(entries "${BEFORE}") <(entries "${AFTER}") \
  | grep -o '<loc>[^<]*' | sed -e 's/<loc>//' -e 's/&amp;/\&/g' | sort -u || true)"

if [ -z "${URLS}" ]; then
  echo "[indexnow] aucune page nouvelle ou modifiée."
  exit 0
fi

COUNT="$(printf '%s\n' "${URLS}" | wc -l | tr -d ' ')"
BODY="$(printf '%s\n' "${URLS}" | jq -R . | jq -s \
  --arg host "${HOST}" --arg key "${KEY}" --arg loc "${SITE}/${KEY}.txt" \
  '{host: $host, key: $key, keyLocation: $loc, urlList: .}')"

CODE="$(curl -sS -o /dev/null -w '%{http_code}' -X POST "https://api.indexnow.org/indexnow" \
  -H 'Content-Type: application/json; charset=utf-8' --data "${BODY}")"

echo "[indexnow] ${COUNT} URL envoyée(s), réponse HTTP ${CODE}"
printf '%s\n' "${URLS}"
case "${CODE}" in
  200|202) ;;
  *) exit 1 ;;
esac
