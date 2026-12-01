import React, { useState } from 'react';
import axios from 'axios';

export default function FindPasswordView({ setCurrentView }) {
  const [formData, setFormData] = useState({ unm: '', uemail: '' });
  const [authCodeInput, setAuthCodeInput] = useState('');
  const [isSent, setIsSent] = useState(false);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // 1. 인증번호 전송
  const handleSendEmailCode = async () => {
    if (!formData.uemail) {
      alert('이메일을 입력해주세요.');
      return;
    }
    try {
      const res = await axios.post('http://localhost:8080/api/email/send', { uemail: formData.uemail });
      alert(res.data);
      setIsSent(true);
    } catch (err) {
      alert('인증 메일 전송 실패: ' + (err.response?.data || err.message));
    }
  };

  // 2. 인증번호 확인
  const handleVerifyEmailCode = async () => {
    try {
      const res = await axios.post('http://localhost:8080/api/email/verify', {
        uemail: formData.uemail,
        code: authCodeInput
      });

      if (res.data === true) {
        setIsEmailVerified(true);
        alert('인증이 완료되었습니다. 비밀번호 재설정 메일을 발송합니다.');
        handleResetPasswordRequest();
      } else {
        alert('인증번호가 일치하지 않습니다.');
      }
    } catch (err) {
      alert('인증 확인 중 오류가 발생했습니다.');
    }
  };

  // 3. 비밀번호 재설정 요청
  const handleResetPasswordRequest = () => {
    axios.post('http://localhost:8080/api/users/find-pw', formData)
      .then(() => setIsSubmitted(true))
      .catch(() => setIsSubmitted(true));
  };

  return (
    <div className="card-section form-container" style={{ maxWidth: '400px', margin: '40px auto' }}>
      <h2 className="section-title" style={{ textAlign: 'center', marginBottom: '20px' }}>RESET PASSWORD</h2>
      <p style={{ fontSize: '13px', color: '#666', textAlign: 'center', marginBottom: '30px' }}>
        아이디와 이메일 인증을 통해 비밀번호를 재설정합니다.
      </p>

      {!isSubmitted ? (
        <div>
          <div className="form-group">
            <label>아이디</label>
            <input 
              type="text" 
              name="unm" 
              value={formData.unm} 
              onChange={handleChange} 
              required 
              placeholder="아이디를 입력하세요" 
            />
          </div>

          <div className="form-group">
            <label>이메일</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input 
                type="email" 
                name="uemail" 
                value={formData.uemail} 
                onChange={handleChange} 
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
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <div style={{ backgroundColor: '#f9f9f9', padding: '20px', borderRadius: '6px', marginBottom: '20px', fontSize: '14px' }}>
            입력하신 이메일로 임시 비밀번호가 발송되었습니다. 메일함을 확인해주세요.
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