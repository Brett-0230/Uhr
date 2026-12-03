import { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  Bounds,
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  useBounds,
  useProgress,
} from '@react-three/drei';
import type { CaliberData } from '../../types/caliber';
import type { TrainKinematics } from '../../lib/kinematics';
import { useViewerStore } from '../../store/viewerStore';
import { CaliberModel } from './CaliberModel';

/** 收到 fitRequest 時重新對焦整個模型 */
function FitOnRequest() {
  const bounds = useBounds();
  const fitRequest = useViewerStore((s) => s.fitRequest);
  useEffect(() => {
    if (fitRequest > 0) bounds.refresh().clip().fit();
  }, [fitRequest, bounds]);
  return null;
}

function LoadingOverlay() {
  const { active, progress } = useProgress();
  if (!active) return null;
  return <div className="viewer-loading">載入模型中… {progress.toFixed(0)}%</div>;
}

interface Props {
  data: CaliberData;
  kinematics: TrainKinematics;
}

export function CaliberViewer({ data, kinematics }: Props) {
  const select = useViewerStore((s) => s.select);
  return (
    <div className="viewer">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 42, 34], fov: 35, near: 0.1, far: 2000 }}
        onPointerMissed={(e) => {
          if (e.type === 'click') select(null);
        }}
      >
        <color attach="background" args={['#15171b']} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[20, 40, 15]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
        <directionalLight position={[-25, 20, -20]} intensity={0.5} />
        {/* 不依賴外部 HDR 檔的環境光，讓金屬材質有反射 */}
        <Environment resolution={256}>
          <Lightformer intensity={2} position={[0, 10, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
          <Lightformer intensity={1.2} position={[-10, 2, 6]} rotation-y={Math.PI / 2} scale={[10, 4, 1]} />
          <Lightformer intensity={1.2} position={[10, 2, -6]} rotation-y={-Math.PI / 2} scale={[10, 4, 1]} />
          <Lightformer intensity={0.6} color="#ffd9a0" position={[0, -6, 10]} scale={[20, 3, 1]} />
        </Environment>

        <Suspense fallback={null}>
          <Bounds fit clip margin={1.3}>
            <CaliberModel data={data} kinematics={kinematics} />
            <FitOnRequest />
          </Bounds>
          <ContactShadows position={[0, -9, 0]} opacity={0.45} scale={80} blur={2.5} far={20} />
        </Suspense>

        <OrbitControls makeDefault enableDamping dampingFactor={0.1} minDistance={5} maxDistance={400} />
      </Canvas>
      <LoadingOverlay />
    </div>
  );
}
