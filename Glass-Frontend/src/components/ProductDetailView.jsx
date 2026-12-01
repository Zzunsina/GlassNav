import React, { useState, useEffect } from 'react';
import { imgList, imgUrl } from '../utils/imgUrl';

export default function ProductDetailView({ glass, addToCart, setCurrentView }) {
  // gimg에 쉼표로 여러 URL을 넣으면 여러 장으로 인식해요. 한 장이면 한 장만 보여요.
  const images = imgList(glass.gimg).map(imgUrl);

  const [mainIdx, setMainIdx] = useState(0);

  const [zoomIdx, setZoomIdx] = useState(null);      // null이면 확대 창 닫힘
  const [zoomed, setZoomed] = useState(false);       // 2.4배 확대 여부
  const [origin, setOrigin] = useState('50% 50%');   // 확대 기준점

  const closeZoom = () => { setZoomIdx(null); setZoomed(false); };
  const moveZoom = (d) => {
    setZoomed(false);
    setZoomIdx((i) => (i + d + images.length) % images.length);
  };
  const calcOrigin = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    return `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
  };

  useEffect(() => {
    if (zoomIdx === null) return;
    const onKey = (e) => {
      if (e.key === 'Escape') closeZoom();
      else if (e.key === 'ArrowLeft') moveZoom(-1);
      else if (e.key === 'ArrowRight') moveZoom(1);
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';          // 확대 중 뒤 화면 스크롤 방지
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [zoomIdx, images.length]);

  const grayBox = {
    background: '#ededed',
    borderRadius: '16px',
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  };

  return (
    <div style={{ maxWidth: '1100px', margin: '30px auto', padding: '0 20px' }}>
      <button
        type="button"
        onClick={() => setCurrentView('shop')}
        style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', padding: 0, marginBottom: '20px', fontSize: '13px' }}
      >
        ← 목록으로
      </button>

      {/* 상단: 이미지 + 상품 정보 */}
      <div style={{ display: 'flex', gap: '40px', flexWrap: 'wrap' }}>
        {/* 왼쪽: 메인 이미지 + 썸네일 */}
        <div style={{ flex: '1 1 480px', minWidth: '300px' }}>
          <div
            style={{ ...grayBox, aspectRatio: '1 / 1', position: 'relative', cursor: images[mainIdx] ? 'zoom-in' : 'default' }}
            onClick={() => images[mainIdx] && setZoomIdx(mainIdx)}
          >
            {images[mainIdx] ? (
              <img
                src={images[mainIdx]}
                alt={glass.gnm}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            ) : (
              <span style={{ color: '#aaa' }}>이미지 준비 중</span>
            )}
            {images[mainIdx] && (
              <span style={{
                position: 'absolute', right: '12px', bottom: '12px', padding: '6px 12px',
                background: 'rgba(17,17,17,0.75)', color: '#fff', fontSize: '11px',
                letterSpacing: '1.5px', borderRadius: '999px', pointerEvents: 'none'
              }}>
                ZOOM +
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div style={{ display: 'flex', gap: '10px', marginTop: '12px', flexWrap: 'wrap' }}>
              {images.map((src, i) => (
                <div
                  key={i}
                  onClick={() => setMainIdx(i)}
                  style={{
                    ...grayBox,
                    width: '72px',
                    height: '72px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    border: i === mainIdx ? '2px solid #111' : '2px solid transparent'
                  }}
                >
                  <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 오른쪽: 상품 정보 */}
        <div style={{ flex: '1 1 340px', minWidth: '280px' }}>
          <p style={{ margin: 0, fontSize: '13px', color: '#888', letterSpacing: '1px' }}>BRILTON</p>
          <h2 style={{ margin: '8px 0 16px', fontSize: '24px', color: '#111' }}>{glass.gnm}</h2>
          <p style={{ margin: 0, fontSize: '26px', fontWeight: 'bold', color: '#111' }}>
            ₩{Number(glass.gpr).toLocaleString()}
          </p>

          <div style={{ borderTop: '1px solid #eaeaea', margin: '24px 0', paddingTop: '20px', fontSize: '14px', color: '#555', lineHeight: 1.7 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#888' }}>배송비</span>
              <span>무료배송</span>
            </div>
            {glass.gmaterial && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#888' }}>소재</span>
                <span>{glass.gmaterial}</span>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={() => addToCart(glass)}
              style={{ flex: 1, padding: '16px', background: '#111', color: '#fff', border: 'none', fontWeight: 'bold', cursor: 'pointer', borderRadius: '8px' }}
            >
              장바구니 담기
            </button>
          </div>
        </div>
      </div>

      {/* 하단: 상품 상세 */}
      <div style={{ marginTop: '70px' }}>
        <h3 style={{ borderBottom: '2px solid #111', paddingBottom: '12px', fontSize: '15px', letterSpacing: '1px' }}>
          상품상세
        </h3>

        <div style={{ margin: '30px 0', lineHeight: 1.8, color: '#444', fontSize: '14px', whiteSpace: 'pre-line' }}>
          {glass.gdesc || '상품 설명이 준비 중입니다.'}
        </div>

        <h3 style={{ fontSize: '15px', letterSpacing: '1px', margin: '50px 0 16px' }}>PRODUCT VIEW</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {images.map((src, i) => (
            <div key={i} style={{ ...grayBox, padding: '20px', cursor: 'zoom-in' }} onClick={() => setZoomIdx(i)}>
              <img src={src} alt={`${glass.gnm} ${i + 1}`} style={{ maxWidth: '100%', objectFit: 'contain' }} />
            </div>
          ))}
        </div>
      </div>
      {zoomIdx !== null && images[zoomIdx] && (
        <div
          onClick={closeZoom}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.88)', zIndex: 1000,
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}
        >
          <button
            type="button" aria-label="닫기" onClick={closeZoom}
            style={{
              position: 'absolute', top: '14px', right: '18px', width: '44px', height: '44px',
              background: 'none', border: 'none', color: '#fff', fontSize: '32px', cursor: 'pointer', zIndex: 2
            }}
          >×</button>

          {images.length > 1 && (
            <>
              <button
                type="button" aria-label="이전 사진"
                onClick={(e) => { e.stopPropagation(); moveZoom(-1); }}
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: '44px', height: '44px', borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.85)', fontSize: '18px', cursor: 'pointer', zIndex: 2 }}
              >◀</button>
              <button
                type="button" aria-label="다음 사진"
                onClick={(e) => { e.stopPropagation(); moveZoom(1); }}
                style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', width: '44px', height: '44px', borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.85)', fontSize: '18px', cursor: 'pointer', zIndex: 2 }}
              >▶</button>
            </>
          )}

          <div
            onClick={(e) => { e.stopPropagation(); setOrigin(calcOrigin(e)); setZoomed((z) => !z); }}
            onMouseMove={(e) => { if (zoomed) setOrigin(calcOrigin(e)); }}
            style={{
              width: 'min(92vw, 1000px)', height: '84vh', overflow: 'hidden',
              background: '#ededed', borderRadius: '12px',
              cursor: zoomed ? 'zoom-out' : 'zoom-in'
            }}
          >
            <img
              src={images[zoomIdx]}
              alt={`${glass.gnm} ${zoomIdx + 1}`}
              draggable={false}
              style={{
                width: '100%', height: '100%', objectFit: 'contain', display: 'block',
                transform: zoomed ? 'scale(2.4)' : 'scale(1)',
                transformOrigin: origin, transition: 'transform 0.2s ease'
              }}
            />
          </div>

          <div style={{ position: 'absolute', bottom: '14px', left: 0, right: 0, textAlign: 'center', color: '#ddd', fontSize: '12px', letterSpacing: '1px' }}>
            {zoomIdx + 1} / {images.length} · 사진을 누르면 확대/축소
          </div>
        </div>
      )}
    </div>
  );
}