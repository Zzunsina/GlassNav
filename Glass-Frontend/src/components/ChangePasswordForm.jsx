import { useState } from 'react';
import axios from 'axios';

const PW_REGEX = /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,20}$/;
const EMPTY = { currentPw: '', newPw: '', confirmPw: '' };

export default function ChangePasswordForm() {
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!PW_REGEX.test(form.newPw)) {
      setMsg('새 비밀번호는 영문, 숫자, 특수문자(!@#$%^&*) 포함 8~20자리로 입력해주세요.');
      return;
    }
    if (form.newPw !== form.confirmPw) {
      setMsg('새 비밀번호가 일치하지 않습니다.');
      return;
    }
    if (form.currentPw === form.newPw) {
      setMsg('현재 비밀번호와 다른 비밀번호를 입력해주세요.');
      return;
    }
    setSaving(true);
    try {
      const res = await axios.post('/api/users/change-password', {
        currentPw: form.currentPw,
        newPw: form.newPw
      });
      alert(res.data);
      setForm(EMPTY);
      setMsg('');
    } catch (err) {
      const d = err.response?.data;
      setMsg(typeof d === 'string' ? d : '비밀번호 변경에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card-section form-container" style={{ maxWidth: '400px', margin: '30px auto' }}>
      <h3 className="section-title" style={{ textAlign: 'center', marginBottom: '20px' }}>비밀번호 변경</h3>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>현재 비밀번호</label>
          <input type="password" name="currentPw" value={form.currentPw} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label>새 비밀번호</label>
          <input type="password" name="newPw" value={form.newPw} onChange={handleChange} required
            placeholder="영문, 숫자, 특수문자 포함 8~20자리" />
        </div>
        <div className="form-group">
          <label>새 비밀번호 확인</label>
          <input type="password" name="confirmPw" value={form.confirmPw} onChange={handleChange} required />
        </div>
        {msg && <p style={{ color: '#dc3545', fontSize: '12px', marginTop: '4px' }}>{msg}</p>}
        <button
          type="submit"
          disabled={saving}
          style={{ width: '100%', marginTop: '16px', backgroundColor: '#111', color: '#fff', border: 'none', padding: '14px', fontWeight: 'bold', cursor: 'pointer' }}
        >
          {saving ? '변경 중...' : '비밀번호 변경'}
        </button>
      </form>
    </div>
  );
}