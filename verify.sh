#!/bin/bash
# Verify the deployed GitHub Pages site (요아쌤 9종).
BASE="https://sinyoa777-eng.github.io/kindergarten-ai-hub"
paths=(
  "/"
  "/kindergarten-ai-assistant-mvp.html"
  "/kindergarten-saenggibu-mvp.html"
  "/face-swap.html"
  "/kindergarten-worksheet-mvp.html"
  "/juan-hwp.html"
  "/graduation-video.html"
  "/notice-garland.html"
  "/observation-hwp.html"
  "/class-game.html"
  "/assets/app-observation-hwp.jpg"
  "/assets/app-class-game.jpg"
  "/assets/game-chars/rabbit.webp"
  "/assets/game-chars/panda.webp"
  "/assets/game-chars/noise-rabbit-loud.webp"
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
curl -s "$BASE/" | grep -o -e "업무 도구 9종" -e "9가지 도구" -e "개정 누리과정" -e "face-swap.html" -e "observation-hwp.html" -e "class-game.html" -e "qr.kakaopay.com/Ej8mc5Np7" -e "sinyoa777@gmail.com" | sort | uniq -c
echo "--- app cards on the landing page (should be 9)"
curl -s "$BASE/" | grep -o 'class="app reveal"' | wc -l
echo "--- old 7-tool wording (should be 0)"
curl -s "$BASE/" | grep -c -e "앱 7종" -e "도구 7종" -e "7가지 도구" || true
echo "--- curriculum label: year-prefixed variants (should be 0)"
for p in "${paths[@]}"; do
  case "$p" in
    *.jpg|*.png|*.txt|*.xml|*.webp) continue ;;
  esac
  n=$(curl -s "$BASE$p" | grep -c -E "20(19|26)[[:space:]]*개정[[:space:]]*누리" || true)
  echo "$n  $p"
done
echo "--- curriculum label: '개정 누리과정' found per page (should be >= 1)"
for p in "/" "/kindergarten-ai-assistant-mvp.html" "/kindergarten-saenggibu-mvp.html" "/juan-hwp.html" "/notice-garland.html" "/observation-hwp.html"; do
  n=$(curl -s "$BASE$p" | grep -o "개정 누리과정" | wc -l)
  echo "$n  $p"
done
echo "--- old brand names on the site (should be 0)"
for p in "/" "/kindergarten-ai-assistant-mvp.html" "/juan-hwp.html" "/graduation-video.html" "/notice-garland.html"; do
  n=$(curl -s "$BASE$p" | grep -c -e "다솜쌤" -e "윤아쌤" -e "세림쌤" || true)
  echo "$n  $p"
done
echo "--- 2019 leftovers on the site"
curl -s "$BASE/" | grep -c "2019" || true
echo "--- old face-composer links on the landing page (should be 0)"
curl -s "$BASE/" | grep -c "kindergarten-face-composer-mvp.html" || true
