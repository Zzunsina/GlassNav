import { calcFrameWidth } from './utils/frameSize';
import { useState, useEffect } from 'react';
import { loadTossPayments, ANONYMOUS } from '@tosspayments/tosspayments-sdk';
import axios from 'axios';
import './App.css';
import BannerManager from './components/BannerManager';

import FindIdView from './components/FindIdView';
import FindPasswordView from './components/FindPasswordView';
import Navbar from './components/Navbar';
import ShopView from './components/ShopView';
import CartView from './components/CartView';
import CheckoutView from './components/CheckoutView';
import OrdersView from './components/OrdersView';
import ManageGlasses from './components/ManageGlasses';
import AddGlassView from './components/AddGlassView';
import MyPageView from './components/MyPageView';
import LoginView from './components/LoginView';
import SignupView from './components/SignupView';
import ProductDetailView from './components/ProductDetailView';
import Footer from './components/Footer';
import AboutView from './components/AboutView';

const SESSION_MS = 30 * 60 * 1000; // 30분

const readSession = () => {
  try { return JSON.parse(sessionStorage.getItem('session') || 'null'); } catch { return null; }
};

const loadSession = () => {
  const s = readSession();
  if (!s || !s.unm || !s.token || Date.now() > s.expiresAt) {
    sessionStorage.removeItem('session');
    return null;
  }
  return s.unm;
};

const loadRole = () => readSession()?.role ?? null;

// 활동할 때마다 만료 시각만 연장하고 토큰·권한은 유지
const saveSession = (unm, extra = {}) => {
  const prev = readSession() || {};
  sessionStorage.setItem('session', JSON.stringify({ ...prev, ...extra, unm, expiresAt: Date.now() + SESSION_MS }));
};

// 모든 axios 요청에 토큰 자동 첨부
axios.interceptors.request.use((config) => {
  const s = readSession();
  if (s?.token) config.headers.Authorization = `Bearer ${s.token}`;
  return config;
});

// 토큰이 만료되었거나 무효하면 로그아웃 처리
axios.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && readSession()) {
      sessionStorage.removeItem('session');
      alert('로그인이 만료되었습니다. 다시 로그인해 주세요.');
      window.location.reload();
    }
    return Promise.reject(err);
  }
);

const MAX_GLASS_IMAGES = 10;
const getImageList = (str) => (str ? str.split(',').map((s) => s.trim()).filter(Boolean) : []);


function App() {
  const [currentView, setCurrentView] = useState('shop');


  // 🌟 로그인 유저 및 관리자 로그인 모드 상태 선언
  const [loggedInUser, setLoggedInUser] = useState(loadSession);
  const [userRole, setUserRole] = useState(loadRole);
  const isAdmin = userRole === 'ADMIN';
  const [isAdminLogin, setIsAdminLogin] = useState(false);

  const [glasses, setGlasses] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedGlass, setSelectedGlass] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('latest');

  const [signupData, setSignupData] = useState({ unm: '', upw: '', uemail: '' });
  const [loginData, setLoginData] = useState({ unm: '', upw: '' });
  const [newGlassData, setNewGlassData] = useState({ gnm: '', gpr: '', gimg: '', gdesc: '', gmaterial: '', gshape: '', gwidth: '', glens: '', gbridge: '', gtemple: '' });
  const [editingGlassId, setEditingGlassId] = useState(null);
  const [shippingInfo, setShippingInfo] = useState({ oreceiver: '', ophone: '', ozipcode: '', oaddress: '', odetail: '', omemo: '' });

  const [userInfo, setUserInfo] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [orderItems, setOrderItems] = useState([]);
  const [detailGlass, setDetailGlass] = useState(null);
  const [payResult, setPayResult] = useState(null);   // { status: 'loading'|'success'|'fail', message }

  useEffect(() => {
    if (!loggedInUser) return;

    let last = 0;
    const onActivity = () => {
      const now = Date.now();
      if (now - last > 5000) {            // 5초에 한 번만 갱신
        last = now;
        try { saveSession(loggedInUser); } catch { }   // expiresAt을 지금 + 30분으로 연장
      }
    };
    const events = ['click', 'keydown', 'mousemove', 'touchstart', 'scroll'];
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));

    const timer = setInterval(() => {
      let exp = 0;
      try { exp = JSON.parse(sessionStorage.getItem('session') || '{}').expiresAt || 0; } catch { }
      if (!exp || Date.now() > exp) {
        sessionStorage.removeItem('session');
        setLoggedInUser(null);
        setUserRole(null);
        setUserInfo(null);
        setCartItems([]);
        setOrderItems([]);
        alert('로그인 시간이 만료되었습니다. 다시 로그인해 주세요.');
        setCurrentView('login');
      }
    }, 30000);

    return () => {
      events.forEach((e) => window.removeEventListener(e, onActivity));
      clearInterval(timer);
    };
  }, [loggedInUser]);

  const openDetail = (glass) => {
    setDetailGlass(glass);
    setCurrentView('detail');
    window.scrollTo(0, 0);
  };


  const fetchGlasses = () => {
    axios.get('/api/glasses')
      .then(res => setGlasses(res.data))
      .catch(err => console.error('안경 데이터 불러오기 실패:', err));
  };

  useEffect(() => { fetchGlasses(); }, []);

    // 결제 화면에 들어오면 회원 정보(이름·전화·주소)를 배송지에 미리 채운다 (이후 직접 수정 가능)
  useEffect(() => {
    if (currentView !== 'checkout' || !loggedInUser) return;
    axios.get(`/api/users/${loggedInUser}`)
      .then(({ data: u }) => {
        const d = (u.uphone || '').replace(/\D/g, '');
        const phone = d.length === 11 ? `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`
          : d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : '';
        setShippingInfo((prev) => ({
          ...prev,
          oreceiver: u.uname || prev.oreceiver,
          ophone: phone || prev.ophone,
          ozipcode: u.uzipcode || prev.ozipcode,
          oaddress: u.uaddress || prev.oaddress,
          odetail: u.uaddress ? (u.udetail || '') : prev.odetail,
        }));
      })
      .catch(() => { });   // 불러오지 못해도 직접 입력할 수 있다
  }, [currentView, loggedInUser]);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const paymentKey = p.get('paymentKey');
    const orderId = p.get('orderId');
    const amount = p.get('amount');
    const code = p.get('code');
    const message = p.get('message');

    if (paymentKey && orderId && amount) {
      window.history.replaceState({}, '', '/');   // 새로고침해도 중복 승인되지 않게 주소부터 정리
      setPayResult({ status: 'loading' });
      setCurrentView('paymentResult');
      axios.post('/api/payments/confirm', { paymentKey, orderId, amount })
        .then((res) => { setPayResult({ status: 'success', message: res.data }); setCartItems([]); })
        .catch((err) => setPayResult({ status: 'fail', message: String(err.response?.data || err.message) }));
    } else if (code && message) {
      window.history.replaceState({}, '', '/');
      setPayResult({ status: 'fail', message });
      setCurrentView('paymentResult');
    }
  }, []);

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedImage(URL.createObjectURL(file));
      setSelectedGlass(null);
    }
  };

  // 이미지 추가: 기존 이미지 "뒤에" 이어 붙임
  const handleGlassImageUpload = (e) => {
    const files = Array.from(e.target.files);
    e.target.value = '';
    if (files.length === 0) return;

    if (getImageList(newGlassData.gimg).length + files.length > MAX_GLASS_IMAGES) {
      alert(`이미지는 최대 ${MAX_GLASS_IMAGES}장까지 등록할 수 있습니다.`);
      return;
    }

    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));

    axios.post('/api/upload', formData)
      .then((res) => {
        setNewGlassData((prev) => ({
          ...prev,
          gimg: [...getImageList(prev.gimg), ...res.data].join(',')
        }));
      })
      .catch((err) => alert('이미지 업로드 실패: ' + (err.response?.data || err.message)));
  };

  // 이미지 한 장 삭제
  const removeGlassImage = (idx) => {
    setNewGlassData((prev) => ({
      ...prev,
      gimg: getImageList(prev.gimg).filter((_, i) => i !== idx).join(',')
    }));
  };

  // 이미지 순서 변경 (from 위치의 이미지를 to 위치로 이동)
  const moveGlassImage = (from, to) => {
    if (from === to || to < 0) return;
    setNewGlassData((prev) => {
      const list = getImageList(prev.gimg);
      if (to >= list.length) return prev;
      const [picked] = list.splice(from, 1);
      list.splice(to, 0, picked);
      return { ...prev, gimg: list.join(',') };
    });
  };

  const handleLogout = () => {
    sessionStorage.removeItem('session');  // 'loggedInUser' 대신
    setLoggedInUser(null);
    setUserRole(null);
    setUserInfo(null);
    setCartItems([]);
    setOrderItems([]);
    alert('로그아웃 되었습니다.');
    setCurrentView('shop');
  };

  const goToCart = () => {
    if (!loggedInUser) return;
    axios.get(`/api/cart/${loggedInUser}`)
      .then(res => { setCartItems(res.data); setCurrentView('cart'); })
      .catch(err => alert('장바구니 불러오기 실패: ' + err.message));
  };

  const goToMyPage = () => {
    if (!loggedInUser) return;
    axios.get(`/api/users/${loggedInUser}`)
      .then(res => { setUserInfo(res.data); setCurrentView('mypage'); })
      .catch(err => alert('회원 정보 불러오기 실패: ' + err.message));
  };

  const goToOrders = () => {
    if (!loggedInUser) return;
    axios.get(`/api/orders/${loggedInUser}`)
      .then(res => { setOrderItems(res.data); setCurrentView('orders'); })
      .catch(err => alert('주문 내역 불러오기 실패: ' + err.message));
  };

  const addToCart = (glass) => {
    if (!loggedInUser) {
      alert('로그인이 필요합니다.');
      setCurrentView('login');
      return;
    }
    axios.post('/api/cart', { unm: loggedInUser, gid: glass.gid })
      .then(res => alert(res.data))
      .catch(err => alert('장바구니 담기 실패: ' + err.message));
  };

  return (
    <div className="app-container" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar
        currentView={currentView}
        setCurrentView={setCurrentView}
        loggedInUser={loggedInUser}
        isAdmin={isAdmin}
        cartItems={cartItems}
        handleLogout={handleLogout}
        goToCart={goToCart}
        goToMyPage={goToMyPage}
        goToOrders={goToOrders}
      />

      <div style={{ flex: 1 }}>
        {currentView === 'shop' && (
          <ShopView
            selectedImage={selectedImage}
            handleImageUpload={handleImageUpload}
            selectedGlass={selectedGlass}
            setSelectedGlass={setSelectedGlass}
            glasses={glasses}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            sortBy={sortBy}
            setSortBy={setSortBy}
            addToCart={addToCart}
            onSelectGlass={openDetail}
          />
        )}

        {currentView === 'about' && <AboutView setCurrentView={setCurrentView} />}

        {currentView === 'cart' && (
          <CartView
            cartItems={cartItems}
            glasses={glasses}
            deleteCartItem={(cid) => axios.delete(`/api/cart/${cid}`).then(() => goToCart())}
            setCurrentView={setCurrentView}
          />
        )}

        {currentView === 'checkout' && (
          <CheckoutView
            shippingInfo={shippingInfo}
            setShippingInfo={setShippingInfo}
            cartItems={cartItems}
            glasses={glasses}
            handleShippingChange={(e) => setShippingInfo({ ...shippingInfo, [e.target.name]: e.target.value })}
            handleFinalCheckout={async (e) => {
              e.preventDefault();
              if (cartItems.length === 0) return;
              try {
                const { data } = await axios.post(`/api/payments/ready/${loggedInUser}`, shippingInfo);
                const toss = await loadTossPayments(import.meta.env.VITE_TOSS_CLIENT_KEY);
                const payment = toss.payment({ customerKey: ANONYMOUS });
                await payment.requestPayment({
                  method: 'CARD',
                  amount: { currency: 'KRW', value: data.amount },
                  orderId: data.ono,
                  orderName: data.orderName,
                  successUrl: `${window.location.origin}/`,
                  failUrl: `${window.location.origin}/`,
                  customerName: shippingInfo.oreceiver
                });
              } catch (err) {
                if (err?.code === 'USER_CANCEL') return;   // 결제창을 닫은 경우
                alert('결제를 시작하지 못했습니다: ' + (err.response?.data || err.message));
              }
            }}
            setCurrentView={setCurrentView}
          />
        )}

        {currentView === 'orders' && (
          <OrdersView
            orderItems={orderItems}
            glasses={glasses}
            handleCancelOrder={(oid) => {
              if (!window.confirm('정말 주문을 취소하시겠습니까?\n결제하신 금액이 환불됩니다.')) return;
              axios.post(`/api/payments/cancel/${oid}`, null, { params: { unm: loggedInUser } })
                .then(res => { alert(res.data); goToOrders(); })
                .catch(err => alert('주문 취소 실패: ' + (err.response?.data || err.message)));
            }}
            setCurrentView={setCurrentView}
          />
        )}

        {currentView === 'manageGlasses' && (
          <ManageGlasses
            glasses={glasses}
            startEditGlass={(glass) => {
              setEditingGlassId(glass.gid);
              setNewGlassData({
                gnm: glass.gnm, gpr: glass.gpr, gimg: glass.gimg ?? '',
                gdesc: glass.gdesc ?? '', gmaterial: glass.gmaterial ?? '',
                gshape: glass.gshape ?? '', gwidth: glass.gwidth ?? '',
                glens: glass.glens ?? '', gbridge: glass.gbridge ?? '', gtemple: glass.gtemple ?? ''
              });
              setCurrentView('addGlass');
            }}
            deleteGlass={(gid) => {
              if (!window.confirm('정말 삭제하시겠습니까?')) return;
              axios.delete(`/api/glasses/${gid}`)
                .then(res => { alert(res.data); fetchGlasses(); })
                .catch(err => alert('삭제 실패: ' + (err.response?.data || err.message)));
            }}
            setCurrentView={setCurrentView}
          />
        )}
        {currentView === 'banners' && isAdmin && <BannerManager />}

        {currentView === 'addGlass' && (
          <AddGlassView
            editingGlassId={editingGlassId}
            newGlassData={newGlassData}
            handleGlassChange={(e) => setNewGlassData({ ...newGlassData, [e.target.name]: e.target.value })}
            handleGlassSubmit={(e) => {
              e.preventDefault();
              const toNum = (v) => (v === '' || v == null ? null : Number(v));
              const payload = {
                ...newGlassData,
                gpr: Number(newGlassData.gpr),
                glens: toNum(newGlassData.glens),
                gbridge: toNum(newGlassData.gbridge),
                gtemple: toNum(newGlassData.gtemple),
                gwidth: calcFrameWidth(newGlassData.glens, newGlassData.gbridge) ?? toNum(newGlassData.gwidth)
              };
              if (editingGlassId) {
                axios.put(`/api/glasses/${editingGlassId}`, payload)
                  .then(res => {
                    alert(res.data);
                    setEditingGlassId(null);
                    setNewGlassData({ gnm: '', gpr: '', gimg: '', gdesc: '', gmaterial: '', gshape: '', gwidth: '', glens: '', gbridge: '', gtemple: '' }); fetchGlasses();
                    setCurrentView('manageGlasses');
                  });
              } else {
                axios.post('/api/glasses', payload)
                  .then(() => {
                    alert('상품이 등록되었습니다!');
                    setNewGlassData({ gnm: '', gpr: '', gimg: '', gdesc: '', gmaterial: '', gshape: '', gwidth: '', glens: '', gbridge: '', gtemple: '' }); fetchGlasses();
                    setCurrentView('shop');
                  });
              }
            }}
            handleGlassImageUpload={handleGlassImageUpload}
            removeGlassImage={removeGlassImage}
            moveGlassImage={moveGlassImage}
          />
        )}

        {currentView === 'detail' && detailGlass && (
          <ProductDetailView
            glass={detailGlass}
            addToCart={addToCart}
            setCurrentView={setCurrentView}
          />
        )}

        {currentView === 'paymentResult' && payResult && (
          <div className="card-section form-container" style={{ textAlign: 'center' }}>
            <h2 className="section-title">
              {payResult.status === 'loading' ? '결제 확인 중...'
                : payResult.status === 'success' ? '결제가 완료되었습니다' : '결제에 실패했습니다'}
            </h2>
            {payResult.message && <p style={{ margin: '12px 0 24px', color: '#666' }}>{String(payResult.message)}</p>}
            {payResult.status !== 'loading' && (
              <div style={{ display: 'flex', gap: '10px' }}>
                {payResult.status === 'success' && (
                  <button className="btn btn-primary" onClick={goToOrders}>주문 내역 보기</button>
                )}
                <button className="btn btn-secondary" onClick={() => setCurrentView('shop')}>쇼핑 계속하기</button>
              </div>
            )}
          </div>
        )}

        {currentView === 'mypage' && <MyPageView userInfo={userInfo} setUserInfo={setUserInfo} setCurrentView={setCurrentView} />}
        {currentView === 'findId' && <FindIdView setCurrentView={setCurrentView} />}
        {currentView === 'findPassword' && <FindPasswordView setCurrentView={setCurrentView} />}

        {currentView === 'login' && (
          <LoginView
            isAdminLogin={isAdminLogin}
            setIsAdminLogin={setIsAdminLogin}
            loginData={loginData}
            handleLoginChange={(e) => setLoginData({ ...loginData, [e.target.name]: e.target.value })}
            handleLoginSubmit={(e) => {
              e.preventDefault();
              axios.post('/api/users/login', loginData)
                .then(res => {
                  if (isAdminLogin && res.data.role !== 'ADMIN') {
                    alert('관리자 계정이 아닙니다.');
                    return;
                  }
                  alert(res.data.message);
                  saveSession(res.data.unm, { token: res.data.token, role: res.data.role });
                  setLoggedInUser(res.data.unm);
                  setUserRole(res.data.role);
                  setLoginData({ unm: '', upw: '' });
                  setCurrentView('shop');
                })
                .catch(err => alert(err.response?.data || '로그인에 실패했습니다.'));
            }}
            setCurrentView={setCurrentView} // 🌟 추가
          />
        )}

        {currentView === 'signup' && (
          <SignupView
            setCurrentView={setCurrentView}
            signupData={signupData}
            handleSignupChange={(e) => setSignupData({ ...signupData, [e.target.name]: e.target.value })}
            handleSignupSubmit={(e) => {
              e.preventDefault();
              axios.post('/api/users/signup', signupData)
                .then(res => {
                  alert(res.data);
                  setSignupData({ unm: '', upw: '', uemail: '' });
                  setCurrentView('login');
                });
            }}
          />
        )}
      </div>

      {/* 🌟 푸터에 관리자 로그인 전환 및 뷰 이동 핸들러 연결 */}
      <Footer setIsAdminLogin={setIsAdminLogin} setCurrentView={setCurrentView} />
    </div>
  );
}

export default App;