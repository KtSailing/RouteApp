// src/App.tsx
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { MapPage } from './MapPage';   // ← 元のAppの中身
import { GraphPage } from './GraphPage'; // ← 新しく作ったページ
import './App.css'; // ナビゲーション用のスタイルがあれば

// ナビゲーションバー
const NavBar = () => {
  const location = useLocation();
  const linkStyle = (path: string) => ({
    padding: '10px 20px',
    textDecoration: 'none',
    color: location.pathname === path ? '#2563eb' : '#64748b',
    fontWeight: location.pathname === path ? 'bold' : 'normal',
    borderBottom: location.pathname === path ? '2px solid #2563eb' : 'none'
  });

  return (
    <nav style={{
        height: '50px', 
        background: 'white', 
        borderBottom: '1px solid #e2e8f0', 
        display: 'flex', 
        alignItems: 'center', 
        padding: '0 20px',
        position: 'fixed',
        top: 0, left: 0, right: 0,
        zIndex: 1000
    }}>
      <div style={{ marginRight: '30px', fontWeight: 'bold', fontSize: '1.2rem' }}>RouteApp</div>
      <Link to="/" style={linkStyle('/')}>地図モード</Link>
      <Link to="/graph" style={linkStyle('/graph')}>グラフモード</Link>
    </nav>
  );
};

function App() {
  return (
    <BrowserRouter>
      <NavBar />
      {/* ナビバーの分だけ下げる */}
      <div style={{ paddingTop: '50px', height: 'calc(100vh - 50px)' }}>
        <Routes>
          <Route path="/" element={<MapPage />} />
          <Route path="/graph" element={<GraphPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;