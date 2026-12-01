export default function MyPageView({ userInfo, setCurrentView }) {
  return (
    <div className="card-section form-container">
      <h2 className="section-title" style={{ textAlign: 'center' }}>👤 마이페이지</h2>
      {userInfo && (
        <div>
          <p style={{ marginBottom: '10px' }}><strong>아이디:</strong> {userInfo.unm}</p>
          <p style={{ marginBottom: '10px' }}><strong>이메일:</strong> {userInfo.uemail}</p>
          <p style={{ marginBottom: '20px' }}><strong>가입일:</strong> {userInfo.u_created_at ? userInfo.u_created_at.replace('T', ' ') : '정보 없음'}</p>
          <button className="btn btn-primary" onClick={() => setCurrentView('shop')}>쇼핑하러 가기</button>
        </div>
      )}
    </div>
  );
}