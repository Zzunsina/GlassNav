export default function CheckoutView({ shippingInfo, cartItems, glasses, handleFinalCheckout, handleShippingChange, setCurrentView }) {
  const total = cartItems.reduce(
    (sum, c) => sum + Number(glasses.find((g) => g.gid === c.gid)?.gpr || 0), 0
  );
  return (
    <div className="card-section form-container">
      <h2 className="section-title" style={{ textAlign: 'center' }}>🚚 배송 정보 입력</h2>
      <form onSubmit={handleFinalCheckout}>
        <p style={{ textAlign: 'center', marginBottom: '20px', fontSize: '18px', fontWeight: 700 }}>
          결제 금액 ₩{total.toLocaleString()}
        </p>
        <div className="form-group">
          <label>수령인 이름</label>
          <input type="text" name="oreceiver" value={shippingInfo.oreceiver} onChange={handleShippingChange} required placeholder="홍길동" />
        </div>
        <div className="form-group">
          <label>연락처</label>
          <input type="text" name="ophone" value={shippingInfo.ophone} onChange={handleShippingChange} required placeholder="010-0000-0000" />
        </div>
        <div className="form-group">
          <label>배송지 주소</label>
          <input type="text" name="oaddress" value={shippingInfo.oaddress} onChange={handleShippingChange} required placeholder="경기도 의왕시 ..." />
        </div>
        <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
          <button className="btn btn-secondary" type="button" onClick={() => setCurrentView('cart')}>장바구니로</button>
          <button className="btn btn-success" type="submit">결제하기</button>
        </div>
      </form>
    </div>
  )
}
