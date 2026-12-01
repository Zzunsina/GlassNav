const BASE = import.meta.env.VITE_API_URL || '';

// 경로 한 개 → 실제로 열 수 있는 주소
export const imgUrl = (path) => {
  if (!path) return '';
  const p = path.trim();
  return p.startsWith('http') ? p : BASE + p; // 예전 데이터(http...)도 그대로 동작
};

// gimg 문자열 → 배열
export const imgList = (gimg) =>
  gimg ? gimg.split(',').map((s) => s.trim()).filter(Boolean) : [];

// gimg 문자열 → 대표 이미지(첫 번째) 주소
export const firstImg = (gimg) => imgUrl((gimg || '').split(',')[0]);