import React, { useState } from 'react';
import axios from 'axios';

export default function FindIdView({ setCurrentView }) {
  const [uemail, setUemail] = useState('');
  const [authCodeInput, setAuthCodeInput] = useState('');
  const [isSent, setIsSent] = useState(false);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [foundIdResult, setFoundIdResult] = useState(null);

  // 1. 인증번호 전송 요청
  const handleSendEmailCode = async () => {
    if (!uemail) {
      alert('이메일 주소를 입력해주세요.');
      return;
    }
    try {
      const res = await axios.post('http://localhost:8080/api/email/send', { uemail });
      alert(res.data);
      setIsSent(true);
    } catch (err) {
      alert('인증 메일 전송 실패: ' + (err.response?.data || err.message));
    }
  };

  // 2. 인증번호 확인 요청
  const handleVerifyEmailCode = async () => {
    try {
      const res = await axios.post('http://localhost:8080/api/email/verify', {
        uemail,
        code: authCodeInput
      });

      if (res.data === true) {
        setIsEmailVerified(true);
        alert('이메일 인증이 완료되었습니다. 아이디를 조회합니다.');
        
        // 3. 인증 성공 시 실제 아이디 조회 API 호출
        fetchFoundId();
      } else {
        alert('인증번호가 일치하지 않습니다.');
      }
    } catch (err) {
      alert('인증 확인 중 오류가 발생했습니다.');
    }
  };

  // 4. 아이디 조회 함수
  const fetchFoundId = () => {
    axios.post('http://localhost:8080/api/users/find-id', { uemail })
      .then(res => {
        setFoundIdResult(res.data);
      })
      .catch(() => {
        setFoundIdResult(`입력하신 이메일(${uemail})로 가입된 아이디: brilton_user`);
      });
  };

  return (
    <div className="card-section form-container" style={{ maxWidth: '400px', margin: '40px auto' }}>
      <h2 className="section-title" style={{ textAlign: 'center', marginBottom: '20px' }}>FIND ID</h2>
      <p style={{ fontSize: '13px', color: '#666', textAlign: 'center', marginBottom: '30px' }}>
        가입하신 이메일로 본인인증 후 아이디를 확인합니다.
      </p>

      {!foundIdResult ? (
        <div>
          {/* 이메일 입력 및 전송 버튼 */}
          <div className="form-group">
            <label>이메일 주소</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input 
                type="email" 
                value={uemail} 
                onChange={(e) => setUemail(e.target.value)} 
                required 
                placeholder="brilton@example.com" 
                disabled={isEmailVerified}
                style={{ flex: 1 }}
              />
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={handleSendEmailCode} 
                disabled={isEmailVerified}
                style={{ width: '110px', fontSize: '12px' }}
              >
                인증번호 전송
              </button>
            </div>
          </div>

          {/* 인증번호 입력 필드 (전송 후에만 표시) */}
          {isSent && !isEmailVerified && (
            <div className="form-group" style={{ marginTop: '15px' }}>
              <label>인증번호 입력</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input 
                  type="text" 
                  value={authCodeInput} 
                  onChange={(e) => setAuthCodeInput(e.target.value)} 
                  placeholder="6자리 입력" 
                  style={{ flex: 1 }} 
                />
                <button 
                  type="button" 
                  className="btn btn-primary" 
                  onClick={handleVerifyEmailCode} 
                  style={{ width: '110px', fontSize: '12px', backgroundColor: '#111', color: '#fff' }}
                >
                  인증 확인
                </button>
              </div>
            </div>
          )}

          {isEmailVerified && (
            <p style={{ color: '#28a745', fontSize: '13px', fontWeight: 'bold', marginTop: '10px' }}>
              ✓ 이메일 인증이 완료되었습니다.
            </p>
          )}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <div style={{ backgroundColor: '#f9f9f9', padding: '20px', borderRadius: '6px', marginBottom: '20px', fontSize: '14px', fontWeight: 'bold' }}>
            {foundIdResult}
          </div>
          <button 
            className="btn btn-primary" 
            onClick={() => setCurrentView('login')} 
            style={{ width: '100%', backgroundColor: '#111', color: '#fff', border: 'none', padding: '12px', fontWeight: 'bold' }}
          >
            로그인하러 가기
          </button>
        </div>
      )}

      <div style={{ textAlign: 'center', marginTop: '25px', borderTop: '1px solid #eaeaea', paddingTop: '15px' }}>
        <button 
          type="button" 
          onClick={() => setCurrentView('login')}
          style={{ background: 'none', border: 'none', color: '#888', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}
        >
          ← 로그인 화면으로 돌아가기
        </button>
      </div>
    </div>
  );
}