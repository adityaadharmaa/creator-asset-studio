import {
  FRAME_H,
  FRAME_W,
  PixelAgentConfig,
  TOTAL_FRAMES,
} from '@/types/seratus-dunia';

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function applyPixelOutline(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  const copy = new Uint8ClampedArray(data);

  const isOpaque = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return copy[(y * w + x) * 4 + 3] > 200;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (copy[idx + 3] === 0) {
        if (
          isOpaque(x - 1, y) ||
          isOpaque(x + 1, y) ||
          isOpaque(x, y - 1) ||
          isOpaque(x, y + 1)
        ) {
          data[idx] = 20;
          data[idx + 1] = 18;
          data[idx + 2] = 24;
          data[idx + 3] = 255;
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * Menggambar 1 frame (16x20) karakter ke dalam offscreen canvas
 * Frame index:
 * 0,1 = idle | 2,3 = walk | 4,5 = work | 6,7 = panic
 */
export function renderSingleFrameCanvas(
  config: PixelAgentConfig,
  frameIndex: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = FRAME_W;
  canvas.height = FRAME_H;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const isIdle = frameIndex === 0 || frameIndex === 1;
  const isWalk = frameIndex === 2 || frameIndex === 3;
  const isWork = frameIndex === 4 || frameIndex === 5;
  const isPanic = frameIndex === 6 || frameIndex === 7;
  const alt = frameIndex % 2 === 1;

  // Offset vertikal napas / langkah / lompat panik
  let bobY = 0;
  if (isIdle && alt) bobY = 1;
  if (isWalk && alt) bobY = -1;
  if (isWork && alt) bobY = 1;
  if (isPanic) bobY = alt ? -2 : 0;

  const skinDark = shadeHex(config.skinColor, -28);
  const shirtDark = shadeHex(config.shirtColor, -34);
  const shirtLight = shadeHex(config.shirtColor, 24);
  const pantsDark = shadeHex(config.pantsColor, -22);
  const hairDark = shadeHex(config.hairColor, -20);

  // 1. Kaki & Sepatu (y: 14..17)
  if (isWalk) {
    if (!alt) {
      px(ctx, 5, 13, 2, 4, config.pantsColor);
      px(ctx, 9, 14, 2, 4, pantsDark);
    } else {
      px(ctx, 5, 14, 2, 4, pantsDark);
      px(ctx, 9, 13, 2, 4, config.pantsColor);
    }
  } else if (isPanic) {
    px(ctx, 4, 14 + bobY, 2, 3, config.pantsColor);
    px(ctx, 10, 14 + bobY, 2, 3, pantsDark);
  } else {
    px(ctx, 5, 14, 2, 4, config.pantsColor);
    px(ctx, 9, 14, 2, 4, pantsDark);
  }

  // 2. Badan / Baju (y: 9..13)
  const bodyY = 9 + bobY;
  px(ctx, 5, bodyY, 6, 5, config.shirtColor);
  px(ctx, 5, bodyY, 2, 2, shirtLight); // highlight 16-bit
  px(ctx, 9, bodyY + 1, 2, 4, shirtDark); // shading 16-bit

  // 3. Kepala (y: 3..8)
  const headY = 3 + bobY;
  px(ctx, 5, headY, 6, 6, config.skinColor);
  px(ctx, 10, headY + 1, 1, 5, skinDark);

  // Mata (2x1 piksel tajam)
  const eyeY = isPanic ? headY + 2 : headY + 3;
  px(ctx, 6, eyeY, 1, isPanic ? 2 : 1, '#141218');
  px(ctx, 9, eyeY, 1, isPanic ? 2 : 1, '#141218');

  // Mulut teriak saat panic
  if (isPanic) {
    px(ctx, 7, headY + 5, 2, 1, '#7F1D1D');
  }

  // 4. Rambut / Penutup Kepala
  switch (config.headgear) {
    case 'pendek_rapi':
      px(ctx, 5, headY - 1, 6, 2, config.hairColor);
      px(ctx, 5, headY + 1, 1, 2, hairDark);
      break;
    case 'gondrong_bagas':
      // Rambut acak-acakan khas Bagas + ikat kepala merah
      px(ctx, 4, headY - 1, 8, 2, config.hairColor);
      px(ctx, 4, headY + 1, 1, 5, config.hairColor);
      px(ctx, 11, headY + 1, 1, 5, hairDark);
      px(ctx, 5, headY + 1, 6, 1, '#EF4444');
      break;
    case 'ikat_kepala':
      px(ctx, 5, headY - 1, 6, 2, config.hairColor);
      px(ctx, 5, headY + 1, 6, 1, '#FACC15');
      px(ctx, 11, headY + 1, 1, 2, '#EAB308');
      break;
    case 'topi_jerami':
      px(ctx, 3, headY, 10, 1, '#EAB308');
      px(ctx, 5, headY - 2, 6, 2, '#FACC15');
      px(ctx, 5, headY - 1, 6, 1, '#DC2626');
      break;
    case 'helm_proyek':
      px(ctx, 4, headY - 2, 8, 3, '#F59E0B');
      px(ctx, 6, headY - 2, 4, 1, '#FDE68A');
      break;
    case 'botak':
      px(ctx, 6, headY, 2, 1, shadeHex(config.skinColor, 26));
      break;
  }

  // 5. Tangan & Alat Kerja
  if (isPanic) {
    // Tangan terangkat panik ke atas!
    px(ctx, 3, headY - 1, 2, 4, config.skinColor);
    px(ctx, 11, headY - 1, 2, 4, skinDark);
    // Tanda seru '!' di atas kepala
    if (alt) {
      px(ctx, 7, 0, 2, 2, '#EF4444');
    }
  } else {
    const leftArmY = isWalk && alt ? bodyY + 1 : bodyY;
    const rightArmY = isWork ? (alt ? bodyY - 2 : bodyY - 1) : bodyY;

    px(ctx, 3, leftArmY, 2, 4, config.skinColor);
    px(ctx, 11, rightArmY, 2, 4, skinDark);

    // Render Alat di Tangan Kanan (x: 12..14)
    const toolX = 12;
    const toolY = isWork && alt ? rightArmY + 1 : rightArmY - 2;

    switch (config.accessory) {
      case 'kapak':
        px(ctx, toolX, toolY - 1, 1, 5, '#78350F');
        px(ctx, toolX + 1, toolY - 1, 2, 2, '#94A3B8');
        break;
      case 'cangkul':
        px(ctx, toolX, toolY - 1, 1, 5, '#78350F');
        px(ctx, toolX - 1, toolY - 1, 3, 1, '#64748B');
        break;
      case 'obor':
        px(ctx, toolX, toolY, 1, 4, '#78350F');
        px(ctx, toolX, toolY - 2, 2, 2, alt ? '#F97316' : '#FACC15');
        break;
      case 'tombak':
        px(ctx, toolX, toolY - 3, 1, 7, '#92400E');
        px(ctx, toolX, toolY - 4, 1, 2, '#E2E8F0');
        break;
      case 'blueprint':
        px(ctx, toolX, toolY + 1, 2, 3, '#38BDF8');
        px(ctx, toolX, toolY + 2, 2, 1, '#E0F2FE');
        break;
      case 'none':
        break;
    }
  }

  // 6. Auto 16-bit Pixel Outline
  if (config.outline) {
    applyPixelOutline(ctx, FRAME_W, FRAME_H);
  }

  return canvas;
}

/**
 * Menggabungkan seluruh 8 frame ke 1 Sprite Sheet Horizontal (128x20 * scale)
 */
export function buildSpriteSheetCanvas(
  config: PixelAgentConfig,
  scale: number = 1
): HTMLCanvasElement {
  const sheet = document.createElement('canvas');
  sheet.width = FRAME_W * TOTAL_FRAMES * scale;
  sheet.height = FRAME_H * scale;
  const ctx = sheet.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let i = 0; i < TOTAL_FRAMES; i++) {
    const frameCanvas = renderSingleFrameCanvas(config, i);
    ctx.drawImage(
      frameCanvas,
      0,
      0,
      FRAME_W,
      FRAME_H,
      i * FRAME_W * scale,
      0,
      FRAME_W * scale,
      FRAME_H * scale
    );
  }

  return sheet;
}
