import { useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { loadCatalog } from '../lib/loadCaliber';
import { useAsync } from '../lib/useAsync';
import { BrandLogo } from '../components/BrandLogo';
import { CaliberCard } from '../components/CaliberCard';

export function HomePage() {
  const { data, error, loading } = useAsync(loadCatalog, []);
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';

  useEffect(() => {
    document.title = '機芯資料庫｜互動式 3D 手錶機芯';
  }, []);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of data?.calibers ?? []) m.set(c.brand, (m.get(c.brand) ?? 0) + 1);
    return m;
  }, [data]);

  // 搜尋時直接列出符合的機芯（跨品牌）
  const query = q.trim().toLowerCase();
  const brandName = (id: string) => data?.brands.find((b) => b.id === id);
  const matches = query
    ? (data?.calibers ?? []).filter((c) => {
        const b = brandName(c.brand);
        return `${c.name} ${c.manufacturer} ${c.id} ${b?.name ?? ''} ${b?.nameZh ?? ''}`.toLowerCase().includes(query);
      })
    : [];

  return (
    <div className="home">
      <header className="home-header">
        <h1>機芯資料庫</h1>
        <p>選一個品牌，瀏覽它的機芯；用互動 3D 拆解、運轉，看懂每個零件在做什麼。</p>
      </header>

      <section className="filters" aria-label="搜尋">
        <input
          type="search"
          placeholder="搜尋品牌或機芯型號，例如 2824、Seiko…"
          value={q}
          onChange={(e) => {
            const next = new URLSearchParams(params);
            if (e.target.value) next.set('q', e.target.value);
            else next.delete('q');
            setParams(next, { replace: true });
          }}
          aria-label="搜尋品牌或機芯型號"
        />
      </section>

      {loading && <p className="page-message">載入中…</p>}
      {error && <p className="page-message">無法載入清單：{error.message}</p>}

      {data && query && (
        <>
          <p className="count">找到 {matches.length} 款機芯</p>
          <div className="card-grid">
            {matches.map((c) => (
              <CaliberCard key={c.id} entry={c} />
            ))}
          </div>
          {matches.length === 0 && <p className="page-message">沒有符合的機芯。</p>}
        </>
      )}

      {data && !query && (
        <>
          <p className="count">
            共 {data.brands.length} 個品牌、{data.calibers.length} 款機芯
          </p>
          <div className="brand-grid">
            {data.brands.map((b) => (
              <Link key={b.id} to={`/brand/${b.id}`} className="brand-tile">
                <BrandLogo brand={b} />
                <div className="brand-meta">
                  {[b.country, b.founded && `${b.founded} 年創立`].filter(Boolean).join(' · ')}
                </div>
                <div className="brand-count">{counts.get(b.id) ?? 0} 款機芯</div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
