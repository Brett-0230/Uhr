import type { CaliberData, CaliberPart } from '../../types/caliber';
import { formatPeriod, formatRpm, SPEED_SOURCE_LABEL, type TrainKinematics } from '../../lib/kinematics';
import { useViewerStore } from '../../store/viewerStore';

function Teeth({ value }: { value: number | null | undefined }) {
  if (value === undefined) return <>—</>;
  if (value === null) return <span className="badge todo">TODO</span>;
  return <>{value} 齒</>;
}

const MOTION_TEXT: Record<string, string> = {
  pallet: '隨擺輪每半擺左右翻轉一次',
  balance: '以固定頻率來回擺動',
  rotor: '隨手腕動作轉動（動畫中的擺動僅為示意）',
  static: '固定不動',
};

export function PartDetail({ part, data, kinematics }: { part: CaliberPart; data: CaliberData; kinematics: TrainKinematics }) {
  const select = useViewerStore((s) => s.select);
  const byName = new Map(data.parts.map((p) => [p.meshName, p]));
  const speed = kinematics.speeds[part.meshName];
  const driver = part.drivenBy ? byName.get(part.drivenBy) : undefined;
  const drives = data.parts.filter((p) => p.drivenBy === part.meshName);

  return (
    <article className="part-detail">
      <header>
        <h2>
          {part.nameZh}
          <small>{part.nameEn}</small>
        </h2>
        <button className="icon-btn" onClick={() => select(null)} aria-label="關閉零件說明">
          ✕
        </button>
      </header>
      <p className="description">{part.description}</p>

      <dl className="kv">
        {part.teeth && (
          <>
            <dt>大齒輪</dt>
            <dd>
              <Teeth value={part.teeth.wheel} />
            </dd>
            {'pinion' in part.teeth && (
              <>
                <dt>小齒（齒軸）</dt>
                <dd>
                  <Teeth value={part.teeth.pinion} />
                </dd>
              </>
            )}
          </>
        )}
        {driver && (
          <>
            <dt>被帶動</dt>
            <dd>
              <button className="chip" onClick={() => select(driver.meshName)}>
                {driver.nameZh}
              </button>
            </dd>
          </>
        )}
        {drives.length > 0 && (
          <>
            <dt>帶動</dt>
            <dd>
              {drives.map((d) => (
                <button key={d.meshName} className="chip" onClick={() => select(d.meshName)}>
                  {d.nameZh}
                </button>
              ))}
            </dd>
          </>
        )}
        {part.meshesWith && part.meshesWith.length > 0 && (
          <>
            <dt>咬合／接觸</dt>
            <dd>
              {part.meshesWith.map((m) => (
                <button key={m} className="chip" onClick={() => select(m)}>
                  {byName.get(m)?.nameZh ?? m}
                </button>
              ))}
            </dd>
          </>
        )}
        <dt>運動</dt>
        <dd>
          {speed ? (
            <>
              {speed.rps != null ? (
                <>
                  {formatPeriod(speed.rps)}（{formatRpm(speed.rps)}）
                  {part.motion.type === 'escape' && '，一跳一跳前進'}
                </>
              ) : (
                '—'
              )}
              <div className={`speed-source ${speed.source}`}>{SPEED_SOURCE_LABEL[speed.source]}</div>
            </>
          ) : part.motion.type === 'balance' ? (
            <>
              每秒來回 {kinematics.balanceHz} 次（{kinematics.beatsPerSecond} 次半擺）
              {part.motion.amplitudeDeg != null && `，振幅約 ±${part.motion.amplitudeDeg}°`}
            </>
          ) : (
            MOTION_TEXT[part.motion.type]
          )}
        </dd>
      </dl>

      {part.motion.referenceNote && <p className="note">參考轉速：{part.motion.referenceNote}</p>}
      {part.teethNote && <p className="note">齒數備註：{part.teethNote}</p>}
      {part.todo && part.todo.length > 0 && (
        <div className="note todo-box">
          <strong>待補資料</strong>
          <ul>
            {part.todo.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
