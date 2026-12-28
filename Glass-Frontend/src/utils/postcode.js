const POSTCODE_SRC = 'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';

function loadPostcode() {
  return new Promise((resolve, reject) => {
    if (window.daum?.Postcode) { resolve(); return; }
    const exist = document.querySelector(`script[src="${POSTCODE_SRC}"]`);
    if (exist) {
      exist.addEventListener('load', resolve);
      exist.addEventListener('error', reject);
      return;
    }
    const s = document.createElement('script');
    s.src = POSTCODE_SRC;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

// 주소 검색창을 열고, 주소를 고르면 { zipcode, address }를 넘겨준다
export async function openPostcode(onComplete) {
  try {
    await loadPostcode();
  } catch {
    alert('주소 검색을 불러오지 못했습니다. 잠시 후 다시 시도해주세요.');
    return;
  }
  new window.daum.Postcode({
    oncomplete: (data) => onComplete({
      zipcode: data.zonecode,
      address: data.roadAddress || data.jibunAddress
    })
  }).open();
}