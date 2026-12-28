export default function Navbar({ currentView, setCurrentView, loggedInUser, isAdmin, cartItems, handleLogout, goToCart, goToMyPage, goToOrders }) {
  return (
    <div className="navbar">
      {/* 좌측 메뉴 */}
      <div className="minimal-nav">
        <button className={`nav-link-text ${currentView === 'shop' ? 'active' : ''}`} onClick={() => setCurrentView('shop')}>
          SHOP
        </button>

        <button className={`nav-link-text ${currentView === 'about' ? 'active' : ''}`} onClick={() => setCurrentView('about')}>
          ABOUT US
        </button>

        {isAdmin && (
          <>
            <button className={`nav-link-text ${currentView === 'addGlass' ? 'active' : ''}`} onClick={() => setCurrentView('addGlass')}>
              ADD GLASS
            </button>
            <button className={`nav-link-text ${currentView === 'manageGlasses' ? 'active' : ''}`} onClick={() => setCurrentView('manageGlasses')}>
              MANAGE
            </button>
            <button className={`nav-link-text ${currentView === 'banners' ? 'active' : ''}`} onClick={() => setCurrentView('banners')}>
              BANNER
            </button>
          </>
        )}
      </div>

      {/* 중앙 Brilton 로고 */}
      <div className="nav-logo" onClick={() => setCurrentView('shop')}>
        BRILTON
      </div>

      {/* 우측 메뉴 */}
      <div className="minimal-nav">
        {loggedInUser ? (
          <>
            {!isAdmin && (
              <>
                <button className={`nav-link-text ${currentView === 'cart' ? 'active' : ''}`} onClick={goToCart}>
                  BAG({cartItems.length})
                </button>
                <button className={`nav-link-text ${currentView === 'mypage' ? 'active' : ''}`} onClick={goToMyPage}>
                  MY PAGE
                </button>
                <button className={`nav-link-text ${currentView === 'orders' ? 'active' : ''}`} onClick={goToOrders}>
                  ORDERS
                </button>
              </>
            )}
            <button className="nav-link-text" onClick={handleLogout} style={{ color: '#dc3545' }}>
              LOGOUT
            </button>
          </>
        ) : (
          <>
            <button className={`nav-link-text ${currentView === 'login' ? 'active' : ''}`} onClick={() => setCurrentView('login')}>
              LOGIN
            </button>
            <button className={`nav-link-text ${currentView === 'signup' ? 'active' : ''}`} onClick={() => setCurrentView('signup')}>
              SIGNUP
            </button>
          </>
        )}
      </div>
    </div>
  );
}