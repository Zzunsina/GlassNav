import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { imgUrl } from '../utils/imgUrl';

// 등록된 배너가 하나도 없을 때 보여 줄 기본 슬라이드 (public/hero 폴더 이미지)
const FALLBACK = [
    { src: '/hero/hero1.jpg', title: 'SEE YOURSELF IN FRAMES', sub: '사진 한 장으로 안경을 먼저 써 보세요', cta: 'TRY ON', action: 'fitting' },
    { src: '/hero/hero2.jpg', title: 'FIND YOUR FACE SHAPE', sub: '얼굴형에 어울리는 프레임을 추천해 드려요', cta: 'TRY ON', action: 'fitting' },
    { src: '/hero/hero3.jpg', title: 'NEW COLLECTION', sub: '브릴튼의 안경을 만나 보세요', cta: 'SHOP', action: 'collection' },
];
const INTERVAL_MS = 5000;   // 몇 초마다 넘길지 (5000 = 5초)

export default function HeroSlider({ onAction }) {
    const [slides, setSlides] = useState([]);
    const [idx, setIdx] = useState(0);
    const [paused, setPaused] = useState(false);
    const startX = useRef(null);
    const n = slides.length;

    // 관리자가 등록한 배너 불러오기
    useEffect(() => {
        axios.get('/api/banners')
            .then((res) => {
                if (Array.isArray(res.data) && res.data.length > 0) {
                    setSlides(res.data.map((b) => ({
                        src: imgUrl(b.bimg), title: b.btitle, sub: b.bsub, cta: b.bcta, action: b.baction
                    })));
                } else {
                    setSlides(FALLBACK);
                }
            })
            .catch(() => setSlides(FALLBACK))
            .finally(() => setIdx(0));
    }, []);

    const go = (i) => { if (n) setIdx(((i % n) + n) % n); };

    useEffect(() => {
        if (paused || n < 2) return;
        const t = setTimeout(() => setIdx((i) => (i + 1) % n), INTERVAL_MS);
        return () => clearTimeout(t);
    }, [idx, paused, n]);

    const onPointerDown = (e) => { startX.current = e.clientX; };
    const onPointerUp = (e) => {
        if (startX.current == null) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1));
    };

    return (
        <section
            className="hero"
            aria-roledescription="carousel"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => { startX.current = null; }}
        >
            <div className="hero-track" style={{ transform: `translateX(-${idx * 100}%)` }}>
                {slides.map((s, i) => (
                    <div className="hero-slide" key={`${i}-${s.src}`} aria-hidden={i !== idx}>
                        <img
                            src={s.src}
                            alt=""
                            draggable={false}
                            onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
                        />
                        {(s.title || s.sub || s.cta) && (
                            <div className="hero-caption">
                                {s.title && <h2>{s.title}</h2>}
                                {s.sub && <p>{s.sub}</p>}
                                {s.cta && (
                                    <button type="button" className="hero-cta" tabIndex={i === idx ? 0 : -1}
                                        onClick={() => onAction?.(s.action)}>
                                        {s.cta}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {n > 1 && (
                <>
                    <button type="button" className="hero-arrow prev" aria-label="이전" onClick={() => go(idx - 1)}>◀</button>
                    <button type="button" className="hero-arrow next" aria-label="다음" onClick={() => go(idx + 1)}>▶</button>
                    <div className="hero-dots">
                        {slides.map((_, i) => (
                            <button key={i} type="button" className={`hero-dot${i === idx ? ' on' : ''}`}
                                aria-label={`${i + 1}번 슬라이드`} onClick={() => go(i)} />
                        ))}
                    </div>
                </>
            )}
        </section>
    );
}