'use client';
// 창 상태 (사용자 추가) — 제목줄 _ □ × 와 작업 표시줄 창 버튼이 함께 쓴다.
// 상태는 <body> 클래스(win-hidden · win-max)로 표시하고, CSS가 창을 숨기거나 키운다.
import { useEffect, useState } from 'react';

export interface WinState {
  hidden: false | 'min' | 'closed';   // 최소화 / 닫힘 / 보이는 중(false)
  max: boolean;                       // 최대화
}

let state: WinState = { hidden: false, max: false };
const EVT = 'ohome-win';

function apply() {
  const c = document.body.classList;
  c.toggle('win-hidden', !!state.hidden);
  c.toggle('win-max', state.max);
  window.dispatchEvent(new Event(EVT));
}

/** _ 최소화 */
export function winMinimize() { state = { ...state, hidden: 'min' }; apply(); }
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
