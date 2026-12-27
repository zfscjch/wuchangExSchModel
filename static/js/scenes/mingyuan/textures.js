import * as THREE from 'three';
import { createRng } from '../../core/random.js';

const FONT_SERIF = '"STZhongsong", "Noto Serif SC", "Songti SC", "SimSun", serif';
const FONT_KAI = '"STKaiti", "KaiTi", "FangSong", "Noto Serif SC", serif';

function canvasTexture(width, height, draw, options = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = options.anisotropy ?? 4;
  if (options.repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }
  texture.needsUpdate = true;
  return texture;
}

function speckle(ctx, width, height, rng, count, colors, maxRadius = 2) {
  for (let i = 0; i < count; i += 1) {
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    ctx.beginPath();
    ctx.arc(rng() * width, rng() * height, 0.3 + rng() * maxRadius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function makeStone(anisotropy) {
  return canvasTexture(512, 512, (ctx, w, h) => {
    const rng = createRng(81);
    const background = ctx.createLinearGradient(0, 0, w, h);
    background.addColorStop(0, '#cbc5b8');
    background.addColorStop(0.5, '#bdb7aa');
    background.addColorStop(1, '#c4beaf');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 90; i += 1) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 18 + rng() * 72;
      const tone = rng() > 0.5 ? '255,250,236' : '75,72,62';
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${tone},${0.025 + rng() * 0.055})`);
      g.addColorStop(1, `rgba(${tone},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    ctx.lineWidth = 1;
    for (let i = 0; i < 9; i += 1) {
      ctx.strokeStyle = `rgba(73,69,61,${0.045 + rng() * 0.06})`;
      ctx.beginPath();
      let x = rng() * w;
      let y = rng() * h;
      ctx.moveTo(x, y);
      for (let k = 0; k < 4; k += 1) {
        const nx = x + (rng() - 0.5) * 160;
        const ny = y + (rng() - 0.5) * 140;
        ctx.quadraticCurveTo(x + (rng() - 0.5) * 65, y + (rng() - 0.5) * 65, nx, ny);
        x = nx;
        y = ny;
      }
      ctx.stroke();
    }
    speckle(ctx, w, h, rng, 3800, ['rgba(62,58,50,.10)', 'rgba(255,252,238,.16)', 'rgba(120,112,96,.08)'], 1.3);
  }, { anisotropy });
}

function makePaving(anisotropy) {
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    const rng = createRng(2026);
    ctx.fillStyle = '#8d887d';
    ctx.fillRect(0, 0, w, h);

    const cells = 4;
    const size = w / cells;
    const tones = ['#b8b2a4', '#b1aa9d', '#bcb5a7', '#a9a395', '#b5ad9e', '#c1b9aa'];
    for (let row = 0; row < cells; row += 1) {
      for (let col = 0; col < cells; col += 1) {
        const x = col * size + 4;
        const y = row * size + 4;
        const cw = size - 8;
        ctx.fillStyle = tones[Math.floor(rng() * tones.length)];
        ctx.fillRect(x, y, cw, cw);

        const grad = ctx.createLinearGradient(x, y, x + cw, y + cw);
        grad.addColorStop(0, 'rgba(255,250,232,.10)');
        grad.addColorStop(0.45, 'rgba(255,255,255,0)');
        grad.addColorStop(1, 'rgba(34,31,26,.10)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, cw, cw);

        for (let i = 0; i < 22; i += 1) {
          ctx.fillStyle = rng() > 0.5 ? 'rgba(82,76,64,.035)' : 'rgba(255,250,232,.06)';
          ctx.beginPath();
          ctx.ellipse(x + rng() * cw, y + rng() * cw, 8 + rng() * 28, 3 + rng() * 11, rng() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }
        speckle(ctx, 1, 1, rng, 1, ['rgba(0,0,0,0)']);
        for (let i = 0; i < 70; i += 1) {
          ctx.fillStyle = rng() > 0.5 ? 'rgba(65,60,52,.10)' : 'rgba(245,240,225,.12)';
          ctx.fillRect(x + rng() * cw, y + rng() * cw, 1 + rng() * 1.4, 1 + rng() * 1.4);
        }
      }
    }

    ctx.strokeStyle = 'rgba(52,48,41,.37)';
    ctx.lineWidth = 5;
    for (let i = 1; i < cells; i += 1) {
      ctx.beginPath();
      ctx.moveTo(0, i * size);
      ctx.lineTo(w, i * size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i * size, 0);
      ctx.lineTo(i * size, h);
      ctx.stroke();
    }
  }, { anisotropy, repeat: true });
}

function makeWood(anisotropy, options = {}) {
  const vertical = options.vertical !== false;
  return canvasTexture(512, 512, (ctx, w, h) => {
    const rng = createRng(options.seed || 12);
    const base = options.base || '#7b4a2e';
    const dark = options.dark || '#3a2116';
    const light = options.light || '#b38358';
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    if (!vertical) {
      ctx.translate(w, 0);
      ctx.rotate(Math.PI / 2);
    }
    for (let i = 0; i < 190; i += 1) {
      const x = rng() * w;
      const width = 0.5 + rng() * 3.4;
      ctx.strokeStyle = rng() > 0.46
        ? `rgba(35,18,10,${0.06 + rng() * 0.22})`
        : `rgba(235,184,127,${0.035 + rng() * 0.15})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let y = 0; y <= h; y += 52) {
        const wobble = Math.sin(y * 0.022 + i * 0.3) * (4 + (i % 7)) + (rng() - 0.5) * 4;
        ctx.lineTo(x + wobble, y);
      }
      ctx.stroke();
    }

    for (let i = 0; i < 4; i += 1) {
      const cx = rng() * w;
      const cy = rng() * h;
      const rx = 12 + rng() * 18;
      const ry = 32 + rng() * 42;
      ctx.strokeStyle = 'rgba(32,16,10,.28)';
      ctx.lineWidth = 2.2;
      for (let k = 0; k < 4; k += 1) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(1, rx - k * 3.5), Math.max(2, ry - k * 7), 0.1, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();

    const wash = ctx.createLinearGradient(0, 0, w, h);
    wash.addColorStop(0, 'rgba(255,206,150,.05)');
    wash.addColorStop(0.6, 'rgba(0,0,0,0)');
    wash.addColorStop(1, 'rgba(20,8,4,.14)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
  }, { anisotropy, repeat: true });
}

function makeRoofTile(anisotropy) {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const columns = 4;
    const rows = 4;
    const colW = w / columns;
    const rowH = h / rows;

    for (let c = 0; c < columns; c += 1) {
      const x = c * colW;
      const g = ctx.createLinearGradient(x, 0, x + colW, 0);
      g.addColorStop(0, '#11181b');
      g.addColorStop(0.08, '#232e33');
      g.addColorStop(0.28, '#3c4d54');
      g.addColorStop(0.46, '#667980');
      g.addColorStop(0.58, '#52656c');
      g.addColorStop(0.82, '#2f3d42');
      g.addColorStop(0.96, '#161f22');
      g.addColorStop(1, '#0b1113');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, colW, h);
      ctx.fillStyle = 'rgba(0,0,0,.32)';
      ctx.fillRect(x, 0, 5, h);
      ctx.fillStyle = 'rgba(184,210,216,.10)';
      ctx.fillRect(x + colW * 0.42, 0, 2.5, h);
    }

    for (let r = 0; r < rows; r += 1) {
      const y = r * rowH;
      const overlap = ctx.createLinearGradient(0, y, 0, y + rowH);
      overlap.addColorStop(0, 'rgba(4,9,11,.55)');
      overlap.addColorStop(0.18, 'rgba(4,9,11,.20)');
      overlap.addColorStop(0.7, 'rgba(180,204,208,.035)');
      overlap.addColorStop(0.93, 'rgba(190,214,219,.13)');
      overlap.addColorStop(1, 'rgba(4,9,11,.5)');
      ctx.fillStyle = overlap;
      ctx.fillRect(0, y, w, rowH);

      for (let c = 0; c < columns; c += 1) {
        const cx = c * colW + colW / 2;
        ctx.strokeStyle = 'rgba(3,7,9,.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, y + rowH - 2, colW * 0.45, rowH * 0.13, 0, 0, Math.PI);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(190,213,217,.18)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(cx, y + rowH - 7, colW * 0.42, rowH * 0.1, 0, 0.08, Math.PI - 0.08);
        ctx.stroke();
      }
    }

    for (let c = 0; c < columns; c += 1) {
      const x = c * colW + colW / 2;
      ctx.fillStyle = 'rgba(12,18,21,.52)';
      ctx.beginPath();
      ctx.arc(x, 18, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(173,194,198,.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, 17, 5.3, Math.PI * 0.08, Math.PI * 0.92);
      ctx.stroke();
    }
  }, { anisotropy, repeat: true });
}

function makePlaque(anisotropy) {
  return canvasTexture(1024, 384, (ctx, w, h) => {
    const rng = createRng(18);
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#172729');
    bg.addColorStop(0.5, '#0c191a');
    bg.addColorStop(1, '#071011');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 36; i += 1) {
      ctx.fillStyle = `rgba(176,190,170,${rng() * 0.035})`;
      ctx.fillRect(0, rng() * h, w, 1 + rng() * 2);
    }

    ctx.strokeStyle = '#a98752';
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.strokeStyle = 'rgba(233,205,149,.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, w - 68, h - 68);

    ctx.font = `bold 182px ${FONT_KAI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = ['樓', '遠', '明'];
    const positions = [228, 486, 758];
    for (let i = 0; i < chars.length; i += 1) {
      const x = positions[i];
      const y = 201;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.7)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;
      const gold = ctx.createLinearGradient(0, 96, 0, 306);
      gold.addColorStop(0, '#f4d99f');
      gold.addColorStop(0.48, '#dbad63');
      gold.addColorStop(1, '#a57639');
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#2c2113';
      ctx.strokeText(chars[i], x, y);
      ctx.fillStyle = gold;
      ctx.fillText(chars[i], x, y);
      ctx.restore();
    }

    ctx.fillStyle = '#9c3b2c';
    ctx.fillRect(888, 252, 54, 54);
    ctx.strokeStyle = 'rgba(250,215,164,.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(893, 257, 44, 44);
    ctx.fillStyle = '#f1d7ab';
    ctx.font = `700 23px ${FONT_KAI}`;
    ctx.textAlign = 'center';
    ctx.fillText('明', 915, 279);
    ctx.fillText('遠', 915, 302);
  }, { anisotropy });
}

function makeLattice(anisotropy) {
  return canvasTexture(512, 656, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const base = '#5d3321';
    const dark = '#28140d';
    const highlight = '#bd8855';

    const bar = (x, y, bw, bh) => {
      ctx.fillStyle = dark;
      ctx.fillRect(x + 2, y + 3, bw, bh);
      ctx.fillStyle = base;
      ctx.fillRect(x, y, bw, bh);
      ctx.fillStyle = 'rgba(226,170,111,.28)';
      ctx.fillRect(x + 1.5, y + 1.5, Math.max(1, bw - 3), 2.5);
      ctx.fillStyle = 'rgba(35,16,9,.35)';
      ctx.fillRect(x + bw - 2.5, y, 2.5, bh);
    };

    const frame = 24;
    bar(frame, frame, w - frame * 2, 13);
    bar(frame, h - frame - 13, w - frame * 2, 13);
    bar(frame, frame, 13, h - frame * 2);
    bar(w - frame - 13, frame, 13, h - frame * 2);

    const left = frame + 13;
    const top = frame + 13;
    const innerW = w - (frame + 13) * 2;
    const innerH = h - (frame + 13) * 2;
    const cols = 3;
    const rows = 5;
    const cw = innerW / cols;
    const ch = innerH / rows;

    for (let c = 1; c < cols; c += 1) {
      bar(left + c * cw - 6, top, 12, innerH);
    }
    for (let r = 1; r < rows; r += 1) {
      bar(left, top + r * ch - 6, innerW, 12);
    }

    const square = (cx, cy, size, thickness) => {
      const x = cx - size / 2;
      const y = cy - size / 2;
      bar(x, y, size, thickness);
      bar(x, y + size - thickness, size, thickness);
      bar(x, y + thickness, thickness, size - thickness * 2);
      bar(x + size - thickness, y + thickness, thickness, size - thickness * 2);
    };

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const cx = left + (c + 0.5) * cw;
        const cy = top + (r + 0.5) * ch;
        const s = Math.min(cw, ch) * 0.62;
        square(cx, cy, s, 11);
        square(cx, cy, s * 0.44, 9);
        bar(cx - 5.5, cy - s / 2 - 0, 11, 14);
        bar(cx - 5.5, cy + s / 2 - 14, 11, 14);
        bar(cx - s / 2, cy - 5.5, 14, 11);
        bar(cx + s / 2 - 14, cy - 5.5, 14, 11);
      }
    }

    ctx.strokeStyle = 'rgba(229,175,116,.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, w - 20, h - 20);
  }, { anisotropy });
}

function makeDoorLeaf(anisotropy) {
  return canvasTexture(320, 768, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const red = '#6d291f';
    const dark = '#2c120d';
    const light = '#b36243';

    const rectBar = (x, y, bw, bh, fill = red) => {
      ctx.fillStyle = dark;
      ctx.fillRect(x + 2, y + 4, bw, bh);
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, bw, bh);
      ctx.fillStyle = 'rgba(236,169,112,.22)';
      ctx.fillRect(x + 2, y + 2, Math.max(1, bw - 4), 2);
    };

    rectBar(14, 10, w - 28, 22, dark);
    rectBar(10, 10, 22, h - 20, dark);
    rectBar(w - 32, 10, 22, h - 20, dark);
    rectBar(10, h - 30, w - 20, 22, dark);

    // Lower carved leaves
    const bottomTop = 430;
    ctx.fillStyle = red;
    ctx.fillRect(32, bottomTop, w - 64, h - bottomTop - 32);
    ctx.strokeStyle = 'rgba(36,15,10,.8)';
    ctx.lineWidth = 8;
    ctx.strokeRect(48, bottomTop + 22, w - 96, h - bottomTop - 76);
    ctx.strokeStyle = 'rgba(199,133,85,.48)';
    ctx.lineWidth = 3;
    ctx.strokeRect(58, bottomTop + 32, w - 116, h - bottomTop - 96);

    ctx.strokeStyle = 'rgba(213,152,96,.48)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(108, 632);
    ctx.bezierCurveTo(145, 602, 170, 594, 160, 574);
    ctx.bezierCurveTo(147, 550, 114, 576, 135, 599);
    ctx.moveTo(214, 632);
    ctx.bezierCurveTo(177, 602, 152, 594, 162, 574);
    ctx.bezierCurveTo(175, 550, 208, 576, 187, 599);
    ctx.stroke();

    rectBar(32, bottomTop - 4, w - 64, 18, dark);
    rectBar(35, 130, w - 70, 14);

    // Upper lattice, left transparent so interior light shows through.
    const cols = 2;
    const rows = 4;
    const left = 34;
    const top = 34;
    const innerW = w - 68;
    const innerH = 388;
    const cw = innerW / cols;
    const ch = innerH / rows;

    for (let c = 1; c < cols; c += 1) rectBar(left + c * cw - 6, top, 12, innerH);
    for (let r = 1; r < rows; r += 1) rectBar(left, top + r * ch - 6, innerW, 12);

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const cx = left + (c + 0.5) * cw;
        const cy = top + (r + 0.5) * ch;
        const s = Math.min(cw, ch) * 0.66;
        ctx.strokeStyle = dark;
        ctx.lineWidth = 13;
        ctx.strokeRect(cx - s / 2, cy - s / 2, s, s);
        ctx.strokeRect(cx - s * 0.24, cy - s * 0.24, s * 0.48, s * 0.48);
        ctx.strokeStyle = '#8c5035';
        ctx.lineWidth = 5;
        ctx.strokeRect(cx - s / 2, cy - s / 2, s, s);
        ctx.strokeRect(cx - s * 0.24, cy - s * 0.24, s * 0.48, s * 0.48);
        ctx.fillStyle = light;
        for (const [dx, dy] of [[0, -s / 2], [0, s / 2], [-s / 2, 0], [s / 2, 0]]) {
          ctx.beginPath();
          ctx.arc(cx + dx, cy + dy, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Brass studs and ring pulls.
    ctx.fillStyle = '#d3a55a';
    for (const y of [535, 595, 655]) {
      for (const x of [126, 194]) {
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = '#d8ae64';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(219, 570, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#412011';
    ctx.beginPath();
    ctx.arc(219, 570, 7, 0, Math.PI * 2);
    ctx.fill();
  }, { anisotropy });
}

function makeFretwork(anisotropy) {
  return canvasTexture(1024, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const draw = (offsetX, offsetY, color, width) => {
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = 'miter';
      ctx.lineCap = 'square';
      ctx.fillRect(0, 0, w, 16);

      for (let i = 0; i < 8; i += 1) {
        const x = i * 128;
        ctx.beginPath();
        ctx.moveTo(x + 5, 34);
        ctx.lineTo(x + 104, 34);
        ctx.lineTo(x + 104, 138);
        ctx.lineTo(x + 22, 138);
        ctx.lineTo(x + 22, 78);
        ctx.lineTo(x + 78, 78);
        ctx.lineTo(x + 78, 112);
        ctx.lineTo(x + 51, 112);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x + 122, 34);
        ctx.lineTo(x + 122, 116);
        ctx.lineTo(x + 122, 138);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + 65, 146, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };
    draw(2.5, 3.5, 'rgba(27,13,8,.65)', 11);
    draw(0, 0, '#80512d', 10);
    draw(-1.2, -1.2, '#d4a05e', 2.4);
  }, { anisotropy });
}

function makeBeam(anisotropy) {
  return canvasTexture(1024, 160, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#45271b');
    bg.addColorStop(0.5, '#322017');
    bg.addColorStop(1, '#24150f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#142e2e';
    ctx.fillRect(0, 17, w, 15);
    ctx.fillStyle = 'rgba(31,93,87,.5)';
    ctx.fillRect(0, 58, w, 44);
    ctx.fillStyle = 'rgba(17,29,28,.78)';
    ctx.fillRect(0, 126, w, 16);

    const gold = '#cda262';
    const pale = '#f0d5a1';
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 13);
    ctx.lineTo(w, 13);
    ctx.moveTo(0, 147);
    ctx.lineTo(w, 147);
    ctx.stroke();

    for (let i = 0; i < 8; i += 1) {
      const x = i * 128;
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 8, 40);
      ctx.bezierCurveTo(x + 24, 22, x + 44, 24, x + 48, 38);
      ctx.bezierCurveTo(x + 39, 49, x + 24, 44, x + 27, 34);
      ctx.moveTo(x + 8, 120);
      ctx.bezierCurveTo(x + 24, 138, x + 44, 136, x + 48, 122);
      ctx.bezierCurveTo(x + 39, 111, x + 24, 116, x + 27, 126);
      ctx.moveTo(x + 120, 40);
      ctx.bezierCurveTo(x + 104, 22, x + 84, 24, x + 80, 38);
      ctx.bezierCurveTo(x + 89, 49, x + 104, 44, x + 101, 34);
      ctx.moveTo(x + 120, 120);
      ctx.bezierCurveTo(x + 104, 138, x + 84, 136, x + 80, 122);
      ctx.bezierCurveTo(x + 89, 111, x + 104, 116, x + 101, 126);
      ctx.stroke();

      ctx.save();
      ctx.translate(x + 64, 80);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = pale;
      ctx.lineWidth = 4;
      ctx.strokeRect(-19, -19, 38, 38);
      ctx.strokeStyle = '#6da39a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-9, -9, 18, 18);
      ctx.restore();

      ctx.fillStyle = '#c59b5c';
      for (const dx of [-27, 27]) {
        ctx.beginPath();
        ctx.arc(x + 64 + dx, 80, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, { anisotropy });
}

function makeRelief(anisotropy) {
  return canvasTexture(512, 1024, (ctx, w, h) => {
    const rng = createRng(77);
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#c8c1b2');
    bg.addColorStop(0.45, '#b7b2a5');
    bg.addColorStop(1, '#a6a195');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 55; i += 1) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 20 + rng() * 90;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rng() > 0.5 ? 'rgba(255,247,228,.09)' : 'rgba(75,71,62,.07)');
      g.addColorStop(1, 'rgba(90,88,80,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 2400; i += 1) {
      ctx.fillStyle = rng() > 0.46 ? 'rgba(60,57,50,.08)' : 'rgba(255,250,235,.1)';
      ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 2, 1 + rng() * 2);
    }

    // Raised border: shadow falls down-right, highlight sits up-left.
    const border = (inset, width) => {
      ctx.strokeStyle = 'rgba(54,52,46,.68)';
      ctx.lineWidth = width;
      ctx.strokeRect(inset + 3, inset + 4, w - inset * 2, h - inset * 2);
      ctx.strokeStyle = 'rgba(242,235,216,.62)';
      ctx.lineWidth = width * 0.52;
      ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
    };
    border(26, 11);
    border(52, 3);

    const layers = [
      { dx: 2.5, dy: 3.5, color: 'rgba(55,52,45,.64)', highlight: false },
      { dx: -1.4, dy: -1.4, color: 'rgba(250,242,219,.68)', highlight: true },
      { dx: 0, dy: 0, color: 'rgba(112,108,94,.86)', highlight: false },
    ];
    const artwork = (dx, dy, color, highlight, lwScale = 1) => {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.strokeStyle = color;
      ctx.fillStyle = highlight ? 'rgba(244,236,215,.23)' : 'rgba(116,113,98,.09)';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Moon / sun
      ctx.lineWidth = 7 * lwScale;
      ctx.beginPath();
      ctx.arc(362, 186, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2.3 * lwScale;
      for (let i = 0; i < 7; i += 1) {
        ctx.beginPath();
        ctx.arc(362, 186, 36 - i * 4, i * 0.8, i * 0.8 + 2.2);
        ctx.stroke();
      }

      // Auspicious clouds around the moon
      ctx.lineWidth = 5 * lwScale;
      for (const [cx, cy, s, flip] of [[126, 188, 1, 1], [218, 130, 0.68, -1], [410, 286, 0.55, 1], [132, 300, 0.72, -1]]) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s * flip, s);
        ctx.beginPath();
        ctx.moveTo(-68, 14);
        ctx.bezierCurveTo(-54, -6, -26, -6, -16, 7);
        ctx.bezierCurveTo(-3, -22, 34, -24, 47, 2);
        ctx.bezierCurveTo(64, -8, 82, 0, 86, 14);
        ctx.bezierCurveTo(54, 23, 26, 14, 6, 24);
        ctx.bezierCurveTo(-22, 34, -52, 27, -68, 14);
        ctx.moveTo(-30, 15);
        ctx.bezierCurveTo(-17, 5, 1, 5, 12, 15);
        ctx.stroke();
        ctx.restore();
      }

      const crane = (cx, cy, scale, flip = 1) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale * flip, scale);
        ctx.lineWidth = 4.2 * lwScale;
        ctx.beginPath();
        // body + trailing neck
        ctx.moveTo(-42, 12);
        ctx.bezierCurveTo(-12, -7, 20, -1, 42, -13);
        ctx.bezierCurveTo(56, -21, 62, -36, 72, -40);
        ctx.bezierCurveTo(82, -43, 88, -36, 78, -31);
        ctx.bezierCurveTo(62, -22, 58, -10, 42, 4);
        ctx.bezierCurveTo(24, 21, -10, 24, -42, 12);
        ctx.stroke();
        ctx.fill();
        // beak
        ctx.beginPath();
        ctx.moveTo(84, -37);
        ctx.lineTo(112, -33);
        ctx.lineTo(84, -30);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        // long wing sweeping upward
        ctx.beginPath();
        ctx.moveTo(-18, 7);
        ctx.bezierCurveTo(-58, -26, -89, -75, -122, -90);
        ctx.bezierCurveTo(-82, -70, -31, -57, 4, -24);
        ctx.bezierCurveTo(16, -12, 4, 3, -18, 7);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-8, 4);
        ctx.bezierCurveTo(-42, -20, -61, -46, -84, -76);
        ctx.moveTo(3, -8);
        ctx.bezierCurveTo(-20, -31, -37, -46, -53, -67);
        ctx.stroke();
        // trailing legs
        ctx.lineWidth = 3 * lwScale;
        ctx.beginPath();
        ctx.moveTo(-28, 17);
        ctx.lineTo(-72, 39);
        ctx.moveTo(-24, 21);
        ctx.lineTo(-47, 52);
        ctx.stroke();
        ctx.restore();
      };
      crane(232, 368, 0.95);
      crane(352, 430, 0.58, -1);

      // Lotus leaves and flowers
      const lotusLeaf = (cx, cy, rx, ry, rot, seed) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.lineWidth = 4 * lwScale;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0.25, Math.PI * 2 - 0.2);
        ctx.stroke();
        ctx.lineWidth = 2 * lwScale;
        const local = createRng(seed);
        for (let i = 0; i < 11; i += 1) {
          const angle = (i / 11) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(Math.cos(angle) * rx * 0.36, Math.sin(angle) * ry * 0.36, Math.cos(angle) * rx * 0.84, Math.sin(angle) * ry * 0.84);
          ctx.stroke();
        }
        for (let i = 0; i < 3; i += 1) {
          ctx.beginPath();
          ctx.ellipse((local() - 0.5) * rx * 0.5, (local() - 0.5) * ry * 0.6, rx * 0.17, ry * 0.12, local() * 3, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      };

      const lotusStem = (x0, y0, x1, y1, bend) => {
        ctx.lineWidth = 6 * lwScale;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(x0 + bend, y0 - (y0 - y1) * 0.34, x1 + bend * 0.5, y0 - (y0 - y1) * 0.7, x1, y1);
        ctx.stroke();
      };

      const lotusFlower = (cx, cy, radius) => {
        ctx.save();
        ctx.translate(cx, cy);
        for (let i = 0; i < 9; i += 1) {
          const angle = -Math.PI * 0.5 + (i - 4) * 0.33;
          const len = radius * (i === 4 ? 1.13 : 0.82 + (i % 3) * 0.09);
          ctx.save();
          ctx.rotate(angle + Math.PI * 0.5);
          ctx.lineWidth = 3.8 * lwScale;
          ctx.beginPath();
          ctx.moveTo(0, 10);
          ctx.bezierCurveTo(-radius * 0.32, -len * 0.25, -radius * 0.28, -len * 0.72, 0, -len);
          ctx.bezierCurveTo(radius * 0.28, -len * 0.72, radius * 0.32, -len * 0.25, 0, 10);
          ctx.closePath();
          ctx.stroke();
          ctx.fill();
          ctx.restore();
        }
        ctx.beginPath();
        ctx.ellipse(0, 6, radius * 0.38, radius * 0.17, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fill();
        ctx.restore();
      };

      // Stems first
      lotusStem(142, 876, 180, 604, -55);
      lotusStem(282, 832, 326, 570, 36);
      lotusStem(390, 880, 360, 676, -28);

      lotusLeaf(118, 770, 78, 36, -0.38, 11);
      lotusLeaf(320, 774, 96, 46, 0.35, 22);
      lotusLeaf(262, 850, 134, 52, -0.12, 7);
      lotusLeaf(416, 834, 64, 30, 0.55, 5);

      lotusFlower(176, 594, 74);
      lotusFlower(330, 556, 64);
      lotusFlower(358, 682, 47);

      // Bud
      ctx.lineWidth = 4 * lwScale;
      ctx.beginPath();
      ctx.moveTo(90, 714);
      ctx.bezierCurveTo(70, 682, 92, 650, 112, 636);
      ctx.bezierCurveTo(130, 668, 132, 695, 90, 714);
      ctx.stroke();
      ctx.fill();

      // Water / ripples
      ctx.lineWidth = 4.3 * lwScale;
      for (let row = 0; row < 4; row += 1) {
        const y = 890 + row * 18;
        ctx.beginPath();
        for (let x = 62; x <= 452; x += 8) {
          const wave = Math.sin(x * 0.058 + row * 1.45) * (7 - row) + Math.sin(x * 0.14 + row) * 2.1;
          if (x === 62) ctx.moveTo(x, y + wave);
          else ctx.lineTo(x, y + wave);
        }
        ctx.stroke();
      }
      for (const [cx, cy, rx] of [[150, 922, 38], [356, 918, 46], [254, 935, 30]]) {
        ctx.lineWidth = 2.6 * lwScale;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, 7, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    };

    for (const layer of layers) artwork(layer.dx, layer.dy, layer.color, layer.highlight, layer.highlight ? 0.6 : 1);
  }, { anisotropy });
}

function makePanelRelief(anisotropy) {
  return canvasTexture(512, 224, (ctx, w, h) => {
    const rng = createRng(72);
    const base = ctx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#c9c3b5');
    base.addColorStop(1, '#b3ad9f');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i += 1) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(80,76,66,.06)' : 'rgba(255,250,229,.1)';
      ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 6, 1 + rng() * 2);
    }

    const draw = (dx, dy, color, scale = 1) => {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.strokeStyle = color;
      ctx.lineWidth = 6 * scale;
      ctx.lineJoin = 'round';
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.lineWidth = 5 * scale;
      ctx.beginPath();
      ctx.moveTo(48, 140);
      ctx.bezierCurveTo(84, 86, 142, 78, 168, 108);
      ctx.bezierCurveTo(188, 130, 148, 152, 133, 127);
      ctx.bezierCurveTo(124, 111, 152, 103, 160, 119);
      ctx.moveTo(w - 48, 140);
      ctx.bezierCurveTo(w - 84, 86, w - 142, 78, w - 168, 108);
      ctx.bezierCurveTo(w - 188, 130, w - 148, 152, w - 133, 127);
      ctx.bezierCurveTo(w - 124, 111, w - 152, 103, w - 160, 119);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, 49, 31, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i += 1) {
        const angle = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(w / 2 + Math.cos(angle) * 15, h / 2 + Math.sin(angle) * 9);
        ctx.quadraticCurveTo(w / 2 + Math.cos(angle + 0.3) * 36, h / 2 + Math.sin(angle + 0.3) * 22, w / 2 + Math.cos(angle) * 47, h / 2 + Math.sin(angle) * 29);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, 15, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    draw(2.5, 3.5, 'rgba(53,50,43,.62)');
    draw(-1.3, -1.3, 'rgba(250,241,218,.68)', 0.62);
    draw(0, 0, 'rgba(108,104,92,.8)');
  }, { anisotropy });
}

function makePaper(anisotropy) {
  return canvasTexture(256, 512, (ctx, w, h) => {
    const rng = createRng(5);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#f3dfb9');
    g.addColorStop(0.45, '#e8cda0');
    g.addColorStop(1, '#d4b27d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i += 1) {
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(255,248,224,.25)' : 'rgba(139,98,53,.12)';
      ctx.lineWidth = 0.6 + rng();
      const x = rng() * w;
      ctx.beginPath();
      ctx.moveTo(x, rng() * h);
      ctx.lineTo(x + (rng() - 0.5) * 40, rng() * h);
      ctx.stroke();
    }
    const edge = ctx.createLinearGradient(0, 0, 0, h);
    edge.addColorStop(0, 'rgba(72,38,15,.32)');
    edge.addColorStop(0.16, 'rgba(72,38,15,0)');
    edge.addColorStop(0.84, 'rgba(72,38,15,0)');
    edge.addColorStop(1, 'rgba(72,38,15,.28)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);
  }, { anisotropy });
}

function makeBark(anisotropy) {
  return canvasTexture(256, 512, (ctx, w, h) => {
    const rng = createRng(44);
    ctx.fillStyle = '#4d3a2b';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 230; i += 1) {
      const x = rng() * w;
      ctx.strokeStyle = rng() > 0.48 ? `rgba(18,13,10,${0.2 + rng() * 0.4})` : `rgba(151,124,94,${0.12 + rng() * 0.28})`;
      ctx.lineWidth = 1 + rng() * 5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let y = 0; y <= h; y += 32) {
        ctx.lineTo(x + Math.sin(y * 0.035 + i) * 9 + (rng() - 0.5) * 8, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 650; i += 1) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(22,17,13,.18)' : 'rgba(163,135,101,.13)';
      ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 7, 1 + rng() * 3);
    }
  }, { anisotropy, repeat: true });
}

function makeLeaf(anisotropy) {
  return canvasTexture(96, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, h, w, 0);
    g.addColorStop(0, '#6e8164');
    g.addColorStop(0.5, '#c3cba8');
    g.addColorStop(1, '#f1ebd2');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(4, h / 2);
    ctx.bezierCurveTo(20, 3, 62, 1, 93, h / 2);
    ctx.bezierCurveTo(62, h - 2, 20, h - 4, 4, h / 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,252,225,.52)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(7, h / 2);
    ctx.lineTo(91, h / 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(42,58,36,.2)';
    ctx.lineWidth = 0.9;
    for (let i = 1; i < 6; i += 1) {
      const x = 10 + i * 12;
      ctx.beginPath();
      ctx.moveTo(x, h / 2);
      ctx.lineTo(x + 9, 14);
      ctx.moveTo(x, h / 2);
      ctx.lineTo(x + 9, h - 14);
      ctx.stroke();
    }
  }, { anisotropy });
}

function makeGlow(anisotropy) {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,245,218,1)');
    g.addColorStop(0.15, 'rgba(255,217,157,.9)');
    g.addColorStop(0.36, 'rgba(255,176,84,.42)');
    g.addColorStop(0.7, 'rgba(255,143,54,.12)');
    g.addColorStop(1, 'rgba(255,130,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, { anisotropy });
}

function makeEmblem(anisotropy) {
  return canvasTexture(768, 768, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    const rng = createRng(1905);
    const metal = ctx.createRadialGradient(cx - 100, cy - 120, 20, cx, cy, 365);
    metal.addColorStop(0, '#a68a5f');
    metal.addColorStop(0.45, '#5d4e38');
    metal.addColorStop(1, '#27251f');
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.arc(cx, cy, 360, 0, Math.PI * 2);
    ctx.fill();

    const ring = (radius, width, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    };
    ring(354, 8, '#b99a65');
    ring(336, 3, 'rgba(222,193,141,.62)');
    ring(286, 2, 'rgba(224,193,137,.5)');
    ring(205, 3, '#be9e6c');
    ring(183, 1.5, 'rgba(228,200,151,.52)');

    for (let i = 0; i < 72; i += 1) {
      const a = (i / 72) * Math.PI * 2;
      const r0 = 302;
      const r1 = i % 6 === 0 ? 326 : 315;
      ctx.strokeStyle = 'rgba(224,192,135,.7)';
      ctx.lineWidth = i % 6 === 0 ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    const arcText = (text, radius, startAngle, endAngle, flip = false) => {
      ctx.save();
      ctx.font = `600 36px ${FONT_SERIF}`;
      ctx.fillStyle = '#e0c493';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < text.length; i += 1) {
        const p = text.length === 1 ? 0.5 : i / (text.length - 1);
        const angle = startAngle + (endAngle - startAngle) * p;
        ctx.save();
        ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
        ctx.rotate(angle + (flip ? -Math.PI / 2 : Math.PI / 2));
        ctx.fillText(text[i], 0, 0);
        ctx.restore();
      }
      ctx.restore();
    };
    arcText('湖北省武昌实验中学', 307, -Math.PI * 0.82, -Math.PI * 0.18);
    arcText('WUCHANG EXPERIMENTAL HIGH SCHOOL', 307, Math.PI * 0.82, Math.PI * 0.18, true);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#d2b27d';
    ctx.font = `bold 206px ${FONT_KAI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(13,11,7,.7)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 8;
    ctx.fillText('明', -105, -6);
    ctx.fillText('遠', 105, -6);
    ctx.restore();

    ctx.strokeStyle = 'rgba(213,178,119,.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 150, cy + 112);
    ctx.lineTo(cx + 150, cy + 112);
    ctx.stroke();
    ctx.fillStyle = '#b89563';
    ctx.font = `500 23px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText('M I N G Y U A N', cx, cy + 145);

    for (let i = 0; i < 700; i += 1) {
      const a = rng() * Math.PI * 2;
      const r = 180 + rng() * 165;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(235,206,150,.05)' : 'rgba(20,17,12,.13)';
      ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2 + rng() * 4, 1 + rng() * 3);
    }
  }, { anisotropy });
}

function makeGrass(anisotropy) {
  return canvasTexture(512, 512, (ctx, w, h) => {
    const rng = createRng(96);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#576b41');
    g.addColorStop(0.5, '#465c39');
    g.addColorStop(1, '#3e5335');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4600; i += 1) {
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(128,148,87,.18)' : 'rgba(23,39,21,.22)';
      ctx.lineWidth = 1;
      const x = rng() * w;
      const y = rng() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 5, y - 3 - rng() * 6);
      ctx.stroke();
    }
  }, { anisotropy, repeat: true });
}

export function createMingyuanTextures(renderer) {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const textures = {
    stone: makeStone(anisotropy),
    paving: makePaving(anisotropy),
    woodRed: makeWood(anisotropy, { seed: 12, base: '#783025', dark: '#30130f', light: '#b06044' }),
    woodBrown: makeWood(anisotropy, { seed: 31, base: '#764728', dark: '#321c11', light: '#b6814e' }),
    woodLight: makeWood(anisotropy, { seed: 8, base: '#9a6a3d', dark: '#4c2d1a', light: '#d09d64' }),
    roofTile: makeRoofTile(anisotropy),
    plaque: makePlaque(anisotropy),
    lattice: makeLattice(anisotropy),
    doorLeaf: makeDoorLeaf(anisotropy),
    fretwork: makeFretwork(anisotropy),
    beam: makeBeam(anisotropy),
    relief: makeRelief(anisotropy),
    panelRelief: makePanelRelief(anisotropy),
    paper: makePaper(anisotropy),
    bark: makeBark(anisotropy),
    leaf: makeLeaf(anisotropy),
    glow: makeGlow(anisotropy),
    emblem: makeEmblem(anisotropy),
    grass: makeGrass(anisotropy),
  };
  textures.paving.repeat.set(10, 10);
  textures.grass.repeat.set(24, 24);
  textures.bark.repeat.set(2, 4);
  return textures;
}
