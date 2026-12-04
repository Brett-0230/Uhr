import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';

/** 高畫質模式的後製效果 */
export default function Effects() {
  return (
    <EffectComposer multisampling={4}>
      {/* 零件之間縫隙的陰影，讓層次更立體 */}
      <N8AO aoRadius={1.2} intensity={2.2} distanceFalloff={0.6} quality="medium" />
      {/* 拋光面與寶石的高光稍微暈開 */}
      <Bloom luminanceThreshold={0.85} luminanceSmoothing={0.2} intensity={0.3} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
    </EffectComposer>
  );
}
