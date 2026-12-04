import type { CaliberData } from '../../types/caliber';
import { useViewerStore, type SpeedMultiplier } from '../../store/viewerStore';

const SPEEDS: SpeedMultiplier[] = [1, 10, 100];

export function Controls({ data }: { data: CaliberData }) {
  const explode = useViewerStore((s) => s.explode);
  const setExplode = useViewerStore((s) => s.setExplode);
  const running = useViewerStore((s) => s.running);
  const setRunning = useViewerStore((s) => s.setRunning);
  const speed = useViewerStore((s) => s.speed);
  const setSpeed = useViewerStore((s) => s.setSpeed);
  const transparent = useViewerStore((s) => s.transparent);
  const setTransparentMany = useViewerStore((s) => s.setTransparentMany);
  const requestFit = useViewerStore((s) => s.requestFit);
  const quality = useViewerStore((s) => s.quality);
  const setQuality = useViewerStore((s) => s.setQuality);

  // 依 transparentGroup 分組（例如 plates = 夾板）
  const groups = new Map<string, string[]>();
  for (const p of data.parts) {
    if (!p.transparentGroup) continue;
    groups.set(p.transparentGroup, [...(groups.get(p.transparentGroup) ?? []), p.meshName]);
  }
  const GROUP_LABEL: Record<string, string> = { plates: '夾板半透明', rotor: '自動盤半透明' };

  return (
    <div className="controls">
      <label className="control-row">
        <span className="control-label">爆炸圖</span>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(explode * 100)}
          onChange={(e) => setExplode(Number(e.target.value) / 100)}
          aria-label="爆炸圖程度"
        />
        <span className="control-value">{Math.round(explode * 100)}%</span>
      </label>

      <div className="control-row">
        <button
          className={`toggle ${running ? 'on' : ''}`}
          onClick={() => setRunning(!running)}
          aria-pressed={running}
        >
          {running ? '❚❚ 暫停' : '▶ 運轉'}
        </button>
        <div className="segmented" role="group" aria-label="速度倍率">
          {SPEEDS.map((s) => (
            <button key={s} className={speed === s ? 'on' : ''} onClick={() => setSpeed(s)} aria-pressed={speed === s}>
              {s}x
            </button>
          ))}
        </div>
      </div>

      <div className="control-row wrap">
        {[...groups].map(([g, names]) => {
          const on = names.every((n) => transparent[n]);
          return (
            <button key={g} className={`toggle ${on ? 'on' : ''}`} onClick={() => setTransparentMany(names, !on)} aria-pressed={on}>
              {GROUP_LABEL[g] ?? `${g} 半透明`}
            </button>
          );
        })}
        <button className="toggle" onClick={requestFit}>
          ⟲ 重設視角
        </button>
        <div className="segmented" role="group" aria-label="畫質">
          <button className={quality === 'high' ? 'on' : ''} onClick={() => setQuality('high')} aria-pressed={quality === 'high'}>
            高畫質
          </button>
          <button className={quality === 'low' ? 'on' : ''} onClick={() => setQuality('low')} aria-pressed={quality === 'low'}>
            省電
          </button>
        </div>
      </div>
    </div>
  );
}
