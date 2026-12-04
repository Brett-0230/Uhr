import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { loadCaliber } from '../lib/loadCaliber';
import { useAsync } from '../lib/useAsync';
import { computeKinematics } from '../lib/kinematics';
import { useViewerStore } from '../store/viewerStore';
import { CaliberViewer } from '../components/viewer/CaliberViewer';
import { Panel } from '../components/panel/Panel';

export function CaliberPage() {
  const { id = '' } = useParams();
  const { data, error, loading } = useAsync(() => loadCaliber(id), [id]);
  const kinematics = useMemo(() => (data ? computeKinematics(data) : null), [data]);
  const reset = useViewerStore((s) => s.reset);
  const selected = useViewerStore((s) => s.selected);
  const [sheetOpen, setSheetOpen] = useState(false);

  // 換機芯時重設檢視狀態
  useEffect(() => {
    reset();
  }, [id, reset]);

  // 手機上選到零件時自動展開抽屜
  useEffect(() => {
    if (selected) setSheetOpen(true);
  }, [selected]);

  useEffect(() => {
    if (data) document.title = `${data.specs.name}｜機芯資料庫`;
  }, [data]);

  if (loading) return <div className="page-message">載入中…</div>;
  if (error || !data || !kinematics)
    return (
      <div className="page-message">
        <p>找不到機芯「{id}」。</p>
        <p className="note">{error?.message}</p>
        <Link to="/">← 回到品牌列表</Link>
      </div>
    );

  return (
    <div className="caliber-page">
      <CaliberViewer data={data} kinematics={kinematics} />
      <Panel data={data} kinematics={kinematics} sheetOpen={sheetOpen} onSheetToggle={setSheetOpen} />
    </div>
  );
}
