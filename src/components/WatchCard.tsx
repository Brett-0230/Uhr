import type { Watch } from '../types/caliber';
import { assetUrl } from '../lib/loadCaliber';

/** 沒有照片時的通用手錶示意圖 */
function WatchPlaceholder() {
  return (
    <svg viewBox="0 0 120 120" className="watch-placeholder" aria-hidden>
      <rect x="44" y="4" width="32" height="26" rx="4" className="strap" />
      <rect x="44" y="90" width="32" height="26" rx="4" className="strap" />
      <rect x="93" y="54" width="8" height="12" rx="2" className="case" />
      <circle cx="60" cy="60" r="36" className="case" />
      <circle cx="60" cy="60" r="30" className="dial" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <line
            key={i}
            x1={60 + Math.sin(a) * 25}
            y1={60 - Math.cos(a) * 25}
            x2={60 + Math.sin(a) * 28}
            y2={60 - Math.cos(a) * 28}
            className="tick"
          />
        );
      })}
      <line x1="60" y1="60" x2="60" y2="40" className="hand" />
      <line x1="60" y1="60" x2="74" y2="66" className="hand" />
    </svg>
  );
}

export function WatchCard({ watch, compact = false }: { watch: Watch; compact?: boolean }) {
  const img = watch.image;
  const credit = img?.credit;
  return (
    <figure className={`watch-card ${compact ? 'compact' : ''}`}>
      <div className="watch-img">
        {img ? (
          <img src={assetUrl(img.src)} alt={img.alt ?? `${watch.brand} ${watch.name}`} loading="lazy" />
        ) : (
          <>
            <WatchPlaceholder />
            <span className="no-photo">尚無照片</span>
          </>
        )}
      </div>
      <figcaption>
        <div className="watch-brand">{watch.brand}</div>
        <div className="watch-name">{watch.name}</div>
        {watch.reference && <div className="watch-ref">Ref. {watch.reference}</div>}
        {watch.note && <div className="watch-note">{watch.note}</div>}
        {img?.caption && <div className="watch-note">{img.caption}</div>}
        {credit && (
          <div className="credit">
            照片：
            <a href={credit.url} target="_blank" rel="noreferrer">
              {credit.author}
            </a>
            ，
            {credit.licenseUrl ? (
              <a href={credit.licenseUrl} target="_blank" rel="noreferrer">
                {credit.license}
              </a>
            ) : (
              credit.license
            )}
          </div>
        )}
        {watch.sources && watch.sources.length > 0 && (
          <div className="credit">
            資料：
            {watch.sources.map((s, i) => (
              <span key={s.title}>
                {i > 0 && '、'}
                {s.url ? (
                  <a href={s.url} target="_blank" rel="noreferrer">
                    {s.title}
                  </a>
                ) : (
                  s.title
                )}
              </span>
            ))}
          </div>
        )}
      </figcaption>
    </figure>
  );
}
