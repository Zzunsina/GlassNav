import { firstImg } from '../utils/imgUrl';

export default function ManageGlass({ glasses, startEditGlass, deleteGlass, setCurrentView }) {
  return (
    <div className="card-section form-container">
      <h2 className="section-title" style={{ textAlign: 'center' }}>⚙️ 안경 상품 관리</h2>
      {glasses.map(item => (
        <div key={item.gid} className="list-item">
          <img src={firstImg(item.gimg)} alt={item.gnm} />
          <div style={{ flex: 1, marginLeft: '12px' }}>
            <h4 style={{ fontSize: '15px' }}>{item.gnm}</h4>
            <p style={{ fontWeight: 'bold' }}>{item.gpr.toLocaleString()}원</p>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button className="btn btn-warning" style={{ width: 'auto' }} onClick={() => startEditGlass(item)}>수정</button>
            <button className="btn btn-danger" style={{ width: 'auto' }} onClick={() => deleteGlass(item.gid)}>삭제</button>
          </div>
        </div>
      ))}
      <button className="btn btn-secondary" style={{ marginTop: '15px' }} onClick={() => setCurrentView('shop')}>돌아가기</button>
    </div>
  )
}