/* =====================================================================
   크리스마스 인생네컷 — art.js
   순수 Canvas 2D 드로잉 유틸 · 눈 · 벡터 스티커 · 샘플 크리스마스 일러스트
   (외부 리소스 없음 · 전부 코드로 그림)
   ===================================================================== */
(function () {
  'use strict';

  var CPB = (window.CPB = window.CPB || {});
  var TAU = Math.PI * 2;

  /* ---------------- math / random ---------------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var ease = {
    outCubic: function (t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); },
    outQuart: function (t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 4); },
    inOut: function (t) { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
    outBack: function (t) {
      t = clamp(t, 0, 1);
      var c1 = 1.70158, c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    smooth: function (t, a, b) { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  };

  CPB.clamp = clamp;
  CPB.lerp = lerp;
  CPB.ease = ease;
  CPB.mulberry32 = mulberry32;
  CPB.TAU = TAU;

  /* ---------------- canvas primitives ---------------- */
  function roundRectPath(ctx, x, y, w, h, r) {
    var tl, tr, br, bl;
    if (Array.isArray(r)) { tl = r[0]; tr = r[1]; br = r[2]; bl = r[3]; }
    else { tl = tr = br = bl = r || 0; }
    var m = Math.min(w, h) / 2;
    tl = Math.min(tl, m); tr = Math.min(tr, m); br = Math.min(br, m); bl = Math.min(bl, m);
    ctx.beginPath();
    ctx.moveTo(x + tl, y);
    ctx.lineTo(x + w - tr, y);
    ctx.arcTo(x + w, y, x + w, y + tr, tr);
    ctx.lineTo(x + w, y + h - br);
    ctx.arcTo(x + w, y + h, x + w - br, y + h, br);
    ctx.lineTo(x + bl, y + h);
    ctx.arcTo(x, y + h, x, y + h - bl, bl);
    ctx.lineTo(x, y + tl);
    ctx.arcTo(x, y, x + tl, y, tl);
    ctx.closePath();
  }
  CPB.roundRectPath = roundRectPath;

  function rr(ctx, x, y, w, h, r) { roundRectPath(ctx, x, y, w, h, r); }

  function starPath(ctx, cx, cy, R, r, n, rot) {
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var rad = (i % 2 === 0) ? R : r;
      var a = (rot || 0) - Math.PI / 2 + (i * Math.PI) / n;
      var x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
  CPB.starPath = starPath;

  function sparkle4(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.globalAlpha = (ctx.globalAlpha || 1) * (alpha == null ? 1 : alpha);
    ctx.fillStyle = color || '#fff6da';
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * 0.14, y - r * 0.14, x + r, y);
    ctx.quadraticCurveTo(x + r * 0.14, y + r * 0.14, x, y + r);
    ctx.quadraticCurveTo(x - r * 0.14, y + r * 0.14, x - r, y);
    ctx.quadraticCurveTo(x - r * 0.14, y - r * 0.14, x, y - r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  CPB.sparkle4 = sparkle4;

  /* ---------------- typography helpers ---------------- */
  function spacedWidth(ctx, text, sp) {
    var chars = Array.from(String(text));
    var w = 0;
    for (var i = 0; i < chars.length; i++) {
      w += ctx.measureText(chars[i]).width;
      if (i < chars.length - 1) w += sp;
    }
    return w;
  }
  function drawSpaced(ctx, text, x, y, sp, align, mode) {
    var chars = Array.from(String(text));
    var total = spacedWidth(ctx, text, sp);
    var px = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    for (var i = 0; i < chars.length; i++) {
      if (mode === 'stroke') ctx.strokeText(chars[i], px, y);
      else ctx.fillText(chars[i], px, y);
      px += ctx.measureText(chars[i]).width + sp;
    }
    return total;
  }
  CPB.spacedWidth = spacedWidth;
  CPB.drawSpaced = drawSpaced;

  /* ---------------- shared festive ornaments ---------------- */
  function hollyLeaf(ctx, len, wid, fill, vein) {
    ctx.fillStyle = fill || '#2f6b48';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.2, -wid, len * 0.58, -wid * 1.02, len, 0);
    ctx.bezierCurveTo(len * 0.58, wid * 1.02, len * 0.2, wid, 0, 0);
    ctx.closePath();
    ctx.fill();
    /* side lobes for a holly silhouette */
    ctx.beginPath();
    ctx.ellipse(len * 0.36, -wid * 0.78, len * 0.16, wid * 0.44, -0.5, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(len * 0.36, wid * 0.78, len * 0.16, wid * 0.44, 0.5, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(len * 0.68, -wid * 0.5, len * 0.13, wid * 0.34, -0.55, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(len * 0.68, wid * 0.5, len * 0.13, wid * 0.34, 0.55, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = vein || 'rgba(255,255,255,0.28)';
    ctx.lineWidth = Math.max(0.8, len * 0.028);
    ctx.beginPath();
    ctx.moveTo(len * 0.06, 0);
    ctx.lineTo(len * 0.9, 0);
    ctx.moveTo(len * 0.3, 0); ctx.lineTo(len * 0.46, -wid * 0.42);
    ctx.moveTo(len * 0.3, 0); ctx.lineTo(len * 0.46, wid * 0.42);
    ctx.moveTo(len * 0.62, 0); ctx.lineTo(len * 0.76, -wid * 0.3);
    ctx.moveTo(len * 0.62, 0); ctx.lineTo(len * 0.76, wid * 0.3);
    ctx.stroke();
  }
  CPB.hollyLeaf = hollyLeaf;

  function hollyCluster(ctx, x, y, s, rot, opts) {
    opts = opts || {};
    var leafA = opts.leafA || '#2f7049';
    var leafB = opts.leafB || '#1f5236';
    var berry = opts.berry || '#c8282f';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.scale(s, s);
    /* three leaves fanned out */
    ctx.save(); ctx.rotate(-0.72); hollyLeaf(ctx, 100, 30, leafB); ctx.restore();
    ctx.save(); ctx.rotate(0.0); hollyLeaf(ctx, 116, 33, leafA); ctx.restore();
    ctx.save(); ctx.rotate(0.72); hollyLeaf(ctx, 100, 30, leafB); ctx.restore();
    /* berries */
    [[-2, 10, 13], [-16, 22, 11], [14, 22, 11]].forEach(function (b) {
      var g = ctx.createRadialGradient(b[0] - 4, b[1] - 4, 1, b[0], b[1], b[2]);
      g.addColorStop(0, '#ff8a84');
      g.addColorStop(0.45, berry);
      g.addColorStop(1, '#7c1017');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(b[0] - b[2] * 0.32, b[1] - b[2] * 0.34, b[2] * 0.22, 0, TAU); ctx.fill();
    });
    ctx.restore();
  }
  CPB.hollyCluster = hollyCluster;

  function snowflake(ctx, x, y, r, color, alpha, lw) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = (ctx.globalAlpha || 1) * (alpha == null ? 1 : alpha);
    ctx.strokeStyle = color || '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    var W = lw || Math.max(1, r * 0.085);
    ctx.lineWidth = W;
    for (var i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.stroke();
      /* side branches */
      [0.4, 0.62, 0.82].forEach(function (f, k) {
        var by = -r * f;
        var bl = r * (0.3 - k * 0.055);
        [1, -1].forEach(function (sgn) {
          ctx.beginPath();
          ctx.moveTo(0, by);
          ctx.lineTo(sgn * bl * 0.72, by - bl * 0.72);
          ctx.stroke();
          if (k < 2) {
            ctx.beginPath();
            ctx.moveTo(sgn * bl * 0.42, by - bl * 0.42);
            ctx.lineTo(sgn * bl * 0.95, by - bl * 0.42);
            ctx.stroke();
          }
        });
      });
      /* tip hex dot */
      ctx.fillStyle = color || '#ffffff';
      ctx.beginPath(); ctx.arc(0, -r, W * 0.85, 0, TAU); ctx.fill();
      ctx.restore();
    }
    /* center hexagon */
    ctx.beginPath();
    for (var k2 = 0; k2 < 6; k2++) {
      var a = (k2 * Math.PI) / 3;
      var px = Math.cos(a) * r * 0.16, py = Math.sin(a) * r * 0.16;
      if (k2 === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
  CPB.snowflake = snowflake;

  function goldGrad(ctx, x0, y0, x1, y1) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#8f6424');
    g.addColorStop(0.18, '#e8c477');
    g.addColorStop(0.36, '#fff0c4');
    g.addColorStop(0.55, '#d6a552');
    g.addColorStop(0.75, '#f4d78f');
    g.addColorStop(1, '#9b6d2c');
    return g;
  }
  CPB.goldGrad = goldGrad;

  function silverGrad(ctx, x0, y0, x1, y1) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#6f7480');
    g.addColorStop(0.2, '#dfe3ea');
    g.addColorStop(0.4, '#ffffff');
    g.addColorStop(0.58, '#a9afbb');
    g.addColorStop(0.78, '#eef1f5');
    g.addColorStop(1, '#737885');
    return g;
  }
  CPB.silverGrad = silverGrad;

  function roseGoldGrad(ctx, x0, y0, x1, y1) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#c98f82');
    g.addColorStop(0.25, '#f7d3c8');
    g.addColorStop(0.5, '#e3ac9e');
    g.addColorStop(0.75, '#fbe1d8');
    g.addColorStop(1, '#b77e72');
    return g;
  }
  CPB.roseGoldGrad = roseGoldGrad;

  /* pine sprig: main stem + paired needles */
  function pineSprig(ctx, x, y, len, ang, stemColor, needleColor, needleLen) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    var nl = needleLen || len * 0.16;
    ctx.lineCap = 'round';
    /* stem, slightly curved */
    ctx.strokeStyle = stemColor || '#5a3a22';
    ctx.lineWidth = Math.max(1.4, len * 0.022);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -len * 0.06, len, 0);
    ctx.stroke();
    var steps = Math.max(8, Math.round(len / (nl * 0.95)));
    for (var i = 1; i <= steps; i++) {
      var t = i / steps;
      var px = len * t;
      var py = -len * 0.06 * 4 * t * (1 - t) * 0.5;
      var taper = 1 - Math.abs(t - 0.45) * 0.7;
      [1, -1].forEach(function (sgn) {
        var a = sgn * (0.95 - t * 0.25) + (sgn > 0 ? -0.1 : 0.1);
        ctx.strokeStyle = needleColor || '#2e6a4a';
        ctx.lineWidth = Math.max(1.2, len * 0.018);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(a) * nl * taper, py - Math.sin(a) * nl * taper * sgn);
        ctx.stroke();
      });
    }
    ctx.restore();
  }
  CPB.pineSprig = pineSprig;

  function pinecone(ctx, x, y, s, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.scale(s, s);
    var col = color || '#7a4a24';
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 46, 0, 0, TAU);
    ctx.fill();
    /* scales */
    for (var row = -3; row <= 3; row++) {
      var n = 3 - Math.abs(row) * 0.5;
      for (var c = -3; c <= 3; c++) {
        var sx = c * 11 + (row % 2 ? 5.5 : 0);
        var sy = row * 12;
        if (Math.abs(sx) > 30 - Math.abs(row) * 2) continue;
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath(); ctx.ellipse(sx, sy + 2, 7.5, 5.4, 0, 0, Math.PI); ctx.fill();
        ctx.fillStyle = 'rgba(255,214,160,0.22)';
        ctx.beginPath(); ctx.ellipse(sx, sy - 1, 6.4, 4.4, 0, Math.PI, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }
  CPB.pinecone = pinecone;

  function candySwirl(ctx, cx, cy, r, rot) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);
    ctx.fillStyle = '#fffaf2';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
    ctx.fillStyle = '#d7282f';
    for (var i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r * 1.05, (i * TAU) / 10, (i * TAU) / 10 + 0.19);
      ctx.closePath();
      ctx.fill();
    }
    /* spiral rings */
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = r * 0.07;
    for (var k = 1; k <= 2; k++) {
      ctx.beginPath(); ctx.arc(0, 0, r * k * 0.34, 0, TAU); ctx.stroke();
    }
    ctx.restore();
    var g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r);
    g.addColorStop(0, 'rgba(255,255,255,0.42)');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(60,10,14,0.22)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(90,20,24,0.25)';
    ctx.lineWidth = Math.max(1, r * 0.05);
    ctx.beginPath(); ctx.arc(0, 0, r - 0.5, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  CPB.candySwirl = candySwirl;

  function giftBox(ctx, x, y, w, h, bodyA, bodyB, ribbonColor, opts) {
    opts = opts || {};
    ctx.save();
    ctx.translate(x, y);
    var lidH = h * 0.24;
    /* body */
    var bg = ctx.createLinearGradient(0, 0, w, 0);
    bg.addColorStop(0, bodyB); bg.addColorStop(0.45, bodyA); bg.addColorStop(1, bodyB);
    ctx.fillStyle = bg;
    rr(ctx, 0, lidH * 0.6, w, h - lidH * 0.6, w * 0.04); ctx.fill();
    /* lid */
    var lg = ctx.createLinearGradient(0, 0, 0, lidH);
    lg.addColorStop(0, bodyA); lg.addColorStop(1, bodyB);
    ctx.fillStyle = lg;
    rr(ctx, -w * 0.04, 0, w * 1.08, lidH, w * 0.05); ctx.fill();
    /* ribbon vertical/horizontal */
    ctx.fillStyle = ribbonColor;
    ctx.fillRect(w * 0.42, 0, w * 0.16, h);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(w * 0.46, 0, w * 0.035, h);
    /* bow */
    var bw = w * 0.22;
    ctx.fillStyle = ribbonColor;
    ctx.beginPath(); ctx.ellipse(w * 0.5 - bw, -lidH * 0.15, bw, bw * 0.62, -0.35, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(w * 0.5 + bw, -lidH * 0.15, bw, bw * 0.62, 0.35, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(w * 0.5, -lidH * 0.1, bw * 0.42, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.ellipse(w * 0.5 - bw, -lidH * 0.12, bw * 0.45, bw * 0.22, -0.35, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(w * 0.5 + bw, -lidH * 0.12, bw * 0.45, bw * 0.22, 0.35, 0, TAU); ctx.fill();
    if (opts.pattern === 'dots') {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) {
        var px = w * 0.132 + i * w * 0.245, py = lidH + (h - lidH) * 0.17 + j * (h - lidH) * 0.3;
        if (Math.abs(px - w * 0.5) < w * 0.1) continue;
        ctx.beginPath(); ctx.arc(px, py, w * 0.022, 0, TAU); ctx.fill();
      }
    }
    /* shadow side */
    var sg = ctx.createLinearGradient(0, 0, 0, h);
    sg.addColorStop(0, 'rgba(255,255,255,0.12)');
    sg.addColorStop(0.5, 'rgba(255,255,255,0)');
    sg.addColorStop(1, 'rgba(0,0,0,0.24)');
    ctx.fillStyle = sg;
    rr(ctx, 0, lidH * 0.6, w, h - lidH * 0.6, w * 0.04); ctx.fill();
    ctx.restore();
  }
  CPB.giftBox = giftBox;

  /* ---------------- falling snow overlay ---------------- */
  var snowCache = {};
  function snowFlakes(level) {
    if (snowCache[level]) return snowCache[level];
    var heavy = level === 'heavy';
    var n = heavy ? 170 : 64;
    var rnd = mulberry32(heavy ? 9917 : 4421);
    var arr = [];
    for (var i = 0; i < n; i++) {
      var layer = rnd();
      arr.push({
        x: rnd(),
        y: rnd(),
        r: (heavy ? 0.0034 : 0.0021) + layer * (heavy ? 0.0098 : 0.0058),
        speed: (heavy ? 0.55 : 0.3) + layer * 0.75,
        sway: 0.008 + rnd() * 0.024,
        phase: rnd() * TAU,
        alpha: 0.42 + rnd() * 0.5,
        big: layer > 0.88
      });
    }
    snowCache[level] = arr;
    return arr;
  }
  CPB.drawSnow = function (ctx, W, H, level, t, opts) {
    if (!level || level === 'off') return;
    var flakes = snowFlakes(level);
    var alpha = (opts && opts.alpha != null) ? opts.alpha : 1;
    if (alpha <= 0) return;
    var u = Math.min(W, H);
    var heavy = level === 'heavy';
    ctx.save();
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      var yy = ((f.y + t * f.speed) % 1 + 1) % 1;
      var xx = ((f.x + Math.sin(t * TAU + f.phase) * f.sway) % 1 + 1) % 1;
      var X = xx * W, Y = yy * H;
      var R = f.r * u * (heavy ? 1.22 : 1);
      if (f.big && heavy) {
        var g = ctx.createRadialGradient(X, Y, 0, X, Y, R * 2.6);
        g.addColorStop(0, 'rgba(255,255,255,' + (0.5 * alpha * f.alpha) + ')');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(X, Y, R * 2.6, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = f.alpha * alpha * (heavy ? 0.92 : 0.82);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(X, Y, R, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  /* =====================================================================
     벡터 스티커 21종 — 모두 200×200 상자(중심 0,0) 안에 그린다
     ===================================================================== */
  function bowShape(ctx, colA, colB) {
    /* tails */
    ctx.fillStyle = colB;
    ctx.beginPath();
    ctx.moveTo(-6, 8); ctx.quadraticCurveTo(-30, 44, -58, 82);
    ctx.lineTo(-36, 76); ctx.lineTo(-40, 96);
    ctx.quadraticCurveTo(-12, 56, 8, 14); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, 8); ctx.quadraticCurveTo(30, 44, 58, 82);
    ctx.lineTo(36, 76); ctx.lineTo(40, 96);
    ctx.quadraticCurveTo(12, 56, -8, 14); ctx.closePath(); ctx.fill();
    /* loops */
    var lg = ctx.createLinearGradient(-90, -40, 90, 44);
    lg.addColorStop(0, colA); lg.addColorStop(0.5, colB); lg.addColorStop(1, colA);
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, 2); ctx.bezierCurveTo(-28, -50, -94, -46, -88, 4);
    ctx.bezierCurveTo(-84, 42, -28, 36, 0, 14); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 2); ctx.bezierCurveTo(28, -50, 94, -46, 88, 4);
    ctx.bezierCurveTo(84, 42, 28, 36, 0, 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath(); ctx.ellipse(-46, 8, 20, 12, -0.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(46, 8, 20, 12, 0.2, 0, TAU); ctx.fill();
    /* knot */
    var kg = ctx.createRadialGradient(-5, -6, 2, 0, 4, 24);
    kg.addColorStop(0, '#ffffff'); kg.addColorStop(0.25, colA); kg.addColorStop(1, colB);
    ctx.fillStyle = kg;
    rr(ctx, -17, -13, 34, 34, 11); ctx.fill();
  }

  function drawTextSticker(ctx, text, fontCss, sp, fill, stroke, strokeW) {
    var size = 70;
    ctx.font = fontCss.replace('SIZE', size);
    var spPx = size * (sp == null ? 0.04 : sp);
    var w = spacedWidth(ctx, text, spPx);
    var k = Math.min(1.02, 178 / Math.max(w, 1));
    ctx.save();
    ctx.scale(k, k);
    if (stroke) {
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.lineWidth = strokeW || 12;
      ctx.strokeStyle = stroke;
      drawSpaced(ctx, text, 0, size * 0.34, spPx, 'center', 'stroke');
    }
    ctx.fillStyle = fill;
    ctx.fillShadow = null;
    drawSpaced(ctx, text, 0, size * 0.34, spPx, 'center', 'fill');
    ctx.restore();
  }

  var STICKERS = [
    {
      id: 'santa-hat', name: '산타 모자',
      draw: function (ctx) {
        var cap = ctx.createLinearGradient(-70, -80, 60, 60);
        cap.addColorStop(0, '#f0565a'); cap.addColorStop(0.55, '#d22c34'); cap.addColorStop(1, '#9c1a22');
        ctx.fillStyle = cap;
        ctx.beginPath();
        ctx.moveTo(-82, 34);
        ctx.bezierCurveTo(-96, -24, -48, -84, 12, -90);
        ctx.bezierCurveTo(46, -93, 76, -76, 82, -46);
        ctx.bezierCurveTo(62, -54, 44, -42, 44, -18);
        ctx.bezierCurveTo(44, 6, 50, 22, 62, 34);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(90,10,16,0.3)';
        ctx.beginPath(); ctx.ellipse(-14, 16, 54, 14, -0.12, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,225,225,0.4)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-44, -26); ctx.quadraticCurveTo(-14, -66, 26, -72); ctx.stroke();
        /* fluffy brim */
        ctx.fillStyle = '#fff8ef';
        for (var i = 0; i < 8; i++) {
          var x = -88 + i * 22;
          ctx.beginPath(); ctx.arc(x, 40 + (i % 2 ? 5 : -1), 20, 0, TAU); ctx.fill();
        }
        ctx.fillStyle = '#ecd9c8';
        rr(ctx, -98, 46, 180, 14, 7); ctx.fill();
        /* pompom */
        var pg = ctx.createRadialGradient(80, -62, 3, 78, -52, 28);
        pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#e2cdb9');
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(78, -52, 24, 0, TAU); ctx.fill();
      }
    },
    {
      id: 'rudolph', name: '루돌프 뿔',
      draw: function (ctx) {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        function antler(dir) {
          ctx.save(); ctx.scale(dir, 1);
          ctx.strokeStyle = '#8a5632'; ctx.lineWidth = 14;
          ctx.beginPath(); ctx.moveTo(-12, 34); ctx.quadraticCurveTo(-40, 4, -40, -46); ctx.stroke();
          ctx.lineWidth = 11;
          ctx.beginPath(); ctx.moveTo(-30, 6); ctx.quadraticCurveTo(-62, -6, -74, -34); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-40, -24); ctx.quadraticCurveTo(-62, -30, -72, -12); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-22, -14); ctx.quadraticCurveTo(-2, -46, -8, -70); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,220,180,0.3)'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(-14, 26); ctx.quadraticCurveTo(-36, 0, -36, -42); ctx.stroke();
          ctx.restore();
        }
        antler(-1); antler(1);
        /* ears */
        ctx.fillStyle = '#9c6238';
        ctx.beginPath(); ctx.ellipse(-34, 50, 24, 13, -0.55, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(34, 50, 24, 13, 0.55, 0, TAU); ctx.fill();
        ctx.fillStyle = '#e7b98e';
        ctx.beginPath(); ctx.ellipse(-34, 50, 13, 6, -0.55, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(34, 50, 13, 6, 0.55, 0, TAU); ctx.fill();
        /* red nose */
        var ng = ctx.createRadialGradient(-10, 44, 3, 0, 54, 34);
        ng.addColorStop(0, '#fff3ea'); ng.addColorStop(0.2, '#ff8c80'); ng.addColorStop(0.6, '#e0282f'); ng.addColorStop(1, '#8e1018');
        ctx.fillStyle = ng;
        ctx.beginPath(); ctx.arc(0, 54, 32, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath(); ctx.ellipse(-10, 44, 8, 5, -0.5, 0, TAU); ctx.fill();
        sparkle4(ctx, 48, 30, 12, '#ffe9a8', 0.95);
        sparkle4(ctx, -52, 46, 8, '#ffe9a8', 0.9);
      }
    },
    {
      id: 'wreath', name: '리스',
      draw: function (ctx) {
        ctx.lineCap = 'round';
        for (var i = 0; i < 28; i++) {
          var a = (i / 28) * TAU;
          var r = 62;
          var x = Math.cos(a) * r, y = Math.sin(a) * r;
          ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2 + (i % 2 ? 0.62 : -0.62));
          var lg = ctx.createLinearGradient(-20, 0, 20, 0);
          lg.addColorStop(0, '#3f9362'); lg.addColorStop(1, '#1b4d32');
          ctx.fillStyle = lg;
          ctx.beginPath(); ctx.ellipse(0, 0, 22, 9.5, 0, 0, TAU); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.stroke();
          ctx.restore();
        }
        /* inner ring shadow */
        ctx.strokeStyle = 'rgba(10,40,24,0.4)'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(0, 0, 48, 0, TAU); ctx.stroke();
        /* berries */
        [[0, -64], [56, -32], [-56, -32], [40, 52], [-40, 52], [0, 64]].forEach(function (b) {
          var g = ctx.createRadialGradient(b[0] - 3, b[1] - 3, 1, b[0], b[1], 10);
          g.addColorStop(0, '#ff8a84'); g.addColorStop(0.5, '#d0262d'); g.addColorStop(1, '#7c1017');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(b[0], b[1], 10, 0, TAU); ctx.fill();
        });
        /* bow at bottom */
        ctx.save(); ctx.translate(0, 84); ctx.scale(0.66, 0.66); bowShape(ctx, '#e8454a', '#a61f27'); ctx.restore();
      }
    },
    {
      id: 'bow', name: '리본',
      draw: function (ctx) {
        ctx.save(); ctx.translate(0, -16); bowShape(ctx, '#f7d98c', '#c48a32'); ctx.restore();
        sparkle4(ctx, -62, -74, 11, '#fff3c4', 0.9);
        sparkle4(ctx, 64, 30, 9, '#fff3c4', 0.9);
      }
    },
    {
      id: 'gift', name: '선물상자',
      draw: function (ctx) {
        giftBox(ctx, -70, -46, 140, 128, '#e6454a', '#a81e27', '#f4cf7e', { pattern: 'dots' });
        sparkle4(ctx, -84, -70, 12, '#fff3c4', 0.9);
        sparkle4(ctx, 84, 44, 9, '#fff3c4', 0.85);
      }
    },
    {
      id: 'tree', name: '트리',
      draw: function (ctx) {
        /* trunk */
        ctx.fillStyle = '#7a4a26';
        rr(ctx, -13, 62, 26, 26, 5); ctx.fill();
        function tier(y0, y1, w) {
          var g = ctx.createLinearGradient(-w, 0, w, 0);
          g.addColorStop(0, '#1f5a3b'); g.addColorStop(0.45, '#3c8a5c'); g.addColorStop(1, '#184a30');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(0, y0);
          ctx.quadraticCurveTo(w * 0.42, y0 + (y1 - y0) * 0.62, w, y1 - 8);
          ctx.quadraticCurveTo(w * 0.6, y1 + 6, w * 0.28, y1 - 2);
          ctx.lineTo(-w * 0.28, y1 - 2);
          ctx.quadraticCurveTo(-w * 0.6, y1 + 6, -w, y1 - 8);
          ctx.quadraticCurveTo(-w * 0.42, y0 + (y1 - y0) * 0.56, 0, y0);
          ctx.closePath(); ctx.fill();
        }
        tier(-52, 6, 44); tier(-24, 36, 58); tier(8, 68, 70);
        /* snow on tiers */
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-22, 2); ctx.quadraticCurveTo(0, 8, 22, 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-30, 33); ctx.quadraticCurveTo(0, 40, 30, 33); ctx.stroke();
        /* garland */
        ctx.strokeStyle = '#f5cf78'; ctx.lineWidth = 4; ctx.setLineDash([3, 8]);
        ctx.beginPath(); ctx.moveTo(-36, 22); ctx.quadraticCurveTo(0, 44, 36, 22); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-48, 52); ctx.quadraticCurveTo(0, 74, 48, 52); ctx.stroke();
        ctx.setLineDash([]);
        /* ornaments */
        [[-26, 26, '#e83a40'], [16, 18, '#f5cf78'], [34, 54, '#fff3e0'], [-8, 56, '#e83a40'], [-40, 56, '#7fc3e8'], [8, 44, '#f5cf78'], [-14, 2, '#fff3e0']].forEach(function (o) {
          var g = ctx.createRadialGradient(o[0] - 2, o[1] - 2, 1, o[0], o[1], 7);
          g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, o[2]); g.addColorStop(1, 'rgba(0,0,0,0.35)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(o[0], o[1], 7, 0, TAU); ctx.fill();
        });
        /* star */
        var sg = ctx.createLinearGradient(0, -92, 0, -50);
        sg.addColorStop(0, '#fff5c8'); sg.addColorStop(1, '#e0a836');
        ctx.fillStyle = sg;
        starPath(ctx, 0, -66, 22, 9.5, 5, 0); ctx.fill();
      }
    },
    {
      id: 'snowman', name: '눈사람',
      draw: function (ctx) {
        function ball(cx, cy, r) {
          var g = ctx.createRadialGradient(cx - r * 0.36, cy - r * 0.4, r * 0.1, cx, cy, r);
          g.addColorStop(0, '#ffffff'); g.addColorStop(0.62, '#eaf3fb'); g.addColorStop(1, '#b9d2e8');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
        }
        /* twig arms */
        ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-38, -6); ctx.lineTo(-82, -34); ctx.moveTo(-62, -22); ctx.lineTo(-74, -46); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(38, -6); ctx.lineTo(82, -34); ctx.moveTo(62, -22); ctx.lineTo(74, -46); ctx.stroke();
        ball(0, 48, 52); ball(0, -8, 40); ball(0, -62, 32);
        /* buttons */
        ctx.fillStyle = '#2a2320';
        [[0, 28], [0, 48], [0, 68]].forEach(function (b) { ctx.beginPath(); ctx.arc(b[0], b[1], 5.4, 0, TAU); ctx.fill(); });
        /* eyes & smile */
        ctx.beginPath(); ctx.arc(-11, -70, 4.4, 0, TAU); ctx.arc(11, -70, 4.4, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#2a2320'; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.arc(0, -56, 14, 0.25, Math.PI - 0.25); ctx.stroke();
        /* carrot */
        ctx.fillStyle = '#f08a2c';
        ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(30, -56); ctx.lineTo(0, -49); ctx.closePath(); ctx.fill();
        /* scarf */
        ctx.fillStyle = '#d72b33';
        rr(ctx, -34, -36, 68, 17, 8); ctx.fill();
        var t = ctx.createLinearGradient(0, 0, 14, 0);
        ctx.fillStyle = '#b91f27';
        ctx.save(); ctx.translate(16, -24); ctx.rotate(0.12); rr(ctx, 0, 0, 16, 46, 5); ctx.fill(); ctx.restore();
        ctx.fillStyle = '#fff5ea';
        for (var i = 0; i < 4; i++) { ctx.fillRect(-28 + i * 16, -36, 5, 17); }
        /* hat */
        ctx.fillStyle = '#2b2624';
        rr(ctx, -30, -108, 60, 12, 5); ctx.fill();
        rr(ctx, -20, -136, 40, 32, 5); ctx.fill();
        ctx.fillStyle = '#d72b33';
        ctx.fillRect(-20, -112, 40, 8);
        ctx.fillStyle = '#2f7a4f';
        ctx.beginPath(); ctx.arc(16, -112, 5, 0, TAU); ctx.fill();
      }
    },
    {
      id: 'sparkle', name: '반짝이 별',
      draw: function (ctx) {
        var g = ctx.createRadialGradient(0, 0, 4, 0, 0, 96);
        g.addColorStop(0, '#fffbe6'); g.addColorStop(0.35, '#ffe08a'); g.addColorStop(1, 'rgba(255,200,90,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, 96, 0, TAU); ctx.fill();
        var sg = ctx.createLinearGradient(-70, -80, 70, 80);
        sg.addColorStop(0, '#fff7d2'); sg.addColorStop(0.5, '#f6c95e'); sg.addColorStop(1, '#d7912a');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(0, -86); ctx.quadraticCurveTo(9, -12, 74, 0); ctx.quadraticCurveTo(9, 12, 0, 86);
        ctx.quadraticCurveTo(-9, 12, -74, 0); ctx.quadraticCurveTo(-9, -12, 0, -86); ctx.closePath(); ctx.fill();
        sparkle4(ctx, -62, -58, 18, '#fff6d8', 0.95);
        sparkle4(ctx, 64, -50, 13, '#fff6d8', 0.9);
        sparkle4(ctx, 54, 62, 15, '#fff6d8', 0.9);
        sparkle4(ctx, -62, 54, 10, '#fff6d8', 0.85);
      }
    },
    {
      id: 'heart', name: '하트',
      draw: function (ctx) {
        var g = ctx.createLinearGradient(-60, -60, 50, 70);
        g.addColorStop(0, '#ff7a80'); g.addColorStop(0.5, '#e12c38'); g.addColorStop(1, '#a0151f');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 70);
        ctx.bezierCurveTo(-86, 12, -92, -50, -44, -62);
        ctx.bezierCurveTo(-20, -68, -4, -50, 0, -34);
        ctx.bezierCurveTo(4, -50, 20, -68, 44, -62);
        ctx.bezierCurveTo(92, -50, 86, 12, 0, 70);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-48, -36); ctx.quadraticCurveTo(-58, -20, -50, -4); ctx.stroke();
      }
    },
    {
      id: 'candy-cane', name: '사탕지팡이',
      draw: function (ctx) {
        /* path points: straight shaft (40, 92) -> (40, -22) then hook arc center (-2,-22) r 42 -> tip (-44,-4) */
        var pts = [];
        var i;
        for (i = 0; i <= 40; i++) pts.push([40, 92 - (92 + 22) * (i / 40)]);
        for (i = 1; i <= 40; i++) {
          var a = Math.PI - (Math.PI * (i / 40));
          /* from angle 0 (right) ccw to PI (left) */
          pts.push([-2 + Math.cos(a) * 42, -22 - Math.sin(a) * 42]);
        }
        for (i = 1; i <= 10; i++) pts.push([-44, -22 + 20 * (i / 10)]);
        /* total length */
        var acc = 0, segSize = 15;
        ctx.lineCap = 'butt'; ctx.lineWidth = 34; ctx.lineJoin = 'round';
        var prev = pts[0];
        var colorIdx = 0;
        for (i = 1; i < pts.length; i++) {
          var d = Math.hypot(pts[i][0] - prev[0], pts[i][1] - prev[1]);
          acc += d;
          if (acc >= segSize) { colorIdx++; acc = 0; }
          ctx.strokeStyle = colorIdx % 2 === 0 ? '#fffaf1' : '#d6262e';
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
          prev = pts[i];
        }
        /* glossy highlight along shaft */
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(29, 84); ctx.lineTo(29, -18); ctx.stroke();
        /* end outline / shading */
        ctx.strokeStyle = 'rgba(70,16,20,0.28)'; ctx.lineWidth = 34;
        ctx.beginPath(); ctx.moveTo(57, 92); ctx.lineTo(57, 90); ctx.stroke();
        sparkle4(ctx, 36, -70, 12, '#fff3c4', 0.9);
      }
    },
    {
      id: 'bell', name: '종',
      draw: function (ctx) {
        ctx.save(); ctx.rotate(-0.2);
        var g = ctx.createLinearGradient(-60, -60, 60, 70);
        g.addColorStop(0, '#fff2c2'); g.addColorStop(0.4, '#efc45f'); g.addColorStop(0.75, '#c08a30'); g.addColorStop(1, '#8e5f1a');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, -78);
        ctx.bezierCurveTo(38, -78, 52, -42, 54, 6);
        ctx.quadraticCurveTo(58, 34, 78, 46);
        ctx.quadraticCurveTo(64, 58, 0, 58);
        ctx.quadraticCurveTo(-64, 58, -78, 46);
        ctx.quadraticCurveTo(-58, 34, -54, 6);
        ctx.bezierCurveTo(-52, -42, -38, -78, 0, -78);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.32)';
        ctx.beginPath(); ctx.ellipse(-24, -22, 12, 34, 0.25, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(110,70,20,0.4)'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(-58, 40); ctx.quadraticCurveTo(0, 52, 58, 40); ctx.stroke();
        var cg = ctx.createRadialGradient(-5, 60, 2, 0, 68, 24);
        cg.addColorStop(0, '#fff2c2'); cg.addColorStop(1, '#a4702a');
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(0, 68, 18, 0, TAU); ctx.fill();
        ctx.fillStyle = '#c9363d';
        rr(ctx, -18, -98, 36, 18, 9); ctx.fill();
        ctx.restore();
        sparkle4(ctx, 62, -46, 12, '#fff3c4', 0.9);
      }
    },
    {
      id: 'stocking', name: '양말',
      draw: function (ctx) {
        ctx.save(); ctx.rotate(-0.12);
        var g = ctx.createLinearGradient(-50, -60, 60, 80);
        g.addColorStop(0, '#ea4a50'); g.addColorStop(1, '#a61c25');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-34, -58);
        ctx.lineTo(20, -58);
        ctx.quadraticCurveTo(24, 6, 34, 30);
        ctx.quadraticCurveTo(72, 34, 78, 58);
        ctx.quadraticCurveTo(82, 82, 44, 86);
        ctx.quadraticCurveTo(-30, 90, -46, 58);
        ctx.quadraticCurveTo(-56, 30, -44, -6);
        ctx.closePath(); ctx.fill();
        /* toe & heel */
        ctx.fillStyle = '#fff8ee';
        ctx.beginPath(); ctx.ellipse(52, 68, 30, 22, 0.25, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-38, 56, 18, 26, 0.2, 0, TAU); ctx.fill();
        /* cuff */
        var cg = ctx.createLinearGradient(0, -90, 0, -52);
        cg.addColorStop(0, '#ffffff'); cg.addColorStop(1, '#ead9c7');
        ctx.fillStyle = cg;
        rr(ctx, -42, -92, 70, 42, 14); ctx.fill();
        ctx.strokeStyle = 'rgba(180,150,120,0.35)'; ctx.lineWidth = 3;
        for (var i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-32 + i * 16, -86); ctx.lineTo(-32 + i * 16, -56); ctx.stroke(); }
        /* hanging loop */
        ctx.strokeStyle = '#c4282f'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(4, -100, 14, 0.2, Math.PI - 0.2); ctx.stroke();
        /* little snow dots */
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        [[-22, -20], [8, -28], [-8, 14], [10, 40]].forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, TAU); ctx.fill(); });
        ctx.restore();
      }
    },
    {
      id: 'holly', name: '홀리',
      draw: function (ctx) { hollyCluster(ctx, -6, 6, 1.28, -0.2); }
    },
    {
      id: 'ornament', name: '오너먼트',
      draw: function (ctx) {
        ctx.strokeStyle = '#d9b36a'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(0, -70); ctx.stroke();
        var g = ctx.createRadialGradient(-24, -30, 4, 0, 0, 78);
        g.addColorStop(0, '#ff8b8b'); g.addColorStop(0.35, '#de2f3a'); g.addColorStop(0.8, '#9c1622'); g.addColorStop(1, '#5e0c14');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 2, 70, 0, TAU); ctx.fill();
        /* band */
        ctx.save(); ctx.beginPath(); ctx.arc(0, 2, 70, 0, TAU); ctx.clip();
        ctx.fillStyle = 'rgba(245,207,120,0.92)';
        ctx.fillRect(-80, -22, 160, 10);
        ctx.fillRect(-80, 18, 160, 6);
        ctx.restore();
        /* highlight */
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath(); ctx.ellipse(-28, -28, 13, 22, -0.5, 0, TAU); ctx.fill();
        /* cap */
        var cg = ctx.createLinearGradient(-20, -80, 20, -62);
        cg.addColorStop(0, '#fff2c2'); cg.addColorStop(1, '#a9782f');
        ctx.fillStyle = cg;
        rr(ctx, -20, -80, 40, 20, 5); ctx.fill();
        sparkle4(ctx, 44, -52, 12, '#fff3c4', 0.9);
      }
    },
    {
      id: 'snowflake', name: '눈꽃',
      draw: function (ctx) {
        ctx.save();
        ctx.strokeStyle = 'rgba(120,175,225,0.5)'; ctx.lineWidth = 20; ctx.lineCap = 'round';
        ctx.beginPath();
        for (var i = 0; i < 6; i++) { ctx.moveTo(0, 0); ctx.lineTo(Math.cos(i * Math.PI / 3) * 84, Math.sin(i * Math.PI / 3) * 84); }
        ctx.stroke();
        ctx.restore();
        snowflake(ctx, 0, 0, 84, '#ffffff', 1, 8.5);
        ctx.fillStyle = '#cfe8ff';
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill();
      }
    },
    {
      id: 'star', name: '별',
      draw: function (ctx) {
        var g = ctx.createLinearGradient(-60, -70, 60, 70);
        g.addColorStop(0, '#fff7cf'); g.addColorStop(0.5, '#f4c552'); g.addColorStop(1, '#c28a26');
        ctx.fillStyle = g;
        starPath(ctx, 0, 6, 84, 38, 5, 0); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
        starPath(ctx, 0, 6, 70, 31, 5, 0); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath(); ctx.ellipse(-18, -18, 9, 5, -0.5, 0, TAU); ctx.fill();
      }
    },
    {
      id: 't-merry', name: 'MERRY',
      draw: function (ctx) { drawTextSticker(ctx, 'MERRY', "700 SIZE px 'Bodoni Moda','Hahmlet',Georgia,serif", 0.1, '#f8dc9a', '#4a0e14', 12); }
    },
    {
      id: 't-1225', name: '12.25',
      draw: function (ctx) { drawTextSticker(ctx, '12.25', "400 SIZE px 'Jua','Pretendard',sans-serif", 0.04, '#ffffff', '#c2272f', 16); }
    },
    {
      id: 't-xoxo', name: 'XOXO',
      draw: function (ctx) { drawTextSticker(ctx, 'XOXO', "700 SIZE px 'Gaegu','Nanum Pen',cursive", 0.06, '#ffe3ec', '#b13c5c', 11); }
    },
    {
      id: 't-2026', name: '2026',
      draw: function (ctx) { drawTextSticker(ctx, '2026', "700 SIZE px 'Bodoni Moda','Hahmlet',Georgia,serif", 0.16, '#eef1f6', '#2a2d36', 10); }
    },
    {
      id: 't-ho', name: 'HO HO HO',
      draw: function (ctx) { drawTextSticker(ctx, 'HO HO HO', "400 SIZE px 'Jua','Pretendard',sans-serif", 0.03, '#e73a42', '#fff7ea', 14); }
    }
  ];

  CPB.STICKERS = STICKERS;
  CPB.STICKER_MAP = {};
  STICKERS.forEach(function (s) { CPB.STICKER_MAP[s.id] = s; });

  CPB.drawSticker = function (ctx, type, x, y, size, rotDeg, opts) {
    var st = CPB.STICKER_MAP[type];
    if (!st || size <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(((rotDeg || 0) * Math.PI) / 180);
    var k = size / 200;
    ctx.scale(k, k);
    if (opts && opts.alpha != null) ctx.globalAlpha *= opts.alpha;
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 4;
    st.draw(ctx);
    ctx.restore();
  };

  /* =====================================================================
     샘플 데모 일러스트 4컷 (900×640) — 첫 화면을 완성된 느낌으로
     ===================================================================== */
  function softCircle(ctx, x, y, r, c0, c1) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }

  function pineSilhouette(ctx, x, baseY, h, w, col, snow) {
    ctx.fillStyle = col;
    for (var i = 0; i < 3; i++) {
      var t = i / 3;
      var topY = baseY - h + h * t * 0.72;
      var botY = baseY - h * 0.94 + h * (t + 1) * 0.36;
      var ww = w * (0.45 + t * 0.32);
      ctx.beginPath();
      ctx.moveTo(x, topY);
      ctx.lineTo(x + ww, botY);
      ctx.lineTo(x - ww, botY);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#2a1c14';
    ctx.fillRect(x - w * 0.05, baseY - h * 0.1, w * 0.1, h * 0.14);
    if (snow) {
      ctx.strokeStyle = 'rgba(240,248,255,0.72)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (var k = 0; k < 3; k++) {
        var ty = baseY - h + h * k * 0.3 + 14;
        var wy = w * (0.42 - k * 0.02);
        ctx.beginPath(); ctx.moveTo(x - wy, ty + 26); ctx.quadraticCurveTo(x, ty + 40, x + wy, ty + 26); ctx.stroke();
      }
    }
  }

  var samplePainters = [
    /* 0 — 눈 내리는 밤의 오두막 */
    function (ctx, W, H) {
      var sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0a1733'); sky.addColorStop(0.55, '#1b3563'); sky.addColorStop(1, '#3a5c8f');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      var rnd = mulberry32(11);
      /* stars */
      for (var i = 0; i < 90; i++) {
        var sx = rnd() * W, sy = rnd() * H * 0.62, sr = 0.7 + rnd() * 1.8;
        ctx.globalAlpha = 0.35 + rnd() * 0.55;
        ctx.fillStyle = '#fdf6dc';
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      /* moon */
      softCircle(ctx, 700, 118, 120, 'rgba(255,240,200,0.28)', 'rgba(255,240,200,0)');
      var mg = ctx.createRadialGradient(688, 106, 4, 700, 118, 58);
      mg.addColorStop(0, '#fffdf0'); mg.addColorStop(1, '#f1dc9c');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(700, 118, 56, 0, TAU); ctx.fill();
      /* far hills */
      ctx.fillStyle = '#152a4d';
      ctx.beginPath(); ctx.moveTo(0, 420); ctx.quadraticCurveTo(190, 330, 420, 410); ctx.quadraticCurveTo(640, 470, W, 380); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
      /* pines far */
      pineSilhouette(ctx, 80, 450, 240, 86, '#11253f', true);
      pineSilhouette(ctx, 178, 470, 180, 66, '#0f2038', true);
      pineSilhouette(ctx, 820, 440, 280, 100, '#10233c', true);
      pineSilhouette(ctx, 730, 470, 170, 62, '#12263f', true);
      /* snow ground */
      var gnd = ctx.createLinearGradient(0, 430, 0, H);
      gnd.addColorStop(0, '#e8f1fb'); gnd.addColorStop(0.5, '#c2d8ef'); gnd.addColorStop(1, '#8fb0d4');
      ctx.fillStyle = gnd;
      ctx.beginPath(); ctx.moveTo(0, 470); ctx.quadraticCurveTo(220, 430, 470, 470); ctx.quadraticCurveTo(720, 505, W, 452); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
      /* cottage */
      var cx = 440, cy = 478;
      ctx.fillStyle = '#5d2c24';
      rr(ctx, cx - 150, cy - 150, 300, 152, 6); ctx.fill();
      ctx.fillStyle = '#47201b';
      ctx.fillRect(cx + 60, cy - 150, 90, 152);
      /* roof */
      ctx.fillStyle = '#32181a';
      ctx.beginPath(); ctx.moveTo(cx - 178, cy - 148); ctx.lineTo(cx, cy - 268); ctx.lineTo(cx + 178, cy - 148); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#eef4fb';
      ctx.beginPath();
      ctx.moveTo(cx - 186, cy - 144); ctx.lineTo(cx, cy - 272); ctx.lineTo(cx + 186, cy - 144);
      ctx.quadraticCurveTo(cx + 150, cy - 170, cx + 96, cy - 152);
      ctx.quadraticCurveTo(cx + 30, cy - 186, cx - 30, cy - 152);
      ctx.quadraticCurveTo(cx - 110, cy - 178, cx - 186, cy - 144);
      ctx.closePath(); ctx.fill();
      /* chimney */
      ctx.fillStyle = '#4a201c'; ctx.fillRect(cx + 82, cy - 280, 42, 66);
      ctx.fillStyle = '#eef4fb'; rr(ctx, cx + 76, cy - 290, 54, 18, 8); ctx.fill();
      /* smoke */
      ctx.fillStyle = 'rgba(230,240,250,0.32)';
      [[112, -320, 16], [128, -352, 22], [150, -390, 28], [140, -430, 34]].forEach(function (p) {
        ctx.beginPath(); ctx.arc(cx + p[0], cy + p[1], p[2], 0, TAU); ctx.fill();
      });
      /* windows glow */
      [[-88, -104], [52, -104]].forEach(function (w) {
        softCircle(ctx, cx + w[0], cy + w[1], 70, 'rgba(255,196,96,0.55)', 'rgba(255,196,96,0)');
        var wg = ctx.createLinearGradient(0, cy + w[1] - 30, 0, cy + w[1] + 30);
        wg.addColorStop(0, '#fff0b0'); wg.addColorStop(1, '#ffbf52');
        ctx.fillStyle = wg;
        rr(ctx, cx + w[0] - 34, cy + w[1] - 32, 68, 64, 4); ctx.fill();
        ctx.strokeStyle = '#3f1a16'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(cx + w[0], cy + w[1] - 32); ctx.lineTo(cx + w[0], cy + w[1] + 32);
        ctx.moveTo(cx + w[0] - 34, cy + w[1]); ctx.lineTo(cx + w[0] + 34, cy + w[1]); ctx.stroke();
        ctx.strokeRect(cx + w[0] - 34, cy + w[1] - 32, 68, 64);
        /* tiny wreath in window */
        ctx.strokeStyle = '#2f7a4f'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(cx + w[0], cy + w[1], 12, 0, TAU); ctx.stroke();
        ctx.fillStyle = '#e0353c'; ctx.beginPath(); ctx.arc(cx + w[0], cy + w[1] + 12, 4, 0, TAU); ctx.fill();
      });
      /* door */
      ctx.fillStyle = '#7c3a26'; rr(ctx, cx - 26, cy - 92, 56, 94, 4); ctx.fill();
      ctx.fillStyle = '#f5c65a'; ctx.beginPath(); ctx.arc(cx + 18, cy - 44, 5, 0, TAU); ctx.fill();
      /* decorated tree beside cottage */
      ctx.save(); ctx.translate(700, 500);
      ctx.fillStyle = '#6b3f22'; ctx.fillRect(-8, -20, 16, 36);
      for (var t = 0; t < 3; t++) {
        var gg = ctx.createLinearGradient(-60, 0, 60, 0);
        gg.addColorStop(0, '#14472d'); gg.addColorStop(0.5, '#2e7b50'); gg.addColorStop(1, '#123f28');
        ctx.fillStyle = gg;
        var y0 = -200 + t * 62, hw = 46 + t * 26;
        ctx.beginPath(); ctx.moveTo(0, y0); ctx.lineTo(hw, y0 + 86); ctx.lineTo(-hw, y0 + 86); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#ffd873'; starPath(ctx, 0, -208, 20, 8.5, 5, 0); ctx.fill();
      var lights = ['#ff6b5e', '#ffd66e', '#7fd0ff', '#ff9ad2', '#fff2c2'];
      var r2 = mulberry32(5);
      for (var l = 0; l < 22; l++) {
        var ly = -160 + r2() * 190, lx = (r2() - 0.5) * (30 + (ly + 200) * 0.5);
        softCircle(ctx, lx, ly, 10, lights[l % lights.length], 'rgba(255,255,255,0)');
        ctx.fillStyle = lights[l % lights.length];
        ctx.beginPath(); ctx.arc(lx, ly, 3.6, 0, TAU); ctx.fill();
      }
      ctx.restore();
      /* lamp post */
      ctx.fillStyle = '#1c2230'; ctx.fillRect(250, 330, 10, 170);
      softCircle(ctx, 255, 320, 56, 'rgba(255,205,120,0.65)', 'rgba(255,205,120,0)');
      ctx.fillStyle = '#ffe8a8'; rr(ctx, 240, 306, 30, 34, 8); ctx.fill();
      ctx.fillStyle = '#1c2230'; rr(ctx, 236, 300, 38, 10, 5); ctx.fill();
      /* falling snow */
      var r3 = mulberry32(21);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (var s = 0; s < 70; s++) {
        var px = r3() * W, py = r3() * H, pr = 1.2 + r3() * 3.4;
        ctx.globalAlpha = 0.35 + r3() * 0.55;
        ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    },

    /* 1 — 반짝이는 크리스마스 트리 */
    function (ctx, W, H) {
      var bg = ctx.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H * 0.5, W * 0.72);
      bg.addColorStop(0, '#1f5a43'); bg.addColorStop(0.55, '#0f3a2c'); bg.addColorStop(1, '#082019');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      var rnd = mulberry32(77);
      /* warm bokeh */
      for (var i = 0; i < 26; i++) {
        var bx = rnd() * W, by = rnd() * H, br = 18 + rnd() * 60;
        var bc = ['255,214,130', '255,170,120', '255,240,200'][i % 3];
        softCircle(ctx, bx, by, br, 'rgba(' + bc + ',' + (0.05 + rnd() * 0.13) + ')', 'rgba(' + bc + ',0)');
      }
      /* gold confetti dots */
      ctx.fillStyle = 'rgba(255,225,150,0.75)';
      for (var c = 0; c < 60; c++) {
        ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, 1 + rnd() * 2.6, 0, TAU); ctx.fill();
      }
      /* glow behind tree */
      softCircle(ctx, 450, 300, 330, 'rgba(255,214,120,0.2)', 'rgba(255,214,120,0)');
      /* trunk */
      ctx.fillStyle = '#6b3f22'; rr(ctx, 420, 540, 60, 80, 8); ctx.fill();
      /* tree tiers */
      function tier(y0, y1, w) {
        var g = ctx.createLinearGradient(450 - w, 0, 450 + w, 0);
        g.addColorStop(0, '#123f2a'); g.addColorStop(0.42, '#2f8a58'); g.addColorStop(0.7, '#1f6b44'); g.addColorStop(1, '#0f3826');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(450, y0);
        ctx.quadraticCurveTo(450 + w * 0.4, y0 + (y1 - y0) * 0.66, 450 + w, y1 - 12);
        ctx.quadraticCurveTo(450 + w * 0.55, y1 + 12, 450 + w * 0.2, y1 + 2);
        for (var k = -3; k <= 3; k++) {
          ctx.quadraticCurveTo(450 + k * w * 0.11, y1 + (k % 2 ? 22 : 6), 450 + k * w * 0.13 - w * 0.07, y1 + 2);
        }
        ctx.lineTo(450 - w * 0.2, y1 + 2);
        ctx.quadraticCurveTo(450 - w * 0.55, y1 + 12, 450 - w, y1 - 12);
        ctx.quadraticCurveTo(450 - w * 0.4, y0 + (y1 - y0) * 0.6, 450, y0);
        ctx.closePath(); ctx.fill();
        /* snow-dusted top edges */
        ctx.strokeStyle = 'rgba(230,246,255,0.42)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(450 - w * 0.34, y1 - 30); ctx.quadraticCurveTo(450, y1 - 12, 450 + w * 0.34, y1 - 30); ctx.stroke();
      }
      tier(96, 250, 120); tier(196, 360, 168); tier(300, 486, 224); tier(410, 610, 286);
      /* garland swags */
      ctx.strokeStyle = '#f3cd76'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.setLineDash([2, 11]);
      [[-100, 226, 100, 120], [-150, 330, 150, 150], [-196, 452, 196, 170], [-236, 566, 236, 200]].forEach(function (s) {
        ctx.beginPath(); ctx.moveTo(450 + s[0], s[1]); ctx.quadraticCurveTo(450, s[1] + s[3] * 0.62, 450 + s[2], s[1]); ctx.stroke();
      });
      ctx.setLineDash([]);
      /* ornaments */
      var cols = ['#e63a42', '#f6cf74', '#fff4e0', '#7fc7f0', '#e63a42', '#f6cf74', '#ff8fb3'];
      var rr2 = mulberry32(41);
      for (var o = 0; o < 46; o++) {
        var oy = 140 + rr2() * 450;
        var maxX = 40 + (oy - 100) * 0.52;
        var ox = 450 + (rr2() - 0.5) * 2 * maxX;
        var orr = 9 + rr2() * 8;
        var col = cols[o % cols.length];
        var og = ctx.createRadialGradient(ox - orr * 0.35, oy - orr * 0.35, 1, ox, oy, orr);
        og.addColorStop(0, '#ffffff'); og.addColorStop(0.3, col); og.addColorStop(1, 'rgba(0,0,0,0.45)');
        ctx.fillStyle = og;
        ctx.beginPath(); ctx.arc(ox, oy, orr, 0, TAU); ctx.fill();
        softCircle(ctx, ox, oy, orr * 2.6, 'rgba(255,240,190,0.14)', 'rgba(255,240,190,0)');
      }
      /* star topper */
      softCircle(ctx, 450, 76, 110, 'rgba(255,225,130,0.55)', 'rgba(255,225,130,0)');
      var sg = ctx.createLinearGradient(400, 30, 500, 120);
      sg.addColorStop(0, '#fffbe0'); sg.addColorStop(0.5, '#f7cd62'); sg.addColorStop(1, '#c98f2c');
      ctx.fillStyle = sg;
      starPath(ctx, 450, 76, 58, 25, 5, 0); ctx.fill();
      /* gifts */
      giftBox(ctx, 176, 520, 150, 124, '#e03a42', '#9c1a23', '#f4cf7e', { pattern: 'dots' });
      giftBox(ctx, 566, 512, 168, 136, '#2f7a58', '#1a4c36', '#f6e8c8', {});
      giftBox(ctx, 356, 564, 118, 92, '#f1e3c8', '#c9b28c', '#d5323a', {});
      /* snow dots */
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      var r4 = mulberry32(9);
      for (var s2 = 0; s2 < 60; s2++) {
        ctx.globalAlpha = 0.25 + r4() * 0.55;
        ctx.beginPath(); ctx.arc(r4() * W, r4() * H, 1 + r4() * 3, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    },

    /* 2 — 빨간 목도리 눈사람 */
    function (ctx, W, H) {
      var bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#a9d2f2'); bg.addColorStop(0.55, '#d8ecfa'); bg.addColorStop(1, '#f3faff');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      var rnd = mulberry32(303);
      /* big soft snowflakes */
      for (var i = 0; i < 9; i++) {
        snowflake(ctx, 60 + rnd() * (W - 120), 50 + rnd() * 330, 22 + rnd() * 26, '#ffffff', 0.75, 4);
      }
      /* snow hills */
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(0, 470); ctx.quadraticCurveTo(240, 400, 480, 462); ctx.quadraticCurveTo(720, 520, W, 440); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(170,205,235,0.35)';
      ctx.beginPath(); ctx.moveTo(0, 560); ctx.quadraticCurveTo(300, 500, 560, 560); ctx.quadraticCurveTo(760, 600, W, 548); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
      /* pines in back */
      pineSilhouette(ctx, 110, 468, 250, 96, '#3c7a63', true);
      pineSilhouette(ctx, 810, 458, 290, 104, '#356e59', true);
      /* snowman shadow */
      ctx.fillStyle = 'rgba(120,160,200,0.35)';
      ctx.beginPath(); ctx.ellipse(452, 600, 180, 26, 0, 0, TAU); ctx.fill();
      /* body balls */
      function ball(cx, cy, r) {
        var g = ctx.createRadialGradient(cx - r * 0.36, cy - r * 0.42, r * 0.08, cx, cy, r);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#eef6fd'); g.addColorStop(1, '#b3cfe7');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
      }
      /* twig arms */
      ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(340, 360); ctx.lineTo(232, 272); ctx.moveTo(286, 316); ctx.lineTo(262, 258); ctx.moveTo(282, 314); ctx.lineTo(232, 322); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(560, 360); ctx.lineTo(668, 272); ctx.moveTo(614, 316); ctx.lineTo(638, 258); ctx.moveTo(618, 314); ctx.lineTo(668, 322); ctx.stroke();
      ball(450, 486, 140); ball(450, 296, 104); ball(450, 148, 82);
      /* buttons */
      ctx.fillStyle = '#2b2420';
      [[450, 250], [450, 300], [450, 350]].forEach(function (b) { ctx.beginPath(); ctx.arc(b[0], b[1], 11, 0, TAU); ctx.fill(); });
      [[450, 440], [450, 490], [450, 540]].forEach(function (b) {
        var bg2 = ctx.createRadialGradient(b[0] - 3, b[1] - 3, 1, b[0], b[1], 14);
        bg2.addColorStop(0, '#6a5a50'); bg2.addColorStop(1, '#1f1a17');
        ctx.fillStyle = bg2; ctx.beginPath(); ctx.arc(b[0], b[1], 14, 0, TAU); ctx.fill();
      });
      /* face */
      ctx.fillStyle = '#2b2420';
      ctx.beginPath(); ctx.arc(420, 128, 10, 0, TAU); ctx.arc(480, 128, 10, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(416, 124, 3, 0, TAU); ctx.arc(476, 124, 3, 0, TAU); ctx.fill();
      /* carrot */
      var cg = ctx.createLinearGradient(450, 148, 560, 168);
      cg.addColorStop(0, '#ffa63c'); cg.addColorStop(1, '#e6711c');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.moveTo(448, 146); ctx.lineTo(566, 168); ctx.lineTo(448, 184); ctx.closePath(); ctx.fill();
      /* smile: coal dots */
      ctx.fillStyle = '#2b2420';
      for (var s = 0; s < 6; s++) {
        var a = 0.28 + (s / 5) * (Math.PI - 0.56);
        ctx.beginPath(); ctx.arc(450 + Math.cos(a) * 44, 178 + Math.sin(a) * 26 + 8, 5.4, 0, TAU); ctx.fill();
      }
      /* cheeks */
      softCircle(ctx, 396, 166, 26, 'rgba(255,140,150,0.5)', 'rgba(255,140,150,0)');
      softCircle(ctx, 504, 166, 26, 'rgba(255,140,150,0.5)', 'rgba(255,140,150,0)');
      /* scarf */
      var scg = ctx.createLinearGradient(340, 200, 560, 250);
      scg.addColorStop(0, '#ef464d'); scg.addColorStop(1, '#b31f28');
      ctx.fillStyle = scg;
      ctx.beginPath();
      ctx.moveTo(350, 210); ctx.quadraticCurveTo(450, 250, 550, 210); ctx.lineTo(556, 252);
      ctx.quadraticCurveTo(450, 294, 344, 252); ctx.closePath(); ctx.fill();
      /* scarf tail */
      ctx.save(); ctx.translate(504, 250); ctx.rotate(-0.16);
      ctx.fillStyle = '#c9242d'; rr(ctx, 0, 0, 62, 150, 14); ctx.fill();
      ctx.fillStyle = '#fff1e0';
      for (var b = 0; b < 4; b++) ctx.fillRect(8, 96 + b * 14, 26, 5);
      for (var f = 0; f < 6; f++) { ctx.fillStyle = '#c9242d'; ctx.fillRect(f * 11, 142, 5, 16); }
      ctx.restore();
      /* hat */
      ctx.fillStyle = '#2a2523';
      rr(ctx, 380, 40, 140, 22, 10); ctx.fill();
      rr(ctx, 398, -32, 104, 78, 10); ctx.fill();
      ctx.fillStyle = '#e0333a'; ctx.fillRect(398, 30, 104, 16);
      ctx.save(); ctx.translate(452, 34); ctx.scale(0.34, 0.34); hollyCluster(ctx, 0, 0, 1.1, -0.3); ctx.restore();
      /* snow dots */
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      var r5 = mulberry32(15);
      for (var d = 0; d < 60; d++) {
        ctx.globalAlpha = 0.4 + r5() * 0.55;
        ctx.beginPath(); ctx.arc(r5() * W, r5() * H, 1.2 + r5() * 3.6, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    },

    /* 3 — 선물 더미와 리스 */
    function (ctx, W, H) {
      var bg = ctx.createRadialGradient(W * 0.5, H * 0.34, 30, W * 0.5, H * 0.5, W * 0.72);
      bg.addColorStop(0, '#7d1c26'); bg.addColorStop(0.5, '#57121b'); bg.addColorStop(1, '#2f090f');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      var rnd = mulberry32(505);
      var dots = ['255,214,130', '255,150,130', '255,235,200'];
      for (var i = 0; i < 24; i++) {
        var bx = rnd() * W, by = rnd() * H * 0.7, br = 14 + rnd() * 54;
        softCircle(ctx, bx, by, br, 'rgba(' + dots[i % 3] + ',' + (0.05 + rnd() * 0.12) + ')', 'rgba(' + dots[i % 3] + ',0)');
      }
      /* table */
      var tg = ctx.createLinearGradient(0, H - 190, 0, H);
      tg.addColorStop(0, '#3a1b16'); tg.addColorStop(1, '#1c0c0a');
      ctx.fillStyle = tg;
      ctx.fillRect(0, H - 176, W, 176);
      ctx.fillStyle = 'rgba(255,210,140,0.12)'; ctx.fillRect(0, H - 176, W, 5);
      /* wreath on the wall */
      ctx.save(); ctx.translate(690, 170); ctx.scale(1.5, 1.5);
      for (var w = 0; w < 30; w++) {
        var a = (w / 30) * TAU;
        ctx.save(); ctx.translate(Math.cos(a) * 60, Math.sin(a) * 60); ctx.rotate(a + Math.PI / 2 + (w % 2 ? 0.6 : -0.6));
        var lg = ctx.createLinearGradient(-20, 0, 20, 0);
        lg.addColorStop(0, '#3c8f5e'); lg.addColorStop(1, '#1a4a30');
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.ellipse(0, 0, 22, 9.5, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }
      [[0, -62], [54, -32], [-54, -32], [38, 50], [-38, 50], [0, 62]].forEach(function (b) {
        ctx.fillStyle = '#d5292f'; ctx.beginPath(); ctx.arc(b[0], b[1], 10, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(b[0] - 3, b[1] - 3, 3, 0, TAU); ctx.fill();
      });
      ctx.save(); ctx.translate(0, 84); ctx.scale(0.7, 0.7); bowShape(ctx, '#f1c86e', '#b07a2a'); ctx.restore();
      ctx.restore();
      /* pine sprigs on table */
      pineSprig(ctx, 30, H - 160, 210, -0.35, '#5a3a22', '#2a6a48', 36);
      pineSprig(ctx, W - 30, H - 150, 230, Math.PI + 0.28, '#5a3a22', '#2a6a48', 38);
      pinecone(ctx, 120, H - 122, 0.9, 0.4);
      pinecone(ctx, W - 110, H - 118, 0.8, -0.5);
      /* gift stack */
      giftBox(ctx, 250, 330, 400, 270, '#e4474c', '#a41c25', '#f5d284', { pattern: 'dots' });
      giftBox(ctx, 478, 438, 250, 190, '#f4ead4', '#c9b38d', '#d5313a', {});
      giftBox(ctx, 150, 470, 200, 150, '#2f7d5b', '#1b4d38', '#f6e3b8', {});
      /* sparkles */
      sparkle4(ctx, 150, 150, 26, '#fff1c4', 0.95);
      sparkle4(ctx, 560, 90, 18, '#fff1c4', 0.9);
      sparkle4(ctx, 790, 400, 22, '#fff1c4', 0.9);
      sparkle4(ctx, 80, 400, 14, '#fff1c4', 0.85);
      sparkle4(ctx, 660, 500, 14, '#fff1c4', 0.85);
      /* snow dots */
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      var r6 = mulberry32(88);
      for (var d = 0; d < 60; d++) {
        ctx.globalAlpha = 0.2 + r6() * 0.5;
        ctx.beginPath(); ctx.arc(r6() * W, r6() * H, 1 + r6() * 3, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  ];

  CPB.makeSampleArt = function () {
    var SW = 900, SH = 640;
    var out = [];
    for (var i = 0; i < samplePainters.length; i++) {
      var c = document.createElement('canvas');
      c.width = SW; c.height = SH;
      var x = c.getContext('2d');
      x.save();
      samplePainters[i](x, SW, SH);
      x.restore();
      /* small honest SAMPLE tag */
      x.save();
      x.fillStyle = 'rgba(10,6,8,0.42)';
      rr(x, SW - 118, SH - 40, 96, 26, 13); x.fill();
      x.fillStyle = 'rgba(255,244,224,0.9)';
      x.font = "600 13px 'JetBrains Mono', monospace";
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('SAMPLE', SW - 70, SH - 26);
      x.restore();
      out.push(c);
    }
    return out;
  };

  /* ---------------- noise / grain helpers ---------------- */
  var grainCache = {};
  CPB.grainCanvas = function (seed) {
    seed = seed || 1;
    if (grainCache[seed]) return grainCache[seed];
    var c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    var x = c.getContext('2d');
    var img = x.createImageData(128, 128);
    var rnd = mulberry32(seed * 7919 + 13);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = 128 + (rnd() - 0.5) * 200;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    grainCache[seed] = c;
    return c;
  };

  /* overlay film grain over a region (soft-light-ish via low alpha) */
  CPB.grainOverlay = function (ctx, x, y, w, h, alpha, seed, mode) {
    var gc = CPB.grainCanvas(seed);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = mode || 'overlay';
    var pat = ctx.createPattern(gc, 'repeat');
    ctx.fillStyle = pat;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  };
})();
