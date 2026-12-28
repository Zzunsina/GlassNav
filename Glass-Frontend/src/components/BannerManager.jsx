import { useEffect, useState } from 'react';
import axios from 'axios';
import { imgUrl } from '../utils/imgUrl';

const EMPTY = { bimg: '', btitle: '', bsub: '', bcta: 'SHOP', baction: 'collection' };

const box = { border: '1px solid #eaeaea', borderRadius: '12px', padding: '16px', marginBottom: '16px', background: '#fff' };
const inp = { padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', width: '100%', boxSizing: 'border-box' };
const smallBtn = { padding: '8px 14px', border: '1px solid #dee2e6', background: '#f1f3f5', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' };

export default function BannerManager() {
  const [banners, setBanners] = useState([]);
  const [draft, setDraft] = useState(EMPTY);

  const load = () =>
    axios.get('/api/banners').then((r) => setBanners(r.data))
      .catch((e) => alert('배너를 불러오지 못했습니다: ' + e.message));

  useEffect(() => { load(); }, []);

  // 이미지 한 장 업로드 → 저장된 경로 반환
  const upload = async (file) => {
    if (!file) return null;
    const fd = new FormData();
    fd.append('files', file);
    try {
      const res = await axios.post('/api/upload', fd);
      return res.data[0];
    } catch (e) {
      alert('이미지 업로드 실패: ' + (e.response?.data || e.message));
      return null;
    }
  };

  const edit = (i, field, value) =>
    setBanners((list) => list.map((b, k) => (k === i ? { ...b, [field]: value } : b)));

  const replaceImage = async (i, file) => {
    const path = await upload(file);
    if (path) edit(i, 'bimg', path);
  };

  const save = (b) =>
    axios.put(`/api/banners/${b.bid}`, b)
      .then((r) => { alert(r.data); load(); })
      .catch((e) => alert('저장 실패: ' + (e.response?.data || e.message)));

  const remove = (b) => {
    if (!window.confirm('이 배너를 삭제할까요?')) return;
    axios.delete(`/api/banners/${b.bid}`).then(load)
      .catch((e) => alert('삭제 실패: ' + (e.response?.data || e.message)));
  };

  // 순서 변경: 목록을 다시 배치하고 1, 2, 3... 순서를 저장
  const reorder = async (from, to) => {
    if (to < 0 || to >= banners.length) return;
    const list = [...banners];
    const [picked] = list.splice(from, 1);
    list.splice(to, 0, picked);
    await Promise.all(list.map((b, k) => axios.put(`/api/banners/${b.bid}`, { ...b, bsort: k + 1 })));
    load();
  };

  const add = () => {
    if (!draft.bimg) { alert('이미지를 먼저 선택해 주세요.'); return; }
    axios.post('/api/banners', { ...draft, bsort: banners.length + 1 })
      .then(() => { setDraft(EMPTY); load(); })
      .catch((e) => alert('등록 실패: ' + (e.response?.data || e.message)));
  };

  const preview = (src) => (
    <div style={{ aspectRatio: '16 / 6', background: '#ededed', borderRadius: '8px', overflow: 'hidden', marginBottom: '10px' }}>
      {src && <img src={imgUrl(src)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
    </div>
  );

  const fields = (b, set) => (
    <div style={{ display: 'grid', gap: '8px' }}>
      <input style={inp} placeholder="큰 문구 (예: NEW COLLECTION)" value={b.btitle || ''} onChange={(e) => set('btitle', e.target.value)} />
      <input style={inp} placeholder="작은 문구" value={b.bsub || ''} onChange={(e) => set('bsub', e.target.value)} />
      <div style={{ display: 'flex', gap: '8px' }}>
        <input style={inp} placeholder="버튼 글자 (비우면 버튼 없음)" value={b.bcta || ''} onChange={(e) => set('bcta', e.target.value)} />
        <select style={inp} value={b.baction || 'collection'} onChange={(e) => set('baction', e.target.value)}>
          <option value="collection">버튼 → 상품 목록으로 이동</option>
          <option value="fitting">버튼 → 가상 피팅존 열기</option>
        </select>
      </div>
    </div>
  );

  return (
    <div style={{ maxWidth: '760px', margin: '30px auto', padding: '0 16px' }}>
      <h2 className="section-title" style={{ textAlign: 'center' }}>메인 배너 관리</h2>
      <p style={{ textAlign: 'center', color: '#888', fontSize: '13px', marginBottom: '24px' }}>
        권장 이미지: 가로로 긴 1600×600px, 500KB 이하 · 배너가 하나도 없으면 기본 슬라이드가 보여요.
      </p>

      {banners.map((b, i) => (
        <div key={b.bid} style={box}>
          {preview(b.bimg)}
          <input type="file" accept="image/*" onChange={(e) => { replaceImage(i, e.target.files[0]); e.target.value = ''; }} style={{ marginBottom: '10px' }} />
          {fields(b, (field, value) => edit(i, field, value))}
          <div style={{ display: 'flex', gap: '8px', marginTop: '12px', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button type="button" style={smallBtn} disabled={i === 0} onClick={() => reorder(i, i - 1)}>◀ 앞으로</button>
              <button type="button" style={smallBtn} disabled={i === banners.length - 1} onClick={() => reorder(i, i + 1)}>뒤로 ▶</button>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button type="button" className="btn btn-primary" style={{ width: 'auto' }} onClick={() => save(b)}>저장</button>
              <button type="button" className="btn btn-danger" style={{ width: 'auto' }} onClick={() => remove(b)}>삭제</button>
            </div>
          </div>
        </div>
      ))}

      <div style={{ ...box, background: '#fafafa' }}>
        <h4 style={{ marginBottom: '10px' }}>새 배너 추가</h4>
        {preview(draft.bimg)}
        <input type="file" accept="image/*" style={{ marginBottom: '10px' }}
          onChange={async (e) => { const p = await upload(e.target.files[0]); if (p) setDraft((d) => ({ ...d, bimg: p })); e.target.value = ''; }} />
        {fields(draft, (field, value) => setDraft((d) => ({ ...d, [field]: value })))}
        <button type="button" className="btn btn-success" style={{ marginTop: '12px' }} onClick={add}>배너 추가</button>
      </div>
    </div>
  );
}