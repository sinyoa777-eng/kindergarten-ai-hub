#!/bin/bash
# Verify the deployed GitHub Pages site.
BASE="https://sinyoa777-eng.github.io/kindergarten-ai-hub"
paths=(
  "/"
  "/kindergarten-ai-assistant-mvp.html"
  "/kindergarten-saenggibu-mvp.html"
  "/kindergarten-face-composer-mvp.html"
  "/kindergarten-worksheet-mvp.html"
  "/juan-hwp.html"
  "/graduation-video.html"
  "/notice-garland.html"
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
curl -s "$BASE/" | grep -o -e "업무 도구 7종" -e "2026 개정 누리과정" -e "요아쌤 NEW" -e "notice-garland.html" -e "qr.kakaopay.com/Ej8mc5Np7" -e "sinyoa777@gmail.com" | sort | uniq -c
echo "--- old brand names on the site (should be 0)"
for p in "/" "/kindergarten-ai-assistant-mvp.html" "/juan-hwp.html" "/graduation-video.html" "/notice-garland.html"; do
  n=$(curl -s "$BASE$p" | grep -c -e "다솜쌤" -e "윤아쌤" -e "세림쌤" || true)
  echo "$n  $p"
done
echo "--- 2019 leftovers on the site"
curl -s "$BASE/" | grep -c "2019" || true
