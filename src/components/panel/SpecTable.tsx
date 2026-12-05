import type React from 'react';
import type { CaliberData } from '../../types/caliber';
import { TYPE_LABEL } from '../../lib/loadCaliber';
import type { TrainKinematics } from '../../lib/kinematics';

export function SpecTable({ data, kinematics }: { data: CaliberData; kinematics: TrainKinematics }) {
  const s = data.specs;
  const notes = data.specNotes ?? {};
  const rows: [string, React.ReactNode, string | undefined][] = [
    ['型號', s.name, notes.name],
    ['廠商', s.manufacturer, notes.manufacturer],
    ['類型', TYPE_LABEL[s.type] ?? s.type, notes.type],
    ['直徑', `${s.diameterMm} mm`, notes.diameterMm],
    ['厚度', s.thicknessMm === null ? <span className="badge todo">TODO</span> : `${s.thicknessMm} mm`, notes.thicknessMm],
    ['寶石數', `${s.jewels} 石`, notes.jewels],
    ['擺頻', `${s.frequencyVph.toLocaleString('zh-TW')} vph（${kinematics.balanceHz} Hz）`, notes.frequencyVph],
    ['動力儲存', `${s.powerReserveH} 小時`, notes.powerReserveH],
  ];
  return (
    <div className="spec">
      <table className="spec-table">
        <tbody>
          {rows.map(([k, v, note]) => (
            <tr key={k}>
              <th>{k}</th>
              <td>
                {v}
                {note && <div className="note">{note}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {data.summary && <p className="description">{data.summary}</p>}
      {data.modelNote && <p className="note">ⓘ {data.modelNote}</p>}
      {kinematics.warnings.length > 0 && (
        <div className="note todo-box">
          <strong>轉速一致性警告</strong>
          <ul>
            {kinematics.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}
      {data.sources && data.sources.length > 0 && (
        <>
          <h3>資料來源</h3>
          <ul className="sources">
            {data.sources.map((src) => (
              <li key={src.title}>
                {src.url ? (
                  <a href={src.url} target="_blank" rel="noreferrer">
                    {src.title}
                  </a>
                ) : (
                  src.title
                )}
                {src.note && <div className="note">{src.note}</div>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
