// 사진 올리기 전에 브라우저에서 줄이기 (サメ帝国 추가)
// - 긴 쪽이 maxSide(기본 2000px)보다 크면 그 크기로 줄이고, JPG(품질 0.85)로 다시 저장
// - 투명한 부분이 있는 PNG는 투명도를 지키려고 PNG 그대로 크기만 줄임
// - GIF(움짤) · SVG는 건드리지 않음
// - 이미 충분히 작거나, 줄였는데 오히려 커지면 원본을 그대로 씀
// - 브라우저가 못 여는 파일(예: 크롬의 아이폰 HEIC)도 원본을 그대로 씀

const SMALL_ENOUGH = 600 * 1024; // 이보다 작고 크기도 작으면 손대지 않음

export async function shrinkImage(file: File, maxSide = 2000, quality = 0.85): Promise<Blob> {
  if (!file.type.startsWith('image/')) return file;
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return file;

  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return file;
  }

  const { width: w, height: h } = bmp;
  const scale = Math.min(1, maxSide / Math.max(w, h));
  if (scale === 1 && file.size <= SMALL_ENOUGH) { bmp.close(); return file; }

  const cw = Math.max(1, Math.round(w * scale));
  const ch = Math.max(1, Math.round(h * scale));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) { bmp.close(); return file; }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, cw, ch);
  bmp.close();

  // PNG에 투명한 곳이 있으면 PNG로 (JPG로 바꾸면 투명한 곳이 검게 변함)
  let keepPng = false;
  if (file.type === 'image/png') {
    const data = ctx.getImageData(0, 0, cw, ch).data;
    for (let i = 3; i < data.length; i += 16) {
      if (data[i] < 255) { keepPng = true; break; }
    }
  }
  if (!keepPng) {
    // JPG에는 투명이 없으니 흰 바탕 위에 다시 그림
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
  }

  const out: Blob | null = await new Promise(res =>
    canvas.toBlob(res, keepPng ? 'image/png' : 'image/jpeg', keepPng ? undefined : quality));
  if (!out || out.size >= file.size) return file;
  return out;
}
