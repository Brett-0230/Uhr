import { useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { loadCatalog, TYPE_LABEL } from '../lib/loadCaliber';
import { useAsync } from '../lib/useAsync';
import { BrandLogo } from '../components/BrandLogo';
import { CaliberCard } from '../components/CaliberCard';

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

      <div className="card-grid">
        {calibers.map((c) => (
          <CaliberCard key={c.id} entry={c} />
        ))}
      </div>
      {calibers.length === 0 && <p className="page-message">這個品牌目前沒有符合條件的機芯。</p>}
    </div>
  );
}
