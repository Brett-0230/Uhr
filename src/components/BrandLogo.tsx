import type { Brand } from '../types/caliber';
import { brandLogoUrl } from '../lib/loadCaliber';

/**
 * 品牌標誌：有提供 logo 圖檔就顯示圖檔，否則用品牌名稱產生文字標誌。
 * （文字標誌是通用樣式，不是各品牌的官方商標。）
 */
export function BrandLogo({ brand, size = 'md' }: { brand: Brand; size?: 'md' | 'lg' }) {
  const url = brandLogoUrl(brand);
  return (
    <div className={`brand-logo ${size} ${url ? 'has-image' : ''}`} style={{ '--accent': brand.accent ?? '#d4ab5f' } as React.CSSProperties}>
      {url ? (
        <img src={url} alt={brand.name} />
      ) : (
        <>
          <span className="brand-wordmark">{brand.name}</span>
          {brand.nameZh && <span className="brand-zh">{brand.nameZh}</span>}
        </>
      )}
    </div>
  );
}
