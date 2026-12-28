import { classifyFaceShape } from '../utils/faceShape';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { getFaceSegmenter, segmentFace, measureJawFromMask, debugShowMask } from '../utils/faceMask';

// package.json에 적힌 @mediapipe/tasks-vision 버전 숫자와 똑같이 맞추세요
const MP_VERSION = '0.10.x';
const IPD_MM = 63;            // 성인 평균 눈동자 간격(mm)
const DEFAULT_FRAME_MM = 140; // 프레임 폭 정보가 없을 때 기본값

// 자연스러움 조절값
const TINT_ALPHA = 0.10;
const BLUR_PX = 0.35;
const SHADOW_ALPHA = 0.28;
const GLASS_OPACITY = 0.92;

// 크기 조절 세기 (숫자를 줄일수록 더 촘촘해져요)
const WHEEL_STEP = 0.00025;       // 휠 한 칸 ≈ 2.5%
const WHEEL_STEP_FINE = 0.00008;  // Shift/FINE: 한 칸 ≈ 0.8%
const BTN_STEP = 0.01;            // +/- 버튼 1%
const BTN_STEP_FINE = 0.003;      // FINE: 0.3%
const SIZE_MIN = 0.5;
const SIZE_MAX = 2;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

let visionPromise = null;
function getVision() {
    if (!visionPromise) {
        visionPromise = FilesetResolver.forVisionTasks(
            `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`
        ).catch((e) => { visionPromise = null; throw e; });
    }
    return visionPromise;
}

let landmarkerPromise = null;
function getLandmarker() {
    if (!landmarkerPromise) {
        landmarkerPromise = getVision()
            .then((vision) =>
                FaceLandmarker.createFromOptions(vision, {
                    baseOptions: {
                        modelAssetPath:
                            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
                    },
                    runningMode: 'IMAGE',
                    numFaces: 1,
                    minFaceDetectionConfidence: 0.3,
                    minFacePresenceConfidence: 0.3
                })
            )
            .catch((e) => { landmarkerPromise = null; throw e; });
    }
    return landmarkerPromise;
}


// 안경 이미지의 투명 여백을 잘라 안경 실제 폭 = 이미지 폭이 되게 함
function trimImage(im) {
    try {
        const c = document.createElement('canvas');
        c.width = im.naturalWidth; c.height = im.naturalHeight;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(im, 0, 0);
        const { data, width, height } = x.getImageData(0, 0, c.width, c.height);
        let minX = width, minY = height, maxX = -1, maxY = -1;
        for (let y = 0; y < height; y++) {
            for (let xx = 0; xx < width; xx++) {
                if (data[(y * width + xx) * 4 + 3] > 20) {
                    if (xx < minX) minX = xx; if (xx > maxX) maxX = xx;
                    if (y < minY) minY = y; if (y > maxY) maxY = y;
                }
            }
        }
        if (maxX < 0) return im;
        const w = maxX - minX + 1, h = maxY - minY + 1;
        const t = document.createElement('canvas');
        t.width = w; t.height = h;
        t.getContext('2d').drawImage(c, minX, minY, w, h, 0, 0, w, h);
        t.naturalWidth = w; t.naturalHeight = h;   // 아래 코드가 naturalWidth를 쓰기 때문
        return t;
    } catch { return im; }
}

export default function FittingStage({ faceSrc, glassSrc, frameMm, onFaceShape }) {
    const imgRef = useRef(null);
    const wrapRef = useRef(null);
    const hitRef = useRef(null);
    const overlayRef = useRef(null);
    const pointers = useRef(new Map());
    const pinch = useRef(null);
    const holdRef = useRef(null);
    const fineRef = useRef(false);

    const [pose, setPose] = useState(null);
    const [status, setStatus] = useState('loading'); // loading | ok | noface | error
    const [turned, setTurned] = useState(false);
    const [gImg, setGImg] = useState(null);
    const [boxW, setBoxW] = useState(420);
    const [size, setSize] = useState(1);
    const [dx, setDx] = useState(0);
    const [dy, setDy] = useState(0);
    const [dragging, setDragging] = useState(false);
    const [faceShape, setFaceShape] = useState(null);
    const [fine, setFine] = useState(false);
    const [pdInput, setPdInput] = useState(() => {
        try { return localStorage.getItem('brilton_pd') || '63'; } catch { return '63'; }
    });
    const [viewOpen, setViewOpen] = useState(false);
    const [viewZoomed, setViewZoomed] = useState(false);
    const [viewOrigin, setViewOrigin] = useState('50% 50%');
    const pdMm = clamp(parseFloat(pdInput) || IPD_MM, 50, 80);
    const glassPx = pose ? (frameMm || DEFAULT_FRAME_MM) * (pose.pd / pdMm) : 0;


    useEffect(() => { fineRef.current = fine; }, [fine]);
    useEffect(() => { onFaceShape?.(faceShape); }, [faceShape]);
    useEffect(() => { setPose(null); setStatus('loading'); setTurned(false); setFaceShape(null); }, [faceSrc]);
    useEffect(() => { setSize(1); setDx(0); setDy(0); }, [glassSrc, faceSrc]);
    useEffect(() => () => clearTimeout(holdRef.current), []);

    // 안경 이미지 불러오기
    useEffect(() => {
        if (!glassSrc) { setGImg(null); return; }
        let dead = false;
        const load = (cors) => new Promise((res, rej) => {
            const im = new Image();
            if (cors) im.crossOrigin = 'anonymous';
            im.onload = () => res(im);
            im.onerror = rej;
            im.src = glassSrc;
        });
        load(true).catch(() => load(false))
            .then((im) => { if (!dead) setGImg(trimImage(im)); })
            .catch(() => { if (!dead) setGImg(null); });
        return () => { dead = true; };
    }, [glassSrc]);

    // 얼굴 인식 + 피부 톤 측정
    const detect = async () => {
        const img = imgRef.current;
        if (!img) return;
        try {
            await img.decode?.().catch(() => { });
            const landmarker = await getLandmarker();

            const scale = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
            const W = Math.round(img.naturalWidth * scale);
            const H = Math.round(img.naturalHeight * scale);
            const canvas = document.createElement('canvas');
            canvas.width = W;
            canvas.height = H;
            const cctx = canvas.getContext('2d', { willReadFrequently: true });
            cctx.drawImage(img, 0, 0, W, H);

            const pts = landmarker.detect(canvas).faceLandmarks?.[0];
            if (!pts) { setStatus('noface'); return; }
            
                         // (150번 줄의 setFaceShape(classifyFaceShape(pts, W, H)); 는 지우세요)

            // 얼굴 피부 영역으로 턱 폭을 재서 얼굴형 판정 (피팅 표시는 기다리지 않고 따로 진행)
            (async () => {
                let jaw = null;
                try {
                    const vision = await getVision();
                    const seg = await getFaceSegmenter(vision);
                    const mask = segmentFace(seg, canvas);
                    jaw = measureJawFromMask(mask, pts);
                    console.log('FACE_MASK', JSON.stringify(jaw));
                    if (import.meta.env?.DEV) debugShowMask(mask, pts);
                } catch (e) {
                    console.warn('얼굴 분할 실패', e);
                }
                setFaceShape(classifyFaceShape(pts, W, H, jaw));
            })();

            const P = (i) => ({ x: pts[i].x * W, y: pts[i].y * H });
            let a, b;
            if (pts.length >= 478) { a = P(468); b = P(473); }
            else {
                a = { x: (P(33).x + P(133).x) / 2, y: (P(33).y + P(133).y) / 2 };
                b = { x: (P(362).x + P(263).x) / 2, y: (P(362).y + P(263).y) / 2 };
            }
            if (a.x > b.x) [a, b] = [b, a];

            const pd = Math.hypot(b.x - a.x, b.y - a.y);
            const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };

            const nose = P(1);
            setTurned(Math.abs(nose.x - mid.x) / pd > 0.15);

            const sx = Math.round(clamp(mid.x - pd * 0.8, 0, W - 2));
            const sy = Math.round(clamp(mid.y + pd * 0.25, 0, H - 2));
            const sw = Math.max(1, Math.round(clamp(pd * 1.6, 1, W - sx)));
            const sh = Math.max(1, Math.round(clamp(pd * 0.9, 1, H - sy)));
            const data = cctx.getImageData(sx, sy, sw, sh).data;
            let r = 0, g = 0, bl = 0, n = 0;
            for (let i = 0; i < data.length; i += 4) { r += data[i]; g += data[i + 1]; bl += data[i + 2]; n++; }
            r /= n; g /= n; bl /= n;
            const l = 0.299 * r + 0.587 * g + 0.114 * bl;

            setBoxW(img.clientWidth || 420);
            setPose({
                W, H, mid, pd,
                angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
                tone: { r, g, b: bl, l }
            });
            setStatus('ok');
        } catch (e) {
            console.error(e);
            setStatus('error');
        }
    };

    // 안경을 얼굴 톤에 맞춰 그리기
    useEffect(() => {
        const canvas = overlayRef.current;
        if (!canvas || !pose || !gImg) return;
        canvas.width = pose.W;
        canvas.height = pose.H;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, pose.W, pose.H);

        const gw = glassPx * size;
        const gh = gw * (gImg.naturalHeight / gImg.naturalWidth);

        ctx.save();
        ctx.translate(pose.mid.x + (dx / 100) * pose.pd, pose.mid.y + (dy / 100) * pose.pd);
        ctx.rotate((pose.angle * Math.PI) / 180);
        ctx.globalAlpha = GLASS_OPACITY;
        const bright = clamp(pose.tone.l / 185, 0.75, 1.05);
        ctx.filter = `brightness(${bright}) contrast(0.95) saturate(0.9)`;
        ctx.drawImage(gImg, -gw / 2, -gh / 2, gw, gh);
        ctx.restore();

        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = `rgba(${Math.round(pose.tone.r)},${Math.round(pose.tone.g)},${Math.round(pose.tone.b)},${TINT_ALPHA})`;
        ctx.fillRect(0, 0, pose.W, pose.H);
        ctx.globalCompositeOperation = 'source-over';
    }, [pose, gImg, size, dx, dy, glassPx]);

    // 마우스 휠 / 트랙패드로 크기 조절 (안경 위에서만 동작)
    const hitReady = !!(pose && gImg && glassSrc);
    useEffect(() => {
        const el = hitRef.current;
        if (!el) return;
        const onWheel = (e) => {
            e.preventDefault();
            let d = e.deltaY;
            if (e.deltaMode === 1) d *= 33;       // 줄 단위 → 픽셀 단위
            d = clamp(d, -120, 120);              // 휠 한 칸의 크기를 일정하게
            const k = e.shiftKey || fineRef.current ? WHEEL_STEP_FINE : WHEEL_STEP;
            setSize((s) => clamp(s * Math.exp(-d * k), SIZE_MIN, SIZE_MAX));
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
    }, [hitReady]);

    // ── 드래그 / 핀치 ──
    const onPointerDown = (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        setDragging(true);
        if (pointers.current.size === 2) {
            const [p1, p2] = [...pointers.current.values()];
            pinch.current = { dist: Math.hypot(p1.x - p2.x, p1.y - p2.y) || 1, size };
        }
    };

    const onPointerMove = (e) => {
        const prev = pointers.current.get(e.pointerId);
        if (!prev || !pose || !wrapRef.current) return;
        const cur = { x: e.clientX, y: e.clientY };
        pointers.current.set(e.pointerId, cur);

        if (pointers.current.size >= 2 && pinch.current) {
            const [p1, p2] = [...pointers.current.values()];
            const ratio = Math.hypot(p1.x - p2.x, p1.y - p2.y) / pinch.current.dist;
            // FINE이면 손가락 변화의 약 1/3만 반영
            const adj = fine ? Math.pow(ratio, 0.33) : ratio;
            setSize(clamp(pinch.current.size * adj, SIZE_MIN, SIZE_MAX));
            return;
        }

        const rect = wrapRef.current.getBoundingClientRect();
        const k = (pose.W / rect.width) * (e.shiftKey || fine ? 0.25 : 1);
        setDx((v) => clamp(v + (((cur.x - prev.x) * k) / pose.pd) * 100, -200, 200));
        setDy((v) => clamp(v + (((cur.y - prev.y) * k) / pose.pd) * 100, -200, 200));
    };

    const onPointerEnd = (e) => {
        pointers.current.delete(e.pointerId);
        if (pointers.current.size < 2) pinch.current = null;
        if (pointers.current.size === 0) setDragging(false);
    };

    // 방향키 / +,- 키로 미세 조정
    const onKeyDown = (e) => {
        const step = e.shiftKey || fine ? 0.5 : 2;
        const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
        if (moves[e.key]) {
            e.preventDefault();
            setDx((v) => clamp(v + moves[e.key][0], -200, 200));
            setDy((v) => clamp(v + moves[e.key][1], -200, 200));
        } else if (e.key === '+' || e.key === '=') {
            setSize((s) => clamp(s * 1.005, SIZE_MIN, SIZE_MAX));
        } else if (e.key === '-') {
            setSize((s) => clamp(s / 1.005, SIZE_MIN, SIZE_MAX));
        }
    };

    // ── +/- 버튼 (꾹 누르면 연속 변화) ──
    const startHold = (dir) => (e) => {
        e.preventDefault();
        clearTimeout(holdRef.current);
        const stepSize = () => (fineRef.current ? BTN_STEP_FINE : BTN_STEP);
        const step = () => setSize((s) => clamp(s * (1 + dir * stepSize()), SIZE_MIN, SIZE_MAX));
        step();
        holdRef.current = setTimeout(function loop() {
            step();
            holdRef.current = setTimeout(loop, 60);
        }, 350);
    };
    const stopHold = () => { clearTimeout(holdRef.current); holdRef.current = null; };
    const holdProps = (dir) => ({
        onPointerDown: startHold(dir),
        onPointerUp: stopHold,
        onPointerLeave: stopHold,
        onPointerCancel: stopHold,
        onContextMenu: (e) => e.preventDefault()
    });

    // 드래그 영역: 안경보다 조금 넓게 (손가락으로 잡기 쉽도록)
    let hit = null;
    if (pose && gImg) {
        const gw = glassPx * size;
        const gh = gw * (gImg.naturalHeight / gImg.naturalWidth);
        const hw = gw * 1.12;
        const hh = Math.max(gh * 1.5, pose.pd * 1.1);
        hit = {
            left: ((pose.mid.x + (dx / 100) * pose.pd) / pose.W) * 100,
            top: ((pose.mid.y + (dy / 100) * pose.pd) / pose.H) * 100,
            w: (hw / pose.W) * 100,
            h: (hh / pose.H) * 100
        };
    }

    const msg = {
        loading: '얼굴을 인식하는 중...',
        noface: '얼굴을 찾지 못했어요. 정면이 잘 보이는 사진으로 다시 올려주세요.',
        error: '얼굴 인식 모델을 불러오지 못했어요.'
    }[status];

    const pdPx = pose ? (pose.pd / pose.W) * boxW : 60;

    // ── 확대 보기 ──
    const closeView = () => { setViewOpen(false); setViewZoomed(false); };

    // 피팅 결과를 PNG로 저장 (얼굴 + 안경 + 그림자 + 톤 보정)
    const saveImage = () => {
        const img = imgRef.current;
        const ov = overlayRef.current;
        if (!img || !ov || !pose) return;
        try {
            const outW = Math.min(img.naturalWidth, 1600);   // 저장 해상도 (너무 크면 1600px로 제한)
            const k = outW / pose.W;
            const outH = Math.round(pose.H * k);

            const c = document.createElement('canvas');
            c.width = outW;
            c.height = outH;
            const ctx = c.getContext('2d');

            ctx.drawImage(img, 0, 0, outW, outH);

            const pdOut = pose.pd * k;
            ctx.filter = `blur(${BLUR_PX * k}px) drop-shadow(0 ${pdOut * 0.04}px ${pdOut * 0.05}px rgba(0,0,0,${SHADOW_ALPHA}))`;
            ctx.drawImage(ov, 0, 0, outW, outH);
            ctx.filter = 'none';

            // 워터마크 (필요 없으면 아래 5줄을 지우세요)
            ctx.font = `600 ${Math.round(outW * 0.028)}px sans-serif`;
            ctx.textAlign = 'right';
            ctx.textBaseline = 'bottom';
            ctx.fillStyle = 'rgba(255,255,255,0.8)';
            ctx.fillText('BRILTON', outW - outW * 0.03, outH - outW * 0.025);

            c.toBlob((blob) => {
                if (!blob) { alert('이미지를 저장하지 못했어요.'); return; }
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `brilton-fitting-${Date.now()}.png`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }, 'image/png');
        } catch (e) {
            console.error(e);
            alert('이미지를 저장하지 못했어요. 안경 이미지가 다른 주소에서 와서 막혔을 수 있어요.');
        }
    };

    const calcViewOrigin = (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        return `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
    };

    // 확대 창이 열릴 때 안경이 그려진 캔버스를 그대로 복사
    const viewCanvasRef = useCallback((c) => {
        const src = overlayRef.current;
        if (!c || !src) return;
        c.width = src.width;
        c.height = src.height;
        c.getContext('2d').drawImage(src, 0, 0);
    }, []);

    // 사진·안경이 바뀌면 확대 창 닫기
    useEffect(() => { closeView(); }, [faceSrc, glassSrc]);

    // Esc로 닫기 + 열려 있는 동안 뒤 화면 스크롤 방지
    useEffect(() => {
        if (!viewOpen) return;
        const onKey = (e) => { if (e.key === 'Escape') closeView(); };
        window.addEventListener('keydown', onKey);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
        };
    }, [viewOpen]);

    // 확대 창 안의 이미지 크기 (화면에 꽉 차되 비율 유지)
    const modalW = pose
        ? Math.min(window.innerWidth * 0.92, window.innerHeight * 0.78 * (pose.W / pose.H))
        : 0;
    const modalPdPx = pose ? (pose.pd / pose.W) * modalW : 60;

    return (
        <div style={{ maxWidth: '420px', margin: '16px auto' }}>
            <div ref={wrapRef} style={{ position: 'relative' }}>
                <img
                    ref={imgRef}
                    src={faceSrc}
                    alt="얼굴"
                    onLoad={detect}
                    draggable={false}
                    style={{ width: '100%', display: 'block', borderRadius: '12px' }}
                />
                {pose && glassSrc && (
                    <canvas
                        ref={overlayRef}
                        style={{
                            position: 'absolute', left: 0, top: 0, width: '100%', height: '100%',
                            pointerEvents: 'none', borderRadius: '12px',
                            filter: `blur(${BLUR_PX}px) drop-shadow(0 ${pdPx * 0.04}px ${pdPx * 0.05}px rgba(0,0,0,${SHADOW_ALPHA}))`
                        }}
                    />
                )}
                {hit && (
                    <div
                        ref={hitRef}
                        className={`fit-hit${dragging ? ' dragging' : ''}`}
                        tabIndex={0}
                        role="slider"
                        aria-label="Glasses position and size"
                        onPointerDown={onPointerDown}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerEnd}
                        onPointerCancel={onPointerEnd}
                        onKeyDown={onKeyDown}
                        onContextMenu={(e) => e.preventDefault()}
                        style={{
                            left: `${hit.left}%`,
                            top: `${hit.top}%`,
                            width: `${hit.w}%`,
                            height: `${hit.h}%`,
                            transform: `translate(-50%, -50%) rotate(${pose.angle}deg)`
                        }}
                    />
                )}
            </div>
            {pose && (
                <details className="fit-guide">
                    <summary>HOW TO USE</summary>
                    <ul>
                        <li><b>PD 입력</b> · 눈동자 사이 거리(mm)입니다. 모르면 63(성인 평균)을 두세요.</li>
                        <li><b>이동</b> · 안경을 드래그합니다. (모바일은 손가락 하나)</li>
                        <li><b>크기</b> · 마우스 휠, 두 손가락 벌리기/모으기, 또는 − + 버튼 (버튼은 꾹 누르면 연속 변화)</li>
                        <li><b>FINE</b> · 켜면 움직임이 작아져 아주 미세하게 맞출 수 있어요. (PC는 Shift 키도 같아요)</li>
                        <li><b>방향키</b> · 안경을 선택한 상태에서 ←↑→↓로 한 칸씩 이동합니다.</li>
                        <li><b>RESET</b> · 위치와 크기를 처음 상태로 되돌립니다.</li>
                    </ul>
                </details>
            )}
            {pose && (
                <div className="fit-pd">
                    <label>
                        PD (mm){' '}
                        <input
                            type="number" min="50" max="80" step="0.5"
                            value={pdInput}
                            onChange={(e) => {
                                setPdInput(e.target.value);
                                try { localStorage.setItem('brilton_pd', e.target.value); } catch { }
                            }}
                        />
                    </label>
                    <small>모르면 63(성인 평균)을 쓰세요. 안경원에서 잰 값을 넣으면 더 정확해요.</small>
                </div>
            )}

            {msg && <p style={{ color: '#888', fontSize: '13px', marginTop: '8px' }}>{msg}</p>}
            {turned && (
                <p style={{ color: '#d9480f', fontSize: '13px', marginTop: '8px' }}>
                    얼굴이 옆으로 돌아가 있어요. 정면을 바라보는 사진을 올리면 더 정확하게 맞아요.
                </p>
            )}

            {pose && glassSrc && (
                <div className="fit-controls">
                    <p className="fit-hint">DRAG TO MOVE &nbsp;·&nbsp; PINCH OR − + TO RESIZE</p>

                    <div className="fit-size-row">
                        <button type="button" className="fit-step" aria-label="Smaller" {...holdProps(-1)}>−</button>
                        <div className="fit-readout">SIZE {(size * 100).toFixed(1)}%</div>
                        <button type="button" className="fit-step" aria-label="Larger" {...holdProps(1)}>+</button>
                    </div>

                    <div className="fit-btn-row">
                        <button
                            type="button"
                            className={`fit-reset fit-fine${fine ? ' on' : ''}`}
                            aria-pressed={fine}
                            onClick={() => setFine((v) => !v)}
                        >
                            FINE {fine ? 'ON' : 'OFF'}
                        </button>
                        <button
                            type="button"
                            className="fit-reset"
                            onClick={() => { setSize(1); setDx(0); setDy(0); }}
                        >
                            RESET
                        </button>
                        <button type="button" className="fit-reset" onClick={() => setViewOpen(true)}>
                            VIEW LARGE
                        </button>
                    </div>
                </div>
            )}
            {faceShape && (
                <div className="fit-advice">
                    <h4>얼굴형 분석: {faceShape.label}</h4>
                    <p>{faceShape.summary}</p>
                    <p><b>어울리는 프레임</b> {faceShape.good}</p>
                    <p><b>피하면 좋은 프레임</b> {faceShape.avoid}</p>
                    <small>사진 기준의 참고용 분석이에요. 정면 사진일수록 정확합니다.</small>
                    {faceShape.warnings?.map((w, i) => <p key={i} className="fit-warn">⚠ {w}</p>)}
                    <p className="fit-note">판정 신뢰도 {faceShape.confidence}%</p>
                </div>
            )}

            {viewOpen && pose && (
                <div
                    onClick={closeView}
                    style={{
                        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.88)', zIndex: 1000,
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}
                >
                    <button
                        type="button" aria-label="Close" onClick={closeView}
                        style={{
                            position: 'absolute', top: '14px', right: '18px', width: '44px', height: '44px',
                            background: 'none', border: 'none', color: '#fff', fontSize: '32px', cursor: 'pointer', zIndex: 2
                        }}
                    >×</button>

                    <div
                        onClick={(e) => { e.stopPropagation(); setViewOrigin(calcViewOrigin(e)); setViewZoomed((z) => !z); }}
                        onMouseMove={(e) => { if (viewZoomed) setViewOrigin(calcViewOrigin(e)); }}
                        style={{
                            width: modalW, overflow: 'hidden', borderRadius: '12px',
                            cursor: viewZoomed ? 'zoom-out' : 'zoom-in'
                        }}
                    >
                        <div
                            style={{
                                position: 'relative',
                                transform: viewZoomed ? 'scale(2)' : 'scale(1)',
                                transformOrigin: viewOrigin,
                                transition: 'transform 0.2s ease'
                            }}
                        >
                            <img src={faceSrc} alt="Fitting result" draggable={false} style={{ width: '100%', display: 'block' }} />
                            <canvas
                                ref={viewCanvasRef}
                                style={{
                                    position: 'absolute', left: 0, top: 0, width: '100%', height: '100%',
                                    pointerEvents: 'none',
                                    filter: `blur(${BLUR_PX}px) drop-shadow(0 ${modalPdPx * 0.04}px ${modalPdPx * 0.05}px rgba(0,0,0,${SHADOW_ALPHA}))`
                                }}
                            />
                        </div>
                    </div>

                    <div style={{
                        position: 'absolute', bottom: '14px', left: 0, right: 0,
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px'
                    }}>
                        <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); saveImage(); }}
                            style={{
                                padding: '10px 26px', background: '#fff', color: '#111', border: 'none',
                                borderRadius: '8px', fontSize: '11px', fontWeight: 700, letterSpacing: '1.5px', cursor: 'pointer'
                            }}
                        >
                            SAVE IMAGE
                        </button>
                        <span style={{ color: '#ddd', fontSize: '11px', letterSpacing: '1.5px' }}>
                            TAP TO ZOOM &nbsp;·&nbsp; ESC TO CLOSE
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}