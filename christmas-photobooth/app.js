/* =====================================================================
   크리스마스 인생네컷 — app.js
   상태 · 무대(미리보기) 캔버스 · 도구 패널 · 사진 편집 · PNG 인화 모달 ·
   과정 영상 모달 · localStorage(항목별 키)
   ===================================================================== */
(function () {
  'use strict';

  var CPB = window.CPB;
  var clamp = CPB.clamp;
  var TAU = Math.PI * 2;

  /* ---------------- DOM shortcuts ---------------- */
  function $(id) { return document.getElementById(id); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  var stage = $('stage');
  var stageCtx = stage.getContext('2d');
  var view = { scale: 1, cssW: 0, cssH: 0 };

  /* ---------------- state ---------------- */
  var MAX_CELLS = 4;
  var state = {
    layout: 'strip',
    frame: 'photoism_cherry',
    frameTab: 'trend',
    caption: 'MERRY CHRISTMAS',
    dateOn: true,
    dateISO: '2026-12-25',
    dateStr: '2026.12.25',
    font: 'serif',
    fontTouched: false,
    corner: 'sharp',
    snow: 'calm',
    countdown: true,
    filter: { preset: 'none', brightness: 0, contrast: 0, warmth: 0, intensity: 100, butter: 0, flash: 0, clarity: 0, skinSmooth: 0, skinTone: 0, skinClear: 0, skinRosy: 0 },
    stickers: [],
    selCell: -1,
    selSticker: null,
    swapFrom: null,
    photos: [null, null, null, null]
  };

  var sampleArts = [];
  var uidSeq = 0;
  var stickerSeq = 0;
  var drag = null;
  var pendingCell = -1;
  var recording = false;
  var cancelFlag = false;
  var lastBlobUrls = [];
  var printBlobUrl = null;
  var printBlob = null;

  /* ---------------- persistence: one key per item ---------------- */
  var LS = 'cpb:';
  function loadSetting(key, def) {
    try {
      var v = localStorage.getItem(LS + key);
      return v === null ? def : v;
    } catch (e) { return def; }
  }
  function saveSetting(key, val) {
    try { localStorage.setItem(LS + key, String(val)); } catch (e) { /* 저장 불가 환경 무시 */ }
  }
  function isValidDateISO(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s); }
  function formatDate(iso) { return iso.replace(/-/g, '.'); }
  function dateForFile() { return (state.dateISO || '2026-12-25').replace(/-/g, ''); }

  function loadSettings() {
    var f = loadSetting('frame', state.frame);
    if (CPB.FRAMES_MAP[f]) state.frame = f;
    var ft = loadSetting('frameTab', state.frameTab);
    if (ft === 'trend' || ft === 'classic') state.frameTab = ft;
    var l = loadSetting('layout', state.layout);
    if (CPB.LAYOUTS[l]) state.layout = l;
    var cap = loadSetting('caption', null);
    if (cap !== null) state.caption = cap.slice(0, 28);
    state.dateOn = loadSetting('dateOn', '1') !== '0';
    var iso = loadSetting('dateIso', state.dateISO);
    state.dateISO = isValidDateISO(iso) ? iso : '2026-12-25';
    state.dateStr = formatDate(state.dateISO);
    var font = loadSetting('font', null);
    if (font && CPB.FONTS[font]) { state.font = font; state.fontTouched = true; }
    else { state.font = CPB.frameDefaultFont(state.frame); state.fontTouched = false; }
    var corner = loadSetting('corner', state.corner);
    if (corner === 'sharp' || corner === 'round') state.corner = corner;
    var snow = loadSetting('snow', state.snow);
    if (snow === 'off' || snow === 'calm' || snow === 'heavy') state.snow = snow;
    state.countdown = loadSetting('countdown', '1') !== '0';
    var preset = loadSetting('preset', state.filter.preset);
    if (!CPB.FILTERS.some(function (x) { return x.id === preset; })) preset = 'none';
    state.filter.preset = preset;
    state.filter.brightness = clamp(parseInt(loadSetting('brightness', '0'), 10) || 0, -35, 35);
    state.filter.contrast = clamp(parseInt(loadSetting('contrast', '0'), 10) || 0, -35, 35);
    state.filter.warmth = clamp(parseInt(loadSetting('warmth', '0'), 10) || 0, -35, 35);
    state.filter.intensity = clamp(parseInt(loadSetting('intensity', '100'), 10), 0, 100);
    if (isNaN(state.filter.intensity)) state.filter.intensity = 100;
    state.filter.butter = clamp(parseInt(loadSetting('butter', '0'), 10) || 0, 0, 100);
    state.filter.flash = clamp(parseInt(loadSetting('flash', '0'), 10) || 0, 0, 100);
    state.filter.clarity = clamp(parseInt(loadSetting('clarity', '0'), 10) || 0, -100, 100);
    state.filter.skinSmooth = clamp(parseInt(loadSetting('skinSmooth', '0'), 10) || 0, 0, 100);
    state.filter.skinTone = clamp(parseInt(loadSetting('skinTone', '0'), 10) || 0, 0, 100);
    state.filter.skinClear = clamp(parseInt(loadSetting('skinClear', '0'), 10) || 0, 0, 100);
    state.filter.skinRosy = clamp(parseInt(loadSetting('skinRosy', '0'), 10) || 0, 0, 100);
    var st = loadSetting('stickers', null);
    if (st) {
      try {
        var arr = JSON.parse(st);
        if (Array.isArray(arr)) {
          state.stickers = arr.filter(function (s) {
            return s && CPB.STICKER_MAP[s.type] && isFinite(s.x) && isFinite(s.y) && isFinite(s.s);
          }).map(function (s) {
            return {
              id: String(s.id || ('s' + (++stickerSeq))),
              type: s.type,
              x: clamp(+s.x, -0.05, 1.05), y: clamp(+s.y, -0.05, 1.05),
              s: clamp(+s.s, 0.03, 0.9), r: isFinite(s.r) ? +s.r : 0
            };
          });
        }
      } catch (e2) { /* 무시 */ }
    }
  }

  function saveStickers() {
    saveSetting('stickers', JSON.stringify(state.stickers.map(function (s) {
      return { id: s.id, type: s.type, x: +s.x.toFixed(4), y: +s.y.toFixed(4), s: +s.s.toFixed(4), r: Math.round(s.r) };
    })));
  }

  /* ---------------- photos ---------------- */
  function makePhoto(img, kind, name) {
    return {
      uid: (kind === 'sample' ? 'sample-' : 'u' + (++uidSeq) + '-') + Date.now().toString(36) + Math.floor(Math.random() * 1e4),
      img: img, kind: kind, name: name || '',
      zoom: 1, panX: 0, panY: 0, rot: 0, mirror: false,
      fcanvas: null, fsig: null
    };
  }
  function applySamplePhotos() {
    for (var i = 0; i < MAX_CELLS; i++) {
      state.photos[i] = makePhoto(sampleArts[i % sampleArts.length], 'sample', '');
    }
  }

  /* 큰 원본 사진은 최대 2200px 캔버스로 정리해 메모리와 필터 속도를 지킨다 */
  function normalizeImage(img) {
    var iw = img.naturalWidth || img.width || 1;
    var ih = img.naturalHeight || img.height || 1;
    var maxDim = 2200;
    if (Math.max(iw, ih) <= maxDim) return img;
    var k = maxDim / Math.max(iw, ih);
    var c = document.createElement('canvas');
    c.width = Math.round(iw * k);
    c.height = Math.round(ih * k);
    var x = c.getContext('2d');
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  function readFileToImage(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () { resolve(normalizeImage(img)); };
        img.onerror = function () { reject(new Error('image decode')); };
        img.src = fr.result;
      };
      fr.onerror = function () { reject(new Error('read')); };
      fr.readAsDataURL(file);
    });
  }

  /* ---------------- snapshot for renderer ---------------- */
  function snapshot() {
    return {
      frame: state.frame, font: state.font, corner: state.corner,
      caption: state.caption, dateOn: state.dateOn, dateStr: state.dateStr,
      snow: state.snow, filter: state.filter,
      photos: state.photos, stickers: state.stickers,
      selCell: state.selCell, selSticker: state.selSticker, swapFrom: state.swapFrom
    };
  }
  function snapshotForExport() {
    var s = snapshot();
    s.selCell = -1; s.selSticker = null; s.swapFrom = null;
    return s;
  }

  /* ---------------- preview rendering ---------------- */
  var rafPending = false;
  function render() {
    var L = CPB.LAYOUTS[state.layout];
    stageCtx.setTransform(1, 0, 0, 1, 0, 0);
    stageCtx.clearRect(0, 0, stage.width, stage.height);
    stageCtx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
    CPB.renderComposite(stageCtx, L, snapshot(), { selection: true, placeholder: true });
    stageCtx.setTransform(1, 0, 0, 1, 0, 0);
  }
  function requestRender() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(function () {
      rafPending = false;
      render();
    });
  }

  function layoutStage() {
    var wrap = $('canvasWrap');
    var L = CPB.LAYOUTS[state.layout];
    var availW = wrap.clientWidth, availH = wrap.clientHeight;
    if (!availW || !availH) return;
    var s = Math.min(availW / L.W, availH / L.H);
    var cssW = Math.max(60, Math.floor(L.W * s));
    var cssH = Math.max(60, Math.floor(L.H * s));
    stage.style.width = cssW + 'px';
    stage.style.height = cssH + 'px';
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var sc = Math.min((cssW * dpr) / L.W, (cssH * dpr) / L.H, 1800 / Math.max(L.W, L.H), 1);
    sc = Math.max(0.15, sc);
    stage.width = Math.round(L.W * sc);
    stage.height = Math.round(L.H * sc);
    view.scale = sc;
    view.cssW = cssW;
    view.cssH = cssH;
    render();
  }

  /* ---------------- stage pointer interaction ---------------- */
  function stagePoint(e) {
    var r = stage.getBoundingClientRect();
    var L = CPB.LAYOUTS[state.layout];
    return { x: ((e.clientX - r.left) / r.width) * L.W, y: ((e.clientY - r.top) / r.height) * L.H };
  }
  function hitCell(pt, L) {
    for (var i = 0; i < L.cells.length; i++) {
      var c = L.cells[i];
      if (pt.x >= c.x && pt.x <= c.x + c.w && pt.y >= c.y && pt.y <= c.y + c.h) return i;
    }
    return -1;
  }
  function hitSticker(pt, L) {
    var u = Math.min(L.W, L.H);
    for (var i = state.stickers.length - 1; i >= 0; i--) {
      var sk = state.stickers[i];
      var sx = sk.x * L.W, sy = sk.y * L.H;
      var dx = pt.x - sx, dy = pt.y - sy;
      var rad = -((sk.r || 0) * Math.PI) / 180;
      var lx = dx * Math.cos(rad) - dy * Math.sin(rad);
      var ly = dx * Math.sin(rad) + dy * Math.cos(rad);
      var half = sk.s * u * 0.56;
      if (Math.abs(lx) <= half && Math.abs(ly) <= half) return sk;
    }
    return null;
  }
  function findSticker(id) {
    for (var i = 0; i < state.stickers.length; i++) if (state.stickers[i].id === id) return state.stickers[i];
    return null;
  }

  stage.addEventListener('pointerdown', function (e) {
    if (ed.open) return;
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    var L = CPB.LAYOUTS[state.layout];
    var pt = stagePoint(e);
    var ci = hitCell(pt, L);

    if (state.swapFrom != null) {
      if (ci >= 0 && ci !== state.swapFrom) { doSwap(state.swapFrom, ci); return; }
      if (ci === state.swapFrom) { state.swapFrom = null; updateCellBar(); requestRender(); return; }
    }

    var hit = hitSticker(pt, L);
    if (hit) {
      state.selSticker = hit.id;
      state.selCell = -1;
      updateCellBar(); updateStickerPanel(); requestRender();
      drag = { type: 'sticker', id: hit.id, startX: pt.x, startY: pt.y, grabDX: pt.x - hit.x * L.W, grabDY: pt.y - hit.y * L.H, moved: false };
      return;
    }
    if (ci >= 0) {
      state.selCell = ci;
      state.selSticker = null;
      var ph = state.photos[ci];
      drag = {
        type: 'cell', cell: ci, startX: pt.x, startY: pt.y,
        origPanX: ph ? (ph.panX || 0) : 0, origPanY: ph ? (ph.panY || 0) : 0, moved: false
      };
      updateCellBar(); updateStickerPanel(); syncCellRowSelection(); requestRender();
      return;
    }
    state.selCell = -1; state.selSticker = null;
    drag = null;
    updateCellBar(); updateStickerPanel(); syncCellRowSelection(); requestRender();
  });

  stage.addEventListener('pointermove', function (e) {
    if (!drag || ed.open) return;
    var L = CPB.LAYOUTS[state.layout];
    var pt = stagePoint(e);
    if (drag.type === 'sticker') {
      var dxCss = ((pt.x - drag.startX) / L.W) * view.cssW;
      var dyCss = ((pt.y - drag.startY) / L.H) * view.cssH;
      if (!drag.moved && Math.hypot(dxCss, dyCss) < 4) return;
      drag.moved = true;
      var sk = findSticker(drag.id);
      if (!sk) return;
      sk.x = clamp((pt.x - drag.grabDX) / L.W, -0.04, 1.04);
      sk.y = clamp((pt.y - drag.grabDY) / L.H, -0.04, 1.04);
      requestRender();
    } else if (drag.type === 'cell') {
      var ph = state.photos[drag.cell];
      if (!ph || !ph.img) return;
      var dx = pt.x - drag.startX, dy = pt.y - drag.startY;
      if (!drag.moved && Math.hypot(dx * view.scale, dy * view.scale) < 5) return;
      drag.moved = true;
      var rect = L.cells[drag.cell];
      ph.panX = drag.origPanX + dx / rect.w;
      ph.panY = drag.origPanY + dy / rect.h;
      CPB.clampPan(rect, ph);
      requestRender();
    }
  });

  function endStageDrag(e) {
    if (!drag) return;
    var wasSticker = drag.type === 'sticker' && drag.moved;
    var wasCell = drag.type === 'cell' && drag.moved;
    drag = null;
    if (wasSticker) { saveStickers(); updateStickerPanel(); }
    if (wasCell) { syncCellRowThumbs(); }
    scheduleThumbs();
  }
  stage.addEventListener('pointerup', endStageDrag);
  stage.addEventListener('pointercancel', endStageDrag);

  /* ---------------- cell action bar ---------------- */
  function updateCellBar() {
    var bar = $('cellBar');
    var L = CPB.LAYOUTS[state.layout];
    var tag = $('cellBarTag');
    var swapBtn = bar.querySelector('[data-act="swap"]');
    if (state.swapFrom != null) {
      bar.classList.add('show');
      tag.textContent = (state.swapFrom + 1) + '번 → 바꿀 칸';
      swapBtn.textContent = '취소';
      swapBtn.classList.add('swapping');
      return;
    }
    swapBtn.textContent = '순서 바꾸기';
    swapBtn.classList.remove('swapping');
    if (state.selCell >= 0 && state.selCell < L.cells.length) {
      bar.classList.add('show');
      tag.textContent = (state.selCell + 1) + '번 칸';
    } else {
      bar.classList.remove('show');
    }
  }

  $('cellBar').addEventListener('click', function (e) {
    var btn = e.target.closest('.cbtn');
    if (!btn) return;
    var act = btn.dataset.act;
    if (act === 'swap') { toggleSwap(); return; }
    if (state.selCell < 0) return;
    handleCellAct(act, state.selCell);
  });

  function toggleSwap() {
    if (state.swapFrom != null) {
      state.swapFrom = null;
      updateCellBar(); requestRender();
      return;
    }
    if (state.selCell < 0) return;
    state.swapFrom = state.selCell;
    state.selSticker = null;
    updateCellBar(); requestRender();
    toast((state.swapFrom + 1) + '번 칸과 바꿀 다른 칸을 탭하세요');
  }

  function doSwap(a, b) {
    var tmp = state.photos[a];
    state.photos[a] = state.photos[b];
    state.photos[b] = tmp;
    state.swapFrom = null;
    state.selCell = b;
    rebuildCellList(); updateCellBar(); requestRender(); scheduleThumbs();
    toast((a + 1) + '번 ↔ ' + (b + 1) + '번 칸을 바꿨어요');
  }

  function handleCellAct(act, i) {
    var L = CPB.LAYOUTS[state.layout];
    if (act === 'album') { pendingCell = i; $('fileAlbum').value = ''; $('fileAlbum').click(); return; }
    if (act === 'selfie') { pendingCell = i; $('fileSelfie').value = ''; $('fileSelfie').click(); return; }
    if (act === 'edit') { openEditor(i); return; }
    if (act === 'rotate') { rotateCell(i); return; }
    if (act === 'mirror') { mirrorCell(i); return; }
    if (act === 'delete') { deleteCell(i); return; }
  }

  function rotateCell(i) {
    var ph = state.photos[i];
    if (!ph || !ph.img) { toast('이 칸에는 아직 사진이 없어요'); return; }
    ph.rot = (((ph.rot || 0) + 90) % 360 + 360) % 360;
    CPB.clampPan(CPB.LAYOUTS[state.layout].cells[i], ph);
    afterCellChange(i);
    if (ed.open && ed.cell === i) { syncEditorControls(); renderEditor(); }
  }
  function mirrorCell(i) {
    var ph = state.photos[i];
    if (!ph || !ph.img) { toast('이 칸에는 아직 사진이 없어요'); return; }
    ph.mirror = !ph.mirror;
    afterCellChange(i);
    if (ed.open && ed.cell === i) renderEditor();
  }
  function deleteCell(i) {
    state.photos[i] = null;
    state.selCell = -1;
    state.swapFrom = null;
    if (ed.open && ed.cell === i) closeEditor();
    afterCellChange(i);
    toast((i + 1) + '번 칸을 비웠어요');
  }
  function afterCellChange(i) {
    rebuildCellList();
    updateCellBar();
    requestRender();
    scheduleThumbs();
  }

  /* ---------------- file inputs + shutter countdown ---------------- */
  function playFlash() {
    var fl = $('flash');
    fl.classList.remove('go');
    void fl.offsetWidth;
    fl.classList.add('go');
  }
  async function runCountdown() {
    var cd = $('countdown'), num = $('cdNum');
    cd.classList.add('show');
    cd.setAttribute('aria-hidden', 'false');
    for (var n = 3; n >= 1; n--) {
      num.textContent = String(n);
      num.style.animation = 'none';
      void num.offsetWidth;
      num.style.animation = '';
      await sleep(400);
    }
    cd.classList.remove('show');
    cd.setAttribute('aria-hidden', 'true');
    playFlash();
    await sleep(140);
  }

  async function setCellFromFile(cellIdx, file, withCountdown) {
    var img = await readFileToImage(file);
    if (withCountdown && state.countdown) await runCountdown();
    else playFlash();
    state.photos[cellIdx] = makePhoto(img, 'user', file.name || '');
    state.selCell = cellIdx;
    state.selSticker = null;
    state.swapFrom = null;
    afterCellChange(cellIdx);
    if (ed.open && ed.cell === cellIdx) { syncEditorControls(); renderEditor(); }
  }

  $('fileAlbum').addEventListener('change', async function () {
    var f = this.files && this.files[0];
    this.value = '';
    if (!f || pendingCell < 0) return;
    var idx = pendingCell;
    try {
      await setCellFromFile(idx, f, true);
      toast((idx + 1) + '번 칸에 사진을 넣었어요');
    } catch (err) { toast('사진을 불러오지 못했어요. 다른 사진으로 시도해 주세요.'); }
  });

  $('fileSelfie').addEventListener('change', async function () {
    var f = this.files && this.files[0];
    this.value = '';
    if (!f || pendingCell < 0) return;
    var idx = pendingCell;
    try {
      await setCellFromFile(idx, f, true);
      toast('찰칵! ' + (idx + 1) + '번 칸에 셀카를 넣었어요');
    } catch (err) { toast('사진을 불러오지 못했어요. 다른 사진으로 시도해 주세요.'); }
  });

  $('fileMulti').addEventListener('change', async function () {
    var files = Array.prototype.slice.call(this.files || [], 0, MAX_CELLS);
    this.value = '';
    if (!files.length) return;
    try {
      var imgs = [];
      for (var i = 0; i < files.length; i++) imgs.push(await readFileToImage(files[i]));
      playFlash();
      await sleep(120);
      for (var k = 0; k < imgs.length; k++) {
        state.photos[k] = makePhoto(imgs[k], 'user', files[k].name || '');
      }
      state.selCell = -1; state.selSticker = null; state.swapFrom = null;
      rebuildCellList(); updateCellBar(); requestRender(); scheduleThumbs();
      toast(imgs.length + '장을 한 번에 채웠어요');
    } catch (err) { toast('사진 일부를 불러오지 못했어요.'); }
  });

  $('btnMulti').addEventListener('click', function () { $('fileMulti').value = ''; $('fileMulti').click(); });
  $('btnSample').addEventListener('click', function () {
    applySamplePhotos();
    state.selCell = -1; state.selSticker = null; state.swapFrom = null;
    rebuildCellList(); updateCellBar(); requestRender(); scheduleThumbs();
    toast('샘플 데모 일러스트 4컷으로 되돌렸어요');
  });

  /* ---------------- photos pane: cell list ---------------- */
  function drawCellThumb(cv, ph, L, i) {
    var ctx = cv.getContext('2d');
    var W = cv.width, H = cv.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    CPB.roundRectPath(ctx, 0, 0, W, H, W * 0.12);
    ctx.clip();
    ctx.fillStyle = '#170c0e';
    ctx.fillRect(0, 0, W, H);
    if (ph && ph.img) {
      var src = CPB.getFiltered(ph, state.filter);
      CPB.drawPhoto(ctx, { x: 0, y: 0, w: W, h: H }, src, ph, ph.zoom || 1);
    } else {
      ctx.strokeStyle = 'rgba(255,240,220,0.35)';
      ctx.lineWidth = Math.max(2, W * 0.04);
      CPB.roundRectPath(ctx, W * 0.26, H * 0.34, W * 0.48, H * 0.36, W * 0.07);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(W * 0.5, H * 0.52, W * 0.1, 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,220,0.55)';
      ctx.font = '700 ' + Math.round(W * 0.3) + "px 'Pretendard', sans-serif";
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('+', W * 0.5, H * 0.52);
    }
    ctx.restore();
  }

  function rebuildCellList() {
    var L = CPB.LAYOUTS[state.layout];
    var list = $('cellList');
    list.innerHTML = '';
    for (var i = 0; i < L.cells.length; i++) {
      (function (i) {
        var ph = state.photos[i];
        var row = document.createElement('div');
        row.className = 'cell-row' + (state.selCell === i ? ' selected' : '');
        row.dataset.cell = String(i);
        row.addEventListener('click', function (e) {
          if (e.target.closest('button')) return;
          state.selCell = i; state.selSticker = null;
          updateCellBar(); syncCellRowSelection(); requestRender();
        });
        var thumb = document.createElement('div');
        thumb.className = 'cell-thumb';
        var cv = document.createElement('canvas');
        cv.width = 104; cv.height = 104;
        drawCellThumb(cv, ph, L, i);
        thumb.appendChild(cv);
        var meta = document.createElement('div');
        meta.className = 'cell-meta';
        var nm = document.createElement('div');
        nm.className = 'cell-name';
        nm.textContent = (i + 1) + '번 칸';
        var desc = document.createElement('div');
        desc.className = 'cell-desc';
        desc.textContent = (!ph || !ph.img) ? '빈 칸 — 사진을 넣어주세요' : (ph.kind === 'sample' ? '샘플 일러스트' : (ph.kind === 'live' ? ('라이브 촬영' + (ph.name ? ' · ' + ph.name : '')) : ('내 사진' + (ph.name ? ' · ' + ph.name : ''))));
        meta.appendChild(nm); meta.appendChild(desc);
        var acts = document.createElement('div');
        acts.className = 'cell-actions';
        [['앨범', 'album'], ['셀카', 'selfie'], ['편집', 'edit']].forEach(function (a) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'cbtn';
          b.textContent = a[0];
          b.addEventListener('click', function (ev) {
            ev.stopPropagation();
            state.selCell = i;
            updateCellBar(); syncCellRowSelection();
            handleCellAct(a[1], i);
          });
          acts.appendChild(b);
        });
        row.appendChild(thumb); row.appendChild(meta); row.appendChild(acts);
        list.appendChild(row);
      })(i);
    }
  }
  function syncCellRowSelection() {
    document.querySelectorAll('#cellList .cell-row').forEach(function (row) {
      row.classList.toggle('selected', Number(row.dataset.cell) === state.selCell);
    });
  }
  function syncCellRowThumbs() {
    var L = CPB.LAYOUTS[state.layout];
    document.querySelectorAll('#cellList .cell-row').forEach(function (row) {
      var i = Number(row.dataset.cell);
      var cv = row.querySelector('canvas');
      if (cv) drawCellThumb(cv, state.photos[i], L, i);
    });
  }

  /* ---------------- cell editor overlay ---------------- */
  var ed = { open: false, cell: -1, ctx: null, pointers: {}, drag: null };
  var edCanvas = $('editorCanvas');

  function openEditor(i) {
    var ph = state.photos[i];
    if (!ph || !ph.img) { toast('먼저 이 칸에 사진을 넣어주세요'); return; }
    ed.open = true; ed.cell = i; ed.pointers = {}; ed.drag = null;
    $('editor').classList.add('show');
    $('editor').setAttribute('aria-hidden', 'false');
    $('editorTitle').textContent = (i + 1) + '번 칸 · 사진 조정';
    syncEditorControls();
    layoutEditorCanvas();
    renderEditor();
  }
  function closeEditor() {
    ed.open = false; ed.cell = -1; ed.pointers = {}; ed.drag = null;
    $('editor').classList.remove('show');
    $('editor').setAttribute('aria-hidden', 'true');
    scheduleThumbs();
  }
  function layoutEditorCanvas() {
    var L = CPB.LAYOUTS[state.layout];
    var rect = L.cells[Math.max(0, ed.cell)];
    var wrapEl = document.querySelector('.editor-stage');
    var availW = Math.max(120, wrapEl.clientWidth - 28);
    var availH = Math.max(120, wrapEl.clientHeight - 12);
    var aspect = rect.w / rect.h;
    var cssW = Math.min(availW, availH * aspect);
    var cssH = cssW / aspect;
    edCanvas.style.width = Math.floor(cssW) + 'px';
    edCanvas.style.height = Math.floor(cssH) + 'px';
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pxScale = Math.min(dpr, 1400 / Math.max(cssW, cssH));
    edCanvas.width = Math.max(64, Math.round(cssW * pxScale));
    edCanvas.height = Math.max(64, Math.round(cssH * pxScale));
    ed.ctx = edCanvas.getContext('2d');
  }
  function updateEditorZoomPreview(ph) {
    var cw = edCanvas.width, ch = edCanvas.height;
    var rect = { x: 0, y: 0, w: cw, h: ch };
    var limits = CPB.panLimits(rect, ph, ph.zoom);
    // limits normalised by rect (1:1 with css-space pan)
    ph.panX = clamp(ph.panX || 0, -limits.x, limits.x);
    ph.panY = clamp(ph.panY || 0, -limits.y, limits.y);
  }
  function renderEditor() {
    if (!ed.open) return;
    var ph = state.photos[ed.cell];
    if (!ph || !ph.img) return;
    var ctx = ed.ctx;
    var W = edCanvas.width, H = edCanvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    CPB.roundRectPath(ctx, 0, 0, W, H, 14);
    ctx.clip();
    ctx.fillStyle = '#150c0d';
    ctx.fillRect(0, 0, W, H);
    var src = CPB.getFiltered(ph, state.filter);
    CPB.drawPhoto(ctx, { x: 0, y: 0, w: W, h: H }, src, ph, ph.zoom || 1);
    /* rule-of-thirds guide */
    ctx.strokeStyle = 'rgba(255,255,255,0.24)';
    ctx.lineWidth = Math.max(1, W * 0.0022);
    ctx.beginPath();
    for (var i = 1; i < 3; i++) {
      ctx.moveTo((W * i) / 3, 0); ctx.lineTo((W * i) / 3, H);
      ctx.moveTo(0, (H * i) / 3); ctx.lineTo(W, (H * i) / 3);
    }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(231,193,122,0.65)';
    ctx.lineWidth = Math.max(2, W * 0.006);
    CPB.roundRectPath(ctx, 1, 1, W - 2, H - 2, 14);
    ctx.stroke();
  }
  function syncEditorControls() {
    var ph = state.photos[ed.cell];
    if (!ph) return;
    $('edZoom').value = String(Math.round((ph.zoom || 1) * 100));
    $('edZoomOut').textContent = (ph.zoom || 1).toFixed(1) + '×';
  }
  edCanvas.addEventListener('pointerdown', function (e) {
    if (!ed.open) return;
    var ph = state.photos[ed.cell];
    if (!ph) return;
    try { edCanvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    ed.pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(ed.pointers);
    if (ids.length === 1) {
      var r = edCanvas.getBoundingClientRect();
      ed.drag = { type: 'pan', startX: e.clientX, startY: e.clientY, origPanX: ph.panX || 0, origPanY: ph.panY || 0, cssW: r.width, cssH: r.height };
    } else if (ids.length === 2) {
      var p1 = ed.pointers[ids[0]], p2 = ed.pointers[ids[1]];
      ed.drag = { type: 'pinch', startDist: Math.max(10, Math.hypot(p1.x - p2.x, p1.y - p2.y)), origZoom: ph.zoom || 1 };
    }
  });
  edCanvas.addEventListener('pointermove', function (e) {
    if (!ed.open || !ed.pointers[e.pointerId] || !ed.drag) return;
    ed.pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ph = state.photos[ed.cell];
    if (!ph) return;
    var cssW = edCanvas.getBoundingClientRect().width, cssH = edCanvas.getBoundingClientRect().height;
    if (ed.drag.type === 'pan') {
      ph.panX = ed.drag.origPanX + (e.clientX - ed.drag.startX) / cssW;
      ph.panY = ed.drag.origPanY + (e.clientY - ed.drag.startY) / cssH;
    } else if (ed.drag.type === 'pinch') {
      var ids = Object.keys(ed.pointers);
      if (ids.length < 2) return;
      var q1 = ed.pointers[ids[0]], q2 = ed.pointers[ids[1]];
      var d = Math.max(10, Math.hypot(q1.x - q2.x, q1.y - q2.y));
      ph.zoom = clamp(ed.drag.origZoom * (d / ed.drag.startDist), 1, 3);
      syncEditorControls();
    }
    updateEditorZoomPreview(ph);
    renderEditor();
    requestRender();
  });
  function edPointerEnd(e) {
    delete ed.pointers[e.pointerId];
    if (Object.keys(ed.pointers).length === 0) ed.drag = null;
  }
  edCanvas.addEventListener('pointerup', edPointerEnd);
  edCanvas.addEventListener('pointercancel', edPointerEnd);

  $('edZoom').addEventListener('input', function () {
    var ph = state.photos[ed.cell];
    if (!ph) return;
    ph.zoom = clamp(Number(this.value) / 100, 1, 3);
    updateEditorZoomPreview(ph);
    $('edZoomOut').textContent = ph.zoom.toFixed(1) + '×';
    renderEditor();
    requestRender();
  });
  $('edRotate').addEventListener('click', function () { if (ed.cell >= 0) rotateCell(ed.cell); });
  $('edMirror').addEventListener('click', function () { if (ed.cell >= 0) mirrorCell(ed.cell); });
  $('edReplace').addEventListener('click', function () {
    if (ed.cell < 0) return;
    pendingCell = ed.cell;
    $('fileAlbum').value = '';
    $('fileAlbum').click();
  });
  $('edDelete').addEventListener('click', function () {
    if (ed.cell >= 0) deleteCell(ed.cell);
  });
  $('edDone').addEventListener('click', closeEditor);
  $('editorClose').addEventListener('click', closeEditor);

  /* ---------------- frame & layout cards ---------------- */
  function buildFrameGrid() {
    var grid = $('frameGrid');
    grid.innerHTML = '';
    CPB.FRAMES.filter(function (f) { return (f.tab || 'classic') === state.frameTab; }).forEach(function (f) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'frame-card';
      btn.dataset.frame = f.id;
      btn.setAttribute('aria-label', f.name);
      var no = document.createElement('span');
      no.className = 'fc-no';
      no.textContent = f.num;
      var cv = document.createElement('canvas');
      cv.width = 300; cv.height = 375;
      var nm = document.createElement('span');
      nm.className = 'fc-name';
      nm.textContent = f.name;
      btn.appendChild(no); btn.appendChild(cv); btn.appendChild(nm);
      btn.addEventListener('click', function () { selectFrame(f.id); });
      grid.appendChild(btn);
    });
    syncFrameCards();
  }
  function buildLayoutGrid() {
    var grid = $('layoutGrid');
    grid.innerHTML = '';
    CPB.LAYOUT_IDS.forEach(function (lid) {
      var L = CPB.LAYOUTS[lid];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'layout-card';
      btn.dataset.layout = lid;
      var cv = document.createElement('canvas');
      var hPx = 156;
      cv.height = hPx;
      cv.width = Math.round(hPx * (L.W / L.H) * 2); // 2x for sharper narrow strips
      cv.style.height = '78px';
      var nm = document.createElement('span');
      nm.className = 'lc-name';
      nm.textContent = L.name.replace(' ', '\n').replace('×', '×');
      // keep name on one line (CSS wraps) — use plain text
      nm.textContent = L.name;
      var sub = document.createElement('span');
      sub.className = 'lc-sub';
      sub.textContent = L.cells.length + '컷 · ' + L.sub;
      btn.appendChild(cv); btn.appendChild(nm); btn.appendChild(sub);
      btn.addEventListener('click', function () { selectLayout(lid); });
      grid.appendChild(btn);
    });
  }
  function syncFrameCards() {
    document.querySelectorAll('#frameGrid .frame-card').forEach(function (el) {
      el.classList.toggle('active', el.dataset.frame === state.frame);
    });
  }
  function syncLayoutCards() {
    document.querySelectorAll('#layoutGrid .layout-card').forEach(function (el) {
      el.classList.toggle('active', el.dataset.layout === state.layout);
    });
  }
  function updateStageFoot() {
    var f = CPB.FRAMES_MAP[state.frame];
    $('frameNow').textContent = (f ? (f.tab === 'classic' ? '클래식' : '트렌드') + ' ' + f.num + ' · ' + f.name : '');
  }
  function syncFrameTab() {
    var seg = $('segFrameTab');
    if (!seg) return;
    seg.querySelectorAll('button').forEach(function (b) {
      var on = b.dataset.v === state.frameTab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  function selectFrame(id) {
    if (!CPB.FRAMES_MAP[id]) return;
    state.frame = id;
    if (!state.fontTouched) {
      state.font = CPB.frameDefaultFont(id);
      syncFontSeg();
    }
    saveSetting('frame', id);
    syncFrameCards();
    updateStageFoot();
    requestRender();
    scheduleThumbs();
    if (live.open) updateLiveUI();
  }
  function selectLayout(id) {
    if (!CPB.LAYOUTS[id] || state.layout === id) return;
    state.layout = id;
    state.selCell = -1; state.selSticker = null; state.swapFrom = null;
    saveSetting('layout', id);
    syncLayoutCards();
    updateCellBar();
    rebuildCellList();
    layoutStage();
    if (live.open) {
      live.shotCount = Math.min(live.shotCount, CPB.LAYOUTS[id].cells.length);
      layoutLiveStage();
      updateLiveUI();
    }
    scheduleThumbs();
    var L = CPB.LAYOUTS[id];
    if (!live.open) toast(L.name + ' · ' + L.cells.length + '칸으로 바꿨어요');
  }

  /* ---------------- thumbnails ---------------- */
  var thumbsTimer = null;
  function scheduleThumbs() {
    if (thumbsTimer) clearTimeout(thumbsTimer);
    thumbsTimer = setTimeout(function () {
      thumbsTimer = null;
      if (drag || ed.open) { scheduleThumbs(); return; }
      renderThumbs();
    }, 240);
  }
  function renderThumbs() {
    if (!$('frameGrid').children.length) return;
    var st = snapshotForExport();
    /* 프레임 고유 색감이 필터에 가려지지 않도록 썸네일은 필터 없음(원본)으로 그린다 */
    var stFrame = Object.assign({}, st, {
      filter: { preset: 'none', brightness: 0, contrast: 0, warmth: 0, intensity: 100, butter: 0, flash: 0, clarity: 0, skinSmooth: 0, skinTone: 0, skinClear: 0, skinRosy: 0 }
    });
    var Lg = CPB.LAYOUTS.grid;
    document.querySelectorAll('#frameGrid .frame-card').forEach(function (card) {
      var cv = card.querySelector('canvas');
      var x = cv.getContext('2d');
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, cv.width, cv.height);
      var sc = cv.width / Lg.W;
      x.setTransform(sc, 0, 0, sc, 0, 0);
      var st2 = Object.assign({}, stFrame, { frame: card.dataset.frame });
      try {
        CPB.renderComposite(x, Lg, st2, { selection: false, placeholder: true, snowAlpha: 0.7 });
      } catch (e) { /* 개별 썸네일 오류는 전체 앱을 막지 않는다 */ }
    });
    document.querySelectorAll('#layoutGrid .layout-card').forEach(function (card) {
      var cv = card.querySelector('canvas');
      var L = CPB.LAYOUTS[card.dataset.layout];
      var x = cv.getContext('2d');
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, cv.width, cv.height);
      var sc = cv.width / L.W;
      x.setTransform(sc, 0, 0, sc, 0, 0);
      try {
        CPB.renderComposite(x, L, st, { selection: false, placeholder: true, snowAlpha: 0.7 });
      } catch (e3) { /* ignore */ }
    });
  }

  /* ---------------- tabs ---------------- */
  document.querySelectorAll('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      var name = tab.dataset.tab;
      document.querySelectorAll('.tab').forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      document.querySelectorAll('.pane').forEach(function (p) {
        p.classList.toggle('active', p.dataset.pane === name);
      });
      if (name === 'frames' || name === 'layout') scheduleThumbs();
    });
  });

  /* ---------------- filter UI ---------------- */
  var swatchUrl = '';
  function buildSwatchUrl() {
    var c = document.createElement('canvas');
    c.width = 96; c.height = 64;
    var x = c.getContext('2d');
    x.drawImage(sampleArts[1], 180, 40, 560, 380, 0, 0, 96, 64);
    return c.toDataURL('image/jpeg', 0.82);
  }
  function buildFilterGrid() {
    var grid = $('filterGrid');
    grid.innerHTML = '';
    CPB.FILTERS.forEach(function (f) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-card' + (f.hot ? ' hot' : '');
      btn.dataset.filter = f.id;
      var sw = document.createElement('div');
      sw.className = 'filter-swatch';
      sw.style.backgroundImage = 'url("' + swatchUrl + '")';
      sw.style.filter = f.css;
      sw.style.setProperty('--fx', f.fx);
      if (f.hot) {
        var badge = document.createElement('em');
        badge.className = 'fc-hot';
        badge.textContent = '화질';
        sw.appendChild(badge);
      }
      var sp = document.createElement('span');
      sp.textContent = f.name;
      btn.appendChild(sw); btn.appendChild(sp);
      btn.addEventListener('click', function () {
        state.filter.preset = f.id;
        saveSetting('preset', f.id);
        syncFilterCards();
        requestRender();
        scheduleThumbs();
        if (live.open) syncLiveChips();
      });
      grid.appendChild(btn);
    });
  }
  function syncFilterCards() {
    document.querySelectorAll('#filterGrid .filter-card').forEach(function (el) {
      el.classList.toggle('active', el.dataset.filter === state.filter.preset);
    });
  }
  function syncSliders() {
    $('sBright').value = String(state.filter.brightness);
    $('sContrast').value = String(state.filter.contrast);
    $('sWarmth').value = String(state.filter.warmth);
    $('oBright').textContent = fmtSigned(state.filter.brightness);
    $('oContrast').textContent = fmtSigned(state.filter.contrast);
    $('oWarmth').textContent = fmtSigned(state.filter.warmth);
    $('sIntensity').value = String(state.filter.intensity);
    $('sButter').value = String(state.filter.butter);
    $('sFlash').value = String(state.filter.flash);
    $('sClarity').value = String(state.filter.clarity);
    $('oIntensity').textContent = state.filter.intensity + '%';
    $('oButter').textContent = state.filter.butter + '%';
    $('oFlash').textContent = state.filter.flash + '%';
    $('oClarity').textContent = fmtSigned(state.filter.clarity);
    $('sSkinSmooth').value = String(state.filter.skinSmooth);
    $('sSkinTone').value = String(state.filter.skinTone);
    $('sSkinClear').value = String(state.filter.skinClear);
    $('sSkinRosy').value = String(state.filter.skinRosy);
    $('oSkinSmooth').textContent = state.filter.skinSmooth + '%';
    $('oSkinTone').textContent = state.filter.skinTone + '%';
    $('oSkinClear').textContent = state.filter.skinClear + '%';
    $('oSkinRosy').textContent = state.filter.skinRosy + '%';
  }
  function fmtSigned(v) { return (v > 0 ? '+' : '') + v; }
  var SLIDER_DEFS = [
    ['sBright', 'brightness', 'oBright', -35, 35, 'num'],
    ['sContrast', 'contrast', 'oContrast', -35, 35, 'num'],
    ['sWarmth', 'warmth', 'oWarmth', -35, 35, 'num'],
    ['sIntensity', 'intensity', 'oIntensity', 0, 100, 'pct'],
    ['sButter', 'butter', 'oButter', 0, 100, 'pct'],
    ['sFlash', 'flash', 'oFlash', 0, 100, 'pct'],
    ['sClarity', 'clarity', 'oClarity', -100, 100, 'num'],
    ['sSkinSmooth', 'skinSmooth', 'oSkinSmooth', 0, 100, 'pct'],
    ['sSkinTone', 'skinTone', 'oSkinTone', 0, 100, 'pct'],
    ['sSkinClear', 'skinClear', 'oSkinClear', 0, 100, 'pct'],
    ['sSkinRosy', 'skinRosy', 'oSkinRosy', 0, 100, 'pct']
  ];
  function fmtSlider(v, kind) { return kind === 'pct' ? v + '%' : fmtSigned(v); }
  SLIDER_DEFS.forEach(function (m) {
    var el = $(m[0]);
    el.addEventListener('input', function () {
      state.filter[m[1]] = clamp(parseInt(el.value, 10) || 0, m[3], m[4]);
      $(m[2]).textContent = fmtSlider(state.filter[m[1]], m[5]);
      syncBeautyChips();
      requestRender();
    });
    el.addEventListener('change', function () {
      saveSetting(m[1], state.filter[m[1]]);
      scheduleThumbs();
      if (live.open) syncLiveChips();
    });
  });
  /* ---------- 얼굴 보정 프리셋 (피부 마스크 기반) ---------- */
  var BEAUTY_PRESETS = {
    off: { skinSmooth: 0, skinTone: 0, skinClear: 0, skinRosy: 0 },
    natural: { skinSmooth: 35, skinTone: 30, skinClear: 25, skinRosy: 18 },
    glow: { skinSmooth: 70, skinTone: 60, skinClear: 45, skinRosy: 25 },
    bright: { skinSmooth: 45, skinTone: 75, skinClear: 35, skinRosy: 45 }
  };
  var BEAUTY_LABELS = { off: '끄기', natural: '자연스럽게', glow: '뽀샤시', bright: '화사하게' };
  var BEAUTY_KEYS = ['skinSmooth', 'skinTone', 'skinClear', 'skinRosy'];
  function applyBeauty(id) {
    var p = BEAUTY_PRESETS[id] || BEAUTY_PRESETS.off;
    BEAUTY_KEYS.forEach(function (k) {
      state.filter[k] = p[k];
      saveSetting(k, p[k]);
    });
    syncSliders(); syncBeautyChips(); requestRender(); scheduleThumbs();
    if (live.open) syncLiveChips();
  }
  function currentBeautyId() {
    for (var id in BEAUTY_PRESETS) {
      var p = BEAUTY_PRESETS[id];
      if (BEAUTY_KEYS.every(function (k) { return state.filter[k] === p[k]; })) return id;
    }
    return null;
  }
  function syncBeautyChips() {
    var wrap = $('beautyChips');
    if (!wrap) return;
    var cur = currentBeautyId();
    var label = cur ? BEAUTY_LABELS[cur] : '직접 조절';
    wrap.querySelectorAll('.chip').forEach(function (b) {
      var on = b.dataset.beauty === cur;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var now = $('beautyNow');
    if (now) now.textContent = label;
  }
  function buildBeautyChips() {
    var wrap = $('beautyChips');
    if (!wrap) return;
    wrap.innerHTML = '';
    Object.keys(BEAUTY_PRESETS).forEach(function (id) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.dataset.beauty = id;
      b.setAttribute('aria-pressed', 'false');
      b.textContent = BEAUTY_LABELS[id];
      b.addEventListener('click', function () { applyBeauty(id); });
      wrap.appendChild(b);
    });
    syncBeautyChips();
  }

  $('btnFilterReset').addEventListener('click', function () {
    state.filter.brightness = 0; state.filter.contrast = 0; state.filter.warmth = 0;
    state.filter.intensity = 100; state.filter.butter = 0; state.filter.flash = 0; state.filter.clarity = 0;
    state.filter.skinSmooth = 0; state.filter.skinTone = 0; state.filter.skinClear = 0; state.filter.skinRosy = 0;
    state.filter.preset = 'none';
    saveSetting('brightness', 0); saveSetting('contrast', 0); saveSetting('warmth', 0);
    saveSetting('intensity', 100); saveSetting('butter', 0); saveSetting('flash', 0); saveSetting('clarity', 0);
    saveSetting('skinSmooth', 0); saveSetting('skinTone', 0); saveSetting('skinClear', 0); saveSetting('skinRosy', 0);
    saveSetting('preset', 'none');
    syncSliders(); syncFilterCards(); syncBeautyChips(); requestRender(); scheduleThumbs();
    if (live.open) syncLiveChips();
    toast('필터와 화질 보정을 모두 초기화했어요');
  });

  /* ---------------- sticker UI ---------------- */
  function buildStickerGrid() {
    var grid = $('stickerGrid');
    grid.innerHTML = '';
    CPB.STICKERS.forEach(function (st) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sticker-btn';
      btn.setAttribute('aria-label', st.name);
      btn.title = st.name;
      var cv = document.createElement('canvas');
      cv.width = 112; cv.height = 112;
      var x = cv.getContext('2d');
      x.scale(112 / 200 * 0.92, 112 / 200 * 0.92);
      x.translate(200 / 2 / 0.92, 200 / 2 / 0.92);
      // draw without the heavy shadow for tiny thumbs
      x.save();
      st.draw(x);
      x.restore();
      btn.appendChild(cv);
      btn.addEventListener('click', function () { addSticker(st.id); });
      grid.appendChild(btn);
    });
  }
  function addSticker(type) {
    var count = state.stickers.length;
    var sk = {
      id: 's' + (++stickerSeq) + '-' + Date.now().toString(36),
      type: type,
      x: clamp(0.5 + ((count % 3) - 1) * 0.1, 0.1, 0.9),
      y: clamp(0.42 + (Math.floor(count / 3) % 3) * 0.08, 0.1, 0.9),
      s: 0.24,
      r: count % 2 ? 5 : -5
    };
    state.stickers.push(sk);
    state.selSticker = sk.id;
    state.selCell = -1;
    state.swapFrom = null;
    saveStickers();
    updateCellBar(); updateStickerPanel(); requestRender(); scheduleThumbs();
    var nm = CPB.STICKER_MAP[type] ? CPB.STICKER_MAP[type].name : '스티커';
    toast(nm + ' 스티커를 붙였어요 · 캔버스에서 끌어 옮겨보세요');
  }
  function updateStickerPanel() {
    var panel = $('stickerPanel');
    var empty = $('stickerEmpty');
    var sk = state.selSticker ? findSticker(state.selSticker) : null;
    if (!sk) {
      panel.hidden = true;
      if (empty) empty.style.display = '';
      return;
    }
    panel.hidden = false;
    if (empty) empty.style.display = 'none';
    $('stickerName').textContent = CPB.STICKER_MAP[sk.type] ? CPB.STICKER_MAP[sk.type].name : '스티커';
    $('stSize').value = String(Math.round(sk.s * 100));
    $('oStSize').textContent = String(Math.round(sk.s * 100));
    $('stRot').value = String(Math.round(sk.r || 0));
    $('oStRot').textContent = Math.round(sk.r || 0) + '°';
  }
  $('stSize').addEventListener('input', function () {
    var sk = findSticker(state.selSticker);
    if (!sk) return;
    sk.s = clamp(Number(this.value) / 100, 0.03, 0.9);
    $('oStSize').textContent = this.value;
    requestRender();
  });
  $('stSize').addEventListener('change', function () { saveStickers(); scheduleThumbs(); });
  $('stRot').addEventListener('input', function () {
    var sk = findSticker(state.selSticker);
    if (!sk) return;
    sk.r = Number(this.value) || 0;
    $('oStRot').textContent = Math.round(sk.r) + '°';
    requestRender();
  });
  $('stRot').addEventListener('change', function () { saveStickers(); scheduleThumbs(); });
  $('btnStDuplicate').addEventListener('click', function () {
    var sk = findSticker(state.selSticker);
    if (!sk) return;
    var copy = { id: 's' + (++stickerSeq) + '-' + Date.now().toString(36), type: sk.type, x: clamp(sk.x + 0.05, 0, 1), y: clamp(sk.y + 0.05, 0, 1), s: sk.s, r: sk.r };
    state.stickers.push(copy);
    state.selSticker = copy.id;
    saveStickers(); updateStickerPanel(); requestRender(); scheduleThumbs();
  });
  $('btnStDelete').addEventListener('click', function () {
    var idx = -1;
    for (var i = 0; i < state.stickers.length; i++) if (state.stickers[i].id === state.selSticker) idx = i;
    if (idx < 0) return;
    state.stickers.splice(idx, 1);
    state.selSticker = null;
    saveStickers(); updateStickerPanel(); requestRender(); scheduleThumbs();
  });
  $('btnStClear').addEventListener('click', function () {
    if (!state.stickers.length) { toast('지울 스티커가 없어요'); return; }
    state.stickers = [];
    state.selSticker = null;
    saveStickers(); updateStickerPanel(); requestRender(); scheduleThumbs();
    toast('스티커를 모두 지웠어요');
  });

  /* ---------------- text & options UI ---------------- */
  var CAPTION_CHIPS = ['MERRY CHRISTMAS', 'HAPPY HOLIDAYS', 'MERRY & BRIGHT', 'HO HO HO', '우리의 크리스마스', '즐거운 성탄절', '2026 CHRISTMAS', 'merry, 2026.', 'cozy holiday.', 'snowy day.', 'winter archive.', "xmas '26"];
  function buildCaptionChips() {
    var wrap = $('captionChips');
    wrap.innerHTML = '';
    CAPTION_CHIPS.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = t;
      b.addEventListener('click', function () {
        state.caption = t;
        $('captionInput').value = t;
        saveSetting('caption', t);
        requestRender(); scheduleThumbs();
      });
      wrap.appendChild(b);
    });
  }
  var captionInput = $('captionInput');
  captionInput.addEventListener('input', function () {
    state.caption = this.value.slice(0, 28);
    requestRender();
  });
  captionInput.addEventListener('change', function () {
    state.caption = this.value.slice(0, 28);
    saveSetting('caption', state.caption);
    scheduleThumbs();
  });
  captionInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { this.blur(); }
  });

  function syncSwitch(el, on) { el.setAttribute('aria-checked', on ? 'true' : 'false'); }
  $('swDate').addEventListener('click', function () {
    state.dateOn = !state.dateOn;
    syncSwitch(this, state.dateOn);
    $('dateInput').disabled = false;
    saveSetting('dateOn', state.dateOn ? '1' : '0');
    requestRender(); scheduleThumbs();
  });
  $('dateInput').addEventListener('change', function () {
    var v = this.value;
    if (!isValidDateISO(v)) { this.value = state.dateISO; return; }
    state.dateISO = v;
    state.dateStr = formatDate(v);
    saveSetting('dateIso', v);
    requestRender(); scheduleThumbs();
  });
  $('swCountdown').addEventListener('click', function () {
    state.countdown = !state.countdown;
    syncSwitch(this, state.countdown);
    saveSetting('countdown', state.countdown ? '1' : '0');
    toast(state.countdown ? '셔터 연출을 켰어요 — 사진 넣을 때 3·2·1 찰칵!' : '셔터 연출을 껐어요');
  });

  function bindSeg(id, values, onPick) {
    var seg = $(id);
    seg.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () { onPick(b.dataset.v); });
    });
  }
  function syncSeg(id, val) {
    $(id).querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('active', b.dataset.v === val);
    });
  }
  function syncFontSeg() { syncSeg('segFont', state.font); }
  function syncControlStates() {
    captionInput.value = state.caption;
    syncSwitch($('swDate'), state.dateOn);
    $('dateInput').value = state.dateISO;
    syncFontSeg();
    syncSeg('segCorner', state.corner);
    syncSeg('segSnow', state.snow);
    syncSwitch($('swCountdown'), state.countdown);
    syncSliders();
    syncFilterCards();
    syncFrameTab();
    syncFrameCards();
    syncLayoutCards();
    updateStageFoot();
  }
  bindSeg('segFrameTab', null, function (v) {
    if (v !== 'trend' && v !== 'classic') return;
    state.frameTab = v;
    saveSetting('frameTab', v);
    syncFrameTab();
    buildFrameGrid();
    scheduleThumbs();
  });
  bindSeg('segFont', null, function (v) {
    if (!CPB.FONTS[v]) return;
    state.font = v; state.fontTouched = true;
    saveSetting('font', v);
    syncFontSeg(); requestRender(); scheduleThumbs();
  });
  bindSeg('segCorner', null, function (v) {
    if (v !== 'sharp' && v !== 'round') return;
    state.corner = v;
    saveSetting('corner', v);
    syncSeg('segCorner', v); requestRender(); scheduleThumbs();
  });
  bindSeg('segSnow', null, function (v) {
    if (v !== 'off' && v !== 'calm' && v !== 'heavy') return;
    state.snow = v;
    saveSetting('snow', v);
    syncSeg('segSnow', v); requestRender(); scheduleThumbs();
  });

  /* ---------------- toast ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  /* ---------------- export: PNG ---------------- */
  function renderSheetCanvas(scale) {
    var L = CPB.LAYOUTS[state.layout];
    var c = document.createElement('canvas');
    c.width = Math.round(L.W * scale);
    c.height = Math.round(L.H * scale);
    var x = c.getContext('2d');
    x.setTransform(scale, 0, 0, scale, 0, 0);
    CPB.renderComposite(x, L, snapshotForExport(), { selection: false, placeholder: true });
    x.setTransform(1, 0, 0, 1, 0, 0);
    return c;
  }
  function sheetToBlob(canvas) {
    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) {
        canvas.toBlob(function (b) { b ? resolve(b) : reject(new Error('toBlob null')); }, 'image/png');
      } else {
        try {
          var url = canvas.toDataURL('image/png');
          var bin = atob(url.split(',')[1]);
          var arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: 'image/png' }));
        } catch (e) { reject(e); }
      }
    });
  }
  function revokeBlobUrls() {
    lastBlobUrls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) { /* ignore */ } });
    lastBlobUrls = [];
  }
  function trackUrl(u) { lastBlobUrls.push(u); return u; }

  /* modal elements */
  var modal = $('modal');
  function openModal() {
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
  }
  function closeModal() {
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    if (recording) cancelFlag = true;
    var v = $('videoEl');
    if (!v.hidden) { try { v.pause(); } catch (e) { /* ignore */ } }
  }

  function setModalChrome(view, opts) {
    opts = opts || {};
    $('printViewport').hidden = view !== 'print';
    $('videoViewport').hidden = view === 'print';
    $('progressWrap').hidden = view !== 'record';
    $('modalTitle').firstChild.nodeValue = opts.title || '인화 완성';
    $('modalSub').textContent = opts.sub || '';
    $('modalTip').textContent = opts.tip || '';
    // action bar buttons
    var dl = $('btnDownload');
    var rec = $('btnRecord');
    var rep = $('btnReprint');
    var png2 = $('btnDownloadPng2');
    if (view === 'record') {
      dl.style.display = 'none';
      rec.style.display = 'none';
      rep.style.display = 'none';
      png2.hidden = true;
    } else if (view === 'print') {
      dl.style.display = '';
      rec.style.display = '';
      rec.textContent = '과정 영상 저장';
      rep.style.display = 'none';
      png2.hidden = true;
    } else {
      dl.style.display = '';
      rec.style.display = '';
      rec.textContent = '다시 만들기';
      rep.style.display = '';
      png2.hidden = false;
    }
  }

  /* ---------------- PNG flow ---------------- */
  var printAnimTimer = null;
  async function openPrintFlow() {
    if (recording) return;
    openModal();
    setModalChrome('print', {
      title: '인화 중…', sub: '고해상도로 렌더링하고 있어요',
      tip: '아이폰은 저장 버튼을 누르면 열리는 공유 시트에서 ‘이미지 저장’을 선택하세요. 사진은 사진 앱에 저장돼요.'
    });
    $('printImg').style.visibility = 'hidden';
    $('btnDownload').style.pointerEvents = 'none';
    $('btnDownload').style.opacity = '0.55';
    await sleep(60);
    try {
      var canvas = renderSheetCanvas(1);
      var blob = await sheetToBlob(canvas);
      if (printBlobUrl) { try { URL.revokeObjectURL(printBlobUrl); } catch (e) { /* ignore */ } }
      printBlob = blob;
      printBlobUrl = URL.createObjectURL(blob);
      var img = $('printImg');
      img.src = printBlobUrl;
      img.style.visibility = 'visible';
      img.classList.remove('printing');
      void img.offsetWidth;
      img.classList.add('printing');
      var a = $('btnDownload');
      a.href = printBlobUrl;
      a.download = 'christmas-4cut-' + dateForFile() + '.png';
      a.style.pointerEvents = '';
      a.style.opacity = '1';
      $('btnDownloadLabel').textContent = '사진 저장하기 (PNG)';
      $('printViewport').hidden = false;
      $('videoViewport').hidden = true;
      $('modalTitle').firstChild.nodeValue = '인화 완성';
      $('modalSub').textContent = '부스 슬롯에서 ' + CPB.LAYOUTS[state.layout].name + ' 인화지가 나왔어요';
      $('btnRecord').textContent = '과정 영상 저장';
      $('btnRecord').style.display = '';
      $('btnReprint').style.display = 'none';
      $('btnDownload').style.display = '';
      $('btnDownloadPng2').hidden = true;
      $('progressWrap').hidden = true;
      var L = CPB.LAYOUTS[state.layout];
      toast(L.name + ' 인화 완성 · ' + canvas.width + '×' + canvas.height + 'px');
    } catch (err) {
      console.error(err);
      closeModal();
      toast('인화에 실패했어요. 다시 시도해 주세요.');
    }
  }

  /* ---------------- video flow ---------------- */
  function showRecordView(mode) {
    $('printViewport').hidden = true;
    $('videoViewport').hidden = false;
    $('videoEl').hidden = true;
    $('gifImg').hidden = true;
    $('videoCanvas').hidden = false;
    $('recBadge').hidden = false;
    $('progressWrap').hidden = false;
    setProgress(0);
    var mime = CPB.pickMimeType();
    var text;
    if (mode === 'gif' || !mime) text = '이 기기에서는 움직이는 GIF로 만들어요…';
    else text = (mime.indexOf('mp4') >= 0 ? 'MP4 동영상' : 'WebM 동영상') + '으로 만드는 중…';
    $('progressText').textContent = text;
  }
  function setProgress(p) {
    p = clamp(p, 0, 1);
    $('progressFill').style.width = Math.round(p * 100) + '%';
    $('progressPct').textContent = Math.round(p * 100) + '%';
  }

  async function startRecording(forceGif) {
    if (recording) return;
    recording = true;
    cancelFlag = false;
    openModal();
    setModalChrome('record', {
      title: '과정 영상 만드는 중', sub: '촬영부터 인화까지 리플레이',
      tip: '이 화면을 닫으면 녹화가 취소돼요.'
    });
    showRecordView(forceGif ? 'gif' : null);
    var snap = snapshotForExport();
    var opts = {
      canvas: $('videoCanvas'),
      snapshot: snap,
      layoutId: state.layout,
      forceGif: !!forceGif,
      isCancelled: function () { return cancelFlag; },
      onMode: function (mode) { showRecordView(mode); },
      onProgress: function (p, t, total) {
        setProgress(p);
        $('progressPct').textContent = Math.round(p * 100) + '%';
      }
    };
    try {
      var result = await CPB.recordProcessVideo(opts);
      recording = false;
      if (cancelFlag) { cancelFlag = false; openPrintFlow(); return; }
      showVideoResult(result);
    } catch (err) {
      console.error(err);
      recording = false;
      toast('영상을 만들지 못했어요. 다시 시도해 주세요.');
      openPrintFlow();
    }
  }

  function showVideoResult(result) {
    var url = trackUrl(URL.createObjectURL(result.blob));
    $('printViewport').hidden = true;
    $('videoViewport').hidden = false;
    $('videoCanvas').hidden = true;
    $('recBadge').hidden = true;
    $('progressWrap').hidden = false;
    setProgress(1);
    $('progressText').textContent = result.label + ' 완성 · 약 ' + result.duration.toFixed(1) + '초';
    $('progressPct').textContent = '100%';

    var v = $('videoEl'), gi = $('gifImg');
    if (result.mode === 'video') {
      gi.hidden = true; gi.removeAttribute('src');
      v.hidden = false;
      v.src = url;
      try { v.load(); var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) { /* ignore */ }
    } else {
      try { v.pause(); } catch (e2) { /* ignore */ }
      v.hidden = true; v.removeAttribute('src');
      gi.hidden = false;
      gi.src = url;
    }
    var a = $('btnDownload');
    a.href = url;
    a.download = 'christmas-photobooth-process-' + dateForFile() + '.' + result.ext;
    $('btnDownloadLabel').textContent = (result.mode === 'video' ? result.label + ' 저장하기' : 'GIF 저장하기');
    $('modalTitle').firstChild.nodeValue = '과정 영상 완성';
    if (result.mode === 'video') {
      $('modalSub').textContent = result.label + ' · 약 ' + result.duration.toFixed(1) + '초 · 30fps';
      $('modalTip').textContent = '아이폰은 저장 버튼을 누르면 열리는 공유 시트에서 ‘동영상 저장’을 선택하세요. 파일은 사진 앱에 저장돼요.';
    } else {
      $('modalSub').textContent = '움직이는 GIF · 약 ' + result.duration.toFixed(1) + '초';
      $('modalTip').textContent = '이 기기의 웹뷰가 동영상 녹화(MediaRecorder)를 지원하지 않아 움직이는 GIF로 만들었어요. 공유 시트나 길게 눌러 저장할 수 있어요.';
    }
    $('btnDownload').style.display = '';
    $('btnDownload').style.pointerEvents = '';
    $('btnDownload').style.opacity = '1';
    $('btnRecord').style.display = '';
    $('btnRecord').textContent = '다시 만들기';
    $('btnReprint').style.display = '';
    $('btnReprint').textContent = '인화 사진 보기';
    $('btnDownloadPng2').hidden = false;
    toast(result.label + ' 완성!');
  }

  /* modal button wiring */
  $('modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  $('btnRecord').addEventListener('click', function () {
    if (recording) return;
    trackUrl; // no-op reference
    startRecording(false);
  });
  $('btnReprint').addEventListener('click', function () { openPrintFlow(); });
  $('btnDownloadPng2').addEventListener('click', async function () {
    try {
      if (!printBlob) {
        var c = renderSheetCanvas(1);
        printBlob = await sheetToBlob(c);
        printBlobUrl = URL.createObjectURL(printBlob);
      }
      var tmp = document.createElement('a');
      tmp.href = printBlobUrl;
      tmp.download = 'christmas-4cut-' + dateForFile() + '.png';
      document.body.appendChild(tmp);
      tmp.click();
      setTimeout(function () { tmp.remove(); }, 600);
      toast('PNG 사진을 저장했어요');
    } catch (e) { toast('PNG 저장에 실패했어요'); }
  });

  $('btnPng').addEventListener('click', function () { openPrintFlow(); });
  $('btnVideo').addEventListener('click', function () { startRecording(false); });

  /* =====================================================================
     라이브 부스 카메라 모드
     - 공개 웹(Safari/Chrome): getUserMedia로 프레임 칸 안에 실시간 얼굴 미리보기
     - Pickle 미니앱(WebView) 등 차단 환경: 깔끔한 폴백 안내 + 공개 링크/사진 선택
     ===================================================================== */
  var PUBLIC_URL = 'https://sinyoa777-eng.github.io/kindergarten-ai-hub/christmas-photobooth/';
  var live = {
    open: false, busy: false, closing: false,
    stream: null, video: null, facing: 'user', mirror: true, sound: true, cd3: true,
    shotCount: 0, raf: 0, cdTimer: null, audioCtx: null,
    canvas: null, ctx: null, scale: 1, small: null, cellBuf: null
  };

  function stopStream(s) {
    if (!s) return;
    try { s.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { /* ignore */ }
  }

  function requestCamera(facing) {
    var constraints = { video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false };
    return new Promise(function (resolve, reject) {
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        reject(new Error('timeout'));
      }, 12000);
      var call;
      try { call = navigator.mediaDevices.getUserMedia(constraints); } catch (e) { clearTimeout(timer); settled = true; reject(e); return; }
      call.then(function (s) {
        if (settled) { stopStream(s); return; }
        settled = true; clearTimeout(timer); resolve(s);
      }, function (e) {
        if (settled) return;
        settled = true; clearTimeout(timer); reject(e);
      });
    });
  }

  function reasonFromError(err) {
    var n = (err && err.name) ? String(err.name) : '';
    var m = (err && err.message) ? String(err.message) : '';
    if (m === 'timeout') return 'timeout';
    if (n === 'NotAllowedError' || n === 'PermissionDeniedError' || n === 'SecurityError') return 'denied';
    if (n === 'NotFoundError' || n === 'DevicesNotFoundError' || n === 'OverconstrainedError') return 'notfound';
    if (n === 'NotReadableError' || n === 'TrackStartError') return 'busy';
    return 'unsupported';
  }

  function fallbackReasonText(reason) {
    if (reason === 'denied') return '카메라 권한이 거부됐어요. 브라우저 주소창에서 카메라를 허용하거나, 공개 웹 링크에서 다시 열어 보세요.';
    if (reason === 'notfound') return '이 기기에서 카메라를 찾지 못했어요. 앨범의 사진으로 채워 보세요.';
    if (reason === 'busy') return '다른 앱이 카메라를 쓰고 있어요. 잠시 후 다시 시도해 주세요.';
    if (reason === 'timeout') return '카메라를 여는 데 시간이 오래 걸려요. 공개 웹 링크에서 다시 시도해 보세요.';
    if (reason === 'insecure') return '보안 연결(HTTPS)이 아니라서 카메라를 열 수 없어요.';
    return '이 앱(웹뷰)에서는 카메라 기능이 막혀 있을 수 있어요.';
  }

  function showLiveFallback(reason) {
    live.busy = false;
    var wrap = $('liveBooth');
    $('liveShell').style.display = 'none';
    $('liveFallback').hidden = false;
    $('liveFallbackReason').textContent = fallbackReasonText(reason);
    var a = $('btnLivePublic');
    if (a) a.href = PUBLIC_URL;
    var u = $('livePublicUrl');
    if (u) u.textContent = PUBLIC_URL.replace(/^https?:\/\//, '');
    wrap.classList.add('show');
    wrap.setAttribute('aria-hidden', 'false');
    wrap.setAttribute('data-fallback', reason || 'unsupported');
    live.open = false;
  }

  function hideLiveOverlay() {
    var wrap = $('liveBooth');
    wrap.classList.remove('show');
    wrap.setAttribute('aria-hidden', 'true');
    wrap.removeAttribute('data-fallback');
    $('liveShell').style.display = '';
    $('liveFallback').hidden = true;
    $('liveCountdown').classList.remove('show');
  }

  async function openLiveBooth() {
    if (live.open || live.busy) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showLiveFallback(window.isSecureContext === false ? 'insecure' : 'unsupported');
      return;
    }
    live.busy = true;
    try {
      var s = await requestCamera(live.facing);
      startLive(s);
    } catch (err) {
      live.busy = false;
      showLiveFallback(reasonFromError(err));
    }
  }

  function startLive(stream) {
    live.busy = false;
    live.open = true;
    live.stream = stream;
    live.shotCount = 0;
    var wrap = $('liveBooth');
    $('liveShell').style.display = '';
    $('liveFallback').hidden = true;
    wrap.removeAttribute('data-fallback');
    wrap.classList.add('show');
    wrap.setAttribute('aria-hidden', 'false');
    var v = document.createElement('video');
    v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    v.playsInline = true; v.muted = true; v.autoplay = true;
    v.srcObject = stream;
    live.video = v;
    try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) { /* ignore */ }
    live.canvas = $('liveStage');
    live.ctx = live.canvas.getContext('2d');
    if (!live.small) live.small = document.createElement('canvas');
    buildLiveChips();
    updateLiveUI();
    layoutLiveStage();
    requestAnimationFrame(function () { if (live.open) layoutLiveStage(); });
    if (!live.raf) live.raf = requestAnimationFrame(liveLoop);
  }

  function layoutLiveStage() {
    if (!live.canvas) return;
    var wrap = $('liveStageWrap');
    var L = CPB.LAYOUTS[state.layout];
    var availW = wrap.clientWidth || 340, availH = wrap.clientHeight || 460;
    var s = Math.min(availW / L.W, availH / L.H);
    var cssW = Math.max(80, Math.floor(L.W * s));
    var cssH = Math.max(80, Math.floor(L.H * s));
    live.canvas.style.width = cssW + 'px';
    live.canvas.style.height = cssH + 'px';
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var sc = Math.min((cssW * dpr) / L.W, (cssH * dpr) / L.H, 1400 / Math.max(L.W, L.H));
    sc = Math.max(0.12, sc);
    live.canvas.width = Math.round(L.W * sc);
    live.canvas.height = Math.round(L.H * sc);
    live.scale = sc;
  }

  function liveLoop() {
    if (!live.open) { live.raf = 0; return; }
    live.raf = requestAnimationFrame(liveLoop);
    if (!live.video || live.video.readyState < 2 || !live.video.videoWidth) return;
    drawLiveFrame();
  }

  function drawLiveFrame() {
    var L = CPB.LAYOUTS[state.layout];
    var ctx = live.ctx, sc = live.scale;
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, live.canvas.width, live.canvas.height);
    ctx.setTransform(sc, 0, 0, sc, 0, 0);
    var st = snapshot();
    st.selCell = -1; st.selSticker = null; st.swapFrom = null;
    var opts = { selection: false, placeholder: true, snowAlpha: 0.85 };
    if (live.shotCount < L.cells.length) {
      opts.liveCell = live.shotCount;
      opts.liveDraw = function (c, rect) { drawLiveCell(c, rect); };
    }
    CPB.renderComposite(ctx, L, st, opts);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function drawLiveCell(ctx, rect) {
    var v = live.video;
    if (!v || v.readyState < 2 || !v.videoWidth) return;
    var vw = v.videoWidth, vh = v.videoHeight;
    var Lk = CPB.liveLook(state.filter);

    /* 사진 칸 전용 오프스크린 버퍼 — 필터·혼합 연산이 프레임으로 번지지 않도록 완전 격리 */
    var bs = Math.max(0.2, live.scale || 1);
    var bw = Math.max(2, Math.round(rect.w * bs)), bh = Math.max(2, Math.round(rect.h * bs));
    if (!live.cellBuf) live.cellBuf = document.createElement('canvas');
    var buf = live.cellBuf;
    if (buf.width !== bw || buf.height !== bh) { buf.width = bw; buf.height = bh; }
    var bx = buf.getContext('2d');
    bx.setTransform(1, 0, 0, 1, 0, 0);
    bx.clearRect(0, 0, bw, bh);
    /* 메인 캔버스와 같은 논리 좌표(rect)를 버퍼 픽셀에 매핑 */
    bx.setTransform(bs, 0, 0, bs, -rect.x * bs, -rect.y * bs);
    bx.imageSmoothingEnabled = true;
    bx.imageSmoothingQuality = 'high';

    var k = Math.max(rect.w / vw, rect.h / vh);
    var dw = vw * k, dh = vh * k;
    var dx = rect.x + (rect.w - dw) / 2, dy = rect.y + (rect.h - dh) / 2;

    /* 1) base frame — mirror + fast css filter (버퍼 안에서만) */
    bx.save();
    if (live.mirror) {
      bx.translate(rect.x + rect.w, rect.y);
      bx.scale(-1, 1);
      bx.translate(-rect.x, -rect.y);
    }
    try { bx.filter = Lk.css; } catch (e) { /* older webviews */ }
    bx.drawImage(v, dx, dy, dw, dh);
    try { bx.filter = 'none'; } catch (e2) { /* ignore */ }
    bx.restore();

    /* 2) warm / cool wash */
    if (Math.abs(Lk.temp) > 0.01) {
      bx.save();
      bx.globalCompositeOperation = 'soft-light';
      bx.globalAlpha = Math.min(0.9, Math.abs(Lk.temp) * 1.15);
      bx.fillStyle = Lk.temp > 0 ? 'rgb(255,170,92)' : 'rgb(86,148,255)';
      bx.fillRect(rect.x, rect.y, rect.w, rect.h);
      bx.restore();
    }

    /* 2-b) 얼굴 보정 근사 — 톤업(화사) + 생기(혈색) */
    if (Lk.toneK > 0.01) {
      bx.save();
      bx.globalCompositeOperation = 'screen';
      bx.globalAlpha = Math.min(0.5, Lk.toneK * 0.17);
      bx.fillStyle = 'rgb(255,241,226)';
      bx.fillRect(rect.x, rect.y, rect.w, rect.h);
      bx.restore();
    }
    if (Lk.rosyK > 0.01) {
      bx.save();
      bx.globalCompositeOperation = 'soft-light';
      bx.globalAlpha = Math.min(0.85, Lk.rosyK * 0.55);
      bx.fillStyle = 'rgb(255,116,128)';
      bx.fillRect(rect.x, rect.y, rect.w, rect.h);
      bx.restore();
    }

    /* 3) blur layer for soft & glow (butter / 뽀샤시) */
    if (Lk.softA > 0.01 || Lk.glowA > 0.01) {
      var sm = live.small;
      if (!sm) { sm = live.small = document.createElement('canvas'); }
      var sw = 96, sh = Math.max(8, Math.round(96 * vh / vw));
      if (sm.width !== sw || sm.height !== sh) { sm.width = sw; sm.height = sh; }
      var sx = sm.getContext('2d');
      sx.setTransform(1, 0, 0, 1, 0, 0);
      sx.drawImage(v, 0, 0, vw, vh, 0, 0, sw, sh);
      bx.save();
      bx.imageSmoothingEnabled = true;
      bx.imageSmoothingQuality = 'high';
      if (Lk.softA > 0.01) {
        bx.globalAlpha = Lk.softA;
        bx.drawImage(sm, 0, 0, sw, sh, dx, dy, dw, dh);
        bx.globalAlpha = 1;
      }
      if (Lk.glowA > 0.01) {
        bx.globalCompositeOperation = 'screen';
        bx.globalAlpha = Lk.glowA;
        bx.drawImage(sm, 0, 0, sw, sh, dx, dy, dw, dh);
        bx.globalAlpha = Math.min(0.6, Lk.glowA * 0.34);
        bx.fillStyle = 'rgb(255,226,188)';
        bx.fillRect(rect.x, rect.y, rect.w, rect.h);
      }
      bx.restore();
    }

    /* 4) strobe flash (플래시 필터) */
    if (Lk.strobe > 0.01) {
      bx.save();
      var cx = rect.x + rect.w * 0.5, cy = rect.y + rect.h * 0.45;
      var rad = Math.hypot(rect.w, rect.h) * 0.62;
      var gg = bx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      gg.addColorStop(0, 'rgba(255,252,246,' + (0.60 * Lk.strobe).toFixed(3) + ')');
      gg.addColorStop(0.3, 'rgba(255,248,236,' + (0.26 * Lk.strobe).toFixed(3) + ')');
      gg.addColorStop(0.6, 'rgba(255,244,228,' + (0.05 * Lk.strobe).toFixed(3) + ')');
      gg.addColorStop(1, 'rgba(255,244,228,0)');
      bx.globalCompositeOperation = 'screen';
      bx.fillStyle = gg;
      bx.fillRect(rect.x, rect.y, rect.w, rect.h);
      var gv = bx.createRadialGradient(cx, rect.y + rect.h * 0.5, Math.min(rect.w, rect.h) * 0.36, cx, rect.y + rect.h * 0.5, rad);
      gv.addColorStop(0, 'rgba(9,13,28,0)');
      gv.addColorStop(1, 'rgba(9,13,28,' + (0.40 * Lk.strobe).toFixed(3) + ')');
      bx.globalCompositeOperation = 'source-over';
      bx.fillStyle = gv;
      bx.fillRect(rect.x, rect.y, rect.w, rect.h);
      bx.restore();
    }

    /* 메인 캔버스에는 필터 없는 단색 합성으로 버퍼 한 장만 — 프레임으로 번질 경로 없음 */
    ctx.save();
    try { if ('filter' in ctx) ctx.filter = 'none'; } catch (e0) { /* ignore */ }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(buf, rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
  }

  /* ---------- live chips (frame / layout / filter) ---------- */
  function buildLiveChips() {
    var fwrap = $('liveFrameChips');
    fwrap.innerHTML = '';
    CPB.FRAMES.forEach(function (f) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'live-fchip'; b.dataset.frame = f.id;
      var dot = document.createElement('i'); dot.style.background = f.swatch || '#6b4a52';
      b.appendChild(dot);
      var t = document.createElement('span'); t.textContent = f.name;
      b.appendChild(t);
      b.addEventListener('click', function () { selectFrame(f.id); syncLiveChips(); });
      fwrap.appendChild(b);
    });
    var lwrap = $('liveLayoutChips');
    lwrap.innerHTML = '';
    CPB.LAYOUT_IDS.forEach(function (lid) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'live-lchip'; b.dataset.layout = lid;
      b.textContent = CPB.LAYOUTS[lid].name;
      b.addEventListener('click', function () { selectLayout(lid); syncLiveChips(); });
      lwrap.appendChild(b);
    });
    var qwrap = $('liveFilterChips');
    qwrap.innerHTML = '';
    CPB.FILTERS.forEach(function (f) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'live-lchip'; b.dataset.filter = f.id;
      b.textContent = f.name;
      b.addEventListener('click', function () {
        state.filter.preset = f.id;
        saveSetting('preset', f.id);
        syncFilterCards(); syncLiveChips(); requestRender(); scheduleThumbs();
      });
      qwrap.appendChild(b);
    });
    [['butter', '버터 +'], ['flash', '플래시 +']].forEach(function (d) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'live-lchip boost'; b.dataset.boost = d[0];
      b.textContent = d[1];
      b.addEventListener('click', function () {
        var key = d[0];
        state.filter[key] = state.filter[key] > 0 ? 0 : (key === 'butter' ? 55 : 65);
        saveSetting(key, state.filter[key]);
        syncSliders(); syncLiveChips(); requestRender(); scheduleThumbs();
      });
      qwrap.appendChild(b);
    });
    var bb = document.createElement('button');
    bb.type = 'button'; bb.className = 'live-lchip boost'; bb.dataset.boost = 'beauty';
    bb.textContent = '얼굴 보정';
    bb.addEventListener('click', function () {
      var on = BEAUTY_KEYS.some(function (k) { return state.filter[k] > 0; });
      applyBeauty(on ? 'off' : 'natural');
      syncLiveChips();
    });
    qwrap.appendChild(bb);
    syncLiveChips();
  }

  function syncLiveChips() {
    document.querySelectorAll('#liveFrameChips .live-fchip').forEach(function (el) {
      el.classList.toggle('active', el.dataset.frame === state.frame);
    });
    document.querySelectorAll('#liveLayoutChips .live-lchip').forEach(function (el) {
      el.classList.toggle('active', el.dataset.layout === state.layout);
    });
    document.querySelectorAll('#liveFilterChips .live-lchip[data-filter]').forEach(function (el) {
      el.classList.toggle('active', el.dataset.filter === state.filter.preset);
    });
    document.querySelectorAll('#liveFilterChips .live-lchip[data-boost]').forEach(function (el) {
      if (el.dataset.boost === 'beauty') {
        el.classList.toggle('active', BEAUTY_KEYS.some(function (k) { return state.filter[k] > 0; }));
      } else {
        el.classList.toggle('active', state.filter[el.dataset.boost] > 0);
      }
    });
    var sub = $('liveSub');
    if (sub) {
      var f = CPB.FRAMES_MAP[state.frame], L = CPB.LAYOUTS[state.layout];
      sub.textContent = (f ? f.name : '') + ' · ' + (L ? L.name : '') + ' · 실시간 프리뷰';
    }
  }

  function updateLiveUI() {
    var L = CPB.LAYOUTS[state.layout];
    var n = L.cells.length;
    $('btnLiveAuto').textContent = n + '컷 자동 촬영';
    $('btnLiveShot').textContent = live.cd3 ? '한 컷 찍기 · 3초' : '한 컷 찍기';
    $('btnLiveRetake').disabled = live.busy || live.shotCount <= 0;
    $('btnLiveMirror').classList.toggle('on', live.mirror);
    $('btnLiveMirror').setAttribute('aria-pressed', live.mirror ? 'true' : 'false');
    $('btnLiveSound').classList.toggle('on', live.sound);
    $('btnLiveSound').setAttribute('aria-pressed', live.sound ? 'true' : 'false');
    $('btnLiveCd').classList.toggle('on', live.cd3);
    $('btnLiveCd').setAttribute('aria-pressed', live.cd3 ? 'true' : 'false');
    $('btnLiveSwitch').textContent = live.facing === 'user' ? '전면 → 후면' : '후면 → 전면';
    $('liveStatus').textContent = live.shotCount >= n ? (n + '컷 촬영 완료!') : ((live.shotCount + 1) + '번 칸 대기 · ' + live.shotCount + '/' + n + '컷');
    $('btnLiveDone').textContent = live.shotCount > 0 ? '촬영 완료 → 인화' : '촬영 종료';
    syncLiveChips();
  }

  /* ---------- shutter sounds (Web Audio, 선택 가능) ---------- */
  function getAudio() {
    if (!live.audioCtx) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) live.audioCtx = new AC();
      } catch (e) { /* ignore */ }
    }
    if (live.audioCtx && live.audioCtx.state === 'suspended') {
      try { live.audioCtx.resume(); } catch (e2) { /* ignore */ }
    }
    return live.audioCtx;
  }
  function playTick(last) {
    if (!live.sound) return;
    var ac = getAudio();
    if (!ac) return;
    try {
      var t = ac.currentTime;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(last ? 920 : 680, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + 0.15);
    } catch (e) { /* ignore */ }
  }
  function playShutter() {
    if (!live.sound) return;
    var ac = getAudio();
    if (!ac) return;
    try {
      var t = ac.currentTime;
      var len = Math.floor(ac.sampleRate * 0.05);
      var buf = ac.createBuffer(1, len, ac.sampleRate);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
      var bp = ac.createBiquadFilter();
      bp.type = 'highpass'; bp.frequency.value = 1700;
      var g1 = ac.createGain(); g1.gain.value = 0.34;
      var s1 = ac.createBufferSource(); s1.buffer = buf;
      s1.connect(bp); bp.connect(g1); g1.connect(ac.destination); s1.start(t);
      var g2 = ac.createGain(); g2.gain.value = 0.26;
      var s2 = ac.createBufferSource(); s2.buffer = buf;
      s2.connect(bp); bp.connect(g2); g2.connect(ac.destination); s2.start(t + 0.075);
      var o = ac.createOscillator(); o.type = 'square';
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(60, t + 0.06);
      var og = ac.createGain();
      og.gain.setValueAtTime(0.14, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.connect(og); og.connect(ac.destination);
      o.start(t); o.stop(t + 0.1);
    } catch (e) { /* ignore */ }
  }

  /* ---------- capture & flow ---------- */
  function liveCountdown(n) {
    return new Promise(function (resolve) {
      var box = $('liveCountdown'), num = $('liveCdNum');
      box.classList.add('show');
      box.setAttribute('aria-hidden', 'false');
      var i = n;
      function step() {
        if (!live.open || i <= 0) {
          box.classList.remove('show');
          box.setAttribute('aria-hidden', 'true');
          resolve();
          return;
        }
        num.textContent = String(i);
        num.style.animation = 'none';
        void num.offsetWidth;
        num.style.animation = '';
        playTick(i === 1);
        i--;
        live.cdTimer = setTimeout(step, 620);
      }
      step();
    });
  }

  function captureLiveFrame() {
    var v = live.video;
    if (!v || v.readyState < 2 || !v.videoWidth) return null;
    var vw = v.videoWidth, vh = v.videoHeight;
    var k = Math.min(1, 1600 / Math.max(vw, vh));
    var cw = Math.max(2, Math.round(vw * k)), chh = Math.max(2, Math.round(vh * k));
    var cv = document.createElement('canvas');
    cv.width = cw; cv.height = chh;
    var cx = cv.getContext('2d');
    cx.imageSmoothingEnabled = true;
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(v, 0, 0, cw, chh);
    return cv;
  }

  async function liveTakeShot(auto) {
    if (!live.open || live.busy) return;
    var L = CPB.LAYOUTS[state.layout];
    if (live.shotCount >= L.cells.length) {
      toast('모든 칸을 찍었어요 · 촬영 완료를 눌러 인화하세요');
      return;
    }
    live.busy = true;
    updateLiveUI();
    try {
      if (auto || live.cd3) await liveCountdown(3);
      if (!live.open) { live.busy = false; return; }
      var idx = live.shotCount;
      playFlash();
      playShutter();
      await sleep(70);
      var frame = captureLiveFrame();
      if (!frame) throw new Error('no-frame');
      var ph = makePhoto(frame, 'live', '라이브 ' + (idx + 1) + '컷');
      ph.mirror = live.mirror;
      state.photos[idx] = ph;
      state.selCell = -1; state.selSticker = null; state.swapFrom = null;
      live.shotCount = idx + 1;
      rebuildCellList(); updateCellBar();
      if (live.shotCount >= L.cells.length) {
        $('liveStatus').textContent = L.cells.length + '컷 촬영 완료! 인화지로 만드는 중…';
        live.busy = false;
        updateLiveUI();
        await sleep(780);
        if (live.open) finishLiveBooth();
        return;
      }
      live.busy = false;
      updateLiveUI();
    } catch (err) {
      console.warn('[live] capture failed', err);
      live.busy = false;
      updateLiveUI();
      toast('촬영에 실패했어요. 다시 시도해 주세요.');
    }
  }

  async function liveAutoSequence() {
    if (!live.open || live.busy) return;
    var L = CPB.LAYOUTS[state.layout];
    if (live.shotCount > 0) {
      live.shotCount = 0;
      rebuildCellList(); updateCellBar(); updateLiveUI();
    }
    for (var i = 0; i < L.cells.length; i++) {
      if (!live.open) break;
      await liveTakeShot(true);
      if (!live.open) break;
      if (live.shotCount < L.cells.length) await sleep(700);
    }
  }

  function liveRetake() {
    if (!live.open || live.busy) return;
    if (live.shotCount <= 0) { toast('다시 찍을 컷이 없어요'); return; }
    live.shotCount -= 1;
    state.photos[live.shotCount] = null;
    rebuildCellList(); updateCellBar(); updateLiveUI();
    toast((live.shotCount + 1) + '번 칸을 다시 찍을 준비가 됐어요');
  }

  async function liveSwitchCamera() {
    if (!live.open || live.busy) return;
    var next = live.facing === 'user' ? 'environment' : 'user';
    live.busy = true;
    updateLiveUI();
    try {
      var s = await requestCamera(next);
      stopStream(live.stream);
      live.stream = s;
      live.video.srcObject = s;
      try { var pr = live.video.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) { /* ignore */ }
      live.facing = next;
      live.mirror = (next === 'user');
      toast(next === 'environment' ? '후면 카메라로 전환했어요' : '전면 카메라로 전환했어요');
    } catch (err) {
      toast('카메라를 전환하지 못했어요');
    }
    live.busy = false;
    updateLiveUI();
  }

  function closeLiveBooth() {
    if (!live.open && !live.busy) { hideLiveOverlay(); return; }
    live.open = false;
    live.busy = false;
    if (live.raf) { try { cancelAnimationFrame(live.raf); } catch (e) { /* ignore */ } live.raf = 0; }
    if (live.cdTimer) { clearTimeout(live.cdTimer); live.cdTimer = null; }
    stopStream(live.stream);
    live.stream = null;
    if (live.video) {
      try { live.video.pause(); live.video.srcObject = null; } catch (e2) { /* ignore */ }
      live.video = null;
    }
    hideLiveOverlay();
    live.shotCount = 0;
    state.selCell = -1;
    rebuildCellList(); updateCellBar(); requestRender(); scheduleThumbs();
  }

  function finishLiveBooth() {
    if (!live.open) return;
    if (live.busy) return;
    var n = live.shotCount;
    closeLiveBooth();
    if (n > 0) {
      openPrintFlow();
    } else {
      toast('아직 찍은 컷이 없어요');
    }
  }

  function hideLiveFallback() {
    hideLiveOverlay();
    live.busy = false;
  }

  function fallbackPick(useSelfie) {
    hideLiveFallback();
    var L = CPB.LAYOUTS[state.layout];
    var idx = -1;
    for (var i = 0; i < L.cells.length; i++) { if (!state.photos[i]) { idx = i; break; } }
    if (idx < 0) idx = 0;
    pendingCell = idx;
    state.selCell = idx;
    state.selSticker = null;
    updateCellBar();
    requestRender();
    var inp = $(useSelfie ? 'fileSelfie' : 'fileAlbum');
    inp.value = '';
    inp.click();
  }

  /* live booth wiring */
  $('btnLive').addEventListener('click', function () { openLiveBooth(); });
  $('liveClose').addEventListener('click', function () { closeLiveBooth(); });
  $('btnLiveAuto').addEventListener('click', function () { liveAutoSequence(); });
  $('btnLiveShot').addEventListener('click', function () { liveTakeShot(false); });
  $('btnLiveRetake').addEventListener('click', function () { liveRetake(); });
  $('btnLiveSwitch').addEventListener('click', function () { liveSwitchCamera(); });
  $('btnLiveMirror').addEventListener('click', function () {
    if (!live.open) return;
    live.mirror = !live.mirror;
    updateLiveUI();
  });
  $('btnLiveSound').addEventListener('click', function () {
    if (!live.open) return;
    live.sound = !live.sound;
    if (live.sound) playTick(false);
    updateLiveUI();
  });
  $('btnLiveCd').addEventListener('click', function () {
    if (!live.open) return;
    live.cd3 = !live.cd3;
    updateLiveUI();
  });
  $('btnLiveDone').addEventListener('click', function () { finishLiveBooth(); });
  $('btnFallbackSelfie').addEventListener('click', function () { fallbackPick(true); });
  $('btnFallbackAlbum').addEventListener('click', function () { fallbackPick(false); });
  $('btnFallbackClose').addEventListener('click', function () { hideLiveFallback(); });

  /* ---------------- init ---------------- */
  function init() {
    loadSettings();
    sampleArts = CPB.makeSampleArt();
    applySamplePhotos();
    swatchUrl = buildSwatchUrl();
    buildFrameGrid();
    buildLayoutGrid();
    buildFilterGrid();
    buildBeautyChips();
    buildStickerGrid();
    buildCaptionChips();
    syncControlStates();
    updateCellBar();
    updateStickerPanel();
    rebuildCellList();

    if (window.ResizeObserver) {
      try {
        new ResizeObserver(function () { layoutStage(); }).observe($('canvasWrap'));
      } catch (e) { /* ignore */ }
      try {
        new ResizeObserver(function () { if (live.open) layoutLiveStage(); }).observe($('liveStageWrap'));
      } catch (e2) { /* ignore */ }
    }
    window.addEventListener('resize', function () {
      layoutStage();
      if (ed.open) { layoutEditorCanvas(); renderEditor(); }
      if (live.open) layoutLiveStage();
    });
    layoutStage();
    /* fonts may settle slightly after first paint — refresh once */
    setTimeout(function () { layoutStage(); scheduleThumbs(); }, 120);
    /* public web build loads web fonts; re-measure text once they are ready */
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(function () { layoutStage(); scheduleThumbs(); });
    }
    scheduleThumbs();
  }

  /* ---------------- debug / test hooks ---------------- */
  window.__cpb = {
    state: state,
    snapshot: snapshot,
    snapshotForExport: snapshotForExport,
    render: render,
    renderSheetCanvas: renderSheetCanvas,
    sheetToBlob: sheetToBlob,
    renderComposite: CPB.renderComposite,
    renderProcessFrame: CPB.renderProcessFrame,
    buildTimeline: CPB.buildTimeline,
    pickMimeType: CPB.pickMimeType,
    canRecordVideo: CPB.canRecordVideo,
    recordProcessVideo: CPB.recordProcessVideo,
    renderGifBlob: CPB.renderGifBlob,
    GifWriter: CPB.GifWriter,
    quantizeRGBA: CPB.quantizeRGBA,
    selectFrame: selectFrame,
    selectLayout: selectLayout,
    addSticker: addSticker,
    openPrintFlow: openPrintFlow,
    startRecording: startRecording,
    applySamplePhotos: applySamplePhotos,
    afterCellsChanged: function () { rebuildCellList(); updateCellBar(); updateStickerPanel(); syncCellRowSelection(); requestRender(); scheduleThumbs(); },
    layoutStage: layoutStage,
    renderThumbs: renderThumbs,
    live: live,
    openLiveBooth: openLiveBooth,
    closeLiveBooth: closeLiveBooth,
    liveTakeShot: liveTakeShot,
    liveAutoSequence: liveAutoSequence,
    liveRetake: liveRetake,
    finishLiveBooth: finishLiveBooth,
    showLiveFallback: showLiveFallback,
    PUBLIC_URL: PUBLIC_URL
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
