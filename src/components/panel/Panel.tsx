import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { CaliberData } from '../../types/caliber';
import type { TrainKinematics } from '../../lib/kinematics';
import { TYPE_LABEL } from '../../lib/loadCaliber';
import { useViewerStore } from '../../store/viewerStore';
import { Controls } from './Controls';
import { PartList } from './PartList';
import { PartDetail } from './PartDetail';
import { SpecTable } from './SpecTable';
import { WatchCard } from '../WatchCard';

type Tab = 'parts' | 'watches' | 'specs';

interface Props {
  data: CaliberData;
  kinematics: TrainKinematics;
  /** 手機版：底部抽屜是否展開 */
  sheetOpen: boolean;
  onSheetToggle: (open: boolean) => void;
}

/**
 * 桌機：右側側邊欄
 * 手機（≤ 820px）：底部抽屜，收合時只露出把手與控制列
 */
export function Panel({ data, kinematics, sheetOpen, onSheetToggle }: Props) {
  const [tab, setTab] = useState<Tab>('parts');
  const selected = useViewerStore((s) => s.selected);
  const part = data.parts.find((p) => p.meshName === selected);
  const bodyRef = useRef<HTMLDivElement>(null);

  // 選取零件時切到零件分頁，並捲到頂端顯示說明
  useEffect(() => {
    if (!selected) return;
    setTab('parts');
    bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [selected]);

  // ---- 底部抽屜的拖曳 ----
  const drag = useRef<{ y: number; moved: boolean } | null>(null);
  const [dragDy, setDragDy] = useState(0);
  const onHandleDown = (e: React.PointerEvent) => {
    drag.current = { y: e.clientY, moved: false };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onHandleMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const dy = e.clientY - drag.current.y;
    if (Math.abs(dy) > 4) drag.current.moved = true;
    setDragDy(dy);
  };
  const onHandleUp = () => {
    if (!drag.current) return;
    const { moved } = drag.current;
    if (!moved) onSheetToggle(!sheetOpen);
    else if (dragDy < -40) onSheetToggle(true);
    else if (dragDy > 40) onSheetToggle(false);
    drag.current = null;
    setDragDy(0);
  };

  return (
    <aside
      className={`panel ${sheetOpen ? 'sheet-open' : 'sheet-peek'} ${dragDy ? 'dragging' : ''}`}
      style={dragDy ? ({ '--drag': `${dragDy}px` } as React.CSSProperties) : undefined}
    >
      <div
        className="sheet-handle"
        onPointerDown={onHandleDown}
        onPointerMove={onHandleMove}
        onPointerUp={onHandleUp}
        onPointerCancel={onHandleUp}
        role="button"
        aria-label={sheetOpen ? '收合面板' : '展開面板'}
        aria-expanded={sheetOpen}
      >
        <span />
      </div>

      <header className="panel-header">
        <nav className="back">
          <Link to="/">機芯資料庫</Link> › <Link to={`/brand/${data.brand}`}>{data.specs.manufacturer}</Link>
        </nav>
        <h1>{data.specs.name}</h1>
        <p className="sub">
          {data.specs.manufacturer} · {TYPE_LABEL[data.specs.type]} · {data.specs.frequencyVph.toLocaleString('zh-TW')} vph
        </p>
      </header>

      <Controls data={data} />

      <nav className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'parts'} className={tab === 'parts' ? 'on' : ''} onClick={() => setTab('parts')}>
          零件
        </button>
        <button role="tab" aria-selected={tab === 'watches'} className={tab === 'watches' ? 'on' : ''} onClick={() => setTab('watches')}>
          錶款{data.watches?.length ? `（${data.watches.length}）` : ''}
        </button>
        <button role="tab" aria-selected={tab === 'specs'} className={tab === 'specs' ? 'on' : ''} onClick={() => setTab('specs')}>
          規格
        </button>
      </nav>

      <div className="panel-body" ref={bodyRef}>
        {tab === 'parts' ? (
          <>
            {part ? (
              <PartDetail part={part} data={data} kinematics={kinematics} />
            ) : (
              <p className="hint">點選 3D 模型或下方清單中的零件，查看說明。</p>
            )}
            <PartList data={data} />
          </>
        ) : tab === 'watches' ? (
          <div className="watch-list">
            {data.watches?.length ? (
              data.watches.map((w) => <WatchCard key={`${w.brand}-${w.name}-${w.reference ?? ''}`} watch={w} />)
            ) : (
              <p className="hint">還沒有收錄使用這款機芯的錶款。</p>
            )}
          </div>
        ) : (
          <SpecTable data={data} kinematics={kinematics} />
        )}
      </div>
    </aside>
  );
}
