import { firstImg } from '../utils/imgUrl';

export default function CartView({ cartItems, glasses, deleteCartItem, setCurrentView }) {
  return (
    <div className="card-section form-container">
      <h2 className="section-title" style={{ textAlign: 'center' }}>🛒 장바구니</h2>
      {cartItems.length === 0 ? <p style={{ textAlign: 'center', color: '#6c757d' }}>장바구니가 비어 있습니다.</p> : (
        <div>
          {cartItems.map(cart => {
            const glass = glasses.find(g => g.gid === cart.gid);
            if (!glass) return null;
            return (
              <div key={cart.cid} className="list-item">
                <img src={firstImg(glass.gimg)} alt={glass.gnm} />
                <div style={{ flex: 1, marginLeft: '12px' }}>
                  <h4 style={{ fontSize: '15px' }}>{glass.gnm}</h4>
                  <p style={{ fontWeight: 'bold' }}>{glass.gpr.toLocaleString()}원</p>
                </div>
                <button className="btn btn-danger" style={{ width: 'auto' }} onClick={() => deleteCartItem(cart.cid)}>삭제</button>
              </div>
            );
          })}
          <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
            <button className="btn btn-secondary" onClick={() => setCurrentView('shop')}>쇼핑 계속하기</button>
            <button className="btn btn-success" onClick={() => setCurrentView('checkout')}>💳 주문하기</button>
          </div>
        </div>
      )}
    </div>
  );
}