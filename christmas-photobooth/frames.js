/* =====================================================================
   크리스마스 인생네컷 — frames.js
   4종 레이아웃 · 8종 필터(픽셀 단위) · 12종 크리스마스 프레임 · 합성 렌더러
   ===================================================================== */
(function () {
  'use strict';

  var CPB = window.CPB;
  var TAU = Math.PI * 2;
  var clamp = CPB.clamp;
  var rr = CPB.roundRectPath;
  var ease = CPB.ease;
  var gold = CPB.goldGrad;

  /* ---------------------------------------------------------------
     Fonts (미니앱 내장 폰트만)
     --------------------------------------------------------------- */
  CPB.FONTS = {
    serif: { label: '세리프', css: "'Hahmlet', 'Bodoni Moda', Georgia, serif", weight: 700, spacing: 0.08 },
    sans: { label: '깔끔', css: "'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif", weight: 600, spacing: 0.1 },
    cute: { label: '귀여운', css: "'Jua', 'Pretendard', sans-serif", weight: 400, spacing: 0.03 },
    hand: { label: '손글씨', css: "'Gaegu', 'Nanum Pen', cursive", weight: 700, spacing: 0.0 },
    mono: { label: '모노', css: "'JetBrains Mono', 'Pretendard', monospace", weight: 600, spacing: 0.1 }
  };

  /* ---------------------------------------------------------------
     Layouts
     --------------------------------------------------------------- */
  function cell(x, y, w, h) { return { x: x, y: y, w: w, h: h }; }

  var LAYOUTS = {
    strip: {
      id: 'strip', name: '1×4 세로 스트립', sub: '인생네컷 클래식', W: 900, H: 2700,
      cells: [cell(64, 96, 772, 548), cell(64, 670, 772, 548), cell(64, 1244, 772, 548), cell(64, 1818, 772, 548)],
      caption: { x: 64, y: 2382, w: 772, h: 274 },
      margin: 64, marginTop: 96, rRound: 22, rSharp: 2
    },
    grid: {
      id: 'grid', name: '2×2 그리드', sub: '정사각 콜라주', W: 1600, H: 2000,
      cells: [cell(72, 100, 710, 764), cell(818, 100, 710, 764), cell(72, 896, 710, 764), cell(818, 896, 710, 764)],
      caption: { x: 84, y: 1692, w: 1432, h: 260 },
      margin: 72, marginTop: 100, rRound: 30, rSharp: 3
    },
    pola: {
      id: 'pola', name: '1×3 폴라로이드', sub: '와이드 3컷', W: 1200, H: 2700,
      cells: [cell(110, 96, 980, 640), cell(110, 878, 980, 640), cell(110, 1660, 980, 640)],
      caption: { x: 110, y: 2426, w: 980, h: 230 },
      margin: 64, marginTop: 70, rRound: 8, rSharp: 1,
      card: { padX: 46, padTop: 26, padBottom: 116 }
    },
    cinema: {
      id: 'cinema', name: '2×2 시네마틱', sub: '와이드 무비', W: 1800, H: 1360,
      cells: [cell(80, 104, 800, 450), cell(920, 104, 800, 450), cell(80, 586, 800, 450), cell(920, 586, 800, 450)],
      caption: { x: 100, y: 1052, w: 1600, h: 262 },
      margin: 80, marginTop: 104, rRound: 38, rSharp: 4
    }
  };
  CPB.LAYOUTS = LAYOUTS;
  CPB.LAYOUT_IDS = ['strip', 'grid', 'pola', 'cinema'];
  CPB.cellRadius = function (L, corner) { return corner === 'round' ? L.rRound : L.rSharp; };

  function cardFor(L, rect, pad) {
    if (L.card) {
      return {
        x: rect.x - L.card.padX, y: rect.y - L.card.padTop,
        w: rect.w + L.card.padX * 2, h: rect.h + L.card.padTop + L.card.padBottom
      };
    }
    return { x: rect.x - pad, y: rect.y - pad, w: rect.w + pad * 2, h: rect.h + pad * 2 };
  }
  function polaCardOnly(L, rect, fill, radius, shadowAlpha) {
    if (!L.card) return null;
    var c = cardFor(L, rect, 0);
    ctxFillShadow(ctxGlobal, c, fill, radius == null ? 4 : radius, shadowAlpha == null ? 0.38 : shadowAlpha, rect.w * 0.028);
    return c;
  }
  /* small helper that remembers current ctx for the one-liner above */
  var ctxGlobal = null;
  function ctxFillShadow(ctx, r, fill, radius, shadowAlpha, blur) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,' + shadowAlpha + ')';
    ctx.shadowBlur = blur;
    ctx.shadowOffsetY = blur * 0.45;
    ctx.fillStyle = fill;
    rr(ctx, r.x, r.y, r.w, r.h, radius);
    ctx.fill();
    ctx.restore();
  }

  /* ---------------------------------------------------------------
     Filters — pixels, identical for preview / PNG / video
     --------------------------------------------------------------- */
  CPB.FILTERS = [
    { id: 'butter', name: '버터 필터', hot: true, css: 'brightness(1.08) contrast(.93) saturate(1.1) sepia(.1)', fx: 'radial-gradient(circle at 50% 36%, rgba(255,238,208,.62), rgba(255,228,190,.18) 52%, rgba(255,228,190,0) 80%)' },
    { id: 'flash', name: '플래시 필터', hot: true, css: 'contrast(1.15) brightness(1.07) saturate(1.04)', fx: 'radial-gradient(circle at 50% 42%, rgba(255,255,255,.82), rgba(255,255,255,.22) 40%, rgba(16,22,44,.34) 100%)' },
    { id: 'none', name: '원본', css: 'none', fx: 'none' },
    { id: 'glow', name: '뽀샤시', css: 'brightness(1.1) contrast(.92) saturate(1.06)', fx: 'radial-gradient(circle at 42% 36%, rgba(255,246,228,.6), rgba(255,246,228,0) 68%)' },
    { id: 'cozy', name: '코지 웜', css: 'sepia(.18) saturate(1.15) brightness(1.05)', fx: 'linear-gradient(180deg, rgba(255,170,88,.30), rgba(255,140,60,.18))' },
    { id: 'cool', name: '스노우 쿨', css: 'saturate(.84) brightness(1.06) hue-rotate(8deg)', fx: 'linear-gradient(180deg, rgba(150,200,255,.36), rgba(110,160,240,.2))' },
    { id: 'vintage', name: '빈티지 필름', css: 'sepia(.32) saturate(.74) contrast(.94)', fx: 'linear-gradient(180deg, rgba(190,150,96,.34), rgba(96,72,40,.3))' },
    { id: 'bw', name: '흑백 클래식', css: 'grayscale(1) contrast(1.16) brightness(1.03)', fx: 'linear-gradient(180deg, rgba(255,255,255,.06), rgba(0,0,0,.14))' },
    { id: 'pink', name: '로맨틱 핑크', css: 'saturate(1.05) brightness(1.06)', fx: 'linear-gradient(180deg, rgba(255,150,192,.36), rgba(255,120,160,.22))' },
    { id: 'vivid', name: '선명하게', css: 'saturate(1.32) contrast(1.12)', fx: 'linear-gradient(180deg, rgba(255,255,255,.04), rgba(0,0,0,.08))' }
  ];

  /* 프리셋 파라미터 — 화질 보정(버터·플래시) 포함. intensity(0~100%)로 원본과 자연스럽게 믹스된다. */
  var PRESET_PARAMS = {
    none: {},
    butter: { br: 0.03, ct: -0.055, sat: 0.12, temp: 0.12, bloom: 0.46, glow: 0.38, soft: 0.34, cream: 0.32, vig: 0.04, tint: [10, 5, -6] },
    flash: { br: 0.04, ct: 0.20, sat: 0.05, temp: 0.02, flash: 0.85, sharp: 0.35, vig: 0.28, coolVig: true, bloom: 0.12 },
    glow: { br: 0.10, ct: -0.10, sat: 0.08, temp: 0.05, fade: 0.06, bloom: 0.5, vig: 0.06 },
    cozy: { br: 0.05, ct: 0.05, sat: 0.10, temp: 0.22, vig: 0.16, bloom: 0.12, fade: 0.02 },
    cool: { br: 0.07, ct: 0.08, sat: -0.15, temp: -0.20, vig: 0.1, tint: [0, 2, 10] },
    vintage: { br: 0.01, ct: -0.06, sat: -0.30, temp: 0.10, fade: 0.15, grain: 0.055, vig: 0.34, sepia: 0.22 },
    bw: { br: 0.03, ct: 0.16, sat: -1, grain: 0.045, vig: 0.24 },
    pink: { br: 0.07, ct: -0.05, sat: 0.06, temp: 0.08, tint: [22, 0, 14], fade: 0.06, bloom: 0.28, vig: 0.08 },
    vivid: { br: 0.02, ct: 0.14, sat: 0.34, temp: 0.02, vig: 0.12 }
  };
  CPB.PRESET_PARAMS = PRESET_PARAMS;

  var FILTER_SRC_MAX = 1800;

  /* blur layer for glow / smoothing / unsharp mask — downscale-upscale, fast on phones */
  function blurCopy(src, sw, sh, down) {
    var bw = Math.max(2, Math.round(sw / down)), bh2 = Math.max(2, Math.round(sh / down));
    var small = document.createElement('canvas');
    small.width = bw; small.height = bh2;
    var sx = small.getContext('2d');
    sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = 'high';
    sx.drawImage(src, 0, 0, sw, sh, 0, 0, bw, bh2);
    var out = document.createElement('canvas');
    out.width = sw; out.height = sh;
    var ox = out.getContext('2d');
    ox.imageSmoothingEnabled = true; ox.imageSmoothingQuality = 'high';
    ox.drawImage(small, 0, 0, bw, bh2, 0, 0, sw, sh);
    return out;
  }

  /* YCbCr 피부색 마스크 — Cb/Cr 범위 + 밝기/채도 조건을 부드럽게 가중 (0~255) */
  function skinMaskWeight(r, g, b) {
    var y = 0.299 * r + 0.587 * g + 0.114 * b;
    if (y < 42 || y > 250) return 0;
    var cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    var cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    var wCb = ease.smooth(cb, 70, 84) * (1 - ease.smooth(cb, 122, 130));
    var wCr = ease.smooth(cr, 131, 141) * (1 - ease.smooth(cr, 170, 180));
    var wY = ease.smooth(y, 42, 70) * (1 - ease.smooth(y, 242, 253));
    var w = wCb * wCr * wY;
    if (w <= 0.01) return 0;
    var sat = Math.max(r, g, b) - Math.min(r, g, b);
    if (sat < 8) w *= ease.smooth(sat, 8, 20);
    if (r < g || r < b) w *= 0.35;
    return Math.max(0, Math.min(255, Math.round(w * 255)));
  }

  CPB.getFiltered = function (photo, filter) {
    filter = filter || {};
    var presetId = filter.preset || 'none';
    var bh = filter.brightness || 0, ch = filter.contrast || 0, wh = filter.warmth || 0;
    var inten = filter.intensity == null ? 100 : filter.intensity;
    var butterV = filter.butter || 0, flashV = filter.flash || 0, clarity = filter.clarity || 0;
    var skSmooth = clamp(filter.skinSmooth || 0, 0, 100), skTone = clamp(filter.skinTone || 0, 0, 100);
    var skClear = clamp(filter.skinClear || 0, 0, 100), skRosy = clamp(filter.skinRosy || 0, 0, 100);
    var sig = presetId + '|' + bh + '|' + ch + '|' + wh + '|' + inten + '|' + butterV + '|' + flashV + '|' + clarity + '|' + skSmooth + '|' + skTone + '|' + skClear + '|' + skRosy;
    if (photo.fcanvas && photo.fsig === sig) return photo.fcanvas;

    var img = photo.img;
    if (!img) return img;
    var skinOn = (skSmooth + skTone + skClear + skRosy) > 0;
    var plainPreset = (presetId === 'none' || !PRESET_PARAMS[presetId]);
    if (plainPreset && bh === 0 && ch === 0 && wh === 0 && butterV === 0 && flashV === 0 && clarity === 0 && !skinOn) {
      photo.fsig = sig; photo.fcanvas = img;
      return img;
    }
    var iw = img.width || img.naturalWidth || 1;
    var ih = img.height || img.naturalHeight || 1;
    var sc = Math.min(1, FILTER_SRC_MAX / Math.max(iw, ih));
    var sw = Math.max(2, Math.round(iw * sc)), sh = Math.max(2, Math.round(ih * sc));
    var cv = document.createElement('canvas');
    cv.width = sw; cv.height = sh;
    var cx = cv.getContext('2d');
    cx.drawImage(img, 0, 0, sw, sh);

    var k = plainPreset ? 0 : clamp(inten, 0, 100) / 100;
    var P = plainPreset ? {} : (PRESET_PARAMS[presetId] || {});
    var bK = clamp(butterV, 0, 100) / 100;
    var fK = clamp(flashV, 0, 100) / 100;
    var cK = clamp(clarity, -100, 100) / 100;

    var brF = 1 + (P.br || 0) * k + bh / 100 + fK * 0.02 + bK * 0.02;
    var ctF = 1 + (P.ct || 0) * k + ch / 100 + fK * 0.20 + (cK > 0 ? cK * 0.05 : -cK * 0.04) - bK * 0.08;
    var temp = (P.temp || 0) * k + wh / 100;
    var satF = Math.max(0, 1 + (P.sat || 0) * k + bK * 0.08 + (cK > 0 ? cK * 0.04 : 0));
    var fade = (P.fade || 0) * k;
    var sep = (P.sepia || 0) * k;
    var vig = (P.vig || 0) * k + fK * 0.20 + bK * 0.03;
    var grain = (P.grain || 0) * k;
    var tintR = (P.tint ? P.tint[0] : 0) * k, tintG = (P.tint ? P.tint[1] : 0) * k, tintB = (P.tint ? P.tint[2] : 0) * k;
    var cream = Math.min(1, (P.cream || 0) * k + bK * 0.85);
    var softA = Math.min(0.72, (P.soft || 0) * k * 0.35 + bK * 0.30 + (cK < 0 ? -cK * 0.55 : 0));
    var glowA = Math.min(0.85, (P.bloom || 0) * k * 0.58 + (P.glow || 0) * k * 0.50 + bK * 0.42 + (cK < 0 ? -cK * 0.22 : 0));
    var strobe = Math.min(1, (P.flash || 0) * k + fK);
    var sharpAmt = Math.min(1.6, (P.sharp || 0) * k + (cK > 0 ? cK * 1.15 : 0));
    var smK = skSmooth / 100, tnK = skTone / 100, clK = skClear / 100, rsK = skRosy / 100;
    var skinMask = skinOn ? new Uint8Array(sw * sh) : null;

    var id = cx.getImageData(0, 0, sw, sh);
    var d = id.data;
    var tR = temp * 46, tG = temp * 5, tB = -temp * 44;
    var cx0 = sw / 2, cy0 = sh / 2, invR = 1 / Math.hypot(cx0, cy0);
    var rnd = CPB.mulberry32(1337);
    var i, x, y, r, g, b, lum, dx, dy, dist, vf, sm, n;

    for (y = 0; y < sh; y++) {
      dy = (y - cy0) * invR;
      for (x = 0; x < sw; x++) {
        i = (y * sw + x) * 4;
        r = d[i]; g = d[i + 1]; b = d[i + 2];
        if (skinMask) skinMask[y * sw + x] = skinMaskWeight(r, g, b);
        if (satF !== 1) {
          lum = 0.299 * r + 0.587 * g + 0.114 * b;
          r = lum + (r - lum) * satF;
          g = lum + (g - lum) * satF;
          b = lum + (b - lum) * satF;
        }
        if (sep > 0) {
          lum = 0.299 * r + 0.587 * g + 0.114 * b;
          r += (lum * 1.14 + 18 - r) * sep;
          g += (lum * 0.98 + 6 - g) * sep;
          b += (lum * 0.74 - 4 - b) * sep;
        }
        r = (r + tR + tintR) * brF;
        g = (g + tG + tintG) * brF;
        b = (b + tB + tintB) * brF;
        r = (r - 128) * ctF + 128;
        g = (g - 128) * ctF + 128;
        b = (b - 128) * ctF + 128;
        if (fade > 0) {
          r = r * (1 - fade * 0.44) + fade * 38;
          g = g * (1 - fade * 0.44) + fade * 34;
          b = b * (1 - fade * 0.44) + fade * 32;
        }
        if (cream > 0) {
          /* 밀키 크림 리프트 — 어두운 곳을 뽀얗게 올리고 하이라이트에 크림빛 온기 */
          r += (255 - r) * 0.085 * cream + 6 * cream;
          g += (255 - g) * 0.065 * cream + 2 * cream;
          b += (255 - b) * 0.038 * cream - 5 * cream;
        }
        if (vig > 0) {
          dx = (x - cx0) * invR;
          dist = Math.sqrt(dx * dx + dy * dy);
          sm = ease.smooth(dist, 0.42, 1.02);
          vf = 1 - vig * sm;
          r *= vf; g *= vf; b *= vf;
        }
        if (grain > 0) {
          n = (rnd() - 0.5) * grain * 150;
          r += n; g += n; b += n;
        }
        d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
        d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
        d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
      }
    }
    cx.putImageData(id, 0, 0);

    var skinBlurNeed = skinOn && (smK > 0.01 || clK > 0.01);
    var needBlur = softA > 0.01 || glowA > 0.01 || sharpAmt > 0.01 || skinBlurNeed;
    var blur = needBlur ? blurCopy(cv, sw, sh, 7) : null;
    var bd = (blur && (sharpAmt > 0.01 || skinBlurNeed)) ? blur.getContext('2d').getImageData(0, 0, sw, sh).data : null;

    if (blur && sharpAmt > 0.01) {
      /* unsharp mask — 선명도/화질 + */
      var amt = sharpAmt;
      for (i = 0; i < d.length; i += 4) {
        var nr = d[i] + (d[i] - bd[i]) * amt;
        var ng = d[i + 1] + (d[i + 1] - bd[i + 1]) * amt;
        var nb = d[i + 2] + (d[i + 2] - bd[i + 2]) * amt;
        d[i] = nr < 0 ? 0 : nr > 255 ? 255 : nr;
        d[i + 1] = ng < 0 ? 0 : ng > 255 ? 255 : ng;
        d[i + 2] = nb < 0 ? 0 : nb > 255 ? 255 : nb;
      }
      cx.putImageData(id, 0, 0);
    }
    if (skinOn) {
      /* 얼굴(피부) 보정 — YCbCr 마스크 + 에지 보존 가중 (미리보기·PNG·영상 동일) */
      var useBlur = !!bd && (smK > 0.01 || clK > 0.01);
      for (var py = 0; py < sh; py++) {
        for (var px = 0; px < sw; px++) {
          var pidx = py * sw + px;
          var mw = skinMask[pidx] / 255;
          if (mw < 0.02) continue;
          var j4 = pidx * 4;
          var rr0 = d[j4], gg0 = d[j4 + 1], bb0 = d[j4 + 2];
          var l0 = 0.299 * rr0 + 0.587 * gg0 + 0.114 * bb0;
          var ew = 1, bl0 = l0, br0 = rr0, bg0 = gg0, bbv = bb0;
          if (useBlur) {
            br0 = bd[j4]; bg0 = bd[j4 + 1]; bbv = bd[j4 + 2];
            bl0 = 0.299 * br0 + 0.587 * bg0 + 0.114 * bbv;
            var ed = Math.abs(l0 - bl0);
            var e1 = 1 - Math.min(1, ed / 38);
            ew = e1 * e1; /* 눈·머리카락·윤곽은 보존 */
          }
          var r1 = rr0, g1 = gg0, b1 = bb0;
          /* 1) 피부결 매끈 */
          if (useBlur && smK > 0.01) {
            var sw1 = smK * mw * (0.10 + 0.90 * ew) * 0.85;
            r1 += (br0 - r1) * sw1; g1 += (bg0 - g1) * sw1; b1 += (bbv - b1) * sw1;
          }
          /* 2) 잡티·그늘 완화 — 주변보다 어두운 피부만 끌어올림 */
          if (useBlur && clK > 0.01) {
            var l1 = 0.299 * r1 + 0.587 * g1 + 0.114 * b1;
            if (l1 < bl0) {
              var lift = (bl0 - l1) * clK * mw * 0.72;
              r1 += lift * 1.02; g1 += lift * 0.99; b1 += lift * 0.94;
            }
          }
          /* 3) 피부 톤업 — 맑고 화사하게 (과한 백탁 없이) */
          if (tnK > 0.01) {
            var tk = tnK * mw;
            r1 += (255 - r1) * 0.115 * tk + 2.0 * tk;
            g1 += (255 - g1) * 0.115 * tk + 1.5 * tk;
            b1 += (255 - b1) * 0.125 * tk + 3.0 * tk;
          }
          /* 4) 생기(혈색) — 은은한 피치·핑크 */
          if (rsK > 0.01) {
            var rk = rsK * mw * (1 - Math.min(0.55, l0 / 470));
            r1 += 12.0 * rk; g1 += 1.6 * rk; b1 += 4.6 * rk;
          }
          d[j4] = r1 < 0 ? 0 : r1 > 255 ? 255 : r1;
          d[j4 + 1] = g1 < 0 ? 0 : g1 > 255 ? 255 : g1;
          d[j4 + 2] = b1 < 0 ? 0 : b1 > 255 ? 255 : b1;
        }
      }
      cx.putImageData(id, 0, 0);
    }
    if (blur && softA > 0.01) {
      /* 부드러운 스무딩 / 뽀샤시 — 화질 - */
      cx.save();
      cx.globalAlpha = softA;
      cx.drawImage(blur, 0, 0);
      cx.restore();
    }
    if (blur && glowA > 0.01) {
      /* 소프트 글로우 / 크림 블룸 */
      cx.save();
      cx.globalCompositeOperation = 'screen';
      cx.globalAlpha = glowA;
      cx.drawImage(blur, 0, 0);
      cx.globalAlpha = Math.min(0.6, glowA * 0.34);
      cx.fillStyle = 'rgb(255,226,188)';
      cx.fillRect(0, 0, sw, sh);
      cx.restore();
    }
    if (strobe > 0.01) {
      /* 플래시 스트로보 — 중심부 하이라이트 팝 + 가장자리 쿨 비네트 */
      cx.save();
      var gg = cx.createRadialGradient(sw * 0.5, sh * 0.42, 0, sw * 0.5, sh * 0.5, Math.hypot(sw, sh) * 0.6);
      gg.addColorStop(0, 'rgba(255,252,246,' + (0.60 * strobe).toFixed(3) + ')');
      gg.addColorStop(0.3, 'rgba(255,248,236,' + (0.26 * strobe).toFixed(3) + ')');
      gg.addColorStop(0.6, 'rgba(255,244,228,' + (0.05 * strobe).toFixed(3) + ')');
      gg.addColorStop(1, 'rgba(255,244,228,0)');
      cx.globalCompositeOperation = 'screen';
      cx.fillStyle = gg;
      cx.fillRect(0, 0, sw, sh);
      var gv = cx.createRadialGradient(sw * 0.5, sh * 0.5, Math.min(sw, sh) * 0.36, sw * 0.5, sh * 0.5, Math.hypot(sw, sh) * 0.56);
      gv.addColorStop(0, 'rgba(9,13,28,0)');
      gv.addColorStop(1, 'rgba(9,13,28,' + (0.40 * strobe).toFixed(3) + ')');
      cx.globalCompositeOperation = 'source-over';
      cx.fillStyle = gv;
      cx.fillRect(0, 0, sw, sh);
      cx.restore();
    }
    photo.fsig = sig;
    photo.fcanvas = cv;
    return cv;
  };

  /* 라이브 부스 실시간 근사치 — 같은 파라미터를 CSS filter + 오버레이로 빠르게 */
  CPB.liveLook = function (filter) {
    filter = filter || {};
    var presetId = filter.preset || 'none';
    var bh = filter.brightness || 0, ch = filter.contrast || 0, wh = filter.warmth || 0;
    var k = clamp(filter.intensity == null ? 100 : filter.intensity, 0, 100) / 100;
    var bK = clamp(filter.butter || 0, 0, 100) / 100;
    var fK = clamp(filter.flash || 0, 0, 100) / 100;
    var cK = clamp(filter.clarity || 0, -100, 100) / 100;
    var skSmoothK = clamp(filter.skinSmooth || 0, 0, 100) / 100;
    var skToneK = clamp(filter.skinTone || 0, 0, 100) / 100;
    var skClearK = clamp(filter.skinClear || 0, 0, 100) / 100;
    var skRosyK = clamp(filter.skinRosy || 0, 0, 100) / 100;
    var P = (presetId === 'none' || !PRESET_PARAMS[presetId]) ? {} : PRESET_PARAMS[presetId];
    k = (presetId === 'none' || !PRESET_PARAMS[presetId]) ? 0 : k;
    var brF = 1 + (P.br || 0) * k + bh / 100 + fK * 0.02 + bK * 0.02 + skToneK * 0.04 + skRosyK * 0.01;
    var ctF = 1 + (P.ct || 0) * k + ch / 100 + fK * 0.20 + (cK > 0 ? cK * 0.06 : -cK * 0.05) - bK * 0.07;
    var satF = Math.max(0, 1 + (P.sat || 0) * k + bK * 0.08 + (cK > 0 ? cK * 0.05 : 0) + skRosyK * 0.04);
    var temp = (P.temp || 0) * k + wh / 100 + skRosyK * 0.04;
    var sep = Math.min(0.8, (P.sepia || 0) * k);
    var softA = Math.min(0.7, (P.soft || 0) * k * 0.35 + bK * 0.30 + (cK < 0 ? -cK * 0.55 : 0) + skSmoothK * 0.24 + skClearK * 0.10);
    var glowA = Math.min(0.85, (P.bloom || 0) * k * 0.58 + (P.glow || 0) * k * 0.50 + bK * 0.42 + (cK < 0 ? -cK * 0.22 : 0) + skToneK * 0.10);
    var strobe = Math.min(1, (P.flash || 0) * k + fK);
    var css = 'brightness(' + brF.toFixed(3) + ') contrast(' + ctF.toFixed(3) + ') saturate(' + satF.toFixed(3) + ')';
    if (sep > 0.005) css += ' sepia(' + sep.toFixed(3) + ')';
    return { css: css, temp: temp, softA: softA, glowA: glowA, strobe: strobe, toneK: skToneK, rosyK: skRosyK, smoothK: skSmoothK };
  };
  /* ---------------------------------------------------------------
     Photo transform with cover-fit, pan, zoom, rotate, mirror
     --------------------------------------------------------------- */
  function sourceDims(ph, img) {
    var iw = (img && (img.width || img.naturalWidth)) || 1;
    var ih = (img && (img.height || img.naturalHeight)) || 1;
    var rot = ((ph.rot || 0) % 360 + 360) % 360;
    return rot % 180 === 0 ? { w: iw, h: ih } : { w: ih, h: iw };
  }
  CPB.panLimits = function (rect, ph, zoom) {
    var dims = sourceDims(ph, ph.img);
    var base = Math.max(rect.w / dims.w, rect.h / dims.h);
    var z = zoom || ph.zoom || 1;
    return {
      x: Math.max(0, (dims.w * base * z - rect.w) / 2) / rect.w,
      y: Math.max(0, (dims.h * base * z - rect.h) / 2) / rect.h
    };
  };
  CPB.clampPan = function (rect, ph) {
    var lim = CPB.panLimits(rect, ph, ph.zoom || 1);
    ph.panX = clamp(ph.panX || 0, -lim.x, lim.x);
    ph.panY = clamp(ph.panY || 0, -lim.y, lim.y);
  };
  CPB.sourceDims = sourceDims;

  CPB.drawPhoto = function (ctx, rect, src, ph, zoomOverride) {
    var iw = src.width || src.naturalWidth || 1;
    var ih = src.height || src.naturalHeight || 1;
    var rot = ((ph.rot || 0) % 360 + 360) % 360;
    var rad = (rot * Math.PI) / 180;
    var rw = rot % 180 === 0 ? iw : ih;
    var rh = rot % 180 === 0 ? ih : iw;
    var base = Math.max(rect.w / rw, rect.h / rh);
    var z = zoomOverride || ph.zoom || 1;
    var s = base * z;
    ctx.save();
    ctx.translate(rect.x + rect.w / 2 + (ph.panX || 0) * rect.w, rect.y + rect.h / 2 + (ph.panY || 0) * rect.h);
    if (rot) ctx.rotate(rad);
    if (ph.mirror) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, (-iw * s) / 2, (-ih * s) / 2, iw * s, ih * s);
    ctx.restore();
  };

  /* ---------------------------------------------------------------
     Shared drawing helpers for frames
     --------------------------------------------------------------- */
  function vignette(ctx, W, H, strength, rgb) {
    var g = ctx.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.22, W / 2, H * 0.5, Math.max(W, H) * 0.74);
    g.addColorStop(0, 'rgba(' + (rgb || '0,0,0') + ',0)');
    g.addColorStop(1, 'rgba(' + (rgb || '0,0,0') + ',' + strength + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  function geo(L) {
    return { W: L.W, H: L.H, u: Math.min(L.W, L.H), m: Math.min(L.margin, L.marginTop) };
  }

  function drawTape(ctx, cx, cy, w, h, rot, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);
    var x = -w / 2, y = -h / 2, bite = h * 0.16;
    ctx.beginPath();
    ctx.moveTo(x + bite, y);
    ctx.lineTo(x + w - bite, y);
    for (var i = 0; i < 4; i++) ctx.lineTo(x + w - (i % 2 === 0 ? 0 : bite), y + ((i + 0.5) * h) / 4);
    ctx.lineTo(x + w - bite, y + h);
    ctx.lineTo(x + bite, y + h);
    for (var k = 3; k >= 0; k--) ctx.lineTo(x + (k % 2 === 0 ? 0 : bite), y + ((k + 0.5) * h) / 4);
    ctx.closePath();
    ctx.shadowColor = 'rgba(40,20,8,0.28)';
    ctx.shadowBlur = w * 0.018;
    ctx.shadowOffsetY = Math.max(1, h * 0.06);
    ctx.fillStyle = color || 'rgba(244,232,198,0.82)';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    var g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.36)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.05)');
    g.addColorStop(1, 'rgba(80,50,20,0.14)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,50,0.22)';
    ctx.lineWidth = Math.max(1, h * 0.02);
    ctx.stroke();
    ctx.restore();
  }

  function doodleStar(ctx, x, y, r, rot, color, lw, seed) {
    var rnd = CPB.mulberry32(seed || 3);
    ctx.save();
    ctx.strokeStyle = color || '#4a2f1e';
    ctx.lineWidth = lw || Math.max(2, r * 0.12);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (var i = 0; i <= 10; i++) {
      var a = (rot || 0) + (i * Math.PI) / 5 - Math.PI / 2 + (rnd() - 0.5) * 0.14;
      var rad = (i % 2 === 0 ? r : r * 0.46) * (0.9 + rnd() * 0.2);
      var px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  function doodleTree(ctx, x, y, s, color, seed) {
    var rnd = CPB.mulberry32(seed || 9);
    ctx.save();
    ctx.strokeStyle = color || '#3d6b45';
    ctx.lineWidth = Math.max(2, s * 0.075);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    /* zigzag tiers */
    ctx.moveTo(x, y - s);
    for (var t = 0; t < 3; t++) {
      var yy = y - s * 0.72 + t * s * 0.24;
      var ww = s * (0.3 + t * 0.14);
      ctx.lineTo(x - ww, yy + s * 0.18 + (rnd() - 0.5) * s * 0.04);
      ctx.lineTo(x - ww * 0.45, yy + s * 0.14);
      ctx.lineTo(x - ww * 1.25, yy + s * 0.42 + (rnd() - 0.5) * s * 0.04);
      ctx.lineTo(x - s * 0.07, yy + s * 0.36);
    }
    ctx.lineTo(x - s * 0.08, y + s * 0.1);
    ctx.lineTo(x + s * 0.08, y + s * 0.1);
    ctx.lineTo(x + s * 0.07, y - s * 0.02);
    for (var u2 = 2; u2 >= 0; u2--) {
      var yy2 = y - s * 0.72 + u2 * s * 0.24;
      var ww2 = s * (0.3 + u2 * 0.14);
      ctx.lineTo(x + ww2 * 1.25, yy2 + s * 0.42);
      ctx.lineTo(x + ww2 * 0.45, yy2 + s * 0.14);
      ctx.lineTo(x + ww2, yy2 + s * 0.18);
      ctx.lineTo(x, yy2 - (u2 === 0 ? s * 0.28 : s * 0.06));
    }
    ctx.stroke();
    /* trunk */
    ctx.beginPath();
    ctx.moveTo(x - s * 0.07, y + s * 0.1); ctx.lineTo(x - s * 0.07, y + s * 0.32);
    ctx.moveTo(x + s * 0.07, y + s * 0.1); ctx.lineTo(x + s * 0.07, y + s * 0.32);
    ctx.moveTo(x - s * 0.16, y + s * 0.32); ctx.lineTo(x + s * 0.16, y + s * 0.32);
    ctx.stroke();
    /* top star */
    doodleStar(ctx, x, y - s * 1.06, s * 0.14, 0.2, color || '#b3382c', Math.max(2, s * 0.055), (seed || 9) + 1);
    ctx.restore();
  }

  function heartPath(ctx, cx, cy, s, rot) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);
    ctx.scale(s / 100, s / 100);
    ctx.beginPath();
    ctx.moveTo(0, 70);
    ctx.bezierCurveTo(-86, 12, -92, -50, -44, -62);
    ctx.bezierCurveTo(-20, -68, -4, -50, 0, -34);
    ctx.bezierCurveTo(4, -50, 20, -68, 44, -62);
    ctx.bezierCurveTo(92, -50, 86, 12, 0, 70);
    ctx.closePath();
    ctx.restore();
  }
  function drawHeart(ctx, cx, cy, s, rot, fill) {
    heartPath(ctx, cx, cy, s, rot);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function pearl(ctx, x, y, r) {
    var g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.36, r * 0.08, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#f6e9ea');
    g.addColorStop(1, '#c9b2b6');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  function barcode(ctx, x, y, w, h, seed, color) {
    var rnd = CPB.mulberry32(seed || 5);
    ctx.fillStyle = color || '#f0d69a';
    var unit = Math.max(1.2, w * 0.0038);
    var px = x;
    /* guard bars */
    ctx.fillRect(px, y, unit * 2, h + h * 0.12);
    ctx.fillRect(px + unit * 4, y, unit, h + h * 0.12);
    px += unit * 8;
    while (px < x + w - unit * 10) {
      var bw = (1 + Math.floor(rnd() * 3)) * unit;
      ctx.fillRect(px, y, Math.max(1, bw), h);
      px += bw + (1 + Math.floor(rnd() * 3)) * unit;
    }
    ctx.fillRect(x + w - unit * 5, y, unit * 2, h + h * 0.12);
    ctx.fillRect(x + w - unit * 2, y, unit, h + h * 0.12);
  }

  function ringDivider(ctx, cx, y, half, thickness, color, gap) {
    ctx.fillStyle = color;
    ctx.fillRect(cx - half, y - thickness / 2, half - gap, thickness);
    ctx.fillRect(cx + gap, y - thickness / 2, half - gap, thickness);
  }

  function emptyCellPlaceholder(ctx, rect, radius, frame, anim) {
    ctx.save();
    rr(ctx, rect.x, rect.y, rect.w, rect.h, radius);
    ctx.clip();
    ctx.fillStyle = 'rgba(16,8,10,0.42)';
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    var g = ctx.createLinearGradient(rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
    g.addColorStop(0, 'rgba(255,255,255,0.09)');
    g.addColorStop(1, 'rgba(0,0,0,0.2)');
    ctx.fillStyle = g;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    var cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
    var s = Math.min(rect.w, rect.h) * 0.15;
    ctx.strokeStyle = 'rgba(255,240,220,0.55)';
    ctx.lineWidth = Math.max(2, s * 0.085);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    rr(ctx, cx - s * 1.25, cy - s * 0.72, s * 2.5, s * 1.7, s * 0.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + s * 0.12, s * 0.5, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.62, cy - s * 0.72);
    ctx.lineTo(cx - s * 0.4, cy - s * 1.0);
    ctx.lineTo(cx + s * 0.4, cy - s * 1.0);
    ctx.lineTo(cx + s * 0.62, cy - s * 0.72);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,220,0.62)';
    ctx.font = '600 ' + Math.round(s * 0.42) + "px 'Pretendard', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(anim && anim.counter != null ? anim.counter : '탭해서 사진 넣기', cx, cy + s * 1.72);
    ctx.restore();
  }

  /* =====================================================================
     12 FRAMES
     ===================================================================== */
  var FRAMES = [];

  /* ---------- 01. 클래식 레드 벨벳 ---------- */
  FRAMES.push({
    id: 'classic-red', name: '클래식 레드 벨벳', num: '01', defaultFont: 'serif',
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#7c1622'); g.addColorStop(0.45, '#5f0f19'); g.addColorStop(1, '#450a12');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var rnd = CPB.mulberry32(101);
      for (var i = 0; i < 9; i++) {
        var x = ((i + 0.5) / 9) * W + (rnd() - 0.5) * 40;
        var bw = W * 0.17;
        var fg = ctx.createLinearGradient(x - bw, 0, x + bw, 0);
        fg.addColorStop(0, 'rgba(0,0,0,0)');
        fg.addColorStop(0.42, 'rgba(0,0,0,0.28)');
        fg.addColorStop(0.62, 'rgba(255,170,150,0.075)');
        fg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = fg; ctx.fillRect(x - bw, 0, bw * 2, H);
      }
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.1, 3, 'overlay');
      vignette(ctx, W, H, 0.62, '18,2,6');
    },
    cellBack: function (ctx, rect, i, L) {
      if (!L.card) return;
      ctxGlobal = ctx;
      polaCardOnly(L, rect, '#fbf3e4', 6, 0.42);
    },
    decor: function (ctx, L) {
      var g = geo(L), W = g.W, H = g.H, u = g.u, m = g.m;
      var ins1 = m * 0.34, ins2 = m * 0.66;
      ctx.save();
      ctx.strokeStyle = gold(ctx, 0, 0, W, H);
      ctx.lineWidth = Math.max(2, u * 0.006);
      ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = u * 0.012; ctx.shadowOffsetY = u * 0.004;
      rr(ctx, ins1, ins1, W - ins1 * 2, H - ins1 * 2, u * 0.012); ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = Math.max(1, u * 0.0022);
      rr(ctx, ins2, ins2, W - ins2 * 2, H - ins2 * 2, u * 0.008); ctx.stroke();
      /* holly corners */
      var cs = u * 0.092;
      var pad = u * 0.03;
      [[ins2 + pad, ins2 + pad, 0.78], [W - ins2 - pad, ins2 + pad, 2.36], [ins2 + pad, H - ins2 - pad, -0.78], [W - ins2 - pad, H - ins2 - pad, -2.36]].forEach(function (cn) {
        CPB.hollyCluster(ctx, cn[0], cn[1], cs / 100, cn[2], { leafA: '#2f7c4e', leafB: '#1d5535', berry: '#d62a31' });
      });
      /* caption divider */
      var c = L.caption;
      var ly = c.y + c.h * 0.022;
      ctx.fillStyle = gold(ctx, c.x, 0, c.x + c.w, 0);
      ringDivider(ctx, W / 2, ly, c.w * 0.34, Math.max(1.5, u * 0.0028), ctx.fillStyle, u * 0.03);
      CPB.starPath(ctx, W / 2, ly, u * 0.017, u * 0.0072, 5, 0); ctx.fill();
      /* gold dust */
      var rnd = CPB.mulberry32(7);
      for (var i = 0; i < 46; i++) {
        ctx.globalAlpha = 0.25 + rnd() * 0.4;
        ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, u * (0.0018 + rnd() * 0.0036), 0, TAU); ctx.fill();
      }
      ctx.restore();
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      ctx.save();
      ctx.strokeStyle = gold(ctx, rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
      ctx.lineWidth = Math.max(1.6, u * 0.0042);
      rr(ctx, rect.x, rect.y, rect.w, rect.h, radius); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,236,190,0.42)';
      ctx.lineWidth = Math.max(1, u * 0.0016);
      var inset = u * 0.007;
      rr(ctx, rect.x - inset, rect.y - inset, rect.w + inset * 2, rect.h + inset * 2, (radius || 0) + inset * 0.4); ctx.stroke();
      ctx.restore();
    },
    cap: function () { return { color: '#f8e2ab', sub: '#d7b06a', spacing: 0.14, size: 0.3, yFrac: 0.46, shadow: 'rgba(0,0,0,0.5)' }; }
  });

  /* ---------- 02. 노르딕 포레스트 ---------- */
  FRAMES.push({
    id: 'nordic-pine', name: '노르딕 포레스트', num: '02', defaultFont: 'serif',
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#134330'); g.addColorStop(0.5, '#0d3225'); g.addColorStop(1, '#09261b');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var rnd = CPB.mulberry32(202);
      /* needle strokes texture */
      ctx.lineCap = 'round';
      for (var i = 0; i < 420; i++) {
        var x = rnd() * W, y = rnd() * H, a = rnd() * Math.PI, len = 10 + rnd() * 34;
        ctx.strokeStyle = rnd() > 0.5 ? 'rgba(120,190,150,0.07)' : 'rgba(0,0,0,0.16)';
        ctx.lineWidth = 1 + rnd() * 1.6;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
      }
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.09, 4, 'overlay');
      vignette(ctx, W, H, 0.5, '2,12,8');
    },
    cellBack: function (ctx, rect, i, L) {
      if (!L.card) return;
      ctxGlobal = ctx;
      polaCardOnly(L, rect, '#f3eedd', 5, 0.42);
    },
    decor: function (ctx, L) {
      var g = geo(L), W = g.W, H = g.H, u = g.u, m = g.m;
      ctx.save();
      /* cream double line */
      ctx.strokeStyle = 'rgba(242,232,207,0.72)';
      ctx.lineWidth = Math.max(1.6, u * 0.0034);
      rr(ctx, m * 0.36, m * 0.36, W - m * 0.72, H - m * 0.72, u * 0.01); ctx.stroke();
      ctx.strokeStyle = 'rgba(242,232,207,0.35)';
      ctx.lineWidth = Math.max(1, u * 0.0016);
      rr(ctx, m * 0.62, m * 0.62, W - m * 1.24, H - m * 1.24, u * 0.007); ctx.stroke();
      /* pine branches in four corners */
      var sp = u * 0.22;
      var off = m * 0.42;
      function branches(cx, cy, dirx, diry, k) {
        var a1 = Math.atan2(diry * 0.55, dirx * 1);
        var a2 = Math.atan2(diry * 1, dirx * 0.42);
        CPB.pineSprig(ctx, cx, cy, sp * k, a1, '#5a3a22', '#2f7d54', u * 0.04);
        CPB.pineSprig(ctx, cx, cy, sp * k * 0.68, a2, '#4a2f1c', '#256a45', u * 0.036);
      }
      branches(off, off, 1, 1, 1);
      branches(W - off, off, -1, 1, 1);
      branches(off, H - off, 1, -1, 0.82);
      branches(W - off, H - off, -1, -1, 0.82);
      /* pinecones */
      CPB.pinecone(ctx, m * 0.95, H - m * 1.15, u * 0.0011, 0.35, '#7a4a24');
      CPB.pinecone(ctx, W - m * 0.95, H - m * 1.15, u * 0.0011, -0.35, '#7a4a24');
      /* snowflakes & snow dots */
      var fl = [[0.5, 0.0], [0.16, 0.5], [0.84, 0.5], [0.32, 1], [0.7, 1]];
      [[0.5, m * 0.52, u * 0.026], [W - m * 1.1, H * 0.52, u * 0.02], [m * 0.9, H * 0.3, u * 0.017], [W * 0.2, L.caption.y + L.caption.h * 0.2, u * 0.018], [W * 0.82, L.caption.y + L.caption.h * 0.72, u * 0.02]].forEach(function (s) {
        CPB.snowflake(ctx, s[0], s[1], s[2], '#f4f8f4', 0.85, Math.max(1.2, u * 0.0018));
      });
      var rnd = CPB.mulberry32(222);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (var i = 0; i < 64; i++) {
        ctx.globalAlpha = 0.25 + rnd() * 0.55;
        ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, u * (0.0014 + rnd() * 0.0028), 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      /* caption sprig divider */
      var c = L.caption, ly = c.y + c.h * 0.03;
      CPB.pineSprig(ctx, W / 2 - u * 0.11, ly, u * 0.1, 0, '#6b4a2c', '#3c8a5e', u * 0.03);
      ctx.save(); ctx.translate(W / 2 + u * 0.11, ly); ctx.scale(-1, 1);
      CPB.pineSprig(ctx, 0, 0, u * 0.1, 0, '#6b4a2c', '#3c8a5e', u * 0.03);
      ctx.restore();
      [[W / 2 - u * 0.012, ly + u * 0.004], [W / 2 + u * 0.012, ly + u * 0.004], [W / 2, ly - u * 0.012]].forEach(function (p) {
        ctx.fillStyle = '#d92d33'; ctx.beginPath(); ctx.arc(p[0], p[1], u * 0.008, 0, TAU); ctx.fill();
      });
      ctx.restore();
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      ctx.save();
      ctx.strokeStyle = 'rgba(243,235,214,0.62)';
      ctx.lineWidth = Math.max(1.5, u * 0.003);
      rr(ctx, rect.x, rect.y, rect.w, rect.h, radius); ctx.stroke();
      /* corner ticks */
      var t = Math.max(10, u * 0.022), o = Math.max(4, u * 0.009);
      ctx.strokeStyle = 'rgba(243,235,214,0.85)';
      ctx.lineWidth = Math.max(2, u * 0.004);
      ctx.lineCap = 'round';
      [[rect.x - o, rect.y - o, 1, 1], [rect.x + rect.w + o, rect.y - o, -1, 1], [rect.x - o, rect.y + rect.h + o, 1, -1], [rect.x + rect.w + o, rect.y + rect.h + o, -1, -1]].forEach(function (cn) {
        ctx.beginPath();
        ctx.moveTo(cn[0] + t * cn[2], cn[1]); ctx.lineTo(cn[0], cn[1]); ctx.lineTo(cn[0], cn[1] + t * cn[3]);
        ctx.stroke();
      });
      ctx.restore();
    },
    cap: function () { return { color: '#f4ecd6', sub: '#b9d3bd', spacing: 0.13, size: 0.3, yFrac: 0.46, shadow: 'rgba(0,0,0,0.45)' }; }
  });

  /* ---------- 03. 윈터 스노우글로브 ---------- */
  FRAMES.push({
    id: 'snowglobe', name: '윈터 스노우글로브', num: '03', defaultFont: 'serif',
    bg: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H);
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#fbfdff'); g.addColorStop(0.42, '#e6f1fb'); g.addColorStop(1, '#c3daf1');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var rg = ctx.createRadialGradient(W * 0.26, H * 0.1, 10, W * 0.26, H * 0.1, Math.max(W, H) * 0.55);
      rg.addColorStop(0, 'rgba(255,255,255,0.85)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      /* frosty patches */
      var rnd = CPB.mulberry32(303);
      for (var i = 0; i < 26; i++) {
        var x = rnd() * W, y = rnd() * H, r = u * (0.03 + rnd() * 0.07);
        var fg = ctx.createRadialGradient(x, y, 0, x, y, r);
        fg.addColorStop(0, 'rgba(255,255,255,0.55)'); fg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
      /* faint blue crystal hatch near edges */
      for (var s = 0; s < 8; s++) {
        var sx = s % 2 ? W * (0.08 + rnd() * 0.84) : rnd() < 0.5 ? W * 0.04 : W * 0.96;
        var sy = s % 2 ? (s < 4 ? H * 0.04 : H * 0.96) : rnd() * H;
        CPB.snowflake(ctx, sx, sy, u * (0.09 + rnd() * 0.06), 'rgba(160,196,228,0.22)', 1, Math.max(2, u * 0.004));
      }
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.05, 6, 'overlay');
      vignette(ctx, W, H, 0.22, '120,156,196');
    },
    cellBack: function (ctx, rect, i, L) {
      if (!L.card) return;
      ctxGlobal = ctx;
      polaCardOnly(L, rect, '#ffffff', 8, 0.25);
    },
    decor: function (ctx, L) {
      var g = geo(L), W = g.W, H = g.H, u = g.u, m = g.m;
      ctx.save();
      /* silver-blue frame lines */
      ctx.strokeStyle = '#8fb2d2';
      ctx.lineWidth = Math.max(1.6, u * 0.0034);
      rr(ctx, m * 0.36, m * 0.36, W - m * 0.72, H - m * 0.72, u * 0.012); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.shadowColor = 'rgba(255,255,255,0.95)'; ctx.shadowBlur = u * 0.012;
      ctx.lineWidth = Math.max(1.2, u * 0.0022);
      rr(ctx, m * 0.58, m * 0.58, W - m * 1.16, H - m * 1.16, u * 0.008); ctx.stroke();
      ctx.shadowColor = 'transparent';

      /* detailed fractal snowflakes */
      var fls = [
        [W * 0.5, m * 0.5, u * 0.03, 1],
        [m * 0.72, m * 0.72, u * 0.021, 0.9],
        [W - m * 0.72, m * 0.72, u * 0.021, 0.9],
        [m * 0.95, H - m * 0.95, u * 0.04, 1],
        [W - m * 0.95, H - m * 0.95, u * 0.04, 1],
        [W * 0.14, H * 0.52, u * 0.02, 0.85],
        [W * 0.86, H * 0.31, u * 0.022, 0.85],
        [W * 0.78, L.caption.y + L.caption.h * 0.26, u * 0.022, 0.9],
        [W * 0.22, L.caption.y + L.caption.h * 0.72, u * 0.018, 0.9]
      ];
      fls.forEach(function (f) {
        CPB.snowflake(ctx, f[0], f[1], f[2], '#ffffff', f[3], Math.max(1.4, f[2] * 0.075));
        CPB.snowflake(ctx, f[0], f[1], f[2] * 0.98, '#8fb6da', f[3] * 0.55, Math.max(1, f[2] * 0.03));
      });
      /* glitter */
      var rnd = CPB.mulberry32(333);
      for (var i = 0; i < 70; i++) {
        var x = rnd() * W, y = rnd() * H, r = u * (0.003 + rnd() * 0.006);
        CPB.sparkle4(ctx, x, y, r, rnd() > 0.4 ? '#ffffff' : '#bcd9f4', 0.5 + rnd() * 0.5);
      }
      /* caption divider */
      var c = L.caption, ly = c.y + c.h * 0.03;
      ctx.fillStyle = 'rgba(120,158,198,0.75)';
      ringDivider(ctx, W / 2, ly, c.w * 0.32, Math.max(1.5, u * 0.0024), ctx.fillStyle, u * 0.032);
      CPB.snowflake(ctx, W / 2, ly, u * 0.016, '#6f97be', 0.95, Math.max(1.2, u * 0.0022));
      ctx.restore();
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      ctx.save();
      /* frost glow */
      ctx.shadowColor = 'rgba(255,255,255,0.95)';
      ctx.shadowBlur = u * 0.022;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(4, u * 0.014);
      rr(ctx, rect.x, rect.y, rect.w, rect.h, radius); ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(126,164,204,0.8)';
      ctx.lineWidth = Math.max(1.2, u * 0.0024);
      rr(ctx, rect.x, rect.y, rect.w, rect.h, radius); ctx.stroke();
      /* tiny snowflake accents on corners */
      [[rect.x, rect.y], [rect.x + rect.w, rect.y], [rect.x, rect.y + rect.h], [rect.x + rect.w, rect.y + rect.h]].forEach(function (p) {
        CPB.snowflake(ctx, p[0], p[1], u * 0.014, '#ffffff', 0.95, Math.max(1.2, u * 0.002));
      });
      ctx.restore();
    },
    cap: function () { return { color: '#2b4869', sub: '#6d90b5', spacing: 0.16, size: 0.3, yFrac: 0.46, shadow: 'rgba(255,255,255,0.9)' }; }
  });

  /* ---------- 04. 코지 타탄 체크 ---------- */
  FRAMES.push({
    id: 'tartan', name: '코지 타탄 체크', num: '04', defaultFont: 'serif',
    bg: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H);
      ctx.fillStyle = '#a81f2a'; ctx.fillRect(0, 0, W, H);
      var period = u * 0.46;
      var specs = [
        { f: 0.0, w: 0.26, c: '#1c4a36', a: 0.82 },
        { f: 0.3, w: 0.035, c: '#141a24', a: 0.75 },
        { f: 0.36, w: 0.016, c: '#e8c477', a: 0.88 },
        { f: 0.4, w: 0.012, c: '#fff4dc', a: 0.8 },
        { f: 0.52, w: 0.05, c: '#1c4a36', a: 0.55 },
        { f: 0.64, w: 0.014, c: '#e8c477', a: 0.72 },
        { f: 0.72, w: 0.026, c: '#141a24', a: 0.6 }
      ];
      function bands(dir) {
        for (var p = -period; p < Math.max(W, H) + period; p += period) {
          for (var s = 0; s < specs.length; s++) {
            var sp = specs[s];
            ctx.fillStyle = sp.c;
            ctx.globalAlpha = sp.a * (dir === 'h' ? 0.6 : 0.84);
            var pos = p + sp.f * period, wd = sp.w * period;
            if (dir === 'h') ctx.fillRect(0, pos, W, wd); else ctx.fillRect(pos, 0, wd, H);
          }
        }
        ctx.globalAlpha = 1;
      }
      bands('h'); bands('v');
      /* twill diagonal weave */
      ctx.save();
      ctx.globalAlpha = 0.07; ctx.strokeStyle = '#000'; ctx.lineWidth = Math.max(1.5, u * 0.003);
      for (var d = -H; d < W; d += u * 0.014) { ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d + H, H); ctx.stroke(); }
      ctx.restore();
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.09, 5, 'overlay');
      vignette(ctx, W, H, 0.42, '30,8,6');
    },
    cellBack: function (ctx, rect, i, L) {
      var u = Math.min(L.W, L.H);
      var c = cardFor(L, rect, u * 0.02);
      ctx.save();
      ctx.shadowColor = 'rgba(20,4,4,0.5)'; ctx.shadowBlur = u * 0.02; ctx.shadowOffsetY = u * 0.008;
      ctx.fillStyle = '#f4ead4';
      rr(ctx, c.x, c.y, c.w, c.h, Math.max(4, u * 0.007)); ctx.fill();
      ctx.restore();
      /* stitched border on the matte */
      var off = u * 0.011;
      ctx.save();
      ctx.strokeStyle = '#a3262c';
      ctx.lineWidth = Math.max(1.6, u * 0.0034);
      ctx.setLineDash([u * 0.016, u * 0.011]);
      ctx.lineCap = 'round';
      rr(ctx, rect.x - off, rect.y - off, rect.w + off * 2, rect.h + off * 2, Math.max(3, u * 0.006));
      ctx.stroke();
      ctx.restore();
    },
    decor: function (ctx, L) {
      var g = geo(L), W = g.W, H = g.H, u = g.u, m = g.m;
      ctx.save();
      /* outer stitched line on tartan */
      ctx.strokeStyle = 'rgba(244,234,212,0.85)';
      ctx.lineWidth = Math.max(1.6, u * 0.0034);
      ctx.setLineDash([u * 0.02, u * 0.014]);
      ctx.lineCap = 'round';
      rr(ctx, m * 0.46, m * 0.46, W - m * 0.92, H - m * 0.92, u * 0.01);
      ctx.stroke();
      ctx.setLineDash([]);
      /* caption patch */
      var c = L.caption;
      var pad = u * 0.022;
      var pr = { x: c.x - pad * 1.4, y: c.y + c.h * 0.04, w: c.w + pad * 2.8, h: c.h * 0.88 };
      ctx.save();
      ctx.shadowColor = 'rgba(20,4,4,0.55)'; ctx.shadowBlur = u * 0.02; ctx.shadowOffsetY = u * 0.008;
      ctx.fillStyle = '#f4ead4';
      rr(ctx, pr.x, pr.y, pr.w, pr.h, u * 0.012); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#a3262c';
      ctx.lineWidth = Math.max(1.6, u * 0.003);
      ctx.setLineDash([u * 0.016, u * 0.011]);
      rr(ctx, pr.x + u * 0.013, pr.y + u * 0.013, pr.w - u * 0.026, pr.h - u * 0.026, u * 0.008);
      ctx.stroke();
      ctx.setLineDash([]);
      /* golden button pinned at the top-left of the patch */
      var bx = pr.x + u * 0.022, by = pr.y + u * 0.012;
      var br = u * 0.02;
      var bg = ctx.createRadialGradient(bx - br * 0.35, by - br * 0.4, br * 0.1, bx, by, br);
      bg.addColorStop(0, '#fff3c8'); bg.addColorStop(0.55, '#d7a74e'); bg.addColorStop(1, '#8f641f');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(60,35,10,0.75)';
      [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]].forEach(function (h) {
        ctx.beginPath(); ctx.arc(bx + h[0] * br, by + h[1] * br, br * 0.12, 0, TAU); ctx.fill();
      });
      ctx.strokeStyle = 'rgba(255,248,225,0.85)'; ctx.lineWidth = Math.max(1, u * 0.0022);
      ctx.beginPath(); ctx.moveTo(bx - br * 0.3, by - br * 0.3); ctx.lineTo(bx + br * 0.22, by + br * 0.22);
      ctx.moveTo(bx + br * 0.3, by - br * 0.3); ctx.lineTo(bx - br * 0.22, by + br * 0.22); ctx.stroke();
      ctx.restore();
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,250,240,0.9)';
      ctx.lineWidth = Math.max(1.6, u * 0.0032);
      rr(ctx, rect.x, rect.y, rect.w, rect.h, radius); ctx.stroke();
      ctx.restore();
    },
    cap: function () { return { color: '#8f1b24', sub: '#28513d', spacing: 0.05, size: 0.3, yFrac: 0.42, maxW: 0.82 }; }
  });

  /* ---------- 05. 캔디케인 팝 ---------- */
  FRAMES.push({
    id: 'candycane', name: '캔디케인 팝', num: '05', defaultFont: 'cute',
    bg: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H);
      ctx.fillStyle = '#fbf3e6'; ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-Math.PI / 4);
      var sw = u * 0.085;
      var span = Math.hypot(W, H);
      ctx.fillStyle = '#d92a32';
      for (var x = -span; x < span; x += sw * 2) ctx.fillRect(x, -span, sw, span * 2);
      var g = ctx.createLinearGradient(-span / 2, -span / 2, span / 2, span / 2);
      g.addColorStop(0, 'rgba(255,255,255,0.28)');
      g.addColorStop(0.5, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(120,20,20,0.2)');
      ctx.fillStyle = g; ctx.fillRect(-span, -span, span * 2, span * 2);
      ctx.restore();
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.07, 8, 'overlay');
      vignette(ctx, W, H, 0.28, '120,30,20');
    },
    cellBack: function (ctx, rect, i, L) {
      var u = Math.min(L.W, L.H);
      var c = cardFor(L, rect, u * 0.021);
      ctx.save();
      ctx.shadowColor = 'rgba(90,20,20,0.4)'; ctx.shadowBlur = u * 0.02; ctx.shadowOffsetY = u * 0.008;
      ctx.fillStyle = '#fffaf0';
      rr(ctx, c.x, c.y, c.w, c.h, Math.max(8, u * 0.04)); ctx.fill();
      ctx.restore();
    },
    decor: function (ctx, L) {
      var g = geo(L), W = g.W, H = g.H, u = g.u, m = g.m;
      ctx.save();
      /* border: red thick + white thin */
      ctx.strokeStyle = '#d92a32';
      ctx.lineWidth = Math.max(3, u * 0.014);
      rr(ctx, m * 0.34, m * 0.34, W - m * 0.68, H - m * 0.68, u * 0.03); ctx.stroke();
      ctx.strokeStyle = '#fffaf0';
      ctx.lineWidth = Math.max(1.4, u * 0.0034);
      rr(ctx, m * 0.34 + u * 0.012, m * 0.34 + u * 0.012, W - m * 0.68 - u * 0.024, H - m * 0.68 - u * 0.024, u * 0.024); ctx.stroke();
      /* peppermint candies in corners */
      CPB.candySwirl(ctx, m * 0.72, m * 0.72, u * 0.034, 0.2);
      CPB.candySwirl(ctx, W - m * 0.72, m * 0.72, u * 0.034, -0.2);
      CPB.candySwirl(ctx, m * 0.82, H - m * 0.82, u * 0.042, 0.5);
      CPB.candySwirl(ctx, W - m * 0.82, H - m * 0.82, u * 0.042, -0.5);
      /* little star candies + dots */
      var rnd = CPB.mulberry32(515);
      var cols = ['#f7c948', '#7cc6a0', '#ff9ab8', '#6fb7e8'];
      for (var i = 0; i < 16; i++) {
        var x = rnd() * W, y = rnd() * H;
        ctx.fillStyle = cols[i % cols.length];
        if (i % 2 === 0) { CPB.starPath(ctx, x, y, u * 0.011, u * 0.005, 5, rnd() * 3); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(x, y, u * 0.007, 0, TAU); ctx.fill(); }
      }
      /* caption pill */
      var c = L.caption;
      var pill = { x: c.x + c.w * 0.05, y: c.y + c.h * 0.08, w: c.w * 0.9, h: c.h * 0.78 };
      ctx.save();
      ctx.translate(W / 2, pill.y + pill.h / 2);
      ctx.rotate(-0.018);
      ctx.translate(-W / 2, -(pill.y + pill.h / 2));
      ctx.shadowColor = 'rgba(90,20,20,0.35)'; ctx.shadowBlur = u * 0.018; ctx.shadowOffsetY = u * 0.007;
      ctx.fillStyle = 'rgba(255,250,240,0.96)';
      rr(ctx, pill.x, pill.y, pill.w, pill.h, u * 0.036); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#d92a32';
      ctx.lineWidth = Math.max(2, u * 0.0044);
      ctx.setLineDash([u * 0.022, u * 0.015]);
      ctx.lineCap = 'round';
      rr(ctx, pill.x + u * 0.014, pill.y + u * 0.014, pill.w - u * 0.028, pill.h - u * 0.028, u * 0.028); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.restore();
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      ctx.save();
      ctx.strokeStyle = '#d92a32';
      ctx.lineWidth = Math.max(3, u * 0.009);
      rr(ctx, rect.x, rect.y, rect.w, rect.h, Math.max(radius, u * 0.02)); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,250,240,0.95)';
      ctx.lineWidth = Math.max(1.4, u * 0.003);
      var ins = u * 0.007;
      rr(ctx, rect.x + ins, rect.y + ins, rect.w - ins * 2, rect.h - ins * 2, Math.max(4, Math.max(radius, u * 0.02) - ins)); ctx.stroke();
      ctx.restore();
    },
    cap: function () { return { color: '#d62a32', sub: '#1f7a4d', spacing: 0.03, size: 0.31, yFrac: 0.4, dateGap: -0.035, dateScale: 0.4, maxW: 0.82 }; }
  });

  /* ---------- 06. 미드나잇 보케 ---------- */
  FRAMES.push({
    id: 'midnight-bokeh', name: '미드나잇 보케', num: '06', defaultFont: 'serif',
    bg: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H);
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0a1130'); g.addColorStop(0.5, '#121d42'); g.addColorStop(1, '#060a1c');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var rnd = CPB.mulberry32(606);
      for (var i = 0; i < 36; i++) {
        var x = rnd() * W, y = rnd() * H, r = u * (0.012 + rnd() * 0.062);
        var col = i % 4 === 0 ? '150,190,255' : i % 4 === 1 ? '255,196,120' : '255,150,130';
        var a = 0.06 + rnd() * 0.16;
        var bg = ctx.createRadialGradient(x, y, 0, x, y, r);
        bg.addColorStop(0, 'rgba(' + col + ',' + a + ')');
        bg.addColorStop(0.72, 'rgba(' + col + ',' + (a * 0.8) + ')');
        bg.addColorStop(1, 'rgba(' + col + ',0)');
        ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(' + col + ',' + (a * 0.55) + ')';
        ctx.lineWidth = Math.max(1, r * 0.045);
        ctx.beginPath(); ctx.arc(x, y, r * 0.86, 0, TAU); ctx.stroke();
      }
      for (var s = 0; s < 120; s++) {
        ctx.globalAlpha = 0.2 + rnd() * 0.75;
        ctx.fillStyle = '#fdf6e0';
        ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, u * (0.0011 + rnd() * 0.0022), 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      vignette(ctx, W, H, 0.55, '2,4,14');
    },
    cellBack: function (ctx, rect, i, L) {
      if (!L.card) return;
      ctxGlobal = ctx;
      polaCardOnly(L, rect, '#101a3a', 6, 0.5);
    },
    decor: function (ctx, L) {
      var g = geo(L), W = g.W, H = g.H, u = g.u, m = g.m;
      ctx.save();
      /* string lights across the top */
      function swag(x0, y0, x1, y1, sag, bulbs, colors) {
        ctx.strokeStyle = 'rgba(14,14,26,0.95)';
        ctx.lineWidth = Math.max(1.4, u * 0.0028);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        for (var i = 1; i <= 40; i++) {
          var t = i / 40;
          ctx.lineTo(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * (1 - Math.pow(2 * t - 1, 2)));
        }
        ctx.stroke();
        for (var b = 0; b < bulbs; b++) {
          var t2 = (b + 0.5) / bulbs;
          var bx = x0 + (x1 - x0) * t2;
          var by = y0 + (y1 - y0) * t2 + sag * (1 - Math.pow(2 * t2 - 1, 2)) + u * 0.008;
          var c = colors[b % colors.length];
          var gl = ctx.createRadialGradient(bx, by, 0, bx, by, u * 0.05);
          gl.addColorStop(0, 'rgba(' + c + ',0.8)');
          gl.addColorStop(0.35, 'rgba(' + c + ',0.32)');
          gl.addColorStop(1, 'rgba(' + c + ',0)');
          ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(bx, by, u * 0.05, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgb(' + c + ')';
          ctx.beginPath(); ctx.ellipse(bx, by, u * 0.0095, u * 0.0135, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath(); ctx.arc(bx - u * 0.0028, by - u * 0.0045, u * 0.0032, 0, TAU); ctx.fill();
        }
      }
      var topY = m * 0.26;
      swag(m * 0.38, topY, W - m * 0.38, topY, m * 0.52, 11, ['255,196,110', '255,130,120', '140,200,255', '255,225,150']);
      /* intersecting wire from the corners */
      ctx.strokeStyle = 'rgba(14,14,26,0.8)';
      ctx.lineWidth = Math.max(1.2, u * 0.0022);
      ctx.beginPath();
      ctx.moveTo(0, topY + m * 0.12);
      ctx.quadraticCurveTo(W * 0.3, topY + m * 0.5, W * 0.42, topY);
      ctx.moveTo(W, topY + m * 0.12);
      ctx.quadraticCurveTo(W * 0.7, topY + m * 0.5, W * 0.58, topY);
      ctx.stroke();
      /* shooting star */
      var ssx = W * 0.72, ssy = m * 0.35;
      var lg = ctx.createLinearGradient(ssx, ssy, ssx + u * 0.16, ssy + u * 0.05);
      lg.addColorStop(0, 'rgba(255,240,200,0)');
      lg.addColorStop(1, 'rgba(255,246,220,0.95)');
      ctx.strokeStyle = lg; ctx.lineWidth = Math.max(2, u * 0.005); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ssx, ssy); ctx.lineTo(ssx + u * 0.16, ssy + u * 0.05); ctx.stroke();
      CPB.sparkle4(ctx, ssx + u * 0.16, ssy + u * 0.05, u * 0.018, '#fff6da', 1);
      /* constellation in caption zone left */
      var c = L.caption;
      var pts = [[0.08, 0.55], [0.14, 0.34], [0.19, 0.6], [0.24, 0.42], [0.28, 0.68], [0.34, 0.5]];
      ctx.strokeStyle = 'rgba(210,220,255,0.16)'; ctx.lineWidth = Math.max(1, u * 0.0018);
      ctx.beginPath();
      pts.forEach(function (p, i) {
        var px = c.x + p[0] * c.w, py = c.y + p[1] * c.h;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      pts.forEach(function (p, i) {
        var px = c.x + p[0] * c.w, py = c.y + p[1] * c.h;
        ctx.fillStyle = 'rgba(240,244,255,' + (0.28 + (i % 3) * 0.12) + ')';
        ctx.beginPath(); ctx.arc(px, py, u * (0.0035 + (i % 2) * 0.002), 0, TAU); ctx.fill();
      });
      /* mirror constellation right */
      ctx.save();
      ctx.translate(W, 0); ctx.scale(-1, 1);
      ctx.strokeStyle = 'rgba(210,220,255,0.13)'; ctx.lineWidth = Math.max(1, u * 0.0018);
      ctx.beginPath();
      [[0.08, 0.5], [0.15, 0.66], [0.2, 0.4], [0.26, 0.58], [0.33, 0.44]].forEach(function (p, i) {
        var px = c.x + p[0] * c.w, py = c.y + p[1] * c.h;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
      /* caption divider */
      var ly = c.y + c.h * 0.03;
      ctx.fillStyle = gold(ctx, c.x, 0, c.x + c.w, 0);
      ringDivider(ctx, W / 2, ly, c.w * 0.3, Math.max(1.4, u * 0.0024), ctx.fillStyle, u * 0.03);
      CPB.sparkle4(ctx, W / 2, ly, u * 0.02, '#ffe9b0', 1);
      /* magic dust over everything */
      var rnd = CPB.mulberry32(707);
      for (var i = 0; i < 26; i++) CPB.sparkle4(ctx, rnd() * W, rnd() * H, u * (0.005 + rnd() * 0.009), '#fff2cc', 0.35 + rnd() * 0.45);
      ctx.restore();
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      ctx.save();
      ctx.shadowColor = 'rgba(255,196,110,0.55)';
      ctx.shadowBlur = u * 0.016;
      ctx.strokeStyle = gold(ctx, rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
      ctx.lineWidth = Math.max(1.8, u * 0.0042);
      rr(ctx, rect.x, rect.y, rect.w, rect.h, radius); ctx.stroke();
      ctx.restore();
    },
    cap: function () { return { color: '#f8e8c2', sub: '#d9b56c', spacing: 0.16, size: 0.3, yFrac: 0.46, shadow: 'rgba(0,0,0,0.6)' }; }
  });

  /* ---------- 07. 노스폴 에어메일 ---------- */
  FRAMES.push({
    id: 'airmail', name: '노스폴 에어메일', num: '07', defaultFont: 'mono',
    bg: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H), m = Math.min(L.margin, L.marginTop);
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#fbf4e6'); g.addColorStop(1, '#f0e5d0');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.06, 12, 'overlay');
      /* airmail striped border ring */
      var band = m * 0.72;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.rect(band, band, W - band * 2, H - band * 2);
      ctx.clip('evenodd');
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-Math.PI / 4);
      var span = Math.hypot(W, H);
      var bw = u * 0.024;
      var cols = ['#c7282e', '#fdf7ea', '#1f6a45', '#fdf7ea'];
      for (var yy = -span, k = 0; yy < span; yy += bw, k++) {
        ctx.fillStyle = cols[k % 4];
        ctx.fillRect(-span, yy, span * 2, bw + 0.8);
      }
      ctx.restore();
      /* inner rule */
      ctx.strokeStyle = 'rgba(39,75,59,0.85)';
      ctx.lineWidth = Math.max(1.4, u * 0.0026);
      rr(ctx, band + u * 0.008, band + u * 0.008, W - (band + u * 0.008) * 2, H - (band + u * 0.008) * 2, u * 0.004);
      ctx.stroke();
      vignette(ctx, W, H, 0.18, '90,64,30');
    },
    cellBack: function (ctx, rect, i, L) {
      var u = Math.min(L.W, L.H);
      var c = cardFor(L, rect, u * 0.011);
      ctx.save();
      ctx.shadowColor = 'rgba(60,40,20,0.3)'; ctx.shadowBlur = u * 0.014; ctx.shadowOffsetY = u * 0.005;
      ctx.fillStyle = '#fffdf8';
      rr(ctx, c.x, c.y, c.w, c.h, u * 0.006); ctx.fill();
      ctx.restore();
    },
    decor: function (ctx, L, st) {
      var g = geo(L), W = g.W, H = g.H, u = g.u, m = g.m;
      var sw = Math.min(u * 0.155, W * 0.17), sh = sw * 1.24;
      var sx = W - Math.max(L.margin * 0.62, sw * 0.26) - sw;
      var sy = L.marginTop * 0.16;
      ctx.save();
      /* -------- postage stamp -------- */
      ctx.save();
      ctx.translate(sx + sw / 2, sy + sh / 2);
      ctx.rotate(-0.07);
      ctx.shadowColor = 'rgba(50,30,10,0.35)'; ctx.shadowBlur = u * 0.012; ctx.shadowOffsetY = u * 0.005;
      ctx.fillStyle = '#fffdf7';
      rr(ctx, -sw / 2, -sh / 2, sw, sh, 2); ctx.fill();
      ctx.shadowColor = 'transparent';
      /* perforation notches (paper colour) */
      var pr = sw * 0.042, step = sw * 0.098, t;
      ctx.fillStyle = '#f6eedc';
      for (t = step / 2; t < sw; t += step) {
        ctx.beginPath(); ctx.arc(-sw / 2 + t, -sh / 2, pr, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(-sw / 2 + t, sh / 2, pr, 0, TAU); ctx.fill();
      }
      for (t = step / 2; t < sh; t += step) {
        ctx.beginPath(); ctx.arc(-sw / 2, -sh / 2 + t, pr, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(sw / 2, -sh / 2 + t, pr, 0, TAU); ctx.fill();
      }
      /* inner frame */
      var ins = sw * 0.09;
      ctx.strokeStyle = '#274b3b';
      ctx.lineWidth = Math.max(1.4, sw * 0.018);
      ctx.strokeRect(-sw / 2 + ins, -sh / 2 + ins, sw - ins * 2, sh - ins * 2);
      /* picture: moon, snowy hill, tree */
      var cy = -sh * 0.2;
      ctx.fillStyle = '#e8b23f';
      ctx.beginPath(); ctx.arc(-sw * 0.24, cy, sw * 0.075, 0, TAU); ctx.fill();
      ctx.fillStyle = '#bfe0f6';
      ctx.beginPath();
      ctx.moveTo(-sw / 2 + ins + 2, sh / 2 - ins - 2);
      ctx.quadraticCurveTo(-sw * 0.1, sh * 0.16, sw / 2 - ins - 2, sh / 2 - ins - 2);
      ctx.closePath(); ctx.fill();
      var treeCols = ['#2f7a52', '#286c48', '#205c3c'];
      for (var tr = 0; tr < 3; tr++) {
        var ty = -sh * 0.16 + tr * sh * 0.13;
        var tw = sw * (0.15 + tr * 0.065);
        ctx.fillStyle = treeCols[tr];
        ctx.beginPath();
        ctx.moveTo(0, ty);
        ctx.lineTo(tw, ty + sh * 0.19);
        ctx.lineTo(-tw, ty + sh * 0.19);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#7a4a26';
      ctx.fillRect(-sw * 0.032, -sh * 0.16 + 3 * sh * 0.13, sw * 0.064, sh * 0.06);
      ctx.fillStyle = '#fffdf7';
      for (var sd = 0; sd < 9; sd++) {
        ctx.beginPath();
        ctx.arc(-sw * 0.34 + ((sd * 37) % 60) * sw * 0.009, -sh * 0.3 + ((sd * 53) % 40) * sh * 0.006, sw * 0.012, 0, TAU);
        ctx.fill();
      }
      /* stamp text */
      ctx.fillStyle = '#274b3b';
      ctx.font = "700 " + Math.round(sw * 0.092) + "px 'JetBrains Mono', monospace";
      CPB.drawSpaced(ctx, 'NORTH POLE', 0, sh * 0.325, sw * 0.008, 'center', 'fill');
      ctx.font = "600 " + Math.round(sw * 0.058) + "px 'JetBrains Mono', monospace";
      ctx.fillStyle = '#b1282c';
      CPB.drawSpaced(ctx, 'CHRISTMAS POST', 0, sh * 0.405, sw * 0.006, 'center', 'fill');
      ctx.restore();

      /* -------- circular postmark -------- */
      var dateParts = (st && st.dateStr ? st.dateStr : '2026.12.25').split('.');
      var shortDate = (dateParts[1] || '12') + '.' + (dateParts[2] || '25');
      var pr2 = sw * 0.36;
      ctx.save();
      ctx.translate(sx - sw * 0.34, sy + sh * 0.58);
      ctx.rotate(-0.13);
      ctx.strokeStyle = 'rgba(44,62,78,0.6)';
      ctx.fillStyle = 'rgba(44,62,78,0.62)';
      ctx.lineWidth = Math.max(1.6, pr2 * 0.05);
      ctx.beginPath(); ctx.arc(0, 0, pr2, 0, TAU); ctx.stroke();
      ctx.lineWidth = Math.max(1, pr2 * 0.025);
      ctx.beginPath(); ctx.arc(0, 0, pr2 * 0.64, 0, TAU); ctx.stroke();
      /* wavy cancellation lines */
      ctx.lineWidth = Math.max(1.4, pr2 * 0.045);
      for (var wv = 0; wv < 5; wv++) {
        var wy = -pr2 * 0.52 + wv * pr2 * 0.26;
        ctx.beginPath();
        ctx.moveTo(-pr2 * 0.78, wy);
        for (var t2 = 1; t2 <= 12; t2++) {
          ctx.lineTo(-pr2 * 0.78 - t2 * pr2 * 0.17, wy + Math.sin(t2 * 1.25 + wv * 0.7) * pr2 * 0.065);
        }
        ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, pr2, 0, TAU); ctx.fillStyle = '#f6eedc'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, pr2, 0, TAU); ctx.strokeStyle = 'rgba(44,62,78,0.62)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, pr2 * 0.64, 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(44,62,78,0.75)';
      ctx.font = "700 " + Math.round(pr2 * 0.155) + "px 'JetBrains Mono', monospace";
      CPB.drawSpaced(ctx, 'NORTH POLE', 0, -pr2 * 0.2, pr2 * 0.004, 'center', 'fill');
      ctx.font = "700 " + Math.round(pr2 * 0.42) + "px 'JetBrains Mono', monospace";
      CPB.drawSpaced(ctx, shortDate, 0, pr2 * 0.24, pr2 * 0.008, 'center', 'fill');
      ctx.font = "600 " + Math.round(pr2 * 0.155) + "px 'JetBrains Mono', monospace";
      CPB.drawSpaced(ctx, 'POST', 0, pr2 * 0.46, pr2 * 0.04, 'center', 'fill');
      /* little stars */
      CPB.starPath(ctx, -pr2 * 0.45, pr2 * 0.42, pr2 * 0.09, pr2 * 0.04, 5, 0); ctx.fill();
      CPB.starPath(ctx, pr2 * 0.45, pr2 * 0.42, pr2 * 0.09, pr2 * 0.04, 5, 0); ctx.fill();
      ctx.restore();

      /* PAR AVION tag, top-left */
      var tagW = u * 0.21, tagH = u * 0.036;
      ctx.save();
      ctx.translate(m * 0.62 + tagW / 2, m * 0.3);
      ctx.rotate(-0.03);
      ctx.fillStyle = '#274b3b';
      rr(ctx, -tagW / 2, -tagH / 2, tagW, tagH, 3); ctx.fill();
      ctx.strokeStyle = '#f4ead6'; ctx.lineWidth = Math.max(1, tagH * 0.08);
      rr(ctx, -tagW / 2 + tagH * 0.12, -tagH / 2 + tagH * 0.12, tagW - tagH * 0.24, tagH - tagH * 0.24, 2); ctx.stroke();
      ctx.fillStyle = '#f6eedc';
      ctx.font = "700 " + Math.round(tagH * 0.55) + "px 'JetBrains Mono', monospace";
      CPB.drawSpaced(ctx, 'PAR AVION', 0, tagH * 0.2, tagH * 0.18, 'center', 'fill');
      ctx.restore();

      /* footer micro text in caption zone */
      var c = L.caption;
      ctx.fillStyle = 'rgba(177,40,44,0.9)';
      ctx.font = "600 " + Math.round(c.h * 0.075) + "px 'JetBrains Mono', monospace";
      CPB.drawSpaced(ctx, '★  NORTH POLE POST  ·  AIR MAIL  ★', W / 2, c.y + c.h * 0.935, c.h * 0.014, 'center', 'fill');
      ctx.restore();
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      ctx.save();
      ctx.strokeStyle = 'rgba(39,75,59,0.9)';
      ctx.lineWidth = Math.max(1.4, u * 0.0028);
      rr(ctx, rect.x, rect.y, rect.w, rect.h, radius); ctx.stroke();
      ctx.restore();
    },
    cap: function () { return { color: '#20372c', sub: '#b1282c', spacing: 0.05, size: 0.29, yFrac: 0.42, dateScale: 0.42, dateSpacing: 0.24 }; }
  });

  /* ---------- 08. 산타 익스프레스 티켓 ---------- */
  FRAMES.push({
    id: 'ticket', name: '산타 익스프레스 티켓', num: '08', defaultFont: 'mono',
    bg: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H);
      var g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#241612'); g.addColorStop(0.5, '#1a100e'); g.addColorStop(1, '#120b0a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      /* soft diagonal sheen */
      var sg = ctx.createLinearGradient(0, 0, W, H * 0.5);
      sg.addColorStop(0.3, 'rgba(255,214,140,0)');
      sg.addColorStop(0.48, 'rgba(255,214,140,0.07)');
      sg.addColorStop(0.62, 'rgba(255,214,140,0)');
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.1, 14, 'overlay');
      vignette(ctx, W, H, 0.5, '6,3,2');
    },
    cellBack: function (ctx, rect, i, L) {
      if (!L.card) return;
      ctxGlobal = ctx;
      polaCardOnly(L, rect, '#f4e9d3', 6, 0.42);
    },
    decor: function (ctx, L) {
      var g = geo(L), W = g.W, H = g.H, u = g.u, m = g.m;
      ctx.save();
      /* outer double gold frame */
      ctx.strokeStyle = gold(ctx, 0, 0, W, H);
      ctx.lineWidth = Math.max(2.4, u * 0.0054);
      ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = u * 0.012; ctx.shadowOffsetY = u * 0.004;
      rr(ctx, m * 0.3, m * 0.3, W - m * 0.6, H - m * 0.6, u * 0.024); ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = Math.max(1, u * 0.0018);
      rr(ctx, m * 0.62, m * 0.62, W - m * 1.24, H - m * 1.24, u * 0.016); ctx.stroke();
      /* vertical tear lines + notches on both sides */
      var tx = [m * 0.92, W - m * 0.92];
      tx.forEach(function (x) {
        ctx.strokeStyle = 'rgba(231,193,122,0.85)';
        ctx.lineWidth = Math.max(1.4, u * 0.0026);
        ctx.setLineDash([u * 0.016, u * 0.011]);
        ctx.beginPath(); ctx.moveTo(x, m * 0.3); ctx.lineTo(x, H - m * 0.3); ctx.stroke();
        ctx.setLineDash([]);
        [m * 0.3, H - m * 0.3].forEach(function (y) {
          ctx.fillStyle = '#1a100e';
          ctx.beginPath(); ctx.arc(x, y, u * 0.014, 0, TAU); ctx.fill();
          ctx.strokeStyle = gold(ctx, x - u * 0.02, y - u * 0.02, x + u * 0.02, y + u * 0.02);
          ctx.lineWidth = Math.max(1.4, u * 0.003);
          ctx.beginPath(); ctx.arc(x, y, u * 0.014, 0, TAU); ctx.stroke();
        });
      });
      /* top banner: SANTA EXPRESS */
      var bs = m * 0.4;
      ctx.font = "700 " + bs + "px 'Bodoni Moda', 'Hahmlet', Georgia, serif";
      ctx.fillStyle = gold(ctx, 0, m * 0.1, W, m);
      ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = u * 0.01; ctx.shadowOffsetY = u * 0.003;
      CPB.drawSpaced(ctx, 'SANTA EXPRESS', W / 2, m * 0.78, bs * 0.3, 'center', 'fill');
      ctx.shadowColor = 'transparent';
      CPB.starPath(ctx, W / 2 - CPB.spacedWidth(ctx, 'SANTA EXPRESS', bs * 0.3) / 2 - bs * 0.6, m * 0.78 - bs * 0.34, bs * 0.3, bs * 0.12, 5, 0); ctx.fill();
      CPB.starPath(ctx, W / 2 + CPB.spacedWidth(ctx, 'SANTA EXPRESS', bs * 0.3) / 2 + bs * 0.6, m * 0.78 - bs * 0.34, bs * 0.3, bs * 0.12, 5, 0); ctx.fill();

      /* gold corner brackets */
      var bl = u * 0.05, bo = u * 0.008;
      ctx.strokeStyle = gold(ctx, 0, 0, u, u);
      ctx.lineWidth = Math.max(2, u * 0.0046);
      ctx.lineCap = 'square';
      [[m * 0.3, m * 0.3, 1, 1], [W - m * 0.3, m * 0.3, -1, 1], [m * 0.3, H - m * 0.3, 1, -1], [W - m * 0.3, H - m * 0.3, -1, -1]].forEach(function (k) {
        var cx = k[0] + k[2] * bo, cy = k[1] + k[3] * bo, dx = k[2], dy = k[3];
        ctx.beginPath();
        ctx.moveTo(cx + dx * bl, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * bl);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + dx * bl * 0.62, cy + dy * bo); ctx.lineTo(cx + dx * bo, cy + dy * bo); ctx.lineTo(cx + dx * bo, cy + dy * bl * 0.62);
        ctx.stroke();
      });

      /* caption zone: perforation, EXPRESS 12.25, barcode */
      var c = L.caption;
      var py = c.y + c.h * 0.66;
      ctx.strokeStyle = 'rgba(231,193,122,0.7)';
      ctx.lineWidth = Math.max(1.4, u * 0.0024);
      ctx.setLineDash([u * 0.014, u * 0.01]);
      ctx.beginPath(); ctx.moveTo(c.x + c.w * 0.06, py); ctx.lineTo(c.x + c.w * 0.94, py); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = gold(ctx, c.x, py, c.x + c.w, py);
      ctx.font = "700 " + Math.round(c.h * 0.12) + "px 'JetBrains Mono', monospace";
      CPB.drawSpaced(ctx, 'EXPRESS 12.25', W / 2, c.y + c.h * 0.79, c.h * 0.026, 'center', 'fill');
      barcode(ctx, W / 2 - c.w * 0.26, c.y + c.h * 0.825, c.w * 0.52, c.h * 0.14, 1225, '#e7c17a');
      ctx.restore();
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      ctx.save();
      ctx.strokeStyle = gold(ctx, rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
      ctx.lineWidth = Math.max(1.8, u * 0.0042);
      rr(ctx, rect.x, rect.y, rect.w, rect.h, radius); ctx.stroke();
      /* corner brackets outside */
      var t = u * 0.03, o = u * 0.009;
      ctx.lineWidth = Math.max(2, u * 0.0036);
      ctx.lineCap = 'square';
      [[rect.x - o, rect.y - o, 1, 1], [rect.x + rect.w + o, rect.y - o, -1, 1], [rect.x - o, rect.y + rect.h + o, 1, -1], [rect.x + rect.w + o, rect.y + rect.h + o, -1, -1]].forEach(function (cn) {
        ctx.beginPath();
        ctx.moveTo(cn[0] + t * cn[2], cn[1]); ctx.lineTo(cn[0], cn[1]); ctx.lineTo(cn[0], cn[1] + t * cn[3]);
        ctx.stroke();
      });
      ctx.restore();
    },
    cap: function () { return { color: '#f3d998', sub: '#caa25b', spacing: 0.16, size: 0.3, yFrac: 0.33, dateScale: 0.42, dateGap: -0.058, dateSpacing: 0.34 }; }
  });

  /* ---------- 09. 슈가 플럼 핑크 ---------- */
  FRAMES.push({
    id: 'sugarplum', name: '슈가 플럼 핑크', num: '09', defaultFont: 'serif',
    bg: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H);
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#fcebf0'); g.addColorStop(0.5, '#f2d0dd'); g.addColorStop(1, '#d9a8c0');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var rg = ctx.createRadialGradient(W * 0.24, H * 0.1, 10, W * 0.24, H * 0.1, Math.max(W, H) * 0.5);
      rg.addColorStop(0, 'rgba(255,255,255,0.7)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      /* tiny pearl polka dots */
      var step = u * 0.085;
      for (var y = step * 0.5, r = 0; y < H; y += step, r++) {
        for (var x = (r % 2 ? step : step * 0.5); x < W; x += step) {
          ctx.fillStyle = 'rgba(255,255,255,0.34)';
          ctx.beginPath(); ctx.arc(x, y, u * 0.0065, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.beginPath(); ctx.arc(x - u * 0.0018, y - u * 0.002, u * 0.0026, 0, TAU); ctx.fill();
        }
      }
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.05, 16, 'overlay');
      vignette(ctx, W, H, 0.3, '110,40,72');
    },
    cellBack: function (ctx, rect, i, L) {
      var u = Math.min(L.W, L.H);
      var c = cardFor(L, rect, u * 0.017);
      ctx.save();
      ctx.shadowColor = 'rgba(110,40,72,0.3)'; ctx.shadowBlur = u * 0.018; ctx.shadowOffsetY = u * 0.007;
      ctx.fillStyle = '#fff8f9';
      rr(ctx, c.x, c.y, c.w, c.h, Math.max(6, u * 0.022)); ctx.fill();
      ctx.restore();
    },
    decor: function (ctx, L) {
      var g = geo(L), W = g.W, H = g.H, u = g.u, m = g.m;
      ctx.save();
      /* rose gold double frame */
      ctx.strokeStyle = CPB.roseGoldGrad(ctx, 0, 0, W, H);
      ctx.lineWidth = Math.max(2.4, u * 0.006);
      ctx.shadowColor = 'rgba(255,255,255,0.7)'; ctx.shadowBlur = u * 0.008;
      rr(ctx, m * 0.42, m * 0.42, W - m * 0.84, H - m * 0.84, u * 0.03); ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = Math.max(1, u * 0.0022);
      rr(ctx, m * 0.74, m * 0.74, W - m * 1.48, H - m * 1.48, u * 0.024); ctx.stroke();
      /* pearls along the outer frame */
      var pr = u * 0.0085;
      var gapP = u * 0.076;
      var x, y;
      for (x = m * 0.42 + u * 0.06; x < W - m * 0.42 - u * 0.04; x += gapP) {
        pearl(ctx, x, m * 0.42, pr);
        pearl(ctx, x, H - m * 0.42, pr);
      }
      for (y = m * 0.42 + u * 0.06 + gapP; y < H - m * 0.42 - u * 0.06; y += gapP) {
        pearl(ctx, m * 0.42, y, pr);
        pearl(ctx, W - m * 0.42, y, pr);
      }
      /* satin ribbon bow top-left, tails along the top */
      ctx.save();
      ctx.translate(m * 1.1, m * 0.92);
      ctx.scale(u * 0.00082, u * 0.00082);
      ctx.rotate(-0.12);
      /* flowing tails */
      var tg = CPB.roseGoldGrad(ctx, -20, 0, 380, 40);
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(8, 6); ctx.bezierCurveTo(90, -24, 220, -20, 360, 10);
      ctx.lineTo(356, 34); ctx.bezierCurveTo(224, 6, 100, 4, 14, 30); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(14, 12); ctx.bezierCurveTo(100, -12, 220, -10, 350, 14);
      ctx.lineTo(348, 20); ctx.bezierCurveTo(220, -4, 100, -6, 14, 19); ctx.closePath(); ctx.fill();
      /* bow loops */
      var colA = '#f9d6cc', colB = '#c88d80';
      var lg = ctx.createLinearGradient(-90, -40, 90, 44);
      lg.addColorStop(0, colA); lg.addColorStop(0.5, colB); lg.addColorStop(1, colA);
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(0, 2); ctx.bezierCurveTo(-28, -50, -94, -46, -88, 4);
      ctx.bezierCurveTo(-84, 42, -28, 36, 0, 14); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 2); ctx.bezierCurveTo(28, -50, 94, -46, 88, 4);
      ctx.bezierCurveTo(84, 42, 28, 36, 0, 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(110,40,60,0.18)';
      ctx.beginPath(); ctx.ellipse(-46, 8, 20, 12, -0.2, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(46, 8, 20, 12, 0.2, 0, TAU); ctx.fill();
      var kg = ctx.createRadialGradient(-5, -6, 2, 0, 4, 24);
      kg.addColorStop(0, '#ffffff'); kg.addColorStop(0.4, colA); kg.addColorStop(1, colB);
      ctx.fillStyle = kg;
      rr(ctx, -17, -13, 34, 34, 11); ctx.fill();
      ctx.restore();
      /* hearts & snowflakes & sparkles */
      var hg = CPB.roseGoldGrad(ctx, 0, 0, u, u);
      [[W - m * 1.2, m * 0.95, u * 0.032, 0.25], [W - m * 1.9, m * 0.62, u * 0.02, -0.2], [m * 0.72, H * 0.52, u * 0.022, -0.15], [W - m * 0.72, H * 0.33, u * 0.026, 0.2], [W - m * 1.1, H - m * 0.9, u * 0.03, 0.15], [m * 1.15, H - m * 0.95, u * 0.024, -0.2]].forEach(function (h) {
        drawHeart(ctx, h[0], h[1], h[2], h[3], hg);
      });
      [[W * 0.5, m * 0.5, u * 0.022], [m * 1.05, H * 0.68, u * 0.02], [W - m * 1.05, H * 0.66, u * 0.02], [W * 0.3, L.caption.y + L.caption.h * 0.1, u * 0.016], [W * 0.72, L.caption.y + L.caption.h * 0.86, u * 0.016]].forEach(function (f) {
        CPB.snowflake(ctx, f[0], f[1], f[2], '#ffffff', 0.9, Math.max(1.2, u * 0.002));
      });
      var rnd = CPB.mulberry32(909);
      for (var i = 0; i < 30; i++) CPB.sparkle4(ctx, rnd() * W, rnd() * H, u * (0.004 + rnd() * 0.007), '#fff6f2', 0.5 + rnd() * 0.45);
      /* caption divider: line + heart */
      var c = L.caption, ly = c.y + c.h * 0.03;
      ctx.fillStyle = CPB.roseGoldGrad(ctx, c.x, 0, c.x + c.w, 0);
      ringDivider(ctx, W / 2, ly, c.w * 0.3, Math.max(1.6, u * 0.003), ctx.fillStyle, u * 0.032);
      drawHeart(ctx, W / 2, ly, u * 0.024, 0, hg);
      ctx.restore();
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      ctx.save();
      ctx.strokeStyle = CPB.roseGoldGrad(ctx, rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
      ctx.lineWidth = Math.max(2, u * 0.006);
      rr(ctx, rect.x, rect.y, rect.w, rect.h, radius); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = Math.max(1, u * 0.002);
      var ins = u * 0.011;
      rr(ctx, rect.x - ins, rect.y - ins, rect.w + ins * 2, rect.h + ins * 2, (radius || 0) + ins * 0.6); ctx.stroke();
      ctx.restore();
    },
    cap: function () { return { color: '#6b2a47', sub: '#a8697a', spacing: 0.12, size: 0.3, yFrac: 0.46, shadow: 'rgba(255,255,255,0.6)' }; }
  });

  /* ---------- 10. 웜 크래프트 종이 ---------- */
  FRAMES.push({
    id: 'kraft', name: '웜 크래프트 종이', num: '10', defaultFont: 'hand',
    bg: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H);
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#d4ad78'); g.addColorStop(0.5, '#c69c64'); g.addColorStop(1, '#b88c55');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var rnd = CPB.mulberry32(1010);
      ctx.lineCap = 'round';
      for (var i = 0; i < 560; i++) {
        var x = rnd() * W, y = rnd() * H, a = rnd() * Math.PI, len = 8 + rnd() * 30;
        ctx.strokeStyle = rnd() > 0.5 ? 'rgba(255,240,210,0.10)' : 'rgba(90,60,30,0.12)';
        ctx.lineWidth = 0.8 + rnd() * 1.2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
      }
      for (var b = 0; b < 24; b++) {
        var bx = rnd() * W, by = rnd() * H, br = u * (0.02 + rnd() * 0.05);
        var bg2 = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        bg2.addColorStop(0, 'rgba(120,80,40,0.10)'); bg2.addColorStop(1, 'rgba(120,80,40,0)');
        ctx.fillStyle = bg2; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill();
      }
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.12, 18, 'overlay');
      vignette(ctx, W, H, 0.36, '70,40,14');
    },
    cellBack: function (ctx, rect, i, L) {
      var u = Math.min(L.W, L.H);
      var c = cardFor(L, rect, u * 0.022);
      ctx.save();
      ctx.shadowColor = 'rgba(60,32,10,0.42)'; ctx.shadowBlur = u * 0.02; ctx.shadowOffsetY = u * 0.008;
      ctx.fillStyle = '#fbf6ea';
      rr(ctx, c.x, c.y, c.w, c.h, 3); ctx.fill();
      ctx.restore();
      /* soft inner edge */
      ctx.save();
      ctx.strokeStyle = 'rgba(150,110,60,0.35)'; ctx.lineWidth = Math.max(1, u * 0.002);
      rr(ctx, c.x + 1, c.y + 1, c.w - 2, c.h - 2, 3); ctx.stroke();
      ctx.restore();
    },
    decor: function (ctx, L) {
      var g = geo(L), W = g.W, H = g.H, u = g.u, m = g.m;
      var c = L.caption;
      ctx.save();
      /* masking tapes pinned at the top corners */
      var tapeW = u * 0.17, tapeH = u * 0.046;
      drawTape(ctx, m * 0.62, L.marginTop * 0.42, tapeW, tapeH, -0.62, 'rgba(246,236,206,0.8)');
      drawTape(ctx, W - m * 0.62, L.marginTop * 0.42, tapeW, tapeH, 0.62, 'rgba(246,236,206,0.8)');
      /* handwritten ho ho ho centred in the top margin */
      var hohoSz = Math.round(Math.min(L.marginTop * 0.46, u * 0.042));
      ctx.save();
      ctx.translate(W / 2, L.marginTop * 0.68);
      ctx.rotate(-0.03);
      ctx.font = "700 " + hohoSz + "px 'Gaegu', 'Nanum Pen', cursive";
      ctx.fillStyle = 'rgba(179,56,44,0.92)';
      CPB.drawSpaced(ctx, 'ho ho ho', 0, 0, hohoSz * 0.1, 'center', 'fill');
      ctx.strokeStyle = 'rgba(61,107,69,0.85)'; ctx.lineWidth = Math.max(2, u * 0.004); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-hohoSz * 1.15, hohoSz * 0.28); ctx.quadraticCurveTo(0, hohoSz * 0.5, hohoSz * 1.2, hohoSz * 0.24); ctx.stroke();
      ctx.restore();
      /* doodles on photo corners (scrapbook feel) */
      var cn = L.cells[0];
      doodleStar(ctx, cn.x + cn.w - u * 0.055, cn.y + u * 0.062, u * 0.036, 0.3, '#4a2f1e', Math.max(2.4, u * 0.0052), 21);
      doodleStar(ctx, cn.x + u * 0.062, cn.y + cn.h - u * 0.065, u * 0.026, -0.2, '#b3382c', Math.max(2, u * 0.0044), 22);
      var ln = L.cells[L.cells.length - 1];
      doodleStar(ctx, ln.x + ln.w - u * 0.06, ln.y + ln.h - u * 0.07, u * 0.03, 0.5, '#3d6b45', Math.max(2.2, u * 0.0048), 23);
      doodleStar(ctx, ln.x + u * 0.058, ln.y + u * 0.062, u * 0.024, -0.4, '#4a2f1e', Math.max(2, u * 0.0042), 24);
      /* doodle tree + star flanking the caption */
      doodleTree(ctx, c.x + u * 0.058, c.y + c.h * 0.46, u * 0.055, '#3d6b45', 31);
      doodleStar(ctx, c.x + c.w - u * 0.06, c.y + c.h * 0.42, u * 0.036, 0.2, '#b3382c', Math.max(2.4, u * 0.005), 32);
      /* curly arrow pointing to caption */
      ctx.save();
      ctx.strokeStyle = 'rgba(74,47,30,0.8)'; ctx.lineWidth = Math.max(2, u * 0.0038); ctx.lineCap = 'round';
      var ax = c.x + c.w - u * 0.1, ay = c.y + c.h * 0.74;
      ctx.beginPath();
      ctx.moveTo(ax + u * 0.02, ay + u * 0.02);
      ctx.quadraticCurveTo(ax - u * 0.03, ay - u * 0.04, ax - u * 0.07, ay + u * 0.005);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ax - u * 0.07, ay + u * 0.005); ctx.lineTo(ax - u * 0.05, ay - u * 0.02);
      ctx.moveTo(ax - u * 0.07, ay + u * 0.005); ctx.lineTo(ax - u * 0.045, ay + u * 0.02);
      ctx.stroke();
      ctx.restore();
      /* small snowflakes drawn in pencil */
      [[W * 0.2, c.y + c.h * 0.76, u * 0.016], [W * 0.8, c.y + c.h * 0.2, u * 0.014]].forEach(function (f) {
        CPB.snowflake(ctx, f[0], f[1], f[2], 'rgba(74,47,30,0.6)', 0.9, Math.max(1.4, u * 0.0026));
      });
      ctx.restore();
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      ctx.save();
      ctx.strokeStyle = 'rgba(90,58,32,0.5)';
      ctx.lineWidth = Math.max(1.4, u * 0.0026);
      rr(ctx, rect.x, rect.y, rect.w, rect.h, radius); ctx.stroke();
      /* masking tape across the top edge of each photo */
      var rot = (i % 2 === 0) ? -0.045 : 0.05;
      drawTape(ctx, rect.x + rect.w * (0.5 + (i % 2 ? 0.08 : -0.06)), rect.y - u * 0.008, Math.min(rect.w * 0.42, u * 0.24), u * 0.062, rot, 'rgba(244,232,198,0.84)');
      ctx.restore();
    },
    cap: function () { return { color: '#40291a', sub: '#7c4a2a', spacing: 0.0, size: 0.36, yFrac: 0.48, maxW: 0.7 }; }
  });

  /* ---------- 11. 레트로 필름 1995 ---------- */
  FRAMES.push({
    id: 'retro-film', name: '레트로 필름 1995', num: '11', defaultFont: 'mono',
    bg: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H);
      ctx.fillStyle = '#0c0c0d'; ctx.fillRect(0, 0, W, H);
      /* faint glossy sheen */
      var g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, 'rgba(255,255,255,0.05)');
      g.addColorStop(0.35, 'rgba(255,255,255,0)');
      g.addColorStop(0.7, 'rgba(255,255,255,0.03)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      /* light leaks */
      var lg1 = ctx.createRadialGradient(W * 0.92, 0, 0, W * 0.92, 0, u * 0.5);
      lg1.addColorStop(0, 'rgba(255,120,40,0.32)'); lg1.addColorStop(0.5, 'rgba(255,80,30,0.1)'); lg1.addColorStop(1, 'rgba(255,80,30,0)');
      ctx.fillStyle = lg1; ctx.fillRect(0, 0, W, u * 0.6);
      var lg2 = ctx.createRadialGradient(0, H, 0, 0, H, u * 0.45);
      lg2.addColorStop(0, 'rgba(255,140,50,0.22)'); lg2.addColorStop(1, 'rgba(255,140,50,0)');
      ctx.fillStyle = lg2; ctx.fillRect(0, H - u * 0.5, W, u * 0.5);
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.07, 19, 'overlay');
    },
    cellBack: function (ctx, rect, i, L) {
      if (!L.card) return;
      ctxGlobal = ctx;
      polaCardOnly(L, rect, '#e9e2d0', 4, 0.5);
    },
    decor: function (ctx, L) {
      var g = geo(L), W = g.W, H = g.H, u = g.u, m = g.m;
      ctx.save();
      /* sprocket holes: left & right columns */
      var hw = m * 0.52, hh = hw * 0.74, xl = m * 0.22, xr = W - m * 0.22 - hw;
      var pitch = hh * 1.92;
      var y0 = m * 0.26;
      var count = Math.floor((H - y0 * 2) / pitch);
      var startY = (H - count * pitch) / 2 + (pitch - hh) / 2;
      for (var i = 0; i < count; i++) {
        var yy = startY + i * pitch;
        [xl, xr].forEach(function (x) {
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          rr(ctx, x + 1.5, yy + 1.5, hw, hh, hh * 0.22); ctx.fill();
          var sg = ctx.createLinearGradient(x, yy, x, yy + hh);
          sg.addColorStop(0, '#fbf6e8'); sg.addColorStop(1, '#d9d2bf');
          ctx.fillStyle = sg;
          rr(ctx, x, yy, hw, hh, hh * 0.22); ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = Math.max(1, u * 0.0016);
          rr(ctx, x, yy, hw, hh, hh * 0.22); ctx.stroke();
        });
      }
      /* film edge print & frame numbers */
      ctx.fillStyle = 'rgba(240,232,212,0.4)';
      ctx.font = "600 " + Math.round(u * 0.016) + "px 'JetBrains Mono', monospace";
      var nums = ['12', '12A', '13', '13A'];
      L.cells.forEach(function (c2, idx) {
        ctx.save();
        ctx.translate(xl + hw / 2, c2.y + c2.h / 2);
        ctx.rotate(-Math.PI / 2);
        var nm = '▸ ' + nums[idx % nums.length];
        ctx.globalAlpha = 0.55;
        CPB.drawSpaced(ctx, nm, 0, 0, u * 0.012, 'center', 'fill');
        ctx.restore();
        ctx.save();
        ctx.translate(xr + hw / 2, c2.y + c2.h / 2);
        ctx.rotate(Math.PI / 2);
        ctx.globalAlpha = 0.55;
        CPB.drawSpaced(ctx, 'KODAK 400', 0, 0, u * 0.012, 'center', 'fill');
        ctx.restore();
      });
      ctx.globalAlpha = 1;
      /* thin cream frame line around the whole print */
      ctx.strokeStyle = 'rgba(238,230,210,0.35)';
      ctx.lineWidth = Math.max(1.2, u * 0.0022);
      rr(ctx, xl - u * 0.012, y0 - u * 0.012, W - (xl - u * 0.012) * 2, H - (y0 - u * 0.012) * 2, u * 0.006); ctx.stroke();
      /* caption divider */
      var c = L.caption;
      ctx.fillStyle = 'rgba(240,232,212,0.6)';
      ringDivider(ctx, W / 2, c.y + c.h * 0.02, c.w * 0.3, Math.max(1.4, u * 0.0022), ctx.fillStyle, u * 0.03);
      /* micro text bottom-left */
      ctx.fillStyle = 'rgba(255,139,61,0.85)';
      ctx.font = "600 " + Math.round(c.h * 0.095) + "px 'JetBrains Mono', monospace";
      CPB.drawSpaced(ctx, 'FILM 400', c.x + u * 0.01, c.y + c.h * 0.92, c.h * 0.02, 'left', 'fill');
      /* film grain over the whole print */
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.1, 20, 'overlay');
      ctx.restore();
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      ctx.save();
      ctx.strokeStyle = 'rgba(236,228,208,0.85)';
      ctx.lineWidth = Math.max(1.8, u * 0.0036);
      rr(ctx, rect.x, rect.y, rect.w, rect.h, radius); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = Math.max(1.4, u * 0.003);
      var o = u * 0.007;
      rr(ctx, rect.x - o, rect.y - o, rect.w + o * 2, rect.h + o * 2, (radius || 0) + o); ctx.stroke();
      ctx.restore();
    },
    cap: function () { return { color: '#f2e8d2', sub: '#ff8b3d', spacing: 0.1, size: 0.29, yFrac: 0.42, dateStyle: 'led', maxW: 0.86 }; }
  });

  /* ---------- 12. 실버 갈라 파티 ---------- */
  FRAMES.push({
    id: 'gala', name: '실버 갈라 파티', num: '12', defaultFont: 'serif',
    bg: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H), m = Math.min(L.margin, L.marginTop);
      var g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#1d1f27'); g.addColorStop(0.5, '#121319'); g.addColorStop(1, '#0b0c10');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      /* mirror-ball light rays fanning from the top-centre */
      var bx = W / 2, by = L.marginTop * 0.55;
      var rayCol = 'rgba(220,228,242,0.085)';
      for (var i = 0; i < 11; i++) {
        var a = Math.PI * (0.12 + i * 0.076);
        var spread = 0.045;
        var len = Math.max(W, H) * 1.05;
        var rg = ctx.createLinearGradient(bx, by, bx + Math.cos(a) * len, by + Math.sin(a) * len);
        rg.addColorStop(0, 'rgba(225,232,246,0.16)');
        rg.addColorStop(0.55, 'rgba(200,210,228,0.045)');
        rg.addColorStop(1, 'rgba(200,210,228,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a - spread) * len, by + Math.sin(a - spread) * len);
        ctx.lineTo(bx + Math.cos(a + spread) * len, by + Math.sin(a + spread) * len);
        ctx.closePath();
        ctx.fill();
      }
      /* diagonal metallic sheen */
      var sg = ctx.createLinearGradient(0, 0, W, H * 0.6);
      sg.addColorStop(0.25, 'rgba(255,255,255,0)');
      sg.addColorStop(0.42, 'rgba(255,255,255,0.05)');
      sg.addColorStop(0.52, 'rgba(255,255,255,0.01)');
      sg.addColorStop(0.66, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.09, 22, 'overlay');
      vignette(ctx, W, H, 0.55, '2,3,6');
    },
    cellBack: function (ctx, rect, i, L) {
      if (!L.card) return;
      ctxGlobal = ctx;
      polaCardOnly(L, rect, '#191b22', 5, 0.55);
    },
    decor: function (ctx, L) {
      var g = geo(L), W = g.W, H = g.H, u = g.u, m = g.m;
      ctx.save();
      /* mirror ball */
      var br = Math.min(L.marginTop * 0.42, u * 0.042), bx = W / 2, by = L.marginTop * 0.55;
      var glow = ctx.createRadialGradient(bx, by, 0, bx, by, br * 3.4);
      glow.addColorStop(0, 'rgba(220,228,246,0.4)'); glow.addColorStop(1, 'rgba(220,228,246,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(bx, by, br * 3.4, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(190,198,214,0.7)'; ctx.lineWidth = Math.max(1.4, u * 0.0026);
      ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx, by - br); ctx.stroke();
      ctx.save();
      ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.clip();
      var mg = ctx.createRadialGradient(bx - br * 0.35, by - br * 0.4, br * 0.06, bx, by, br * 1.05);
      mg.addColorStop(0, '#ffffff'); mg.addColorStop(0.32, '#cfd6e3'); mg.addColorStop(0.7, '#7d8598'); mg.addColorStop(1, '#333845');
      ctx.fillStyle = mg; ctx.fillRect(bx - br, by - br, br * 2, br * 2);
      /* tile grid */
      ctx.strokeStyle = 'rgba(30,34,44,0.5)'; ctx.lineWidth = Math.max(1, br * 0.035);
      for (var la = -60; la <= 60; la += 20) {
        var rad = (la * Math.PI) / 180;
        ctx.beginPath(); ctx.ellipse(bx, by, Math.abs(Math.sin(rad)) * br, br, 0, 0, TAU); ctx.stroke();
      }
      for (var lo = -3; lo <= 3; lo++) {
        var ly = by + (lo / 3.6) * br;
        var half = Math.sqrt(Math.max(0, br * br - (ly - by) * (ly - by)));
        ctx.beginPath(); ctx.moveTo(bx - half, ly); ctx.lineTo(bx + half, ly); ctx.stroke();
      }
      /* glints */
      var rnd = CPB.mulberry32(1212);
      for (var gl = 0; gl < 14; gl++) {
        var ga = rnd() * TAU, gd = rnd() * br * 0.85;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + rnd() * 0.5) + ')';
        ctx.beginPath(); ctx.arc(bx + Math.cos(ga) * gd, by + Math.sin(ga) * gd, br * (0.05 + rnd() * 0.07), 0, TAU); ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = '#d8b46a';
      rr(ctx, bx - br * 0.34, by - br - br * 0.16, br * 0.68, br * 0.2, br * 0.06); ctx.fill();

      /* silver double frame */
      ctx.strokeStyle = CPB.silverGrad(ctx, 0, 0, W, H);
      ctx.lineWidth = Math.max(2.2, u * 0.0052);
      ctx.shadowColor = 'rgba(210,220,240,0.35)'; ctx.shadowBlur = u * 0.012;
      rr(ctx, m * 0.34, m * 0.34, W - m * 0.68, H - m * 0.68, u * 0.008); ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = Math.max(1, u * 0.0018);
      rr(ctx, m * 0.62, m * 0.62, W - m * 1.24, H - m * 1.24, u * 0.005); ctx.stroke();
      /* art-deco corner brackets */
      ctx.strokeStyle = CPB.silverGrad(ctx, 0, 0, u, u);
      ctx.lineWidth = Math.max(1.8, u * 0.0036);
      ctx.lineCap = 'square';
      [[m * 0.34, m * 0.34, 1, 1], [W - m * 0.34, m * 0.34, -1, 1], [m * 0.34, H - m * 0.34, 1, -1], [W - m * 0.34, H - m * 0.34, -1, -1]].forEach(function (k) {
        var cx = k[0] + k[2] * u * 0.012, cy = k[1] + k[3] * u * 0.012, dx = k[2], dy = k[3];
        var l1 = u * 0.07, l2 = u * 0.045;
        ctx.beginPath(); ctx.moveTo(cx + dx * l1, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * l1); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + dx * l2, cy + dy * u * 0.014); ctx.lineTo(cx + dx * u * 0.014, cy + dy * u * 0.014); ctx.lineTo(cx + dx * u * 0.014, cy + dy * l2); ctx.stroke();
      });

      /* HOLIDAY PARTY 2026 */
      var c = L.caption;
      var hs = Math.round(c.h * 0.125);
      ctx.font = "600 " + hs + "px 'Bodoni Moda', 'Hahmlet', Georgia, serif";
      ctx.fillStyle = CPB.silverGrad(ctx, c.x, 0, c.x + c.w, 0);
      var hw2 = CPB.drawSpaced(ctx, 'HOLIDAY PARTY 2026', W / 2, c.y + c.h * 0.17, hs * 0.52, 'center', 'fill');
      ctx.fillStyle = 'rgba(214,220,232,0.65)';
      ringDivider(ctx, W / 2, c.y + c.h * 0.17 - hs * 0.32, hw2 / 2 + u * 0.09, Math.max(1.4, u * 0.0022), ctx.fillStyle, hw2 / 2 + u * 0.012);
      /* sparkles */
      var rnd2 = CPB.mulberry32(1313);
      for (var s = 0; s < 34; s++) {
        var sx = rnd2() * W, sy = rnd2() * H, sr = u * (0.006 + rnd2() * 0.014);
        CPB.sparkle4(ctx, sx, sy, sr, rnd2() > 0.3 ? '#f2f5fa' : '#c9d2e3', 0.4 + rnd2() * 0.55);
      }
      ctx.restore();
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      ctx.save();
      ctx.strokeStyle = CPB.silverGrad(ctx, rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
      ctx.lineWidth = Math.max(2, u * 0.005);
      ctx.shadowColor = 'rgba(210,220,240,0.4)'; ctx.shadowBlur = u * 0.01;
      rr(ctx, rect.x, rect.y, rect.w, rect.h, radius); ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(18,20,26,0.85)';
      ctx.lineWidth = Math.max(1.4, u * 0.0028);
      var ins = u * 0.0075;
      rr(ctx, rect.x + ins, rect.y + ins, rect.w - ins * 2, rect.h - ins * 2, Math.max(0, (radius || 0) - ins)); ctx.stroke();
      ctx.restore();
    },
    cap: function () { return { color: '#eef0f5', sub: '#b9bfca', spacing: 0.22, size: 0.3, yFrac: 0.52, dateScale: 0.36, dateGap: -0.055, shadow: 'rgba(190,205,235,0.35)' }; }
  });

  /* =====================================================================
     12 TREND FRAMES — 2026 photobooth / magazine / y2k mood
     절제된 컬러 · 얇은 헤어라인 · 넉넉한 여백 · 감각적 타이포그래피
     ===================================================================== */
  var TREND_FRAMES = [];
  var TF = {
    sans: "'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif",
    serif: "'Bodoni Moda', 'Hahmlet', Georgia, serif",
    mono: "'JetBrains Mono', ui-monospace, monospace",
    hand: "'Gaegu', 'Nanum Pen', cursive"
  };

  function tHair(ctx, x1, y1, x2, y2, color, lw) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  }
  function tRect(ctx, x, y, w, h, r, color, lw) {
    rr(ctx, x, y, w, h, r);
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = lw;
    ctx.stroke();
    ctx.restore();
  }
  function tText(ctx, text, x, y, o) {
    ctx.save();
    ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    ctx.font = (o.style ? o.style + ' ' : '') + (o.weight || 600) + ' ' + Math.round(o.size) + 'px ' + o.font;
    ctx.fillStyle = o.color || '#222222';
    ctx.textBaseline = 'alphabetic';
    if (o.spacing) {
      CPB.drawSpaced(ctx, text, x, y, o.size * o.spacing, o.align || 'left', o.mode || 'fill');
    } else {
      ctx.textAlign = o.align || 'left';
      ctx.fillText(text, x, y);
    }
    ctx.restore();
  }
  function tPlus(ctx, x, y, s, color, lw) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); ctx.stroke();
    ctx.restore();
  }
  function tDots(ctx, x, y, w, h, gap, r, color) {
    ctx.save(); ctx.fillStyle = color;
    var row = 0;
    for (var yy = y; yy <= y + h; yy += gap, row++) {
      for (var xx = x + (row % 2 ? gap / 2 : 0); xx <= x + w; xx += gap) {
        ctx.beginPath(); ctx.arc(xx, yy, r, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }
  function tGingham(ctx, x, y, w, h, cell, col) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = col;
    var n;
    for (n = 0; n * cell <= w + cell; n++) ctx.fillRect(x + n * cell, y, cell / 2, h);
    for (n = 0; n * cell <= h + cell; n++) ctx.fillRect(x, y + n * cell, w, cell / 2);
    ctx.restore();
  }
  function tBow(ctx, cx, cy, s, rot, color, lw) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(rot || 0);
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    function loop(sign) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(sign * s * 0.42, -s * 0.66, sign * s * 1.06, -s * 0.5, sign * s * 0.98, -s * 0.1);
      ctx.bezierCurveTo(sign * s * 0.92, s * 0.2, sign * s * 0.36, s * 0.2, 0, 0);
      ctx.stroke();
    }
    loop(1); loop(-1);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-s * 0.1, s * 0.45, -s * 0.3, s * 0.75, -s * 0.46, s * 1.02); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(s * 0.12, s * 0.4, s * 0.34, s * 0.72, s * 0.44, s * 0.94); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.09, s * 0.13, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  function topBand(L) { return L.cells[0].y; }

  /* ---------- T01. 미니멀 화이트 (하루필름 무드) ---------- */
  TREND_FRAMES.push({
    id: 'haru_white', name: '미니멀 화이트', num: '01', tab: 'trend', defaultFont: 'serif', swatch: '#f7f5ef',
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#fcfbf8'); g.addColorStop(0.55, '#f8f6f1'); g.addColorStop(1, '#f1eee7');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.03, 41, 'overlay');
    },
    decor: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H), top = topBand(L), m = L.margin;
      tRect(ctx, 26, 26, W - 52, H - 52, u * 0.008, 'rgba(58,52,44,0.20)', Math.max(1, u * 0.0016));
      tText(ctx, 'merry, 2026.', W / 2, top * 0.62, { font: TF.serif, weight: 500, size: top * 0.30, color: '#2b2722', spacing: 0.14, align: 'center' });
      tHair(ctx, m, top * 0.86, W - m, top * 0.86, 'rgba(58,52,44,0.14)', Math.max(1, u * 0.0013));
      tText(ctx, 'HARU FILM', m, H - 26, { font: TF.mono, weight: 500, size: Math.max(11, u * 0.016), color: 'rgba(58,52,44,0.52)', spacing: 0.34 });
      tText(ctx, 'SEOUL', W - m, H - 26, { font: TF.mono, weight: 500, size: Math.max(11, u * 0.016), color: 'rgba(58,52,44,0.52)', spacing: 0.34, align: 'right' });
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      tRect(ctx, rect.x - 1, rect.y - 1, rect.w + 2, rect.h + 2, radius, 'rgba(58,52,44,0.13)', Math.max(1, u * 0.0014));
    },
    cap: function () { return { color: '#26221d', sub: '#9a9387', spacing: 0.16, size: 0.24, yFrac: 0.42, dateScale: 0.42, dateGap: 0.02 }; }
  });

  /* ---------- T02. 다크 체리 (포토이즘 무드) ---------- */
  TREND_FRAMES.push({
    id: 'photoism_cherry', name: '다크 체리', num: '02', tab: 'trend', defaultFont: 'serif', swatch: '#4a1120',
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#511424'); g.addColorStop(0.5, '#430f1d'); g.addColorStop(1, '#330a15');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var rg = ctx.createRadialGradient(W / 2, H * 0.08, 10, W / 2, H * 0.08, Math.max(W, H) * 0.6);
      rg.addColorStop(0, 'rgba(255,180,170,0.12)'); rg.addColorStop(1, 'rgba(255,180,170,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.055, 52, 'overlay');
      vignette(ctx, W, H, 0.34, '12,2,6');
    },
    decor: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H), top = topBand(L), m = L.margin;
      tRect(ctx, 24, 24, W - 48, H - 48, u * 0.008, 'rgba(244,231,214,0.24)', Math.max(1, u * 0.0016));
      tText(ctx, 'DEC 25 · SEOUL', W / 2, top * 0.61, { font: TF.sans, weight: 600, size: top * 0.25, color: '#f3e5d3', spacing: 0.42, align: 'center' });
      tHair(ctx, W / 2 - u * 0.05, top * 0.83, W / 2 + u * 0.05, top * 0.83, 'rgba(244,231,214,0.4)', Math.max(1, u * 0.0016));
      tText(ctx, 'WINTER 2026', m, H - 26, { font: TF.mono, weight: 500, size: Math.max(11, u * 0.015), color: 'rgba(243,229,211,0.62)', spacing: 0.32 });
      tText(ctx, 'PHOTO STUDIO', W - m, H - 26, { font: TF.mono, weight: 500, size: Math.max(11, u * 0.015), color: 'rgba(243,229,211,0.62)', spacing: 0.32, align: 'right' });
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      tRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, 'rgba(244,231,214,0.26)', Math.max(1.2, u * 0.002));
    },
    cap: function () { return { color: '#f6e8d6', sub: '#c9a78f', spacing: 0.24, size: 0.25, yFrac: 0.44, dateScale: 0.4, dateGap: 0.03 }; }
  });

  /* ---------- T03. 매트 세이지 ---------- */
  TREND_FRAMES.push({
    id: 'sage_matte', name: '매트 세이지', num: '03', tab: 'trend', defaultFont: 'serif', swatch: '#7c8a76',
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#8b9984'); g.addColorStop(0.5, '#7c8a76'); g.addColorStop(1, '#6c7a67');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.05, 63, 'overlay');
      vignette(ctx, W, H, 0.26, '12,18,12');
    },
    decor: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H), top = topBand(L), m = L.margin;
      tRect(ctx, 24, 24, W - 48, H - 48, u * 0.008, 'rgba(244,240,228,0.28)', Math.max(1, u * 0.0016));
      tText(ctx, 'winter archive.', m, top * 0.63, { font: TF.serif, style: 'italic', weight: 500, size: top * 0.32, color: '#f4f0e3', spacing: 0.02 });
      tText(ctx, 'N° 12', W - m, top * 0.60, { font: TF.mono, weight: 500, size: top * 0.22, color: 'rgba(244,240,228,0.75)', spacing: 0.2, align: 'right' });
      tHair(ctx, m, top * 0.86, W - m, top * 0.86, 'rgba(244,240,228,0.22)', Math.max(1, u * 0.0013));
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      tRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, 'rgba(244,240,228,0.20)', Math.max(1.2, u * 0.0018));
    },
    cap: function () { return { color: '#f4f0e3', sub: '#d3d8c8', spacing: 0.16, size: 0.24, yFrac: 0.44, dateScale: 0.4, dateGap: 0.02 }; }
  });

  /* ---------- T04. 실버 크롬 (Y2K) ---------- */
  TREND_FRAMES.push({
    id: 'chrome_y2k', name: '실버 크롬', num: '04', tab: 'trend', defaultFont: 'mono', swatch: '#cfd5dd',
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      var g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#f4f6f9'); g.addColorStop(0.16, '#c9d1da'); g.addColorStop(0.24, '#f8fafc');
      g.addColorStop(0.33, '#cdd5de'); g.addColorStop(0.55, '#eef1f5'); g.addColorStop(0.7, '#b6c0cb');
      g.addColorStop(0.79, '#e9edf2'); g.addColorStop(0.9, '#c4ccd6'); g.addColorStop(1, '#dde2e8');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var b = ctx.createLinearGradient(0, 0, 0, H);
      b.addColorStop(0, 'rgba(255,255,255,0.32)'); b.addColorStop(0.18, 'rgba(255,255,255,0)');
      b.addColorStop(0.82, 'rgba(255,255,255,0)'); b.addColorStop(1, 'rgba(255,255,255,0.25)');
      ctx.fillStyle = b; ctx.fillRect(0, 0, W, H);
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.03, 74, 'overlay');
    },
    decor: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H), top = topBand(L), m = L.margin;
      var ink = 'rgba(30,37,46,0.86)', soft = 'rgba(30,37,46,0.55)';
      tRect(ctx, 22, 22, W - 44, H - 44, u * 0.008, 'rgba(30,37,46,0.30)', Math.max(1, u * 0.0016));
      tPlus(ctx, m + u * 0.012, top * 0.5, u * 0.014, ink, Math.max(1.2, u * 0.002));
      tPlus(ctx, W - m - u * 0.012, top * 0.5, u * 0.014, ink, Math.max(1.2, u * 0.002));
      tPlus(ctx, m + u * 0.012, H - 30, u * 0.014, ink, Math.max(1.2, u * 0.002));
      tText(ctx, '2026 WINTER', W / 2, top * 0.60, { font: TF.mono, weight: 600, size: top * 0.24, color: ink, spacing: 0.34, align: 'center' });
      tHair(ctx, m + u * 0.05, top * 0.84, W - m - u * 0.05, top * 0.84, 'rgba(30,37,46,0.22)', Math.max(1, u * 0.0012));
      var bw = u * 0.15, bh = Math.max(10, u * 0.022);
      barcode(ctx, W - m - bw, H - 40, bw, bh, 77, ink);
      tText(ctx, 'SEOUL / KR', m + u * 0.05, H - 27, { font: TF.mono, weight: 500, size: Math.max(11, u * 0.015), color: soft, spacing: 0.28 });
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      tRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, radius + 1, 'rgba(255,255,255,0.72)', Math.max(1.2, u * 0.0022));
      tRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, 'rgba(30,37,46,0.42)', Math.max(1.2, u * 0.002));
    },
    cap: function () { return { color: '#1c232b', sub: '#4f5a66', spacing: 0.2, size: 0.22, yFrac: 0.42, dateScale: 0.44, dateGap: 0.02 }; }
  });

  /* ---------- T05. 코켓 리본 (발레코어) ---------- */
  TREND_FRAMES.push({
    id: 'coquette_bow', name: '코켓 리본', num: '05', tab: 'trend', defaultFont: 'serif', swatch: '#f8e6e8',
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#fdf5f3'); g.addColorStop(0.5, '#f9e9ea'); g.addColorStop(1, '#f3dde1');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.028, 85, 'overlay');
    },
    decor: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H), top = topBand(L), m = L.margin;
      var rose = '#b8838f', deep = '#8d5a67';
      tRect(ctx, 24, 24, W - 48, H - 48, u * 0.008, 'rgba(184,131,143,0.36)', Math.max(1, u * 0.0016));
      tRect(ctx, 34, 34, W - 68, H - 68, u * 0.006, 'rgba(184,131,143,0.18)', Math.max(1, u * 0.0012));
      tBow(ctx, m + u * 0.11, top * 0.5, top * 0.24, -0.25, rose, Math.max(1.4, u * 0.0022));
      tBow(ctx, W - m - u * 0.11, top * 0.5, top * 0.24, 0.25, rose, Math.max(1.4, u * 0.0022));
      tText(ctx, 'dear santa,', W / 2, top * 0.64, { font: TF.serif, style: 'italic', weight: 500, size: top * 0.38, color: deep, spacing: 0.02, align: 'center' });
      tBow(ctx, W / 2, H - 22, u * 0.016, 0, rose, Math.max(1.2, u * 0.0018));
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      tRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, 'rgba(184,131,143,0.42)', Math.max(1.2, u * 0.0018));
    },
    cap: function () { return { color: '#7d4f5c', sub: '#b38893', spacing: 0.12, size: 0.25, yFrac: 0.42, dateScale: 0.38, dateGap: 0.02 }; }
  });

  /* ---------- T06. 윈터 매거진 (에디토리얼) ---------- */
  TREND_FRAMES.push({
    id: 'magazine_edit', name: '윈터 매거진', num: '06', tab: 'trend', defaultFont: 'sans', swatch: '#f3f1ea',
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#f6f4ee'); g.addColorStop(0.5, '#f1eee7'); g.addColorStop(1, '#eae6dd');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.035, 67, 'overlay');
    },
    decor: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H), top = topBand(L), m = L.margin, c = L.caption;
      var ink = '#12110f', soft = 'rgba(18,17,15,0.55)';
      tText(ctx, 'ISSUE 12', m, top * 0.68, { font: TF.sans, weight: 800, size: top * 0.34, color: ink });
      tText(ctx, 'WINTER 2026 — SEOUL', W - m, top * 0.62, { font: TF.sans, weight: 600, size: top * 0.17, color: soft, spacing: 0.24, align: 'right' });
      tHair(ctx, m, top * 0.88, W - m, top * 0.88, 'rgba(18,17,15,0.5)', Math.max(1.2, u * 0.002));
      tHair(ctx, m, c.y - u * 0.008, W - m, c.y - u * 0.008, 'rgba(18,17,15,0.5)', Math.max(1.2, u * 0.002));
      var bigSize = Math.round(c.h * 0.54);
      ctx.save();
      ctx.font = '800 ' + bigSize + 'px ' + TF.sans;
      var wBase = ctx.measureText('WINTER').width || 1;
      var sx = Math.max(0.85, Math.min(1.6, (c.w * 0.64) / wBase));
      ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      ctx.translate(m, c.y + c.h * 0.46); ctx.scale(sx, 1);
      ctx.fillText('WINTER', 0, 0);
      ctx.restore();
      tText(ctx, 'DEC 25', W - m, c.y + c.h * 0.42, { font: TF.sans, weight: 700, size: c.h * 0.11, color: soft, spacing: 0.2, align: 'right' });
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      tRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, 'rgba(18,17,15,0.40)', Math.max(1, u * 0.002));
    },
    cap: function () { return { color: '#14130f', sub: '#6d6961', spacing: 0.16, size: 0.145, yFrac: 0.80, dateScale: 0.8, dateGap: 0.03 }; }
  });

  /* ---------- T07. 모노 블랙 ---------- */
  TREND_FRAMES.push({
    id: 'noir_mono', name: '모노 블랙', num: '07', tab: 'trend', defaultFont: 'mono', swatch: '#141416',
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#18181b'); g.addColorStop(0.5, '#111113'); g.addColorStop(1, '#0c0c0e');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.05, 91, 'overlay');
      vignette(ctx, W, H, 0.30, '0,0,0');
    },
    decor: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H), top = topBand(L), m = L.margin;
      var white = 'rgba(246,246,246,0.92)', dim = 'rgba(246,246,246,0.48)';
      tRect(ctx, 24, 24, W - 48, H - 48, u * 0.008, 'rgba(246,246,246,0.34)', Math.max(1, u * 0.0016));
      ctx.save();
      ctx.beginPath(); ctx.arc(m + u * 0.014, top * 0.38, u * 0.006, 0, TAU); ctx.fillStyle = '#f2f2f2'; ctx.fill();
      ctx.restore();
      tText(ctx, 'REC', m + u * 0.03, top * 0.63, { font: TF.mono, weight: 600, size: top * 0.21, color: white, spacing: 0.26 });
      tText(ctx, '12:25 · 2026', W / 2, top * 0.63, { font: TF.mono, weight: 600, size: top * 0.25, color: white, spacing: 0.3, align: 'center' });
      tText(ctx, 'ISO 400', W - m, top * 0.62, { font: TF.mono, weight: 500, size: top * 0.21, color: dim, spacing: 0.24, align: 'right' });
      tHair(ctx, m, top * 0.86, W - m, top * 0.86, 'rgba(246,246,246,0.2)', Math.max(1, u * 0.0013));
      tText(ctx, 'MONOCHROME', m, H - 26, { font: TF.mono, weight: 500, size: Math.max(11, u * 0.015), color: dim, spacing: 0.3 });
      tText(ctx, 'SEOUL', W - m, H - 26, { font: TF.mono, weight: 500, size: Math.max(11, u * 0.015), color: dim, spacing: 0.3, align: 'right' });
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      tRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, 'rgba(246,246,246,0.55)', Math.max(1.2, u * 0.002));
    },
    cap: function () { return { color: '#f5f5f5', sub: '#9a9a9a', spacing: 0.3, size: 0.22, yFrac: 0.42, dateScale: 0.42, dateGap: 0.02 }; }
  });

  /* ---------- T08. 버터 크림 ---------- */
  TREND_FRAMES.push({
    id: 'butter_cream', name: '버터 크림', num: '08', tab: 'trend', defaultFont: 'serif', swatch: '#f7e4a4',
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#fcf1c8'); g.addColorStop(0.5, '#f8e4a3'); g.addColorStop(1, '#f1d98e');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.03, 103, 'overlay');
    },
    decor: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H), top = topBand(L), m = L.margin;
      var espresso = '#46311f', soft = 'rgba(70,49,31,0.62)';
      tRect(ctx, 24, 24, W - 48, H - 48, u * 0.008, 'rgba(70,49,31,0.28)', Math.max(1, u * 0.0016));
      tText(ctx, 'cozy holiday.', m, top * 0.66, { font: TF.serif, style: 'italic', weight: 600, size: top * 0.36, color: espresso, spacing: 0.02 });
      tText(ctx, '2026 · CREAM', W - m, top * 0.61, { font: TF.mono, weight: 500, size: top * 0.21, color: soft, spacing: 0.26, align: 'right' });
      tHair(ctx, m, top * 0.86, W - m, top * 0.86, 'rgba(70,49,31,0.22)', Math.max(1, u * 0.0013));
      ctx.save(); ctx.fillStyle = 'rgba(70,49,31,0.55)';
      for (var i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(W / 2 + i * u * 0.018, H - 24, u * 0.0042, 0, TAU); ctx.fill(); }
      ctx.restore();
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      tRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, 'rgba(70,49,31,0.30)', Math.max(1.2, u * 0.0018));
    },
    cap: function () { return { color: '#46311f', sub: '#8f6f50', spacing: 0.14, size: 0.26, yFrac: 0.42, dateScale: 0.4, dateGap: 0.02 }; }
  });

  /* ---------- T09. 아이시 스카이 ---------- */
  TREND_FRAMES.push({
    id: 'icy_sky', name: '아이시 스카이', num: '09', tab: 'trend', defaultFont: 'sans', swatch: '#e2eef9',
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#f2f8fd'); g.addColorStop(0.5, '#e3eff9'); g.addColorStop(1, '#d5e5f5');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.02, 113, 'overlay');
    },
    decor: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H), top = topBand(L), m = L.margin;
      var ink = '#38526a';
      tRect(ctx, 24, 24, W - 48, H - 48, u * 0.008, 'rgba(56,82,106,0.26)', Math.max(1, u * 0.0016));
      tDots(ctx, m, top * 0.26, W - m * 2, 0, 18, Math.max(1.1, u * 0.002), 'rgba(56,82,106,0.34)');
      tText(ctx, 'snowy day.', W / 2, top * 0.76, { font: TF.sans, weight: 500, size: top * 0.32, color: ink, spacing: 0.10, align: 'center' });
      tHair(ctx, W / 2 - u * 0.03, H - 40, W / 2 + u * 0.03, H - 40, 'rgba(56,82,106,0.32)', Math.max(1, u * 0.0014));
      tText(ctx, 'WINTER · 2026', W / 2, H - 20, { font: TF.mono, weight: 500, size: Math.max(11, u * 0.015), color: 'rgba(56,82,106,0.62)', spacing: 0.3, align: 'center' });
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      tRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, 'rgba(56,82,106,0.26)', Math.max(1.2, u * 0.0018));
    },
    cap: function () { return { color: '#2f495f', sub: '#7d97ad', spacing: 0.12, size: 0.25, yFrac: 0.44, dateScale: 0.4, dateGap: 0.02 }; }
  });

  /* ---------- T10. 클리어 글라스 ---------- */
  TREND_FRAMES.push({
    id: 'clear_film', name: '클리어 글라스', num: '10', tab: 'trend', defaultFont: 'sans', swatch: '#eef2f6',
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      var g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#f8fafb'); g.addColorStop(0.5, '#eef2f6'); g.addColorStop(1, '#e4eaf0');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var s1 = ctx.createRadialGradient(W * 0.18, H * 0.04, 10, W * 0.18, H * 0.04, W * 0.5);
      s1.addColorStop(0, 'rgba(255,255,255,0.75)'); s1.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = s1; ctx.fillRect(0, 0, W, H);
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.02, 127, 'overlay');
    },
    decor: function (ctx, L, st) {
      var W = L.W, H = L.H, u = Math.min(W, H), top = topBand(L), m = L.margin;
      ctx.save();
      ctx.lineJoin = 'round';
      rr(ctx, 20, 20, W - 40, H - 40, u * 0.026);
      ctx.strokeStyle = 'rgba(255,255,255,0.70)'; ctx.lineWidth = Math.max(6, u * 0.02); ctx.stroke();
      rr(ctx, 20, 20, W - 40, H - 40, u * 0.026);
      ctx.strokeStyle = 'rgba(120,140,160,0.42)'; ctx.lineWidth = Math.max(1, u * 0.0016); ctx.stroke();
      rr(ctx, 31, 31, W - 62, H - 62, u * 0.018);
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(1, u * 0.0016); ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.beginPath(); ctx.arc(m + u * 0.008, top * 0.46, u * 0.006, 0, TAU); ctx.fillStyle = '#3a4652'; ctx.fill();
      ctx.restore();
      tText(ctx, 'CLEAR', m + u * 0.022, top * 0.56, { font: TF.sans, weight: 700, size: top * 0.20, color: '#3a4652', spacing: 0.24 });
      tText(ctx, st && st.dateStr ? st.dateStr : '2026.12.25', W - m, top * 0.56, { font: TF.mono, weight: 500, size: top * 0.20, color: 'rgba(58,70,82,0.75)', spacing: 0.14, align: 'right' });
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      tRect(ctx, rect.x - 2.5, rect.y - 2.5, rect.w + 5, rect.h + 5, radius + 2, 'rgba(255,255,255,0.92)', Math.max(2, u * 0.005));
      tRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, 'rgba(112,132,152,0.34)', Math.max(1, u * 0.0014));
    },
    cap: function () { return { color: '#2b3238', sub: '#8b939b', spacing: 0.18, size: 0.22, yFrac: 0.44, dateScale: 0.4, dateGap: 0.02 }; }
  });

  /* ---------- T11. 미니멀 깅엄 ---------- */
  TREND_FRAMES.push({
    id: 'minimal_check', name: '미니멀 깅엄', num: '11', tab: 'trend', defaultFont: 'serif', swatch: '#f4efe4',
    bg: function (ctx, L) {
      var W = L.W, H = L.H, top = topBand(L);
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#faf7f1'); g.addColorStop(0.5, '#f6f2e9'); g.addColorStop(1, '#f0ebdf');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var cell = Math.max(12, top * 0.42);
      ctx.fillStyle = '#f1ebdf'; ctx.fillRect(0, 0, W, top * 0.40);
      tGingham(ctx, 0, 0, W, top * 0.40, cell, 'rgba(150,137,110,0.20)');
      tHair(ctx, 0, top * 0.40, W, top * 0.40, 'rgba(95,86,68,0.30)', Math.max(1, Math.min(W, H) * 0.0014));
      ctx.fillStyle = '#f1ebdf'; ctx.fillRect(0, H - top * 0.16, W, top * 0.16);
      tGingham(ctx, 0, H - top * 0.16, W, top * 0.16, cell * 0.6, 'rgba(150,137,110,0.18)');
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.025, 137, 'overlay');
    },
    decor: function (ctx, L) {
      var W = L.W, top = topBand(L);
      tText(ctx, 'winter, softly.', W / 2, top * 0.80, { font: TF.serif, weight: 600, size: top * 0.27, color: '#443c2f', spacing: 0.12, align: 'center' });
    },
    cellFrame: function (ctx, rect, i, L, st, radius) {
      var u = Math.min(L.W, L.H);
      tRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, 'rgba(95,86,68,0.24)', Math.max(1, u * 0.0016));
    },
    cap: function () { return { color: '#423b2f', sub: '#8d8574', spacing: 0.14, size: 0.25, yFrac: 0.42, dateScale: 0.4, dateGap: 0.02 }; }
  });

  /* ---------- T12. 테이프 폴라로이드 ---------- */
  TREND_FRAMES.push({
    id: 'tape_minimal', name: '테이프 폴라로이드', num: '12', tab: 'trend', defaultFont: 'hand', swatch: '#f2eee6',
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#f4f0e8'); g.addColorStop(0.5, '#efeae0'); g.addColorStop(1, '#e8e2d5');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      CPB.grainOverlay(ctx, 0, 0, W, H, 0.04, 149, 'overlay');
    },
    cellBack: function (ctx, rect, i, L) {
      if (L.card) { ctxGlobal = ctx; polaCardOnly(L, rect, '#ffffff', 4, 0.26); return; }
      var u = Math.min(L.W, L.H);
      var pd = Math.max(7, u * 0.012);
      ctx.save();
      ctx.shadowColor = 'rgba(40,30,20,0.24)'; ctx.shadowBlur = pd * 1.4; ctx.shadowOffsetY = pd * 0.5;
      ctx.fillStyle = '#ffffff';
      rr(ctx, rect.x - pd, rect.y - pd, rect.w + pd * 2, rect.h + pd * 2 + pd * 0.9, 3);
      ctx.fill();
      ctx.restore();
    },
    decor: function (ctx, L) {
      var W = L.W, H = L.H, u = Math.min(W, H), top = topBand(L), m = L.margin;
      drawTape(ctx, W / 2, top * 0.54, u * 0.24, top * 0.60, -0.035, 'rgba(236,224,196,0.78)');
      ctx.save();
      ctx.translate(W - m, H - 30); ctx.rotate(-0.03);
      tText(ctx, "xmas '26", 0, 0, { font: TF.hand, weight: 700, size: top * 0.40, color: '#554b3c', align: 'right' });
      ctx.restore();
      tText(ctx, 'POLAROID · 600', m, H - 28, { font: TF.mono, weight: 500, size: Math.max(10, u * 0.014), color: 'rgba(85,75,60,0.5)', spacing: 0.3 });
    },
    cellFrame: function () { /* white card edge is the frame */ },
    cap: function () { return { color: '#4f4638', sub: '#8f8574', spacing: 0.0, size: 0.3, yFrac: 0.42, dateScale: 0.42, dateGap: 0.02 }; }
  });

  /* 트렌드 12종을 맨 앞(기본 탭)으로 배치하고 기존 12종은 클래식 탭으로 남긴다 */
  FRAMES = TREND_FRAMES.concat(FRAMES);


  CPB.FRAMES = FRAMES;
  CPB.FRAMES_MAP = {};
  FRAMES.forEach(function (f) { if (!f.tab) f.tab = 'classic'; CPB.FRAMES_MAP[f.id] = f; });
  CPB.frameDefaultFont = function (frameId) {
    var f = CPB.FRAMES_MAP[frameId];
    return (f && f.defaultFont) || 'serif';
  };
  /* =====================================================================
     Caption + composite renderer
     ===================================================================== */
  function drawCaption(ctx, L, frame, st, opts) {
    var c = L.caption;
    var style = frame.cap(L, st) || {};
    var font = CPB.FONTS[st.font] || CPB.FONTS.serif;
    var align = style.align || 'center';
    var padX = style.padX || 0;
    var ax = align === 'center' ? c.x + c.w / 2 : align === 'right' ? c.x + c.w - padX : c.x + padX;
    var maxW = c.w * (style.maxW || 0.9);
    var text = st.caption || '';
    var chars = Array.from(text);
    var visChars = (opts && opts.captionChars != null) ? chars.slice(0, Math.max(0, Math.floor(opts.captionChars))) : chars;
    var vis = visChars.join('');
    var baseSize = Math.round(c.h * (style.size || 0.34));
    var yMain = c.y + c.h * (style.yFrac != null ? style.yFrac : 0.44);
    var spacingEm = style.spacing != null ? style.spacing : font.spacing;
    var size = baseSize;
    function setFont(sz) { ctx.font = font.weight + ' ' + sz + 'px ' + font.css; }
    var sp = 0, w = 0;
    while (size > 12) {
      setFont(size);
      sp = size * spacingEm;
      w = CPB.spacedWidth(ctx, vis || text, sp);
      if (w <= maxW) break;
      size -= 2;
    }
    if (vis) {
      setFont(size);
      sp = size * spacingEm;
      ctx.save();
      ctx.fillStyle = style.color || '#ffffff';
      if (style.shadow) {
        ctx.shadowColor = style.shadow;
        ctx.shadowBlur = size * 0.22;
        ctx.shadowOffsetY = size * 0.04;
      }
      if (style.outline) {
        ctx.lineJoin = 'round';
        ctx.lineWidth = size * 0.16;
        ctx.strokeStyle = style.outline;
        CPB.drawSpaced(ctx, vis, ax, yMain, sp, align, 'stroke');
      }
      CPB.drawSpaced(ctx, vis, ax, yMain, sp, align, 'fill');
      ctx.restore();
    }
    /* date */
    if (st.dateOn) {
      var dAlpha = (opts && opts.dateAlpha != null) ? opts.dateAlpha : 1;
      if (dAlpha > 0) {
        if (style.dateStyle === 'led') {
          var parts = (st.dateStr || '2026.12.25').split('.');
          var led = "'" + (parts[0] || '2026').slice(-2) + ' ' + (parts[1] || '12') + ' ' + (parts[2] || '25');
          var lds = Math.round(c.h * 0.21);
          ctx.save();
          ctx.globalAlpha *= dAlpha;
          ctx.font = "700 " + lds + "px 'JetBrains Mono', monospace";
          ctx.fillStyle = style.sub || '#ff8b3d';
          ctx.shadowColor = 'rgba(255,90,0,0.9)';
          ctx.shadowBlur = lds * 0.6;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'alphabetic';
          CPB.drawSpaced(ctx, led, c.x + c.w - u_pad(L), c.y + c.h * 0.92, lds * 0.08, 'right', 'fill');
          ctx.restore();
        } else if (style.dateStyle !== 'none') {
          var dSize = Math.max(11, Math.round(size * (style.dateScale || 0.42)));
          ctx.save();
          ctx.globalAlpha *= dAlpha;
          ctx.font = font.weight + ' ' + dSize + 'px ' + font.css;
          ctx.fillStyle = style.sub || style.color || '#ffffff';
          var dSp = dSize * (style.dateSpacing != null ? style.dateSpacing : 0.3);
          CPB.drawSpaced(ctx, st.dateStr || '', ax, yMain + size * 0.95 + (style.dateGap || 0) * c.h, dSp, align, 'fill');
          ctx.restore();
        }
      }
    }
  }
  function u_pad(L) { return Math.min(L.W, L.H) * 0.03; }

  function drawCellSelection(ctx, rect, radius, mode) {
    ctx.save();
    var pad = Math.min(rect.w, rect.h) * 0.016;
    ctx.strokeStyle = mode === 'swap' ? '#ff9a86' : '#ffd98a';
    ctx.lineWidth = Math.max(3, Math.min(rect.w, rect.h) * 0.012);
    ctx.setLineDash([Math.max(10, rect.w * 0.035), Math.max(7, rect.w * 0.02)]);
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 8;
    rr(ctx, rect.x - pad, rect.y - pad, rect.w + pad * 2, rect.h + pad * 2, (radius || 0) + pad);
    ctx.stroke();
    ctx.restore();
  }

  function drawStickerSelection(ctx, sk, W, H) {
    var u = Math.min(W, H);
    var size = sk.s * u;
    var half = size * 0.58;
    ctx.save();
    ctx.translate(sk.x * W, sk.y * H);
    ctx.rotate(((sk.r || 0) * Math.PI) / 180);
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = Math.max(2.5, u * 0.0045);
    ctx.setLineDash([half * 0.2, half * 0.15]);
    ctx.lineCap = 'round';
    rr(ctx, -half, -half, half * 2, half * 2, half * 0.18);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd98a';
    [[-half, -half], [half, -half], [half, half], [-half, half]].forEach(function (p) {
      ctx.beginPath(); ctx.arc(p[0], p[1], half * 0.075, 0, TAU); ctx.fill();
    });
    ctx.restore();
  }

  /**
   * renderComposite — draws the whole print sheet in logical layout units.
   * ctx must already be scaled so that (0..L.W, 0..L.H) maps onto the target.
   *
   * st:  snapshot { frame, font, corner, caption, dateOn, dateStr, snow, filter,
   *                 photos:[{img,zoom,panX,panY,rot,mirror}], stickers:[{id,type,x,y,s,r}],
   *                 selCell, selSticker, swapFrom }
   * opts: { selection, cellAnim(i) -> {show, zoomBoost, alpha, settle, counter},
   *         stickerAnim(j) -> {scale, alpha, wobble}, captionChars, dateAlpha,
   *         snowAlpha, snowT, placeholder }
   */
  /* 필터·혼합 상태가 사진 칸 밖(프레임·캡션·장식)으로 절대 새지 않도록 매 단계 초기화 */
  function resetPaintState(ctx) {
    try { if ('filter' in ctx) ctx.filter = 'none'; } catch (e) { /* older webviews */ }
    try { ctx.globalCompositeOperation = 'source-over'; } catch (e2) { /* ignore */ }
    try { ctx.globalAlpha = 1; } catch (e3) { /* ignore */ }
  }
  CPB._resetPaintState = resetPaintState;

  CPB.renderComposite = function (ctx, L, st, opts) {
    opts = opts || {};
    var W = L.W, H = L.H;
    var frame = CPB.FRAMES_MAP[st.frame] || FRAMES[0];
    var radius = CPB.cellRadius(L, st.corner);
    var i, j;
    ctx.save();
    ctx.lineJoin = 'round';
    resetPaintState(ctx);
    frame.bg(ctx, L, st);
    if (st.corner === 'round') {
      /* keep layout ground corners tidy on export */
    }
    resetPaintState(ctx);
    for (i = 0; i < L.cells.length; i++) {
      if (frame.cellBack) frame.cellBack(ctx, L.cells[i], i, L, st, radius);
      resetPaintState(ctx);
    }
    for (j = 0; j < L.cells.length; j++) {
      var rect = L.cells[j];
      /* 라이브 부스: 현재 찍을 칸에 실시간 카메라 프레임을 그린다 */
      if (opts.liveCell === j && opts.liveDraw) {
        ctx.save();
        rr(ctx, rect.x, rect.y, rect.w, rect.h, radius);
        ctx.clip();
        ctx.fillStyle = '#120e10';
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
        ctx.save();
        resetPaintState(ctx);
        opts.liveDraw(ctx, rect, j);
        ctx.restore();
        resetPaintState(ctx);
        ctx.restore();
        resetPaintState(ctx);
        if (frame.cellFrame) frame.cellFrame(ctx, rect, j, L, st, radius);
        resetPaintState(ctx);
        continue;
      }
      var ph = st.photos[j];
      var anim = opts.cellAnim ? opts.cellAnim(j) : null;
      var isShown = ph && ph.img && (!anim || anim.show === undefined || anim.show > 0);
      if (!isShown) {
        if (opts.placeholder !== false) emptyCellPlaceholder(ctx, rect, radius, frame, anim);
        resetPaintState(ctx);
        if (frame.cellFrame) frame.cellFrame(ctx, rect, j, L, st, radius);
        resetPaintState(ctx);
        continue;
      }
      ctx.save();
      rr(ctx, rect.x, rect.y, rect.w, rect.h, radius);
      ctx.clip();
      ctx.fillStyle = '#150c0d';
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      var src = CPB.getFiltered(ph, st.filter);
      var zBoost = anim && anim.zoomBoost ? anim.zoomBoost : 1;
      var alpha = anim && anim.alpha != null ? anim.alpha : 1;
      ctx.save();
      resetPaintState(ctx);
      if (alpha < 1) ctx.globalAlpha = alpha;
      CPB.drawPhoto(ctx, rect, src, ph, (ph.zoom || 1) * zBoost);
      ctx.restore();
      resetPaintState(ctx);
      if (anim && anim.settle) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.72 * anim.settle) + ')';
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      }
      ctx.restore();
      resetPaintState(ctx);
      if (frame.cellFrame) frame.cellFrame(ctx, rect, j, L, st, radius);
      resetPaintState(ctx);
    }
    resetPaintState(ctx);
    frame.decor(ctx, L, st, opts);
    resetPaintState(ctx);
    drawCaption(ctx, L, frame, st, opts);
    resetPaintState(ctx);
    /* stickers (after frame so they sit on top, like stuck on the print) */
    for (var k = 0; k < st.stickers.length; k++) {
      var sk = st.stickers[k];
      var a = opts.stickerAnim ? opts.stickerAnim(k) : null;
      if (a && a.alpha != null && a.alpha <= 0) continue;
      CPB.drawSticker(
        ctx, sk.type, sk.x * W, sk.y * H,
        sk.s * Math.min(W, H) * (a && a.scale != null ? a.scale : 1),
        (sk.r || 0) + (a && a.wobble ? a.wobble : 0),
        { alpha: a && a.alpha != null ? a.alpha : 1 }
      );
    }
    /* falling snow on top of everything */
    if (st.snow && st.snow !== 'off') {
      var sa = opts.snowAlpha == null ? 1 : opts.snowAlpha;
      if (sa > 0) CPB.drawSnow(ctx, W, H, st.snow, opts.snowT || 0, { alpha: sa });
    }
    /* selection overlays (interactive preview only) */
    if (opts.selection) {
      if (st.selCell != null && st.selCell >= 0 && st.selCell < L.cells.length) {
        drawCellSelection(ctx, L.cells[st.selCell], radius, st.swapFrom != null ? 'swap' : '');
      }
      if (st.selSticker) {
        for (var s2 = 0; s2 < st.stickers.length; s2++) {
          if (st.stickers[s2].id === st.selSticker) drawStickerSelection(ctx, st.stickers[s2], W, H);
        }
      }
    }
    ctx.restore();
  };
})();
