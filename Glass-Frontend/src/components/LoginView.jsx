import React from 'react';

export default function LoginView({ isAdminLogin, setIsAdminLogin, loginData, handleLoginChange, handleLoginSubmit, setCurrentView }) {
  return (
    <div className="card-section form-container" style={{ maxWidth: '400px', margin: '40px auto' }}>
      <h2 className="section-title" style={{ textAlign: 'center', marginBottom: '30px', color: isAdminLogin ? '#007bff' : '#111' }}>
        {isAdminLogin ? 'ADMIN LOGIN' : 'LOGIN'}
      </h2>

      <form onSubmit={handleLoginSubmit}>
        <div className="form-group">
          <label>{isAdminLogin ? '관리자 아이디' : '아이디'}</label>
          <input 
            type="text" 
            name="unm" 
            value={loginData.unm} 
            onChange={handleLoginChange} 
            required 
            placeholder={isAdminLogin ? "관리자 아이디를 입력하세요" : "아이디를 입력하세요"} 
          />
        </div>
        <div className="form-group">
          <label>비밀번호</label>
          <input 
            type="password" 
            name="upw" 
            value={loginData.upw} 
            onChange={handleLoginChange} 
            required 
            placeholder="비밀번호를 입력하세요" 
          />
        </div>
        <button 
          className="btn" 
          type="submit" 
          style={{ 
            width: '100%', 
            marginTop: '20px', 
            backgroundColor: isAdminLogin ? '#007bff' : '#111', 
            color: '#fff', 
            border: 'none', 
            padding: '14px', 
            fontWeight: 'bold' 
          }}
        >
          {isAdminLogin ? '관리자 시스템 접속' : '로그인'}
        </button>
      </form>

      {/* 아이디 찾기 / 비밀번호 찾기 */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: '25px',
        borderTop: '1px solid #eaeaea',
        paddingTop: '15px',
        fontSize: '12px'
      }}>
        <div style={{ display: 'flex', gap: '12px', color: '#888' }}>
          <button
            type="button"
            onClick={() => setCurrentView('findId')}
            style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
          >
            아이디 찾기
          </button>
          <span>|</span>
          <button
            type="button"
            onClick={() => setCurrentView('findPassword')}
            style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
          >
            비밀번호 찾기
          </button>
        </div>
      </div>

      {/* 관리자 모드일 때만 표시 */}
      {isAdminLogin && (
        <div style={{ textAlign: 'center', marginTop: '15px', fontSize: '12px' }}>
          <button
            type="button"
            onClick={() => setIsAdminLogin(false)}
            style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
          >
            일반 로그인으로 돌아가기
          </button>
        </div>
      )}
    </div>
  );
}