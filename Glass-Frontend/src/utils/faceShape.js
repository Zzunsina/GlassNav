// MediaPipe 얼굴 랜드마크(468점)로 얼굴형을 판정하고 조언을 돌려줍니다.
// 좌표는 0~1 비율이라 실제 사진 가로·세로를 곱해야 왜곡이 없습니다.
const P = (lm, i, w, h) => ({ x: lm[i].x * w, y: lm[i].y * h });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function classifyFaceShape(lm, w, h) {
    const top = P(lm, 10, w, h), chin = P(lm, 152, w, h);
    const cheekL = P(lm, 234, w, h), cheekR = P(lm, 454, w, h);
    const jawL = P(lm, 172, w, h), jawR = P(lm, 397, w, h);
    const foreL = P(lm, 54, w, h), foreR = P(lm, 284, w, h);

    const length = dist(top, chin);
    const cheek = dist(cheekL, cheekR);
    const jaw = Math.max(
        dist(jawL, jawR),
        dist(P(lm, 58, w, h), P(lm, 288, w, h))
    );
    const fore = dist(foreL, foreR);

    const lengthRatio = length / cheek;   // 클수록 긴 얼굴
    const jawRatio = jaw / cheek;         // 클수록 턱이 넓음(각짐)
    const foreRatio = fore / cheek;

    // 턱끝 각도: 작을수록 뾰족(갸름), 클수록 넓고 각짐
    const v1 = { x: jawL.x - chin.x, y: jawL.y - chin.y };
    const v2 = { x: jawR.x - chin.x, y: jawR.y - chin.y };
    const chinAngle = Math.acos(
        (v1.x * v2.x + v1.y * v2.y) / (Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y))
    ) * 180 / Math.PI;

    let type;
    if (lengthRatio >= 1.38) type = 'long';
    else if (jawRatio >= 0.76 && chinAngle >= 95) type = 'square';
    else if (jawRatio <= 0.68 || (foreRatio - jawRatio >= 0.2)) type = 'slim';
    else if (lengthRatio <= 1.2) type = 'round';
    else type = 'oval';

    return {
        type, ...ADVICE[type],
        metrics: { lengthRatio, jawRatio, foreRatio, chinAngle }
    };
}

const ADVICE = {
    square: {
        label: '각진형',
        summary: '턱선과 이마 폭이 비슷하고 윤곽이 또렷한 편이에요.',
        good: '라운드·오벌처럼 곡선이 있는 프레임, 가는 메탈 프레임',
        avoid: '각이 강한 스퀘어 프레임, 두껍고 진한 프레임',
    },
    slim: {
        label: '갸름한형 (V라인)',
        summary: '이마나 광대에 비해 턱이 좁은 편이에요.',
        good: '오벌·라운드, 하프림(반무테)·무테, 아래쪽이 가벼운 프레임',
        avoid: '윗부분이 두껍고 진한 프레임, 아래가 좁아지는 역삼각 프레임',
    },
    long: {
        label: '긴 얼굴형',
        summary: '가로 폭에 비해 얼굴 길이가 긴 편이에요.',
        good: '세로 길이가 있는 큰 프레임, 가로로 넓은 프레임, 장식이 있는 템플',
        avoid: '작고 얇은 프레임',
    },
    round: {
        label: '둥근형',
        summary: '얼굴 길이와 폭이 비슷하고 윤곽이 부드러운 편이에요.',
        good: '스퀘어·웰링턴 등 각이 있는 프레임, 가로가 넓은 프레임',
        avoid: '작은 원형 프레임, 곡선만 있는 프레임',
    },
    oval: {
        label: '계란형',
        summary: '길이와 폭의 균형이 좋은 편이에요.',
        good: '대부분의 프레임이 잘 어울려요. 얼굴 폭과 비슷한 크기를 고르세요',
        avoid: '얼굴보다 지나치게 큰 프레임',
    },
};
// 얼굴형별 추천 프레임 (앞쪽일수록 우선)
export const RECOMMEND = {
  square: ['round', 'oval'],
  slim: ['oval', 'round', 'halfrim'],
  long: ['oversize', 'square', 'wellington'],
  round: ['square', 'wellington'],
  oval: ['round', 'oval', 'square', 'wellington', 'halfrim', 'oversize'],
};