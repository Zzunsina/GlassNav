import { useState } from 'react';
import axios from 'axios';
import { openPostcode } from '../utils/postcode';
import ChangePasswordForm from './ChangePasswordForm';

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PHONE_RE = /^01[016789]-?\d{3,4}-?\d{4}$/;

const row = { display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '16px 0', borderBottom: '1px solid #eee' };
const labelStyle = { width: '90px', flexShrink: 0, fontWeight: 700, fontSize: '14px', paddingTop: '9px' };
const valueStyle = { flex: 1, fontSize: '14px', paddingTop: '9px', wordBreak: 'break-all' };
const inputStyle = { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box' };
const smallBtn = { padding: '8px 14px', border: '1px solid #ccc', background: '#fff', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', whiteSpace: 'nowrap' };
const darkBtn = { ...smallBtn, background: '#111', color: '#fff', border: '1px solid #111' };
const hint = { color: '#999', fontSize: '12px', marginLeft: '8px' };

const errMsg = (err, fallback) => {
  const d = err.response?.data;
  return typeof d === 'string' ? d : fallback;
};
const formatPhone = (p) => {
  const d = (p || '').replace(/\D/g, '');
  if (d.length === 11) return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return p || '';
};
const formatBirth = (b) => (b && b.length === 8 ? `${b.slice(0, 4)}-${b.slice(4, 6)}-${b.slice(6)}` : b || '');

export default function MyPageView({ userInfo, setUserInfo, setCurrentView }) {
  const [editing, setEditing] = useState(null);   // 'email' | 'phone' | 'address' | 'password' | null
  const [draft, setDraft] = useState({});
  const [sent, setSent] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  if (!userInfo) return null;

  const start = (name, init = {}) => { setEditing(name); setDraft(init); setSent(false); setMsg(''); };
  const cancel = () => { setEditing(null); setDraft({}); setSent(false); setMsg(''); };
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));

  const sendCode = async (url, body) => {
    setBusy(true); setMsg('');
    try {
      const res = await axios.post(url, body);
      alert(res.data);
      setSent(true);
    } catch (err) {
      setMsg(errMsg(err, '인증번호 전송에 실패했습니다.'));
    } finally {
      setBusy(false);
    }
  };

  const save = async (request) => {
    setBusy(true); setMsg('');
    try {
      const res = await request();
      setUserInfo(res.data);
      alert('변경되었습니다.');
      cancel();
    } catch (err) {
      setMsg(errMsg(err, '변경에 실패했습니다.'));
    } finally {
      setBusy(false);
    }
  };

  const emailEdit = (
    <div style={{ flex: 1 }}>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
        <input style={inputStyle} type="email" placeholder="새 이메일" value={draft.email || ''}
          onChange={(e) => set('email', e.target.value)} disabled={sent} />
        <button type="button" style={darkBtn} disabled={busy || !EMAIL_RE.test(draft.email || '')}
          onClick={() => sendCode('/api/email/send', { uemail: draft.email })}>
          {sent ? '재전송' : '인증번호 전송'}
        </button>
      </div>
      {sent && (
        <div style={{ display: 'flex', gap: '8px' }}>
          <input style={inputStyle} placeholder="인증번호 6자리" value={draft.code || ''}
            onChange={(e) => set('code', e.target.value)} />
          <button type="button" style={darkBtn} disabled={busy || !draft.code}
            onClick={() => save(() => axios.post('/api/users/me/email', { uemail: draft.email, code: draft.code }))}>
            인증하고 변경
          </button>
        </div>
      )}
      <div style={{ marginTop: '8px' }}><button type="button" style={smallBtn} onClick={cancel}>취소</button></div>
    </div>
  );

  const phoneEdit = (
    <div style={{ flex: 1 }}>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
        <input style={inputStyle} placeholder="새 휴대폰 번호 (01012345678)" value={draft.phone || ''}
          onChange={(e) => set('phone', e.target.value)} disabled={sent} />
        <button type="button" style={darkBtn} disabled={busy || !PHONE_RE.test(draft.phone || '')}
          onClick={() => sendCode('/api/auth/send-sms', { phone: draft.phone })}>
          {sent ? '재전송' : '인증번호 전송'}
        </button>
      </div>
      {sent && (
        <div style={{ display: 'flex', gap: '8px' }}>
          <input style={inputStyle} placeholder="인증번호 6자리" value={draft.code || ''}
            onChange={(e) => set('code', e.target.value)} />
          <button type="button" style={darkBtn} disabled={busy || !draft.code}
            onClick={() => save(() => axios.post('/api/users/me/phone', { uphone: draft.phone, code: draft.code }))}>
            인증하고 변경
          </button>
        </div>
      )}
      <div style={{ marginTop: '8px' }}><button type="button" style={smallBtn} onClick={cancel}>취소</button></div>
    </div>
  );

  const addressEdit = (
    <div style={{ flex: 1 }}>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
        <input style={inputStyle} readOnly placeholder="우편번호" value={draft.zipcode || ''} />
        <button type="button" style={darkBtn}
          onClick={() => openPostcode(({ zipcode, address }) => setDraft((d) => ({ ...d, zipcode, address })))}>
          주소 검색
        </button>
      </div>
      <input style={{ ...inputStyle, marginBottom: '8px' }} readOnly placeholder="주소 검색 후 선택해주세요" value={draft.address || ''} />
      <input style={inputStyle} placeholder="상세 주소 (동·호수 등)" maxLength={100} value={draft.detail || ''}
        onChange={(e) => set('detail', e.target.value)} />
      <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
        <button type="button" style={darkBtn} disabled={busy || !draft.zipcode || !draft.address}
          onClick={() => save(() => axios.put('/api/users/me/address', {
            uzipcode: draft.zipcode, uaddress: draft.address, udetail: draft.detail || ''
          }))}>
          저장
        </button>
        <button type="button" style={smallBtn} onClick={cancel}>취소</button>
      </div>
    </div>
  );

  const addressText = userInfo.uaddress
    ? `(${userInfo.uzipcode}) ${userInfo.uaddress} ${userInfo.udetail || ''}`
    : '미등록';

  return (
    <div className="card-section form-container" style={{ maxWidth: '640px', margin: '40px auto' }}>
      <h2 className="section-title" style={{ textAlign: 'center', marginBottom: '10px' }}>👤 마이페이지</h2>

      <div style={row}>
        <div style={labelStyle}>아이디</div>
        <div style={valueStyle}>{userInfo.unm}<span style={hint}>변경 불가</span></div>
      </div>
      <div style={row}>
        <div style={labelStyle}>이름</div>
        <div style={valueStyle}>{userInfo.uname || '미등록'}<span style={hint}>변경 불가</span></div>
      </div>
      <div style={row}>
        <div style={labelStyle}>생년월일</div>
        <div style={valueStyle}>{formatBirth(userInfo.ubirth) || '미등록'}<span style={hint}>변경 불가</span></div>
      </div>

      <div style={row}>
        <div style={labelStyle}>이메일</div>
        {editing === 'email' ? emailEdit : (
          <>
            <div style={valueStyle}>{userInfo.uemail}</div>
            <button type="button" style={smallBtn} onClick={() => start('email')}>변경</button>
          </>
        )}
      </div>

      <div style={row}>
        <div style={labelStyle}>휴대폰</div>
        {editing === 'phone' ? phoneEdit : (
          <>
            <div style={valueStyle}>{formatPhone(userInfo.uphone) || '미등록'}</div>
            <button type="button" style={smallBtn} onClick={() => start('phone')}>변경</button>
          </>
        )}
      </div>

      <div style={row}>
        <div style={labelStyle}>주소</div>
        {editing === 'address' ? addressEdit : (
          <>
            <div style={valueStyle}>{addressText}</div>
            <button type="button" style={smallBtn}
              onClick={() => start('address', {
                zipcode: userInfo.uzipcode || '', address: userInfo.uaddress || '', detail: userInfo.udetail || ''
              })}>
              변경
            </button>
          </>
        )}
      </div>

      <div style={{ ...row, borderBottom: editing === 'password' ? 'none' : row.borderBottom }}>
        <div style={labelStyle}>비밀번호</div>
        <div style={valueStyle}>••••••••</div>
        <button type="button" style={smallBtn} onClick={() => (editing === 'password' ? cancel() : start('password'))}>
          {editing === 'password' ? '닫기' : '변경'}
        </button>
      </div>
      {editing === 'password' && <ChangePasswordForm />}

      {msg && <p style={{ color: '#dc3545', fontSize: '12px', marginTop: '12px' }}>{msg}</p>}

      <button className="btn btn-primary" style={{ marginTop: '24px' }} onClick={() => setCurrentView('shop')}>
        쇼핑하러 가기
      </button>
    </div>
  );
}