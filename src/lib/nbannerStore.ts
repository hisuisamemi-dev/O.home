'use client';
// 이웃 배너 모음 저장 (サメ帝国 추가)
// 관리자가 정하고 방문자 모두가 보는 값 → 사이트 설정(ohome.nbanner.v1)으로 저장한다
import { useEffect, useReducer } from 'react';
import { getSetting, setSetting, onSettingChange } from './settingStore';

export const NBANNER_KEY = 'ohome.nbanner.v1';

export interface NBanner {
  id: string;
  kind: 'wide' | 'icon';   // wide = 가로형 배너 · icon = 아이콘형 배너
  img: string;             // 올린 이미지
  name: string;            // 홈 이름 (마우스를 올리면 보임)
  href: string;            // 누르면 갈 주소
}

export function useNBanners(): [NBanner[], (next: NBanner[]) => void] {
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => onSettingChange(k => { if (k === NBANNER_KEY) force(); }), []);
  const list = getSetting<NBanner[]>(NBANNER_KEY, []);
  return [Array.isArray(list) ? list : [], next => setSetting(NBANNER_KEY, next)];
}

/* 창 열림 상태 — 작업 표시줄 버튼과 창이 같이 쓴다 (사람마다 다른 값이라 저장 안 함) */
let shown = false;
const EVT = 'ohome-nbanner-shown';
export function setNBannerShown(v: boolean) {
  shown = v;
  try { window.dispatchEvent(new Event(EVT)); } catch { /* 무시 */ }
}
export function useNBannerShown(): boolean {
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    const h = () => force();
    window.addEventListener(EVT, h);
    return () => window.removeEventListener(EVT, h);
  }, []);
  return shown;
}
