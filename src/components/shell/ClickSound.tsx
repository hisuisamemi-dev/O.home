'use client';
// 클릭 효과음 (サメ帝国 추가) — 화면을 누를 때마다 짧은 소리
// 효과음 파일은 저장소 public 폴더에 click.mp3 로 올리면 된다 (아래 SRC)
// 소리를 미리 받아 두고 Web Audio로 재생해서, 빠르게 연달아 눌러도 끊기지 않고 겹쳐서 난다
import { useEffect } from 'react';

/* ===== 여기만 고치면 됩니다 ===== */
const SRC = '/click.mp3';      // public 폴더에 올린 효과음 파일 이름
const VOLUME = 0.35;           // 소리 크기 (0 ~ 1)
const ONLY_BUTTONS = false;    // true = 버튼 · 링크 · 입력칸을 누를 때만 / false = 아무 데나 눌러도
const FOLLOW_BGM_OFF = true;   // true = 음악 플레이어를 「끄기」하면 효과음도 같이 꺼짐
/* ============================== */

const CLICKABLE = 'a, button, [role="button"], input, select, textarea, label, summary';

export function ClickSound() {
  useEffect(() => {
    let ctx: AudioContext | null = null;
    let buf: AudioBuffer | null = null;

    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
      fetch(SRC)
        .then(r => (r.ok ? r.arrayBuffer() : Promise.reject()))
        .then(data => ctx!.decodeAudioData(data))
        .then(b => { buf = b; })
        .catch(() => { buf = null; });   // 파일이 없거나 못 읽으면 조용히 소리 없음
    } catch {
      ctx = null;
    }

    const onDown = (e: PointerEvent) => {
      if (!ctx || !buf) return;
      if (e.button !== 0) return;                                         // 왼쪽 클릭 · 터치만
      if (FOLLOW_BGM_OFF && document.body.classList.contains('bgm-off')) return;
      if (ONLY_BUTTONS && !(e.target as Element | null)?.closest?.(CLICKABLE)) return;
      if (ctx.state === 'suspended') ctx.resume();                         // 첫 클릭에 소리 켜기 (브라우저 규칙)
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buf;
      gain.gain.value = VOLUME;
      src.connect(gain).connect(ctx.destination);
      src.start();
    };

    window.addEventListener('pointerdown', onDown, true);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      ctx?.close().catch(() => {});
    };
  }, []);

  return null;
}
