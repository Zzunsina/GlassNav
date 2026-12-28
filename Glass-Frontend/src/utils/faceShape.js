// src/utils/faceShape.js
// 얼굴형 판정 v3
//
// 길이(L)는 MediaPipe 랜드마크로, 턱 폭(M80·M90)은 사진에서 분리한 '얼굴 피부 영역'으로 잽니다.
// (랜드마크의 턱선 점은 얼굴마다 거의 같게 나와서 턱 모양 구분에 쓰지 않습니다)
// 각 얼굴형의 대표값(PROTO)과 가장 가까운 형태를 고르고, 1·2등이 비슷하면 '혼합형'으로 안내해요.
//
// 보정 방법: 아래 PROTO 숫자만 고치면 됩니다. (개발 모드 콘솔의 FACE_METRICS 참고)

export const GSHAPES = ['round', 'oval', 'square', 'wellington', 'halfrim', 'oversize'];

// 얼굴형 → 어울리는 안경테 형태(gshape)
export const RECOMMEND = {
    square: ['round', 'oval'],
    slim: ['oval', 'round', 'halfrim'],
    long: ['oversize', 'square', 'wellington'],
    round: ['square', 'wellington'],
    oval: GSHAPES,
};

const INFO = {
    long: {
        label: '긴 얼굴형',
        summary: '얼굴 세로 길이가 가로 폭보다 확실히 긴 편이에요.',
        good: '세로가 넓은 오버사이즈·웰링턴 프레임, 진한 색이나 굵은 프레임으로 얼굴을 짧아 보이게',
        avoid: '세로가 좁고 가로로만 긴 작은 프레임',
    },
    square: {
        label: '각진형',
        summary: '턱 라인이 넓고 윤곽이 또렷한 편이에요.',
        good: '라운드·오벌처럼 곡선이 있는 프레임, 가는 메탈 프레임',
        avoid: '각이 강한 스퀘어 프레임, 두껍고 진한 프레임',
    },
    slim: {
        label: '갸름한형',
        summary: '광대·이마에 비해 턱이 좁아 턱끝이 갸름한 편이에요.',
        good: '오벌·라운드, 하프림처럼 부드럽고 가벼운 프레임',
        avoid: '윗부분이 무겁고 진한 프레임, 너무 큰 프레임',
    },
    round: {
        label: '둥근형',
        summary: '얼굴 길이와 폭이 비슷하고 윤곽이 부드러운 편이에요.',
        good: '스퀘어·웰링턴처럼 각이 있는 프레임으로 윤곽을 또렷하게',
        avoid: '동그란 라운드 프레임, 너무 작은 프레임',
    },
    oval: {
        label: '계란형',
        summary: '길이와 폭, 이마와 턱의 균형이 고른 편이에요.',
        good: '대부분의 프레임이 잘 어울려요. 얼굴 폭에 맞는 크기를 고르는 게 중요해요',
        avoid: '얼굴보다 지나치게 크거나 작은 프레임',
    },
};

// ───────── 보정은 여기 ─────────
// 측정값
//  L   : 얼굴 길이 / 광대 폭 (랜드마크)
//  M80 : 눈~턱끝 구간 80% 높이의 얼굴 폭 ÷ 광대 높이의 폭 (클수록 턱이 넓음)
//  M90 : 90% 높이의 폭 (턱끝 근처. 클수록 턱끝이 뭉툭함)
const SIGMA = { L: 0.10, M80: 0.07, M90: 0.06 };   // 허용 폭 (작을수록 엄격)
const WEIGHT = { L: 1.2, M80: 1.5, M90: 1.2 };     // 중요도

// ※ 실측 2장(계란형 남성 M80 0.65 / M90 0.46, 각진 여성 0.75 / 0.53)을 기준으로 잡은 임시값입니다.
//   둥근형·긴 얼굴·갸름한형은 아직 실측이 없어 추정치예요. 사진이 쌓이면 보정하세요.
const PROTO = {
    long:   { L: 1.38, M80: 0.64, M90: 0.45 },
    square: { L: 1.22, M80: 0.76, M90: 0.54 },
    slim:   { L: 1.27, M80: 0.57, M90: 0.38 },
    round:  { L: 1.12, M80: 0.72, M90: 0.52 },
    oval:   { L: 1.25, M80: 0.65, M90: 0.46 },
};
// ──────────────────────────────

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// 랜드마크 → 길이, 정면 여부
export function measureFace(lm, w, h) {
    const p = (i) => ({ x: lm[i].x * w, y: lm[i].y * h });
    const cheekW = dist(p(234), p(454));
    const faceLen = dist(p(10), p(152));

    // 정면 여부: 코끝이 양쪽 얼굴 가장자리의 가운데에 있는지
    const nx = p(1).x;
    const left = Math.abs(nx - p(234).x);
    const right = Math.abs(p(454).x - nx);
    const yaw = Math.abs(left - right) / (left + right || 1);

    return {
        L: faceLen / cheekW,
        yaw,
        faceWidthRatio: cheekW / Math.min(w, h),
    };
}

// 대표값과의 거리 (작을수록 비슷함). 측정하지 못한 값은 건너뜀
function distanceTo(m, proto) {
    let d = 0;
    for (const k of Object.keys(SIGMA)) {
        if (typeof m[k] !== 'number' || Number.isNaN(m[k])) continue;
        const z = (m[k] - proto[k]) / SIGMA[k];
        d += WEIGHT[k] * z * z;
    }
    return d;
}

// jaw: faceMask.measureJawFromMask 결과. 없으면 길이만으로 대략 판정하고 경고를 붙임
export function classifyFaceShape(lm, w, h, jaw) {
    if (!lm || lm.length < 468) return null;
    const base = measureFace(lm, w, h);
    const m = { ...base, M80: jaw?.M80, M90: jaw?.M90 };

    // 거리 → 확률 (거리가 작을수록 높게)
    const rows = Object.keys(PROTO)
        .map((type) => ({ type, d: distanceTo(m, PROTO[type]) }))
        .sort((a, b) => a.d - b.d);
    const exps = rows.map((r) => Math.exp(-r.d / 2));
    const sum = exps.reduce((s, v) => s + v, 0);
    rows.forEach((r, i) => { r.p = exps[i] / sum; });

    const [best, second] = rows;
    const mixed = !jaw || best.p < 0.55 || best.p - second.p < 0.15;   // 1·2등이 비슷하면 혼합

    const warnings = [];
    if (!jaw) warnings.push('턱 윤곽을 측정하지 못해 얼굴 길이만으로 대략 판정했어요.');
    if (m.yaw > 0.12) warnings.push('얼굴이 옆으로 돌아가 있어요. 정면 사진이면 더 정확해요.');
    if (m.faceWidthRatio < 0.25) warnings.push('얼굴이 작게 찍혔어요. 얼굴이 크게 나온 사진이 더 정확해요.');

    const main = INFO[best.type];
    const sub = INFO[second.type];
    const label = mixed ? `${main.label} (${sub.label} 느낌도 있음)` : main.label;
    const summary = mixed ? `${main.summary} ${sub.label}의 특징도 함께 보여요.` : main.summary;

    const recommend = mixed
        ? [...new Set([...RECOMMEND[best.type], ...RECOMMEND[second.type]])]
        : RECOMMEND[best.type];

    const result = {
        type: best.type,
        second: second.type,
        mixed,
        confidence: Math.round(best.p * 100),
        label,
        summary,
        good: main.good,
        avoid: main.avoid,
        recommend,
        warnings,
        metrics: m,
        ranking: rows.map((r) => ({ type: r.type, p: Math.round(r.p * 100) })),
    };

    if (import.meta.env?.DEV) {
        // 보정용: 사진마다 이 값을 모아 두면 PROTO를 정확하게 맞출 수 있어요
        console.log('FACE_METRICS', JSON.stringify({
            L: +m.L.toFixed(3),
            M80: jaw ? +m.M80.toFixed(3) : null,
            M90: jaw ? +m.M90.toFixed(3) : null,
            yaw: +m.yaw.toFixed(3),
        }), '→', result.ranking.map((r) => `${r.type} ${r.p}%`).join(', '));
    }
    return result;
}

// 보정 도구: 직접 라벨 붙인 측정값 목록으로 대표값(PROTO)을 계산
// 예) fitPrototypes([{ type:'oval', L:1.23, M80:0.65, M90:0.46 }, ...])
export function fitPrototypes(samples) {
    const out = {};
    for (const t of Object.keys(PROTO)) {
        const rows = samples.filter((s) => s.type === t);
        if (!rows.length) continue;
        out[t] = {};
        for (const k of Object.keys(SIGMA)) {
            out[t][k] = +(rows.reduce((s, r) => s + r[k], 0) / rows.length).toFixed(3);
        }
        out[t].n = rows.length;
    }
    return out;
}
