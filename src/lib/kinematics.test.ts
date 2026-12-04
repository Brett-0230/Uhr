import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { computeKinematics } from './kinematics';
import { escapeWheelAngle } from './escapement';
import type { CaliberData } from '../types/caliber';

const data6497 = JSON.parse(
  readFileSync(resolve(__dirname, '../../public/calibers/eta-6497/data.json'), 'utf8'),
) as CaliberData;

describe('computeKinematics – Unitas 6497', () => {
  const k = computeKinematics(data6497);

  it('18,000 vph = 2.5 Hz', () => {
    expect(k.beatsPerSecond).toBe(5);
    expect(k.balanceHz).toBe(2.5);
  });

  it('15 齒擒縱輪每 6 秒 1 轉', () => {
    expect(k.speeds.escape_wheel.rps).toBeCloseTo(1 / 6, 10);
    expect(k.speeds.escape_wheel.source).toBe('frequency');
  });

  it('四輪缺齒數時用參考轉速 1 rpm', () => {
    expect(k.speeds.fourth_wheel.rps).toBeCloseTo(1 / 60, 10);
    expect(k.speeds.fourth_wheel.source).toBe('reference');
  });

  it('三輪由 60/8 推算為 7.5 分鐘 1 轉', () => {
    expect(1 / k.speeds.third_wheel.rps!).toBeCloseTo(450, 6);
    expect(k.speeds.third_wheel.source).toBe('reference-teeth');
  });

  it('中心輪推算為 1 小時 1 轉，與參考轉速一致（沒有警告）', () => {
    expect(1 / k.speeds.center_wheel.rps!).toBeCloseTo(3600, 6);
    expect(k.warnings).toEqual([]);
  });

  it('發條盒齒數未知 → 無法計算', () => {
    expect(k.speeds.barrel.rps).toBeNull();
    expect(k.speeds.barrel.source).toBe('unknown');
  });

  it('相鄰咬合的齒輪方向相反', () => {
    const s = k.speeds;
    expect(s.barrel.sign).toBe(-s.center_wheel.sign);
    expect(s.center_wheel.sign).toBe(-s.third_wheel.sign);
    expect(s.third_wheel.sign).toBe(-s.fourth_wheel.sign);
    expect(s.fourth_wheel.sign).toBe(-s.escape_wheel.sign);
  });
});

describe('computeKinematics – 完整齒數鏈', () => {
  it('從擒縱輪一路推到中心輪', () => {
    const data: CaliberData = {
      id: 't',
      brand: 'test',
      specs: { ...data6497.specs, frequencyVph: 21600 },
      parts: [
        { meshName: 'c', nameZh: '', nameEn: '', description: '', teeth: { wheel: 80, pinion: 12 }, motion: { type: 'rotate', referenceRpm: 1 / 60 }, explode: { direction: [0, 1, 0], distance: 0 } },
        { meshName: 't', nameZh: '', nameEn: '', description: '', teeth: { wheel: 60, pinion: 10 }, drivenBy: 'c', motion: { type: 'rotate' }, explode: { direction: [0, 1, 0], distance: 0 } },
        { meshName: 'f', nameZh: '', nameEn: '', description: '', teeth: { wheel: 120, pinion: 8 }, drivenBy: 't', motion: { type: 'rotate' }, explode: { direction: [0, 1, 0], distance: 0 } },
        { meshName: 'e', nameZh: '', nameEn: '', description: '', teeth: { wheel: 15, pinion: 10 }, drivenBy: 'f', motion: { type: 'escape' }, explode: { direction: [0, 1, 0], distance: 0 } },
      ],
    };
    const k = computeKinematics(data);
    expect(k.speeds.e.rps).toBeCloseTo(3 / 15, 10); // 3 Hz
    expect(k.speeds.f.rps).toBeCloseTo(1 / 60, 10);
    expect(k.speeds.f.source).toBe('teeth');
    expect(1 / k.speeds.c.rps!).toBeCloseTo(3600, 6);
    expect(k.speeds.c.source).toBe('teeth');
    expect(k.warnings).toEqual([]);
  });
});

describe('escapement', () => {
  it('擒縱輪的平均轉速與 kinematics 一致', () => {
    const p = { balanceHz: 2.5, amplitudeDeg: 270, liftDeg: 10, escapeTeeth: 15 };
    const t = 60; // 60 秒
    const turns = (escapeWheelAngle(t, p) - escapeWheelAngle(0, p)) / (Math.PI * 2);
    expect(turns).toBeCloseTo(10, 6); // 10 rpm
  });
});

describe('computeKinematics – 齒數全部未知（例如 ETA 2824-2 示意資料）', () => {
  const data = JSON.parse(
    readFileSync(resolve(__dirname, '../../public/calibers/eta-2824/data.json'), 'utf8'),
  ) as CaliberData;
  const k = computeKinematics(data);

  it('28,800 vph = 4 Hz', () => {
    expect(k.balanceHz).toBe(4);
  });

  it('只用參考轉速，不推算齒數未知的齒輪', () => {
    expect(k.speeds.fourth_wheel.source).toBe('reference');
    expect(k.speeds.center_wheel.source).toBe('reference');
    expect(k.speeds.third_wheel.rps).toBeNull();
    expect(k.speeds.escape_wheel.rps).toBeNull();
    expect(k.speeds.barrel.rps).toBeNull();
  });
});
