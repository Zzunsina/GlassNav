import { useState } from 'react';
import { RECOMMEND } from '../utils/faceShape';
import { firstImg } from '../utils/imgUrl';
import FittingStage from './FittingStage';

export default function ShopView({
  selectedImage, handleImageUpload, selectedGlass, setSelectedGlass,
  glasses, searchTerm, setSearchTerm, sortBy, setSortBy, addToCart,
  onSelectGlass
}) {
  const [faceShape, setFaceShape] = useState(null);
  const picks = faceShape
    ? glasses
      .filter((g) => RECOMMEND[faceShape.type].includes(g.gshape))
      .sort((a, b) => RECOMMEND[faceShape.type].indexOf(a.gshape) - RECOMMEND[faceShape.type].indexOf(b.gshape))
    : [];
  return (
    <div>
      <div className="fitting-box">
        <h3>가상 피팅 스튜디오</h3>
        {!selectedImage ? (
          <p style={{ color: '#6c757d', margin: '10px 0' }}>얼굴 사진을 업로드하여 안경을 미리 써보세요!</p>
        ) : (
          <p style={{ color: '#28a745', fontWeight: 'bold', margin: '10px 0' }}>얼굴 사진 준비 완료! 아래 안경을 클릭해 보세요.</p>
        )}

        <div className="custom-file-upload">
          <input
            type="file"
            id="face-upload"
            accept="image/*"
            onChange={handleImageUpload}
            style={{ display: 'none' }}
          />
          <label htmlFor="face-upload" className="file-upload-btn">
            UPLOAD PHOTO
          </label>
        </div>

        {selectedImage && (
          <FittingStage
            faceSrc={selectedImage}
            glassSrc={selectedGlass ? firstImg(selectedGlass.gimg) : null}
            frameMm={selectedGlass?.gwidth}
            onFaceShape={setFaceShape}
          />
        )}
        {selectedGlass && (
          <div className="fit-model">
            <span>NOW FITTING</span>
            {selectedImage && faceShape && (
              <div className="fit-picks">
                <h4>{faceShape.label}에게 추천하는 안경</h4>
                {picks.length === 0 && (
                  <p style={{ fontSize: '13px', color: '#888' }}>
                    추천 형태의 상품이 아직 없어요. 관리 화면에서 상품의 프레임 형태를 지정해 주세요.
                  </p>
                )}
                <div className="fit-picks-row">
                  {picks.map((g) => (
                    <button key={g.gid} type="button" className="fit-pick" onClick={() => setSelectedGlass(g)}>
                      <img src={firstImg(g.gimg)} alt={g.gnm} />
                      <span>{g.gnm}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <strong>{selectedGlass.gnm}</strong>
          </div>
        )}
      </div>

      <div className="search-bar">
        <h2 className="section-title" style={{ margin: 0 }}>안경 컬렉션</h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input type="text" placeholder="안경 이름 검색..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="input-text" />
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="select-box">
            <option value="latest">최신 등록순</option>
            <option value="lowPrice">낮은 가격순</option>
            <option value="highPrice">높은 가격순</option>
          </select>
        </div>
      </div>

      <div className="product-grid">
        {glasses
          .filter(item => item.gnm.toLowerCase().includes(searchTerm.toLowerCase()))
          .sort((a, b) => {
            if (sortBy === 'lowPrice') return a.gpr - b.gpr;
            if (sortBy === 'highPrice') return b.gpr - a.gpr;
            return b.gid - a.gid;
          })
          .map(item => (
            <div key={item.gid} className={`product-card ${selectedGlass?.gid === item.gid ? 'selected' : ''}`}>
              <div onClick={() => onSelectGlass(item)} style={{ cursor: 'pointer' }}>
                <img src={firstImg(item.gimg)} alt={item.gnm} />
                <h4>{item.gnm}</h4>
                <p className="price">{item.gpr.toLocaleString()}원</p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <button className={`btn ${selectedGlass?.gid === item.gid ? 'btn-success' : 'btn-primary'}`} onClick={() => setSelectedGlass(item)}>
                  {selectedGlass?.gid === item.gid ? 'FITTING NOW' : 'VIRTUAL FIT'}
                </button>
                <button className="btn btn-warning" onClick={() => addToCart(item)}>ADD CART</button>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}