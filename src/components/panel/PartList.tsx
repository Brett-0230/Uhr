import { useEffect, useRef } from 'react';
import type { CaliberData } from '../../types/caliber';
import { useViewerStore } from '../../store/viewerStore';

export function PartList({ data }: { data: CaliberData }) {
  const selected = useViewerStore((s) => s.selected);
  const hovered = useViewerStore((s) => s.hovered);
  const select = useViewerStore((s) => s.select);
  const hover = useViewerStore((s) => s.hover);
  const transparent = useViewerStore((s) => s.transparent);
  const toggleTransparent = useViewerStore((s) => s.toggleTransparent);
  const listRef = useRef<HTMLUListElement>(null);

  // 在 3D 裡點選時，讓清單中的項目捲到可見範圍
  useEffect(() => {
    if (!selected || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`[data-part="${CSS.escape(selected)}"]`);
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selected]);

  return (
    <ul className="part-list" ref={listRef}>
      {data.parts.map((p) => {
        const isSel = selected === p.meshName;
        return (
          <li
            key={p.meshName}
            data-part={p.meshName}
            className={`part-item ${isSel ? 'selected' : ''} ${hovered === p.meshName ? 'hovered' : ''}`}
            onMouseEnter={() => hover(p.meshName)}
            onMouseLeave={() => hover(null)}
          >
            <button className="part-name" onClick={() => select(isSel ? null : p.meshName)} aria-pressed={isSel}>
              <span className="zh">{p.nameZh}</span>
              <span className="en">{p.nameEn}</span>
              {p.todo?.length ? <span className="badge todo" title={p.todo.join('、')}>TODO</span> : null}
            </button>
            <button
              className={`icon-btn ${transparent[p.meshName] ? 'on' : ''}`}
              onClick={() => toggleTransparent(p.meshName)}
              title={transparent[p.meshName] ? '取消半透明' : '設為半透明'}
              aria-label={`${p.nameZh} 半透明`}
              aria-pressed={!!transparent[p.meshName]}
            >
              透明
            </button>
          </li>
        );
      })}
    </ul>
  );
}
