import { useState } from 'react';
import type { Brand } from '../types/caliber';
import { brandLogoUrl } from '../lib/loadCaliber';

/**
 * 品牌標誌：有提供 logo 圖檔就顯示圖檔，否則用品牌名稱產生文字標誌。
 * （文字標誌是通用樣式，不是各品牌的官方商標。）
 */
export function BrandLogo({ brand, size = 'md' }: { brand: Brand; size?: 'md' | 'lg' }) {
  const url = brandLogoUrl(brand);
  // 橫向很長的文字標誌（寬高比 > 2.5）放寬一點，才不會在圓形裡顯得太小
  const [wide, setWide] = useState(false);
  // 文字標誌依最長的單字縮小字級，避免超出圓框
  const longestWord = Math.max(...brand.name.split(/\s+/).map((w) => w.length));
  const long = brand.name.length > 10 || longestWord > 7;
  const xlong = longestWord > 10;
  return (
    <div
      className={`brand-logo ${size} ${url ? 'has-image' : ''} ${wide ? 'wide' : ''} ${long ? 'long' : ''} ${xlong ? 'xlong' : ''}`} style={{ '--accent': brand.accent ?? '#d4ab5f' } as React.CSSProperties}>
      {url ? (
        <img
          src={url}
          alt={brand.name}
          onLoad={(e) => setWide(e.currentTarget.naturalWidth > 2.5 * e.currentTarget.naturalHeight)}
        />
      ) : (
        <>
          <span className="brand-wordmark">{brand.name}</span>
          {brand.nameZh && <span className="brand-zh">{brand.nameZh}</span>}
        </>
      )}
    </div>
  );
}
