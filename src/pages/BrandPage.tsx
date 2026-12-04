import { useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { loadCaliber, loadCatalog, TYPE_LABEL } from '../lib/loadCaliber';
import { useAsync } from '../lib/useAsync';
import { BrandLogo } from '../components/BrandLogo';
import { CaliberCard } from '../components/CaliberCard';
import { WatchCard } from '../components/WatchCard';
import type { CaliberIndexEntry } from '../types/caliber';

/** 一款機芯：機芯卡片＋下方使用此機芯的錶款 */
function CaliberSection({ entry }: { entry: CaliberIndexEntry }) {
  const { data } = useAsync(() => loadCaliber(entry.id), [entry.id]);
  const watches = data?.watches ?? [];
  return (
    <section className="caliber-section">
      <CaliberCard entry={entry} />
      {watches.length > 0 && (
        <div className="watch-strip">
          <h3>使用此機芯的錶款</h3>
          <div className="watch-grid">
            {watches.map((w) => (
              <WatchCard key={`${w.brand}-${w.name}-${w.reference ?? ''}`} watch={w} compact />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function BrandPage() {
  const { brandId = '' } = useParams();
  const { data, error, loading } = useAsync(loadCatalog, []);
  const [params, setParams] = useSearchParams();
  const type = params.get('type') ?? '';

  const brand = data?.brands.find((b) => b.id === brandId);
  const all = (data?.calibers ?? []).filter((c) => c.brand === brandId);
  const calibers = all.filter((c) => !type || c.type === type);

  useEffect(() => {
    if (brand) document.title = `${brand.name}｜機芯資料庫`;
  }, [brand]);

  if (loading) return <div className="page-message">載入中…</div>;
  if (error) return <div className="page-message">無法載入清單：{error.message}</div>;
  if (!brand)
    return (
      <div className="page-message">
        <p>找不到品牌「{brandId}」。</p>
        <Link to="/">← 回到品牌列表</Link>
      </div>
    );

  return (
    <div className="home">
      <nav className="breadcrumb">
        <Link to="/">機芯資料庫</Link> › {brand.name}
      </nav>
      <header className="brand-header">
        <BrandLogo brand={brand} size="lg" />
        <div>
          <h1>
            {brand.name}
            {brand.nameZh && <small>{brand.nameZh}</small>}
          </h1>
          <p className="sub">{[brand.country, brand.founded && `${brand.founded} 年創立`].filter(Boolean).join(' · ')}</p>
          {brand.description && <p className="brand-desc">{brand.description}</p>}
          {brand.logoCredit && (
            <p className="credit">
              標誌：
              <a href={brand.logoCredit.url} target="_blank" rel="noreferrer">
                Wikimedia Commons
              </a>
              （{brand.logoCredit.license}）。商標權屬於 {brand.name}。
            </p>
          )}
        </div>
      </header>

      <section className="filters" aria-label="篩選">
        <div className="segmented" role="group" aria-label="類型">
          {[['', '全部'], ...Object.entries(TYPE_LABEL)].map(([v, label]) => (
            <button
              key={v}
              className={type === v ? 'on' : ''}
              aria-pressed={type === v}
              onClick={() => {
                const next = new URLSearchParams(params);
                if (v) next.set('type', v);
                else next.delete('type');
                setParams(next, { replace: true });
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="count">共 {calibers.length} 款機芯</span>
      </section>

      <div className="caliber-sections">
        {calibers.map((c) => (
          <CaliberSection key={c.id} entry={c} />
        ))}
      </div>
      {calibers.length === 0 && <p className="page-message">這個品牌目前沒有符合條件的機芯。</p>}
    </div>
  );
}
