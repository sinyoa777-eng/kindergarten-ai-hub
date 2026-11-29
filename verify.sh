#!/bin/bash
# Verify the deployed GitHub Pages site.
BASE="https://sinyoa777-eng.github.io/kindergarten-ai-hub"
paths=(
  "/"
  "/kindergarten-ai-assistant-mvp.html"
  "/kindergarten-saenggibu-mvp.html"
  "/kindergarten-face-composer-mvp.html"
  "/kindergarten-worksheet-mvp.html"
  "/assets/og-cover.jpg"
  "/assets/kit-playstory-a4-1.jpg"
  "/assets/sticker-01-star.png"
  "/robots.txt"
  "/sitemap.xml"
)
for p in "${paths[@]}"; do
  code=$(curl -s -o /tmp/body -w '%{http_code} %{size_download}' "$BASE$p")
  echo "$code  $p"
done
echo "--- key strings on the landing page"
curl -s "$BASE/" | grep -o -e "업무 도구 4종" -e "2026 개정 누리과정" -e "qr.kakaopay.com/Ej8mc5Np7" -e "sinyoa777@gmail.com" | sort | uniq -c
echo "--- 2019 leftovers on the site"
curl -rs "$BASE/" | grep -c "2019" || true
