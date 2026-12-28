import React, { useState } from 'react';
import axios from 'axios';
import { openPostcode } from '../utils/postcode';

export default function SignUpView({ setCurrentView }) {
  const [formData, setFormData] = useState({
    unm: '',
    upw: '',
    confirmPassword: '',
    name: '',
    birth: '',
    zipcode: '',
    address: '',
    detail: '',
    phone: '',
    uemail: ''
  });

  const [errors, setErrors] = useState({});

  const [authCodeInput, setAuthCodeInput] = useState('');
  const [sentCode, setSentCode] = useState('');
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);

  // 🌟 약관 동의 상태 추가
  const [agreements, setAgreements] = useState({
    all: false,
    service: false, // [필수] 이용약관 동의
    privacy: false, // [필수] 개인정보 수집 및 이용 동의
    thirdParty: false, // [선택] 개인정보 처리 위탁 동의
    marketing: false, // [선택] 쇼핑정보 수신 동의
    sms: false, // [선택] 모바일 메시지 수신동의
    email: false // [선택] 이메일 수신 동의
  });

  const regexes = {
    unm: /^[a-z0-9]{4,12}$/,
    upw: /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,20}$/,
    name: /^[가-힣a-zA-Z]{2,20}$/,
    birth: /^(19[0-9][0-9]|20\d\d)(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/,
    phone: /^01([0|1|6|7|8|9])-?([0-9]{3,4})-?([0-9]{4})$/,
    uemail: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });

    let errorMsg = '';
    if (regexes[name] && !regexes[name].test(value)) {
      if (name === 'unm') errorMsg = '영문 소문자와 숫자 조합 4~12자리로 입력해주세요.';
      if (name === 'upw') errorMsg = '영문, 숫자, 특수문자(!@#$%^&*) 포함 8~20자리로 입력해주세요.';
      if (name === 'name') errorMsg = '올바른 이름을 입력해주세요.';
      if (name === 'birth') errorMsg = '생년월일 8자리를 정확히 입력해주세요 (예: 19990101).';
      if (name === 'phone') errorMsg = '올바른 휴대폰 번호 형식이 아닙니다.';
      if (name === 'uemail') errorMsg = '올바른 이메일 주소 형식이 아닙니다.';
    }

    if (name === 'confirmPassword' || name === 'upw') {
      if (name === 'confirmPassword' && value !== formData.upw) {
        errorMsg = '비밀번호가 일치하지 않습니다.';
      } else if (name === 'upw' && formData.confirmPassword && value !== formData.confirmPassword) {
        setErrors(prev => ({ ...prev, confirmPassword: '비밀번호가 일치하지 않습니다.' }));
      }
    }

    setErrors(prev => ({ ...prev, [name]: errorMsg }));
  };

  // 🌟 전체 동의 체크박스 핸들러
  const handleAllCheck = (e) => {
    const checked = e.target.checked;
    setAgreements({
      all: checked,
      service: checked,
      privacy: checked,
      thirdParty: checked,
      marketing: checked,
      sms: checked,
      email: checked
    });
  };

  // 🌟 개별 약관 체크박스 핸들러
  const handleSingleCheck = (e) => {
    const { name, checked } = e.target;
    const updated = { ...agreements, [name]: checked };

    // 모든 개별 항목이 체크되었는지 확인하여 'all' 상태 동기화
    const allChecked = updated.service && updated.privacy && updated.thirdParty && updated.marketing && updated.sms && updated.email;
    setAgreements({ ...updated, all: allChecked });
  };

  // 🌟 쇼핑정보 수신 동의 체크 시 하위 SMS/이메일도 함께 토글
  const handleMarketingCheck = (e) => {
    const checked = e.target.checked;
    const updated = {
      ...agreements,
      marketing: checked,
      sms: checked,
      email: checked
    };
    const allChecked = updated.service && updated.privacy && updated.thirdParty && updated.marketing && updated.sms && updated.email;
    setAgreements({ ...updated, all: allChecked });
  };

  const handleSendAuthCode = async () => {
    if (!regexes.phone.test(formData.phone)) {
      alert('올바른 휴대폰 번호를 먼저 입력해주세요.');
      return;
    }
    try {
      const res = await axios.post('/api/auth/send-sms', { phone: formData.phone });
      alert(res.data);
      setSentCode('SENT');
    } catch (err) {
      alert('인증번호 전송 실패: ' + (err.response?.data || err.message));
    }
  };

  const handleVerifyCode = async () => {
    try {
      const res = await axios.post('/api/auth/verify-sms', {
        phone: formData.phone,
        code: authCodeInput
      });

      if (res.data === true) {
        setIsPhoneVerified(true);
        alert('휴대폰 인증이 성공적으로 완료되었습니다.');
      } else {
        alert('인증번호가 일치하지 않습니다.');
      }
    } catch (err) {
      alert('인증 확인 중 오류가 발생했습니다.');
    }
  };

  const handleViewDetails = (title) => {
    alert(`[${title}] 전문 내용입니다. (추후 모달 창으로 연결 가능합니다)`);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    for (let key in regexes) {
      if (!formData[key] || errors[key]) {
        alert('모든 입력 항목을 올바르게 입력했는지 확인해주세요.');
        return;
      }
    }

    if (formData.upw !== formData.confirmPassword) {
      alert('비밀번호가 일치하지 않습니다.');
      return;
    }

    if (!isPhoneVerified) {
      alert('휴대폰 문자 인증을 완료해주세요.');
      return;
    }

    // 🌟 필수 약관 동의 체크 검증
    if (!agreements.service || !agreements.privacy) {
      alert('필수 약관에 모두 동의해주세요.');
      return;
    }

    if (!formData.zipcode || !formData.address.trim()) {
      alert('주소를 검색해서 선택해주세요.');
      return;
    }

    const payload = {
      unm: formData.unm,
      upw: formData.upw,
      uemail: formData.uemail,
      uname: formData.name,
      ubirth: formData.birth,
      uphone: formData.phone,
      uzipcode: formData.zipcode,
      uaddress: formData.address,
      udetail: formData.detail,
    };

    axios.post('/api/users/signup', payload)
      .then(res => {
        alert(res.data);
        setCurrentView('login');
      })
      .catch(err => alert('회원가입 실패: ' + (err.response?.data || err.message)));
  };

  return (
    <div className="card-section form-container" style={{ maxWidth: '600px', margin: '40px auto' }}>
      <h2 className="section-title" style={{ textAlign: 'center', marginBottom: '30px' }}>CREATE ACCOUNT</h2>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>아이디</label>
          <input type="text" name="unm" value={formData.unm} onChange={handleChange} required placeholder="영문 소문자/숫자 4~12자리" />
          {errors.unm && <p style={{ color: '#dc3545', fontSize: '12px', marginTop: '4px' }}>{errors.unm}</p>}
        </div>

        <div className="form-group">
          <label>비밀번호</label>
          <input type="password" name="upw" value={formData.upw} onChange={handleChange} required placeholder="영문, 숫자, 특수문자 포함 8~20자리" />
          {errors.upw && <p style={{ color: '#dc3545', fontSize: '12px', marginTop: '4px' }}>{errors.upw}</p>}
        </div>

        <div className="form-group">
          <label>비밀번호 확인</label>
          <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} required placeholder="비밀번호 재입력" />
          {errors.confirmPassword && <p style={{ color: '#dc3545', fontSize: '12px', marginTop: '4px' }}>{errors.confirmPassword}</p>}
        </div>

        <div className="form-group">
          <label>이름</label>
          <input type="text" name="name" value={formData.name} onChange={handleChange} required placeholder="홍길동" />
          {errors.name && <p style={{ color: '#dc3545', fontSize: '12px', marginTop: '4px' }}>{errors.name}</p>}
        </div>

        <div className="form-group">
          <label>생년월일</label>
          <input type="text" name="birth" value={formData.birth} onChange={handleChange} required placeholder="19990101 (8자리)" maxLength="8" />
          {errors.birth && <p style={{ color: '#dc3545', fontSize: '12px', marginTop: '4px' }}>{errors.birth}</p>}
        </div>

        <div className="form-group">
          <label>주소</label>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
            <input type="text" value={formData.zipcode} readOnly placeholder="우편번호" style={{ flex: 1 }} />
            <button type="button" className="btn btn-secondary" style={{ width: '110px', fontSize: '12px' }}
              onClick={() => openPostcode(({ zipcode, address }) => setFormData((f) => ({ ...f, zipcode, address })))}>
              주소 검색
            </button>
          </div>
          <input type="text" value={formData.address} readOnly placeholder="주소 검색 후 선택해주세요" style={{ marginBottom: '8px' }} />
          <input type="text" name="detail" value={formData.detail} onChange={handleChange} placeholder="상세 주소 (동·호수 등)" maxLength="100" />
        </div>

        <div className="form-group">
          <label>휴대폰 번호</label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input type="text" name="phone" value={formData.phone} onChange={handleChange} required placeholder="01012345678" disabled={isPhoneVerified} style={{ flex: 1 }} />
            <button type="button" className="btn btn-secondary" onClick={handleSendAuthCode} disabled={isPhoneVerified} style={{ width: '110px', fontSize: '12px' }}>
              인증번호 전송
            </button>
          </div>
          {errors.phone && <p style={{ color: '#dc3545', fontSize: '12px', marginTop: '4px' }}>{errors.phone}</p>}
        </div>

        {!isPhoneVerified && sentCode && (
          <div className="form-group">
            <label>인증번호 입력</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input type="text" value={authCodeInput} onChange={(e) => setAuthCodeInput(e.target.value)} placeholder="6자리 입력" style={{ flex: 1 }} />
              <button type="button" className="btn btn-primary" onClick={handleVerifyCode} style={{ width: '110px', fontSize: '12px' }}>
                인증 확인
              </button>
            </div>
          </div>
        )}
        {isPhoneVerified && <p style={{ color: '#28a745', fontSize: '13px', fontWeight: 'bold', marginBottom: '15px' }}>✓ 휴대폰 인증이 완료되었습니다.</p>}

        <div className="form-group">
          <label>이메일</label>
          <input type="email" name="uemail" value={formData.uemail} onChange={handleChange} required placeholder="brilton@example.com" />
          {errors.uemail && <p style={{ color: '#dc3545', fontSize: '12px', marginTop: '4px' }}>{errors.uemail}</p>}
        </div>

        {/* 🌟 약관 동의 UI 섹션 */}
        <div style={{ margin: '30px 0', borderTop: '1px solid #eaeaea', paddingTop: '20px' }}>
          <h3 style={{ fontSize: '16px', marginBottom: '15px', fontWeight: '700' }}>약관 동의</h3>

          {/* 전체 동의 박스 */}
          <div style={{ border: '1px solid #ddd', padding: '12px 15px', borderRadius: '6px', marginBottom: '15px', backgroundColor: '#f9f9f9', display: 'flex', alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', width: '100%', fontWeight: 'bold', fontSize: '14px' }}>
              <input type="checkbox" checked={agreements.all} onChange={handleAllCheck} style={{ marginRight: '10px', width: '18px', height: '18px' }} />
              아래 내용에 모두 동의합니다
            </label>
          </div>

          {/* 개별 약관 리스트 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingLeft: '5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', fontSize: '14px' }}>
                <input type="checkbox" name="service" checked={agreements.service} onChange={handleSingleCheck} style={{ marginRight: '8px', width: '16px', height: '16px' }} />
                [필수] 이용약관 동의
              </label>
              <button type="button" onClick={() => handleViewDetails('이용약관')} style={{ background: 'none', border: '1px solid #ccc', borderRadius: '4px', padding: '2px 8px', fontSize: '12px', cursor: 'pointer' }}>내용보기</button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', fontSize: '14px' }}>
                <input type="checkbox" name="privacy" checked={agreements.privacy} onChange={handleSingleCheck} style={{ marginRight: '8px', width: '16px', height: '16px' }} />
                [필수] 개인정보 수집 및 이용 동의
              </label>
              <button type="button" onClick={() => handleViewDetails('개인정보 수집 및 이용')} style={{ background: 'none', border: '1px solid #ccc', borderRadius: '4px', padding: '2px 8px', fontSize: '12px', cursor: 'pointer' }}>내용보기</button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', fontSize: '14px' }}>
                <input type="checkbox" name="thirdParty" checked={agreements.thirdParty} onChange={handleSingleCheck} style={{ marginRight: '8px', width: '16px', height: '16px' }} />
                [선택] 개인정보 처리 위탁 동의
              </label>
              <button type="button" onClick={() => handleViewDetails('개인정보 처리 위탁')} style={{ background: 'none', border: '1px solid #ccc', borderRadius: '4px', padding: '2px 8px', fontSize: '12px', cursor: 'pointer' }}>내용보기</button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', fontSize: '14px' }}>
                <input type="checkbox" name="marketing" checked={agreements.marketing} onChange={handleMarketingCheck} style={{ marginRight: '8px', width: '16px', height: '16px' }} />
                [선택] 쇼핑정보 수신 동의
              </label>
              <button type="button" onClick={() => handleViewDetails('쇼핑정보 수신')} style={{ background: 'none', border: '1px solid #ccc', borderRadius: '4px', padding: '2px 8px', fontSize: '12px', cursor: 'pointer' }}>내용보기</button>
            </div>

            {/* 하위 선택 항목 (SMS, 이메일) */}
            <div style={{ display: 'flex', gap: '20px', paddingLeft: '24px', marginTop: '-4px' }}>
              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', fontSize: '13px', color: '#555' }}>
                <input type="checkbox" name="sms" checked={agreements.sms} onChange={handleSingleCheck} style={{ marginRight: '6px' }} />
                [선택] 모바일 메시지 수신동의
              </label>
              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', fontSize: '13px', color: '#555' }}>
                <input type="checkbox" name="email" checked={agreements.email} onChange={handleSingleCheck} style={{ marginRight: '6px' }} />
                [선택] 이메일 수신 동의
              </label>
            </div>
          </div>
        </div>

        <button className="btn btn-success" type="submit" style={{ width: '100%', marginTop: '10px', backgroundColor: '#111', color: '#fff', border: 'none', padding: '14px', fontWeight: 'bold', letterSpacing: '1px' }}>
          회원가입
        </button>
      </form>
    </div>
  );
}