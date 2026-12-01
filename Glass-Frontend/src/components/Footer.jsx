import React from 'react';

export default function Footer({ setIsAdminLogin, setCurrentView }) {
  const goAdminLogin = () => {
    setIsAdminLogin(true);
    setCurrentView('login'); // App에서 로그인 화면에 쓰는 뷰 이름과 맞춰주세요
    window.scrollTo(0, 0);
  };

  return (
    <footer style={{
      textAlign: 'center',
      padding: '40px 20px',
      marginTop: '60px',
      borderTop: '1px solid #eaeaea',
      color: '#888',
      fontSize: '13px',
      letterSpacing: '0.5px'
    }}>
      <p style={{ margin: 0 }}>이 사이트는 교육 및 시연용으로 제작된 사이트입니다.</p>
      <p style={{ margin: '8px 0 0 0', fontSize: '11px', color: '#aaa' }}>
        © BRILTON All Rights Reserved.
        <span style={{ margin: '0 8px' }}>|</span>
        <button
          type="button"
          onClick={goAdminLogin}
          style={{
            background: 'none',
            border: 'none',
            color: '#aaa',
            cursor: 'pointer',
            padding: 0,
            fontSize: '11px',
            textDecoration: 'underline'
          }}
        >
          관리자 로그인
        </button>
      </p>
    </footer>
  );
}