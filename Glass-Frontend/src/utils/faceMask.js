// src/utils/faceMask.js
// 사진에서 '얼굴 피부 영역'을 직접 분리해 턱 폭을 잽니다.
// (랜드마크의 턱선 점은 평균 얼굴 틀에 가까워서 턱 모양 구분에 쓰기 어려워요)
//
// 모델: MediaPipe selfie_multiclass_256x256
//   카테고리 0 배경 · 1 머리카락 · 2 몸 피부 · 3 얼굴 피부 · 4 옷 · 5 기타

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite';
const FACE_SKIN = 3;

let segmenterPromise = null;

// vision: FaceLandmarker를 만들 때 쓴 FilesetResolver.forVisionTasks(...) 결과를 그대로 넘기세요
export function getFaceSegmenter(vision) {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const { ImageSegmenter } = await import('@mediapipe/tasks-vision');
      return ImageSegmenter.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_URL },
        runningMode: 'IMAGE',
        outputCategoryMask: true,
        outputConfidenceMasks: false,
      });
    })().catch((e) => { segmenterPromise = null; throw e; });
  }
  return segmenterPromise;
}

// source: 얼굴 인식에 쓴 것과 같은 이미지/캔버스
export function segmentFace(segmenter, source) {
  const result = segmenter.segment(source);
  const mask = result.categoryMask;
  const out = { data: mask.getAsUint8Array().slice(), width: mask.width, height: mask.height };
  result.close();
  return out;
}

// 한 줄(행)에서 얼굴 피부의 좌우 끝 폭.
// 중심에서 바깥쪽으로 훑되, 입·눈처럼 중심 근처의 틈은 넓게, 바깥쪽 틈(머리카락·배경)에서는 짧게 허용
function rowWidth(mask, y, cx) {
  const { data, width: W, height: H } = mask;
  if (y < 0 || y >= H) return 0;
  const row = y * W;
  const gapOuter = Math.max(3, Math.round(W * 0.04));   // 얼굴 바깥쪽 틈
  const gapInner = Math.round(W * 0.16);                // 중심(입 등)에서 첫 피부까지 허용 거리

  const scan = (dir) => {
    let last = -1, gap = 0;
    for (let x = cx; x >= 0 && x < W; x += dir) {
      if (data[row + x] === FACE_SKIN) { last = x; gap = 0; }
      else { gap++; if (gap > (last < 0 ? gapInner : gapOuter)) break; }
    }
    return last;
  };
  const l = scan(-1), r = scan(1);
  if (l < 0 || r < 0) return 0;
  return r - l + 1;
}

// 위아래 1행씩 3줄의 중앙값
function bandWidth(mask, y, cx) {
  const yy = Math.round(y);
  const ws = [yy - 1, yy, yy + 1].map((v) => rowWidth(mask, v, cx)).filter((v) => v > 0).sort((a, b) => a - b);
  return ws.length ? ws[Math.floor(ws.length / 2)] : 0;
}

// 눈 높이(0) ~ 턱끝(1) 사이 여러 높이에서 폭을 재서, 광대 높이(0.30)의 폭에 대한 비율로 돌려줌
export const JAW_LEVELS = [0.5, 0.65, 0.8, 0.9];

export function measureJawFromMask(mask, lm) {
  const { width: W, height: H } = mask;
  const yEye = ((lm[468].y + lm[473].y) / 2) * H;
  const yChin = lm[152].y * H;
  const span = yChin - yEye;
  if (!(span > 10)) return null;
  const cx = Math.round(((lm[10].x + lm[152].x) / 2) * W);

  const ref = bandWidth(mask, yEye + span * 0.3, cx);
  if (!ref) return null;

  const m = { ref };
  for (const u of JAW_LEVELS) {
    m[`M${Math.round(u * 100)}`] = bandWidth(mask, yEye + span * u, cx) / ref;
  }
  return m;
}

// 개발 모드 확인용: 분리된 얼굴 영역과 잰 높이를 화면 구석에 작게 표시
export function debugShowMask(mask, lm) {
  if (typeof document === 'undefined') return;
  const { data, width: W, height: H } = mask;
  let c = document.getElementById('face-mask-debug');
  if (!c) {
    c = document.createElement('canvas');
    c.id = 'face-mask-debug';
    c.style.cssText = 'position:fixed;right:8px;bottom:8px;width:200px;border:2px solid #f03e3e;z-index:99999;background:#fff';
    document.body.appendChild(c);
  }
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  const colors = { 1: [120, 80, 40], 2: [200, 160, 130], 3: [255, 205, 160], 4: [60, 60, 120] };
  for (let i = 0; i < W * H; i++) {
    const col = colors[data[i]] || [240, 240, 240];
    img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const yEye = ((lm[468].y + lm[473].y) / 2) * H, yChin = lm[152].y * H, span = yChin - yEye;
  ctx.strokeStyle = '#f03e3e'; ctx.lineWidth = 1;
  [0.3, ...JAW_LEVELS].forEach((u) => {
    ctx.beginPath(); ctx.moveTo(0, yEye + span * u); ctx.lineTo(W, yEye + span * u); ctx.stroke();
  });
}
