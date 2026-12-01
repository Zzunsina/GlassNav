// 정면에서 본 프레임 전체 폭(mm) = 렌즈×2 + 브릿지 + 림 여유분
export const RIM_MM = 8;   // 가상 피팅에서 크기가 어긋나면 이 숫자만 조정하세요

export const calcFrameWidth = (lens, bridge) => {
  if (lens === '' || bridge === '' || lens == null || bridge == null) return null;
  const l = Number(lens), b = Number(bridge);
  return l > 0 && b >= 0 ? Math.round(l * 2 + b + RIM_MM) : null;
};