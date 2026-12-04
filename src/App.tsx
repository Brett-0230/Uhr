import { lazy, Suspense } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { BrandPage } from './pages/BrandPage';

// 3D 頁面（含 three.js）分開打包，首頁不必下載
const CaliberPage = lazy(() => import('./pages/CaliberPage').then((m) => ({ default: m.CaliberPage })));

// 使用 HashRouter：GitHub Pages 沒有 SPA fallback，hash 路由在任何靜態主機都能直接運作
export default function App() {
  return (
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Suspense fallback={<div className="page-message">載入中…</div>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/brand/:brandId" element={<BrandPage />} />
          <Route path="/caliber/:id" element={<CaliberPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
