import { useState } from 'react';
import { firstImg } from '../utils/imgUrl';

const MEMO_OPTIONS = [
  '문 앞에 놓아 주세요',
  '부재 시 경비실에 맡겨 주세요',
  '배송 전에 연락 주세요',
  '택배함에 넣어 주세요',
];
const POSTCODE_SRC = 'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';

// 숫자만 남기고 010-1234-5678 형태로
const formatPhone = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 7) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, d.length - 4)}-${d.slice(-4)}`;
};

// 다음(카카오) 우편번호 스크립트를 처음 누를 때 한 번만 불러옴
const loadPostcode = () => new Promise((resolve, reject) => {
  if (window.daum?.Postcode) return resolve();
  const s = document.createElement('script');
  s.src = POSTCODE_SRC;
  s.onload = resolve;
  s.onerror = () => reject(new Error('주소 검색 서비스를 불러오지 못했습니다.'));
  document.head.appendChild(s);
});

const sectionTitle = { fontSize: '16px', fontWeight: 700, margin: '24px 0 10px', paddingBottom: '8px', borderBottom: '2px solid #222' };

export default function CheckoutView({ shippingInfo, setShippingInfo, cartItems, glasses, handleFinalCheckout, handleShippingChange, setCurrentView }) {
  const [memoSel, setMemoSel] = useState('');
  const [agree, setAgree] = useState(false);

  const items = cartItems.map((c, i) => ({ key: c.cid ?? i, glass: glasses.find((g) => g.gid === c.gid) })).filter((x) => x.glass);
  const total = items.reduce((sum, x) => sum + Number(x.glass.gpr || 0), 0);

  const searchAddress = async () => {
    try {
      await loadPostcode();
      new window.daum.Postcode({
        oncomplete: (data) => {
          setShippingInfo((prev) => ({ ...prev, ozipcode: data.zonecode, oaddress: data.roadAddress || data.address }));
          setTimeout(() => document.getElementById('addr-detail')?.focus(), 0);
        },
      }).open();
    } catch (e) {
      alert(e.message);
    }
  };

  const handleMemoSelect = (e) => {
    const v = e.target.value;
    setMemoSel(v);
    setShippingInfo((prev) => ({ ...prev, omemo: v === 'custom' ? '' : v }));
  };

  return (
    <div className="card-section form-container">
      <h2 className="section-title" style={{ textAlign: 'center' }}>🚚 주문 / 배송 정보</h2>

      <form onSubmit={handleFinalCheckout}>
        {/* 주문 상품 */}
        <div style={sectionTitle}>주문 상품 ({items.length})</div>
        {items.map(({ key, glass }) => (
          <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 0', borderBottom: '1px solid #eee' }}>
            <img src={firstImg(glass.gimg)} alt={glass.gnm} style={{ width: 56, height: 56, objectFit: 'contain', background: '#f6f6f6', borderRadius: 6 }} />
            <span style={{ flex: 1 }}>{glass.gnm}</span>
            <strong>₩{Number(glass.gpr).toLocaleString()}</strong>
          </div>
        ))}

        {/* 배송 정보 */}
        <div style={sectionTitle}>배송 정보</div>
        <div className="form-group">
          <label>수령인 이름 *</label>
          <input type="text" name="oreceiver" value={shippingInfo.oreceiver} onChange={handleShippingChange} required maxLength={20} placeholder="홍길동" />
        </div>
        <div className="form-group">
          <label>연락처 *</label>
          <input
            type="tel" name="ophone" value={shippingInfo.ophone} required
            onChange={(e) => setShippingInfo((prev) => ({ ...prev, ophone: formatPhone(e.target.value) }))}
            pattern="01[016789]-\d{3,4}-\d{4}" title="휴대전화 번호를 010-0000-0000 형식으로 입력해 주세요"
            placeholder="010-0000-0000"
          />
        </div>
        <div className="form-group">
          <label>배송지 주소 *</label>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
            <input type="text" name="ozipcode" value={shippingInfo.ozipcode} readOnly required placeholder="우편번호" style={{ width: 130 }} />
            <button type="button" className="btn btn-secondary" onClick={searchAddress}>주소검색</button>
          </div>
          <input type="text" name="oaddress" value={shippingInfo.oaddress} readOnly required placeholder="기본주소 (주소검색으로 입력)" style={{ marginBottom: '8px' }} />
          <input id="addr-detail" type="text" name="odetail" value={shippingInfo.odetail} onChange={handleShippingChange} maxLength={60} placeholder="나머지 주소 (동·호수 등)" />
        </div>
        <div className="form-group">
          <label>배송 메모</label>
          <select value={memoSel} onChange={handleMemoSelect}>
            <option value="">선택 안 함</option>
            {MEMO_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
            <option value="custom">직접 입력</option>
          </select>
          {memoSel === 'custom' && (
            <input type="text" name="omemo" value={shippingInfo.omemo} onChange={handleShippingChange} maxLength={100} placeholder="배송 시 요청사항 (최대 100자)" style={{ marginTop: '8px' }} />
          )}
        </div>

        {/* 결제 금액 */}
        <div style={sectionTitle}>결제 금액</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontWeight: 700, padding: '4px 0 12px' }}>
          <span>총 결제 금액</span>
          <span>₩{total.toLocaleString()}</span>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', margin: '8px 0 16px', cursor: 'pointer' }}>
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ width: 'auto' }} />
          주문 내용을 확인했으며 결제에 동의합니다. (테스트 결제로 실제 청구되지 않습니다)
        </label>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-secondary" type="button" onClick={() => setCurrentView('cart')}>장바구니로</button>
          <button className="btn btn-success" type="submit" disabled={!agree || items.length === 0}>결제하기</button>
        </div>
      </form>
    </div>
  );
}