import { firstImg } from '../utils/imgUrl';

export default function OrderView ({orderItems,glasses,handleCancelOrder,setCurrentView}){
    return(
        <div className="card-section form-container">
          <h2 className="section-title" style={{ textAlign: 'center' }}>📦 주문 내역</h2>
          {orderItems.length === 0 ? <p style={{ textAlign: 'center', color: '#6c757d' }}>주문 내역이 없습니다.</p> : (
            <div>
              {orderItems.map(order => {
                const glass = glasses.find(g => g.gid === order.gid);
                if (!glass) return null;
                return (
                  <div key={order.oid} className="list-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}>
                    <div style={{ display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'space-between' }}>
                      <img src={firstImg(glass.gimg)} alt={glass.gnm} />
                      <div style={{ flex: 1, marginLeft: '12px' }}>
                        <h4 style={{ fontSize: '15px' }}>{glass.gnm}</h4>
                        <p style={{ fontWeight: 'bold' }}>{glass.gpr.toLocaleString()}원</p>
                      </div>
                      <button className="btn btn-danger" style={{ width: 'auto', fontSize: '12px' }} onClick={() => handleCancelOrder(order.oid)}>주문 취소</button>
                    </div>
                    <div style={{ fontSize: '13px', color: '#555', backgroundColor: '#f8f9fa', padding: '8px', width: '100%', borderRadius: '6px' }}>
                      <p><strong>수령인:</strong> {order.oreceiver} ({order.ophone})</p>
                      <p><strong>배송주소:</strong> {order.oaddress}</p>
                    </div>
                  </div>
                );
              })}
              <button className="btn btn-primary" style={{ marginTop: '15px' }} onClick={() => setCurrentView('shop')}>쇼핑하러 가기</button>
            </div>
          )}
        </div>
      )}
    