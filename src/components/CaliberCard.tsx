import { Link } from 'react-router-dom';
import type { CaliberIndexEntry } from '../types/caliber';
import { TYPE_LABEL } from '../lib/loadCaliber';

/** 簡單的機芯示意圖示 */
function MovementIcon() {
  return (
    <svg viewBox="0 0 120 120" className="card-icon" aria-hidden>
      <circle cx="60" cy="60" r="56" className="plate" />
      <circle cx="40" cy="40" r="24" className="brass" />
      <circle cx="62" cy="62" r="18" className="gear" />
      <circle cx="82" cy="70" r="12" className="gear" />
      <circle cx="74" cy="92" r="9" className="steel" />
      <circle cx="46" cy="88" r="15" className="balance" />
      <circle cx="46" cy="88" r="2" className="jewel" />
      <circle cx="62" cy="62" r="2" className="jewel" />
      <circle cx="82" cy="70" r="2" className="jewel" />
    </svg>
  );
}

export function CaliberCard({ entry }: { entry: CaliberIndexEntry }) {
  return (
    <Link to={`/caliber/${entry.id}`} className="caliber-card">
      <MovementIcon />
      <div className="card-body">
        <h2>{entry.name}</h2>
        <p className="sub">{entry.manufacturer}</p>
        <div className="tags">
          <span className="tag">{TYPE_LABEL[entry.type] ?? entry.type}</span>
          <span className="tag">⌀ {entry.diameterMm} mm</span>
          <span className="tag">{entry.frequencyVph.toLocaleString('zh-TW')} vph</span>
        </div>
        {entry.summary && <p className="summary">{entry.summary}</p>}
      </div>
    </Link>
  );
}
