/* =====================================================================
   크리스마스 인생네컷 — video.js
   부스 촬영·인화 과정 리플레이(타임랩스) 렌더러 + MediaRecorder(MP4/WebM)
   + MediaRecorder를 못 쓰는 기기용 순수 JS GIF89a 인코더 폴백
   ===================================================================== */
(function () {
  'use strict';

  var CPB = window.CPB;
  var TAU = Math.PI * 2;
  var clamp = CPB.clamp;
  var ease = CPB.ease;

  var VW = 720;
  var VH = 1280;
  CPB.VIDEO_SIZE = { w: VW, h: VH };

  /* ---------------------------------------------------------------
     Timeline — 약 7~8초, 30fps
       opening 0.9s → shots N×1.15s → decorating 1.15s → ending 1.5s
     --------------------------------------------------------------- */
  CPB.buildTimeline = function (nCells) {
    var open = 0.9, shot = 1.15, deco = 1.15, end = 1.5;
    var shotsEnd = open + nCells * shot;
    var decoEnd = shotsEnd + deco;
    var total = decoEnd + end;
    return {
      open: open, shot: shot, deco: deco, end: end,
      shotsStart: open, shotsEnd: shotsEnd,
      decoStart: shotsEnd, decoEnd: decoEnd,
      endStart: decoEnd, total: total
    };
  };

  /* ---------------------------------------------------------------
     Format detection
     --------------------------------------------------------------- */
  CPB.pickMimeType = function () {
    if (typeof window.MediaRecorder === 'undefined' || !window.MediaRecorder.isTypeSupported) return null;
    var cands = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    for (var i = 0; i < cands.length; i++) {
      try { if (window.MediaRecorder.isTypeSupported(cands[i])) return cands[i]; } catch (e) { /* ignore */ }
    }
    return null;
  };

  CPB.canRecordVideo = function () {
    if (typeof window.MediaRecorder === 'undefined') return false;
    if (!(window.HTMLCanvasElement && window.HTMLCanvasElement.prototype &&
      typeof window.HTMLCanvasElement.prototype.captureStream === 'function')) return false;
    return !!CPB.pickMimeType();
  };

  CPB.videoSupportLabel = function () {
    if (!CPB.canRecordVideo()) return 'GIF';
    var m = CPB.pickMimeType() || '';
    return m.indexOf('mp4') >= 0 ? 'MP4' : 'WebM';
  };

  /* ---------------------------------------------------------------
     Booth scene + sheet compositing for one frame at time t (seconds)
     --------------------------------------------------------------- */
  var sheetCanvas = null;

  function fitSheet(L) {
    var box = { x: 66, y: 128, w: 588, h: 952 };
    var scale = Math.min(box.w / L.W, box.h / L.H);
    var sw = L.W * scale, sh = L.H * scale;
    return {
      x: box.x + (box.w - sw) / 2,
      y: box.y + (box.h - sh) / 2,
      w: sw, h: sh, scale: scale
    };
  }

  CPB.renderProcessFrame = function (ctx, t, snapshot, L) {
    var tl = CPB.buildTimeline(L.cells.length);
    var fit = fitSheet(L);
    var DPR1 = ctx;
    DPR1.setTransform(1, 0, 0, 1, 0, 0);
    DPR1.globalAlpha = 1;
    DPR1.globalCompositeOperation = 'source-over';

    /* ---------- booth backdrop: velvet curtain + spotlight ---------- */
    var bg = DPR1.createLinearGradient(0, 0, 0, VH);
    bg.addColorStop(0, '#241c1e');
    bg.addColorStop(0.45, '#151112');
    bg.addColorStop(1, '#090708');
    DPR1.fillStyle = bg;
    DPR1.fillRect(0, 0, VW, VH);
    for (var f = 0; f < 12; f++) {
      var fx = ((f + 0.5) / 12) * VW, bw = 92;
      var fg = DPR1.createLinearGradient(fx - bw, 0, fx + bw, 0);
      fg.addColorStop(0, 'rgba(0,0,0,0)');
      fg.addColorStop(0.45, 'rgba(0,0,0,0.34)');
      fg.addColorStop(0.62, 'rgba(255,180,140,0.065)');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      DPR1.fillStyle = fg;
      DPR1.fillRect(fx - bw, 0, bw * 2, VH);
    }
    var sp = DPR1.createRadialGradient(VW / 2, 560, 40, VW / 2, 560, 640);
    sp.addColorStop(0, 'rgba(255,232,205,0.16)');
    sp.addColorStop(0.5, 'rgba(255,224,190,0.06)');
    sp.addColorStop(1, 'rgba(255,224,190,0)');
    DPR1.fillStyle = sp;
    DPR1.fillRect(0, 0, VW, VH);
    var vg = DPR1.createRadialGradient(VW / 2, VH * 0.45, 240, VW / 2, VH * 0.5, 900);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(4,1,2,0.72)');
    DPR1.fillStyle = vg;
    DPR1.fillRect(0, 0, VW, VH);

    /* warm floor glow at the very bottom */
    var fl = DPR1.createLinearGradient(0, VH - 130, 0, VH);
    fl.addColorStop(0, 'rgba(255,226,190,0)');
    fl.addColorStop(1, 'rgba(255,226,190,0.10)');
    DPR1.fillStyle = fl;
    DPR1.fillRect(0, VH - 130, VW, 130);

    /* background snow (behind the print) */
    CPB.drawSnow(DPR1, VW, VH, 'calm', t * 0.09, { alpha: 0.42 });

    /* ---------- top marquee bulbs ---------- */
    var nBulbs = 13;
    for (var b = 0; b < nBulbs; b++) {
      var bx = 44 + (b * (VW - 88)) / (nBulbs - 1);
      var by = 46;
      var tw = 0.62 + 0.38 * Math.sin(t * 5.2 + b * 0.9);
      var gl = DPR1.createRadialGradient(bx, by, 0, bx, by, 30);
      gl.addColorStop(0, 'rgba(255,238,214,' + (0.68 * tw) + ')');
      gl.addColorStop(0.4, 'rgba(255,222,190,' + (0.24 * tw) + ')');
      gl.addColorStop(1, 'rgba(255,222,190,0)');
      DPR1.fillStyle = gl;
      DPR1.beginPath(); DPR1.arc(bx, by, 30, 0, TAU); DPR1.fill();
      var bg2 = DPR1.createRadialGradient(bx - 2, by - 3, 1, bx, by, 8);
      bg2.addColorStop(0, '#fff8ea');
      bg2.addColorStop(0.6, '#e6cfa8');
      bg2.addColorStop(1, '#7d6544');
      DPR1.fillStyle = bg2;
      DPR1.beginPath(); DPR1.arc(bx, by, 7.5, 0, TAU); DPR1.fill();
    }
    var wire = DPR1.createLinearGradient(0, 0, VW, 0);
    wire.addColorStop(0, 'rgba(233,220,198,0)');
    wire.addColorStop(0.5, 'rgba(233,220,198,0.45)');
    wire.addColorStop(1, 'rgba(233,220,198,0)');
    DPR1.strokeStyle = wire;
    DPR1.lineWidth = 2;
    DPR1.beginPath(); DPR1.moveTo(20, 46); DPR1.lineTo(VW - 20, 46); DPR1.stroke();

    /* ---------- animation envelopes ---------- */
    var sheetAlpha = 1, scaleK = 1, yoff = 0, rot = 0;
    if (t < tl.shotsStart) {
      var po = clamp(t / 0.62, 0, 1);
      var eo = ease.outCubic(po);
      sheetAlpha = clamp(t / 0.4, 0, 1);
      scaleK = 0.93 + 0.07 * eo;
      yoff = 58 * (1 - eo);
    } else if (t >= tl.endStart) {
      var te = t - tl.endStart;
      var ee = ease.outCubic(clamp(te / 0.75, 0, 1));
      scaleK = 1 - 0.02 * ee;
      yoff = 20 * ee;
      rot = Math.sin(te * 7.2) * 0.024 * Math.exp(-te * 1.75);
    }

    /* cell / sticker / caption animation state */
    var cellAnim = function (i) {
      if (t < tl.shotsStart) return { show: 0, counter: '' };
      var li = t - tl.shotsStart - i * tl.shot;
      if (li < 0) return { show: 0, counter: '' };
      if (li < 0.82) {
        var c = li < 0.26 ? '3' : li < 0.5 ? '2' : li < 0.72 ? '1' : '';
        return { show: 0, counter: c };
      }
      var p = clamp((li - 0.82) / 0.33, 0, 1);
      var e = ease.outCubic(p);
      return {
        show: 1,
        zoomBoost: 1 + 0.24 * (1 - e),
        alpha: clamp(p * 3, 0, 1),
        settle: Math.max(0, 1 - p * 1.5) * 0.65,
        counter: ''
      };
    };
    var stickerAnim = null;
    var captionChars = null, dateAlpha = 1, snowAlpha = 1;
    if (t < tl.decoStart) {
      stickerAnim = function () { return { scale: 0, alpha: 0 }; };
      captionChars = 0; dateAlpha = 0; snowAlpha = 0;
    } else if (t < tl.endStart) {
      var dt = t - tl.decoStart;
      stickerAnim = function (j) {
        var dj = dt - j * 0.085;
        if (dj <= 0) return { scale: 0, alpha: 0 };
        var p2 = clamp(dj / 0.3, 0, 1);
        return {
          scale: ease.outBack(p2),
          alpha: clamp(dj / 0.08, 0, 1),
          wobble: Math.sin(dj * 20) * 5 * (1 - clamp(dj / 0.4, 0, 1))
        };
      };
      var totalChars = Array.from(snapshot.caption || '').length;
      captionChars = Math.floor(clamp((dt - 0.42) / 0.5, 0, 1) * totalChars);
      dateAlpha = clamp((dt - 0.56) / 0.3, 0, 1);
      snowAlpha = clamp(dt / 0.4, 0, 1);
    }

    /* flash envelope */
    var flashA = 0;
    for (var ci = 0; ci < L.cells.length; ci++) {
      var lif = t - tl.shotsStart - ci * tl.shot;
      if (lif >= 0.82 && lif < 1.08) flashA = Math.max(flashA, (1 - (lif - 0.82) / 0.26) * 0.92);
    }
    if (t >= tl.shotsStart && t < tl.shotsEnd) scaleK += flashA * 0.012;

    /* ---------- render print sheet offscreen ---------- */
    var swi = Math.max(2, Math.ceil(fit.w)), shi = Math.max(2, Math.ceil(fit.h));
    if (!sheetCanvas) sheetCanvas = document.createElement('canvas');
    if (sheetCanvas.width !== swi || sheetCanvas.height !== shi) {
      sheetCanvas.width = swi;
      sheetCanvas.height = shi;
    }
    var sctx = sheetCanvas.getContext('2d');
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.clearRect(0, 0, swi, shi);
    sctx.setTransform(swi / L.W, 0, 0, shi / L.H, 0, 0);
    CPB.renderComposite(sctx, L, snapshot, {
      cellAnim: cellAnim,
      stickerAnim: stickerAnim,
      captionChars: captionChars,
      dateAlpha: dateAlpha,
      snowAlpha: snowAlpha,
      snowT: t * 0.2,
      placeholder: true,
      selection: false
    });
    sctx.setTransform(1, 0, 0, 1, 0, 0);

    /* ---------- draw sheet with shadow & motion ---------- */
    var cx = fit.x + fit.w / 2, cy = fit.y + fit.h / 2;
    DPR1.save();
    DPR1.globalAlpha = sheetAlpha;
    DPR1.translate(cx, cy + yoff);
    DPR1.rotate(rot);
    DPR1.scale(scaleK, scaleK);
    DPR1.translate(-cx, -cy);
    DPR1.shadowColor = 'rgba(0,0,0,0.6)';
    DPR1.shadowBlur = 40;
    DPR1.shadowOffsetY = 18;
    DPR1.imageSmoothingEnabled = true;
    DPR1.imageSmoothingQuality = 'high';
    CPB.roundRectPath(DPR1, fit.x, fit.y, fit.w, fit.h, 8);
    DPR1.save();
    DPR1.clip();
    DPR1.drawImage(sheetCanvas, fit.x, fit.y, fit.w, fit.h);
    DPR1.restore();
    DPR1.restore();

    /* ---------- filter sweep shine during decorating (사진 칸 내부에만) ---------- */
    if (t >= tl.decoStart && t < tl.decoStart + 0.6) {
      var pd = (t - tl.decoStart) / 0.6;
      var shx = fit.x - fit.w * 0.4 + pd * fit.w * 1.9;
      var shA = 0.42 * Math.sin(pd * Math.PI);
      if (shA > 0.004) {
        var shRad = CPB.cellRadius(L, snapshot.corner) * fit.scale;
        var sg = DPR1.createLinearGradient(shx - 90, 0, shx + 90, 0);
        sg.addColorStop(0, 'rgba(255,255,255,0)');
        sg.addColorStop(0.5, 'rgba(255,248,225,' + shA.toFixed(3) + ')');
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        for (var shc = 0; shc < L.cells.length; shc++) {
          var shr = L.cells[shc];
          var shcx = fit.x + shr.x * fit.scale, shcy = fit.y + shr.y * fit.scale;
          var shcw = shr.w * fit.scale, shch = shr.h * fit.scale;
          DPR1.save();
          DPR1.beginPath();
          CPB.roundRectPath(DPR1, shcx, shcy, shcw, shch, shRad);
          DPR1.clip();
          DPR1.fillStyle = sg;
          DPR1.translate(shx, shcy + shch / 2);
          DPR1.rotate(0.22);
          DPR1.fillRect(-180, -fit.h, 360, fit.h * 2);
          DPR1.restore();
        }
      }
    }

    /* ---------- big countdown digit over the cell being shot ---------- */
    for (var k = 0; k < L.cells.length; k++) {
      var lk = t - tl.shotsStart - k * tl.shot;
      if (lk >= 0 && lk < 0.82) {
        var digit = lk < 0.26 ? '3' : lk < 0.5 ? '2' : lk < 0.72 ? '1' : '';
        if (!digit) continue;
        var segStart = lk < 0.26 ? 0 : lk < 0.5 ? 0.26 : lk < 0.72 ? 0.5 : 0.72;
        var segLen = lk < 0.26 ? 0.26 : lk < 0.5 ? 0.24 : lk < 0.72 ? 0.22 : 0.1;
        var lp = clamp((lk - segStart) / segLen, 0, 1);
        var rectk = L.cells[k];
        var ccx = fit.x + (rectk.x + rectk.w / 2) * fit.scale;
        var ccy = fit.y + (rectk.y + rectk.h / 2) * fit.scale;
        var cw = rectk.w * fit.scale, chh = rectk.h * fit.scale;
        var fs = Math.min(cw, chh) * 0.62;
        DPR1.save();
        DPR1.translate(ccx, ccy + fs * 0.34);
        var pop = 1 + 0.34 * Math.pow(1 - clamp(lp / 0.35, 0, 1), 2);
        DPR1.scale(pop, pop);
        DPR1.globalAlpha = clamp(1.6 - lp * 1.2, 0, 1);
        DPR1.font = '700 ' + fs + "px 'Hahmlet', 'Bodoni Moda', serif";
        DPR1.textAlign = 'center';
        DPR1.textBaseline = 'alphabetic';
        DPR1.shadowColor = 'rgba(255,170,80,0.85)';
        DPR1.shadowBlur = fs * 0.35;
        DPR1.fillStyle = '#fff1da';
        DPR1.fillText(digit, 0, 0);
        DPR1.restore();
      }
    }

    /* ---------- camera flash ---------- */
    if (flashA > 0.01) {
      DPR1.fillStyle = 'rgba(255,250,240,' + flashA + ')';
      DPR1.fillRect(0, 0, VW, VH);
    }

    /* ---------- ending: sparkles around the sheet ---------- */
    if (t >= tl.endStart) {
      var tEnd = t - tl.endStart;
      var env = clamp(tEnd / 0.4, 0, 1);
      var pts = [
        [fit.x - 26, fit.y + fit.h * 0.12, 26], [fit.x + fit.w + 24, fit.y + fit.h * 0.2, 22],
        [fit.x - 20, fit.y + fit.h * 0.55, 18], [fit.x + fit.w + 22, fit.y + fit.h * 0.62, 26],
        [fit.x + fit.w * 0.16, fit.y - 22, 20], [fit.x + fit.w * 0.84, fit.y - 18, 24],
        [fit.x + fit.w * 0.1, fit.y + fit.h + 20, 18], [fit.x + fit.w * 0.9, fit.y + fit.h + 22, 22],
        [fit.x - 34, fit.y + fit.h * 0.86, 16], [fit.x + fit.w + 32, fit.y + fit.h * 0.9, 18]
      ];
      for (var pi = 0; pi < pts.length; pi++) {
        var tw2 = 0.5 + 0.5 * Math.sin(tEnd * 5.4 + pi * 1.3);
        var pr = pts[pi][2] * (0.65 + 0.35 * tw2) * env;
        CPB.sparkle4(DPR1, pts[pi][0], pts[pi][1], pr, '#f7efe2', 0.5 + 0.5 * tw2);
      }
    }

    /* foreground snow */
    CPB.drawSnow(DPR1, VW, VH, 'calm', t * 0.09 + 0.37, { alpha: 0.34 });

    /* ---------- vignette + footer caption ---------- */
    var vg2 = DPR1.createRadialGradient(VW / 2, VH * 0.45, 260, VW / 2, VH * 0.5, 860);
    vg2.addColorStop(0, 'rgba(0,0,0,0)');
    vg2.addColorStop(1, 'rgba(2,1,2,0.6)');
    DPR1.fillStyle = vg2;
    DPR1.fillRect(0, 0, VW, VH);

    if (t >= tl.endStart) {
      var tE = t - tl.endStart;
      var fa = clamp((tE - 0.22) / 0.45, 0, 1);
      if (fa > 0) {
        DPR1.save();
        DPR1.globalAlpha = fa;
        var fy = Math.min(VH - 66, fit.y + fit.h + 62);
        var txt = String(snapshot.caption || 'MERRY CHRISTMAS').toUpperCase();
        DPR1.font = "700 27px 'Hahmlet', 'Bodoni Moda', serif";
        DPR1.fillStyle = 'rgba(245,236,220,0.94)';
        DPR1.shadowColor = 'rgba(255,230,200,0.4)';
        DPR1.shadowBlur = 18;
        CPB.drawSpaced(DPR1, txt, VW / 2, fy, 27 * 0.22, 'center', 'fill');
        DPR1.shadowBlur = 0;
        if (snapshot.dateOn) {
          DPR1.font = "600 17px 'JetBrains Mono', monospace";
          DPR1.fillStyle = 'rgba(233,220,198,0.85)';
          CPB.drawSpaced(DPR1, snapshot.dateStr || '', VW / 2, fy + 30, 17 * 0.34, 'center', 'fill');
        }
        DPR1.restore();
      }
    }
  };

  /* =====================================================================
     Pure-JS GIF89a encoder (global 6×6×6 palette + grayscale ramp)
     ===================================================================== */
  var LZW_TABLE_SIZE = 1 << 20; /* 4096 × 256 */
  var lzwDictVal = new Int32Array(LZW_TABLE_SIZE);
  var lzwDictStamp = new Int32Array(LZW_TABLE_SIZE);
  var lzwStamp = 0;

  function ByteSink(initial) {
    this.buf = new Uint8Array(initial || 4096);
    this.len = 0;
  }
  ByteSink.prototype.push = function (b) {
    if (this.len >= this.buf.length) {
      var nb = new Uint8Array(this.buf.length * 2);
      nb.set(this.buf);
      this.buf = nb;
    }
    this.buf[this.len++] = b & 255;
  };
  ByteSink.prototype.pushStr = function (s) {
    for (var i = 0; i < s.length; i++) this.push(s.charCodeAt(i));
  };
  ByteSink.prototype.slice = function () {
    return this.buf.subarray(0, this.len);
  };

  function lzwEncode(minCodeSize, pixels, sink) {
    var clearCode = 1 << minCodeSize;
    var eoiCode = clearCode + 1;
    var codeSize = minCodeSize + 1;
    var nextCode = eoiCode + 1;
    var stamp = ++lzwStamp;
    if (lzwStamp > 2000000000) { lzwDictStamp.fill(0); stamp = lzwStamp = 1; }
    var curByte = 0, curBits = 0;
    function emit(code, size) {
      curByte |= code << curBits;
      curBits += size;
      while (curBits >= 8) {
        sink.push(curByte & 255);
        curByte >>>= 8;
        curBits -= 8;
      }
    }
    emit(clearCode, codeSize);
    var prefix = pixels[0];
    for (var i = 1; i < pixels.length; i++) {
      var k = pixels[i];
      var key = (prefix << 8) | k;
      if (lzwDictStamp[key] === stamp) {
        prefix = lzwDictVal[key];
        continue;
      }
      emit(prefix, codeSize);
      if (nextCode === 4096) {
        /* table full → clear code, decoder resets its table too */
        emit(clearCode, codeSize);
        stamp = ++lzwStamp;
        nextCode = eoiCode + 1;
        codeSize = minCodeSize + 1;
      } else {
        /* GIF LZW: widen the code one entry before the table would overflow */
        if (nextCode >= (1 << codeSize)) codeSize++;
        lzwDictVal[key] = nextCode++;
        lzwDictStamp[key] = stamp;
      }
      prefix = k;
    }
    emit(prefix, codeSize);
    emit(eoiCode, codeSize);
    if (curBits > 0) sink.push(curByte & 255);
  }

  function GifWriter(w, h) {
    this.w = w;
    this.h = h;
    this.sink = new ByteSink(1 << 18);
    this.sub = new ByteSink(1 << 16);
  }
  GifWriter.prototype.writeHeader = function () {
    var s = this.sink;
    s.pushStr('GIF89a');
    s.push(this.w & 255); s.push((this.w >> 8) & 255);
    s.push(this.h & 255); s.push((this.h >> 8) & 255);
    s.push(0xF7); s.push(0); s.push(0); /* GCT 256 colors, bg 0 */
    for (var i = 0; i < 256; i++) {
      var r, g, b;
      if (i < 216) {
        var ri = Math.floor(i / 36), gi = Math.floor((i % 36) / 6), bi = i % 6;
        r = Math.round((ri * 255) / 5);
        g = Math.round((gi * 255) / 5);
        b = Math.round((bi * 255) / 5);
      } else {
        r = g = b = Math.round(((i - 216) * 255) / 39);
      }
      s.push(r); s.push(g); s.push(b);
    }
    /* NETSCAPE2.0 loop-forever extension */
    s.push(0x21); s.push(0xFF); s.push(0x0B);
    s.pushStr('NETSCAPE2.0');
    s.push(0x03); s.push(0x01); s.push(0x00); s.push(0x00); s.push(0x00);
  };
  GifWriter.prototype.writeFrame = function (indices, delayCs) {
    var s = this.sink;
    /* graphic control extension: disposal 1 (do not dispose), no transparency */
    s.push(0x21); s.push(0xF9); s.push(0x04); s.push(0x04);
    s.push(delayCs & 255); s.push((delayCs >> 8) & 255);
    s.push(0x00); s.push(0x00);
    /* image descriptor */
    s.push(0x2C);
    s.push(0); s.push(0); s.push(0); s.push(0);
    s.push(this.w & 255); s.push((this.w >> 8) & 255);
    s.push(this.h & 255); s.push((this.h >> 8) & 255);
    s.push(0x00);
    s.push(8); /* LZW minimum code size */
    var sub = this.sub;
    sub.len = 0;
    lzwEncode(8, indices, sub);
    var bytes = sub.buf, len = sub.len;
    for (var i = 0; i < len; i += 255) {
      var n = Math.min(255, len - i);
      s.push(n);
      for (var k = 0; k < n; k++) s.push(bytes[i + k]);
    }
    s.push(0x00);
  };
  GifWriter.prototype.writeTrailer = function () {
    this.sink.push(0x3B);
  };

  var lvl6 = new Uint8Array(256);
  for (var vi = 0; vi < 256; vi++) lvl6[vi] = Math.round((vi * 5) / 255);

  var BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function quantizeRGBA(data, w, h, out) {
    var step = 255 / 5;
    for (var y = 0, j = 0; y < h; y++) {
      var brow = (y & 3) * 4;
      for (var x = 0; x < w; x++, j++) {
        var i = j * 4;
        var d = (BAYER4[brow + (x & 3)] / 16 - 0.47) * step * 0.8;
        var r = data[i] + d, g = data[i + 1] + d, b = data[i + 2] + d;
        r = r < 0 ? 0 : r > 255 ? 255 : Math.round(r);
        g = g < 0 ? 0 : g > 255 ? 255 : Math.round(g);
        b = b < 0 ? 0 : b > 255 ? 255 : Math.round(b);
        out[j] = lvl6[r] * 36 + lvl6[g] * 6 + lvl6[b];
      }
    }
    return out;
  }
  CPB.quantizeRGBA = quantizeRGBA;
  CPB.GifWriter = GifWriter;
  CPB.lzwEncode = lzwEncode;

  /* ---------------------------------------------------------------
     GIF fallback render (synchronous-ish with yields), 270×480 @ 12fps
     --------------------------------------------------------------- */
  CPB.GIF_SIZE = { w: 270, h: 480 };

  CPB.renderGifBlob = async function (opts) {
    var L = CPB.LAYOUTS[opts.layoutId];
    var tl = CPB.buildTimeline(L.cells.length);
    var gw = CPB.GIF_SIZE.w, gh = CPB.GIF_SIZE.h;
    var fps = 12;
    var frames = Math.ceil(tl.total * fps);
    var off = document.createElement('canvas');
    off.width = VW; off.height = VH;
    var octx = off.getContext('2d');
    var tmp = document.createElement('canvas');
    tmp.width = gw; tmp.height = gh;
    var tctx = tmp.getContext('2d', { willReadFrequently: true });
    var writer = new GifWriter(gw, gh);
    writer.writeHeader();
    var idx = new Uint8Array(gw * gh);
    var delayCs = Math.round(100 / fps);
    var yieldEvery = 3;
    for (var f = 0; f < frames; f++) {
      if (opts.isCancelled && opts.isCancelled()) break;
      var t = f / fps;
      CPB.renderProcessFrame(octx, t, opts.snapshot, L);
      tctx.imageSmoothingEnabled = true;
      tctx.drawImage(off, 0, 0, VW, VH, 0, 0, gw, gh);
      var img = tctx.getImageData(0, 0, gw, gh);
      quantizeRGBA(img.data, gw, gh, idx);
      writer.writeFrame(idx, delayCs);
      if (opts.onProgress) opts.onProgress((f + 1) / frames);
      if (f % yieldEvery === yieldEvery - 1) {
        await new Promise(function (r) { setTimeout(r, 0); });
      }
    }
    writer.writeTrailer();
    var blob = new Blob([writer.sink.slice()], { type: 'image/gif' });
    return {
      mode: 'gif', blob: blob, ext: 'gif', mime: 'image/gif',
      label: '움직이는 GIF', duration: tl.total, frames: frames, size: [gw, gh]
    };
  };

  /* ---------------------------------------------------------------
     MediaRecorder path — records the live canvas drawing (real time)
     --------------------------------------------------------------- */
  CPB.recordProcessVideo = async function (opts) {
    var canvas = opts.canvas;
    var L = CPB.LAYOUTS[opts.layoutId];
    var tl = CPB.buildTimeline(L.cells.length);

    var mime = opts.forceGif ? null : (CPB.canRecordVideo() ? CPB.pickMimeType() : null);
    if (!mime) {
      opts.onMode && opts.onMode('gif');
      return CPB.renderGifBlob(opts);
    }
    opts.onMode && opts.onMode('video');

    canvas.width = VW;
    canvas.height = VH;
    var ctx = canvas.getContext('2d');
    /* paint first frame before the recorder starts so frame 0 is never blank */
    CPB.renderProcessFrame(ctx, 0, opts.snapshot, L);

    var stream;
    try {
      stream = canvas.captureStream(30);
    } catch (e) {
      opts.onMode && opts.onMode('gif');
      return CPB.renderGifBlob(opts);
    }

    var rec;
    try {
      rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5000000 });
    } catch (e2) {
      try { rec = new MediaRecorder(stream); } catch (e3) {
        try { stream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e4) { /* ignore */ }
        opts.onMode && opts.onMode('gif');
        return CPB.renderGifBlob(opts);
      }
    }

    var chunks = [];
    rec.ondataavailable = function (e) {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    var stopped = new Promise(function (resolve) {
      rec.onstop = resolve;
      rec.onerror = resolve;
    });

    rec.start(100);
    var t0 = performance.now();
    await new Promise(function (resolve) {
      function step(now) {
        if (opts.isCancelled && opts.isCancelled()) { resolve(); return; }
        var t = Math.min(tl.total, (now - t0) / 1000);
        CPB.renderProcessFrame(ctx, t, opts.snapshot, L);
        if (opts.onProgress) opts.onProgress(t / tl.total, t, tl.total);
        if (t >= tl.total) { resolve(); return; }
        requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
    /* let the final frame live a moment in the stream, then stop */
    await new Promise(function (r) { setTimeout(r, 180); });
    try { rec.stop(); } catch (e5) { /* ignore */ }
    await stopped;
    try { stream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e6) { /* ignore */ }

    var blob = new Blob(chunks, { type: (rec.mimeType || mime).split(';')[0] });
    if (!blob.size) {
      /* recorder produced nothing — fall back to GIF */
      opts.onMode && opts.onMode('gif');
      return CPB.renderGifBlob(opts);
    }
    var usedMime = rec.mimeType || mime;
    var ext = usedMime.indexOf('mp4') >= 0 ? 'mp4' : 'webm';
    return {
      mode: 'video', blob: blob, ext: ext, mime: usedMime,
      label: ext === 'mp4' ? 'MP4 동영상' : 'WebM 동영상',
      duration: tl.total
    };
  };
})();
