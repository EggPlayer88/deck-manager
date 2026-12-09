/* 랭커 도장깨기 3D 하이라이트 — 사이트 판(2026-12-09 06:13 · site/make_site.mjs 가 무대 kit_lettering.mjs 에서 만듦). 손으로 고치지 말고 무대를 고친 뒤 다시 만들 것. */
/* 구단 이름을 일반 글꼴로 그린 가슴 표기. 공식 로고/도안 파일을 쓰지 않는다.
   좌표는 캔버스 안에서만 변형하고, vrm_body가 몸 위치 기준으로 옷에 투영한다. */
const CACHE = new WeakMap();
const css = (n) => '#' + n.toString(16).padStart(6, '0');

export function makeKitTextMask(kit) {
  if (CACHE.has(kit)) return CACHE.get(kit);
  const opt = kit.lettering || {}, text = String(kit.text || '');
  if (!text) return null;
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 640;
  const g = c.getContext('2d', { willReadFrequently: true }), size = 190;
  g.font = `${opt.italic ? 'italic ' : ''}${opt.weight || 900} ${size}px ${kit.font}`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const glyphs = Array.from(text), widths = glyphs.map(ch => g.measureText(ch).width);
  const tracking = size * (opt.tracking ?? 0.025);
  const total = widths.reduce((a, b) => a + b, 0) + Math.max(0, glyphs.length - 1) * tracking;
  const arc = size * (opt.arc || 0);
  const slots = [];
  let x = -total / 2;
  glyphs.forEach((ch, i) => {
    const cx = x + widths[i] / 2, t = total ? 2 * cx / total : 0;
    slots.push({ ch, x: cx, y: arc * t * t, angle: total ? Math.atan(8 * arc * cx / (total * total)) : 0 });
    x += widths[i] + tracking;
  });
  const draw = (stroke) => {
    g.save(); g.translate(c.width / 2, c.height / 2); g.rotate((opt.tilt || 0) * Math.PI / 180);
    if (opt.connected) {
      if (stroke) g.strokeText(text, 0, 0); else g.fillText(text, 0, 0);
      g.restore(); return;
    }
    for (const s of slots) {
      g.save(); g.translate(s.x, s.y); g.rotate(s.angle);
      if (stroke) g.strokeText(s.ch, 0, 0); else g.fillText(s.ch, 0, 0);
      g.restore();
    }
    g.restore();
  };
  g.strokeStyle = css(kit.textLine ?? kit.textColor);
  g.lineWidth = size * (opt.outline ?? 0.055);
  if (g.lineWidth > 0) draw(true);
  g.fillStyle = css(kit.textColor); draw(false);
  // Stitch texture is generated from actual typeset letters, not a logo bitmap.
  if (opt.embroidery) {
    const im = g.getImageData(0, 0, c.width, c.height), d = im.data, old = d.slice();
    const alpha = (x, y) => x<0||y<0||x>=c.width||y>=c.height ? 0 : old[(y*c.width+x)*4+3]/255;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
      const i=(y*c.width+x)*4;if(!old[i+3])continue;
      const bevel=(alpha(x+3,y+3)-alpha(x-3,y-3))*.20;
      const thread=Math.sin((x+y*.45)*Math.PI*.66)*.035;
      for(let k=0;k<3;k++)d[i+k]=Math.max(0,Math.min(255,old[i+k]*(1+bevel+thread)));
    }g.putImageData(im,0,0);
  }
  // 실제 잉크 영역으로 자름: 글꼴/글자 수가 달라도 같은 물리 크기 기준을 쓴다.
  const raw = g.getImageData(0, 0, c.width, c.height);
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    if (raw.data[(y * c.width + x) * 4 + 3] === 0) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  if (x1 < x0) throw new Error('가슴 글자 렌더링 실패: ' + text);
  const pad = 3; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
  x1 = Math.min(c.width - 1, x1 + pad); y1 = Math.min(c.height - 1, y1 + pad);
  const W = x1 - x0 + 1, H = y1 - y0 + 1, canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const out = canvas.getContext('2d', { willReadFrequently: true });
  out.drawImage(c, x0, y0, W, H, 0, 0, W, H);
  const pixels=out.getImageData(0,0,W,H).data;
  const mask = { W, H, d: pixels, aspect: W / H, wFrac: 1, vFrac: 1, colored: true, canvas, embroidery: !!opt.embroidery };
  CACHE.set(kit, mask); return mask;
}

