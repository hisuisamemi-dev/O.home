'use client';
// 창 상태 (사용자 추가) — 제목줄 _ □ × 와 작업 표시줄 창 버튼이 함께 쓴다.
// 상태는 <body> 클래스(win-min · win-hidden · win-max)로 표시하고, CSS가 창을 접거나 숨기거나 키운다.
//  _ 최소화 = 제목줄만 남기고 접기 (다시 누르면 펼치기) / × 닫기 = 완전히 사라짐
import { useEffect, useState } from 'react';

export interface WinState {
  hidden: false | 'min' | 'closed';   // 최소화 / 닫힘 / 보이는 중(false)
  max: boolean;                       // 최대화
}

let state: WinState = { hidden: false, max: false };
const EVT = 'ohome-win';

function apply() {
  const c = document.body.classList;
  c.toggle('win-min', state.hidden === 'min');          // 제목줄만 남김
  c.toggle('win-hidden', state.hidden === 'closed');    // 완전히 숨김
  c.toggle('win-max', state.max);
  window.dispatchEvent(new Event(EVT));
}

/** _ 최소화 — 제목줄만 남기고 접기 · 접힌 상태에서 다시 누르면 펼치기 */
export function winMinimize() { state = { ...state, hidden: state.hidden === 'min' ? false : 'min' }; apply(); }
/** □ 최대화 ↔ 원래 크기 */
export function winToggleMax() { state = { ...state, max: !state.max }; apply(); }
/** × 닫기 */
export function winClose() { state = { hidden: 'closed', max: false }; apply(); }
/** 작업 표시줄 창 버튼 — 숨어 있으면 다시 띄우고, 떠 있으면 최소화 (진짜 윈도우처럼).
 *  닫았던 창이면 true를 돌려준다 (다시 열 때 메인으로 가게) */
export function winTaskClick(): boolean {
  const wasClosed = state.hidden === 'closed';
  state = { ...state, hidden: state.hidden ? false : 'min' };
  apply();
  return wasClosed;
}

export function useWinState(): WinState {
  const [s, set] = useState<WinState>(state);
  useEffect(() => {
    const on = () => set(state);
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, []);
  return s;
}

/* ---------- 음악 플레이어 보이기 · 숨기기 (사용자 추가) ----------
   작업 표시줄 「Music」 버튼과 플레이어 제목줄 × 버튼이 같이 쓴다.
   숨겨도 음악은 계속 재생 (화면에서만 사라짐) · 마지막 상태를 브라우저가 기억 */
const BGM_KEY = 'ohome.bgm.hidden';
const BGM_EVT = 'ohome-bgm';
let bgmShown: boolean | null = null;

function readBgm(): boolean {
  if (bgmShown === null) {
    let hidden = false;
    try { hidden = localStorage.getItem(BGM_KEY) === '1'; } catch { /* 무시 */ }
    bgmShown = !hidden;
  }
  return bgmShown;
}

export function setBgmShown(v: boolean) {
  bgmShown = v;
  document.body.classList.toggle('bgm-off', !v);
  try { localStorage.setItem(BGM_KEY, v ? '0' : '1'); } catch { /* 무시 */ }
  window.dispatchEvent(new Event(BGM_EVT));
}

export function useBgmShown(): boolean {
  const [s, set] = useState(true);
  useEffect(() => {
    const v = readBgm();
    set(v);
    document.body.classList.toggle('bgm-off', !v);
    const on = () => set(readBgm());
    window.addEventListener(BGM_EVT, on);
    return () => window.removeEventListener(BGM_EVT, on);
  }, []);
  return s;
}
