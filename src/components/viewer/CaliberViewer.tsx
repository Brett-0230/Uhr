import { Suspense, lazy, useEffect } from 'react';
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
import * as THREE from 'three';
import type { CaliberData } from '../../types/caliber';
import type { TrainKinematics } from '../../lib/kinematics';
import { useViewerStore } from '../../store/viewerStore';
import { CaliberModel } from './CaliberModel';

// 後製效果只有高畫質模式才載入（省電模式不用下載這段程式）
const Effects = lazy(() => import('./Effects'));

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

/**
 * 攝影棚式的環境光：上方大柔光箱，加上幾條細長的燈條。
 * 細長燈條是讓倒角、拋光面出現一道道亮線的關鍵（就像微距攝影的打光）。
 */
function StudioEnvironment({ resolution }: { resolution: number }) {
  return (
    <Environment resolution={resolution}>
      {/* 柔和的灰色背景：拋光面才不會反射出一片黑 */}
      <color attach="background" args={['#3a3d42']} />
      <Lightformer intensity={2.2} position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={[22, 22, 1]} />
      <Lightformer intensity={4} form="rect" position={[-9, 5, 3]} rotation-y={Math.PI / 2.4} scale={[16, 0.8, 1]} />
      <Lightformer intensity={4} form="rect" position={[9, 5, -3]} rotation-y={-Math.PI / 2.4} scale={[16, 0.8, 1]} />
      <Lightformer intensity={2.5} form="rect" position={[0, 4, -10]} scale={[20, 0.7, 1]} />
      <Lightformer intensity={1.6} color="#ffe2b8" position={[0, 3, 10]} scale={[20, 2.5, 1]} />
      <Lightformer intensity={1} form="ring" color="#dfe8ff" position={[6, 9, 6]} scale={4} />
    </Environment>
  );
}

interface Props {
  data: CaliberData;
  kinematics: TrainKinematics;
}

export function CaliberViewer({ data, kinematics }: Props) {
  const select = useViewerStore((s) => s.select);
  const quality = useViewerStore((s) => s.quality);
  const high = quality === 'high';
  return (
    <div className="viewer">
      <Canvas
        // 切換畫質時重建 renderer 設定
        key={quality}
        shadows
        dpr={high ? [1, 2] : [1, 1.5]}
        gl={{ antialias: !high, toneMapping: THREE.ACESFilmicToneMapping }}
        camera={{ position: [0, 42, 34], fov: 30, near: 0.1, far: 2000 }}
        onPointerMissed={(e) => {
          if (e.type === 'click') select(null);
        }}
      >
        <color attach="background" args={['#15171b']} />
        <ambientLight intensity={0.15} />
        <directionalLight position={[20, 40, 15]} intensity={1.2} castShadow shadow-mapSize={high ? [2048, 2048] : [1024, 1024]} />
        <directionalLight position={[-25, 20, -20]} intensity={0.35} />
        <StudioEnvironment resolution={high ? 512 : 256} />

        <Suspense fallback={null}>
          <Bounds fit clip margin={1.3}>
            <CaliberModel data={data} kinematics={kinematics} />
            <FitOnRequest />
          </Bounds>
          <ContactShadows position={[0, -9, 0]} opacity={0.45} scale={80} blur={2.5} far={20} />
        </Suspense>

        <OrbitControls makeDefault enableDamping dampingFactor={0.1} minDistance={5} maxDistance={400} />

        {high && (
          <Suspense fallback={null}>
            <Effects />
          </Suspense>
        )}
      </Canvas>
      <LoadingOverlay />
    </div>
  );
}
