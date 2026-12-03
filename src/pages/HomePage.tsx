import { useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { loadIndex, TYPE_LABEL } from '../lib/loadCaliber';
import { useAsync } from '../lib/useAsync';
import { CaliberCard } from '../components/CaliberCard';

export function HomePage() {
  const { data, error, loading } = useAsync(loadIndex, []);
  // 篩選條件放在網址，方便分享
  const [params, setParams] = useSearchParams();
  const maker = params.get('maker') ?? '';
  const type = params.get('type') ?? '';
  const q = params.get('q') ?? '';

  useEffect(() => {
    document.title = '機芯資料庫｜互動式 3D 手錶機芯';
  }, []);

  const makers = useMemo(() => [...new Set((data ?? []).map((c) => c.manufacturer))].sort(), [data]);
  const filtered = (data ?? []).filter(
    (c) =>
      (!maker || c.manufacturer === maker) &&
      (!type || c.type === type) &&
      (!q || `${c.name} ${c.manufacturer} ${c.id}`.toLowerCase().includes(q.toLowerCase())),
  );

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <div className="home">
      <header className="home-header">
        <h1>機芯資料庫</h1>
        <p>依型號瀏覽手錶機芯，用互動 3D 拆解、運轉，看懂每個零件在做什麼。</p>
      </header>

      <section className="filters" aria-label="篩選">
        <input
          type="search"
          placeholder="搜尋型號…"
          value={q}
          onChange={(e) => update('q', e.target.value)}
          aria-label="搜尋型號"
        />
        <label>
          廠商
          <select value={maker} onChange={(e) => update('maker', e.target.value)}>
            <option value="">全部</option>
            {makers.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <div className="segmented" role="group" aria-label="類型">
          {[['', '全部'], ...Object.entries(TYPE_LABEL)].map(([v, label]) => (
            <button key={v} className={type === v ? 'on' : ''} onClick={() => update('type', v)} aria-pressed={type === v}>
              {label}
            </button>
          ))}
        </div>
      </section>

      {loading && <p className="page-message">載入中…</p>}
      {error && <p className="page-message">無法載入清單：{error.message}</p>}
      {data && (
        <>
          <p className="count">共 {filtered.length} 款機芯</p>
          <div className="card-grid">
            {filtered.map((c) => (
              <CaliberCard key={c.id} entry={c} />
            ))}
          </div>
          {filtered.length === 0 && <p className="page-message">沒有符合條件的機芯。</p>}
        </>
      )}
    </div>
  );
}
