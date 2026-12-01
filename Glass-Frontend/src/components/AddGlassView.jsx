import { calcFrameWidth, RIM_MM } from '../utils/frameSize';
import { imgUrl } from '../utils/imgUrl';
import { useState } from 'react';

export default function AddGlassView({
  editingGlassId, newGlassData, handleGlassChange, handleGlassSubmit,
  handleGlassImageUpload, removeGlassImage, moveGlassImage
}) {
  const [dragIdx, setDragIdx] = useState(null);
  const imageList = newGlassData.gimg
    ? newGlassData.gimg.split(',').map((s) => s.trim()).filter(Boolean)
    : [];
  return (
    <div className="card-section form-container">
      <h2 className="section-title" style={{ textAlign: 'center' }}>{editingGlassId ? '안경 상품 수정' : '새 안경 등록'}</h2>
      <form onSubmit={handleGlassSubmit}>
        <div className="form-group">
          <label>안경 이름</label>
          <input type="text" name="gnm" value={newGlassData.gnm} onChange={handleGlassChange} required />
        </div>
        <div className="form-group">
          <label>가격 (원)</label>
          <input type="number" name="gpr" value={newGlassData.gpr} onChange={handleGlassChange} required />
        </div>
        <div className="form-group">
          <label>소재</label>
          <input
            type="text"
            name="gmaterial"
            value={newGlassData.gmaterial}
            onChange={handleGlassChange}
            list="material-options"
            placeholder="선택하거나 직접 입력하세요 (예: Acetate)"
          />
          <datalist id="material-options">
            <option value="Acetate" />
            <option value="Metal" />
            <option value="Titanium" />
            <option value="Stainless Steel" />
            <option value="Acetate + Metal" />
          </datalist>
        </div>
        <div className="form-group">
          <label>프레임 형태 (얼굴형 추천에 사용돼요)</label>
          <select name="gshape" value={newGlassData.gshape || ''} onChange={handleGlassChange}>
            <option value="">선택 안 함</option>
            <option value="round">Round (원형)</option>
            <option value="oval">Oval (타원)</option>
            <option value="square">Square (사각)</option>
            <option value="wellington">Wellington (웰링턴)</option>
            <option value="halfrim">Half-rim (반무테)</option>
            <option value="oversize">Oversize (오버사이즈)</option>
          </select>
        </div>
        <div className="form-group">
          <label>프레임 사이즈 (mm) · 안경 다리 안쪽의 "52□18-140" 표기</label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input type="number" name="glens" placeholder="렌즈 (예: 52)" value={newGlassData.glens ?? ''} onChange={handleGlassChange} min="30" max="70" />
            <input type="number" name="gbridge" placeholder="브릿지 (예: 18)" value={newGlassData.gbridge ?? ''} onChange={handleGlassChange} min="5" max="30" />
            <input type="number" name="gtemple" placeholder="다리 (예: 140)" value={newGlassData.gtemple ?? ''} onChange={handleGlassChange} min="100" max="160" />
          </div>
          <small style={{ color: '#888' }}>
            {calcFrameWidth(newGlassData.glens, newGlassData.gbridge)
              ? `가상 피팅에 적용될 프레임 폭: 약 ${calcFrameWidth(newGlassData.glens, newGlassData.gbridge)}mm (렌즈×2 + 브릿지 + ${RIM_MM})`
              : '렌즈와 브릿지를 입력하면 가상 피팅 크기가 자동으로 계산돼요.'}
          </small>
        </div>
        <div className="form-group">
          <label>상품 이미지 ({imageList.length}/10) · 첫 번째 사진이 대표 이미지예요. 드래그하거나 화살표로 순서를 바꿀 수 있어요.</label>
          <input type="file" accept="image/*" multiple onChange={handleGlassImageUpload} />

          {imageList.length > 0 && (
            <div style={{ display: 'flex', gap: '12px', marginTop: '14px', flexWrap: 'wrap' }}>
              {imageList.map((src, i) => (
                <div
                  key={src}
                  draggable
                  onDragStart={() => setDragIdx(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null) moveGlassImage(dragIdx, i);
                    setDragIdx(null);
                  }}
                  onDragEnd={() => setDragIdx(null)}
                  style={{ width: '110px', textAlign: 'center', opacity: dragIdx === i ? 0.4 : 1, cursor: 'grab' }}
                >
                  <div style={{
                    position: 'relative', width: '110px', height: '110px', background: '#ededed',
                    borderRadius: '8px', border: i === 0 ? '2px solid #111' : '2px solid transparent'
                  }}>
                    <img src={imgUrl(src)} alt={`이미지 ${i + 1}`} draggable={false}
                      style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: '8px' }} />
                    <span style={{
                      position: 'absolute', top: '4px', left: '4px', background: i === 0 ? '#111' : 'rgba(0,0,0,0.5)',
                      color: '#fff', fontSize: '10px', padding: '2px 6px', borderRadius: '4px'
                    }}>
                      {i === 0 ? '대표' : i + 1}
                    </span>
                    <button type="button" onClick={() => removeGlassImage(i)}
                      style={{
                        position: 'absolute', top: '4px', right: '4px', width: '20px', height: '20px',
                        borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.6)', color: '#fff',
                        cursor: 'pointer', lineHeight: '20px', padding: 0
                      }}>×</button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '6px' }}>
                    <button type="button" disabled={i === 0} onClick={() => moveGlassImage(i, i - 1)}
                      style={{ border: '1px solid #ddd', background: '#fff', borderRadius: '4px', cursor: i === 0 ? 'default' : 'pointer', opacity: i === 0 ? 0.3 : 1 }}>◀</button>
                    <button type="button" disabled={i === imageList.length - 1} onClick={() => moveGlassImage(i, i + 1)}
                      style={{ border: '1px solid #ddd', background: '#fff', borderRadius: '4px', cursor: i === imageList.length - 1 ? 'default' : 'pointer', opacity: i === imageList.length - 1 ? 0.3 : 1 }}>▶</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="form-group">
          <label>설명</label>
          <textarea
            name="gdesc"
            value={newGlassData.gdesc}
            onChange={handleGlassChange}
            rows={12}
            placeholder="상품 설명을 입력하세요"
            style={{
              width: '100%', minHeight: '280px', boxSizing: 'border-box', resize: 'vertical',
              fontFamily: 'inherit', fontSize: '14px', lineHeight: 1.7, padding: '12px'
            }}
          />
        </div>
        <button className={`btn ${editingGlassId ? 'btn-warning' : 'btn-primary'}`} type="submit">
          {editingGlassId ? '수정 완료' : '등록 완료'}
        </button>
      </form>
    </div>
  )
}