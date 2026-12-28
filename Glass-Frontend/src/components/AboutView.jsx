export default function AboutView({ setCurrentView }) {
  const features = [
    { title: '가상 피팅', desc: '내 얼굴 사진 위에 안경을 올려 크기와 위치를 확인합니다. 동공 간 거리(PD)와 프레임 치수를 반영해 실제 크기에 가깝게 보여 줍니다.' },
    { title: '얼굴형 추천', desc: '얼굴 비율로 얼굴형을 판정하고, 어울리는 프레임과 등록된 상품을 추천합니다. (참고용)' },
    { title: '결제', desc: '토스페이먼츠 테스트 결제를 연동했습니다. 실제 결제나 청구는 발생하지 않습니다.' },
  ];

  return (
    <div
      style={{
        minHeight: '100vh',
        padding: '40px 20px',
        backgroundImage: "url('/about-bg.png')", 
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      <div
        className="card-section"
        style={{
          maxWidth: '800px',
          margin: '0 auto',
          lineHeight: 1.8,
          background: 'rgba(255,255,255,0.88)',
          borderRadius: '12px',
        }}
      >
        <h2 className="section-title" style={{ textAlign: 'center', marginBottom: '10px' }}>ABOUT BRILTON</h2>
        <p style={{ textAlign: 'center', color: '#888', marginBottom: '40px' }}>
          Brille(독일어로 안경) + raten(조언하다)
        </p>

        <p>
          BRILTON은 구매 전에 써 보고, 얼굴형에 맞는 조언을 받을 수 있는 안경 쇼핑몰입니다.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', margin: '40px 0' }}>
          {features.map((f) => (
            <div key={f.title} style={{ border: '1px solid #eaeaea', borderRadius: '8px', padding: '18px 20px', background: '#fff' }}>
              <h3 style={{ margin: '0 0 6px', fontSize: '16px' }}>{f.title}</h3>
              <p style={{ margin: 0, color: '#555', fontSize: '14px' }}>{f.desc}</p>
            </div>
          ))}
        </div>

        <div style={{ textAlign: 'center' }}>
          <button className="btn btn-primary" onClick={() => { setCurrentView('shop'); window.scrollTo(0, 0); }}>
            SHOP 둘러보기
          </button>
        </div>
      </div>
    </div>
  );
}