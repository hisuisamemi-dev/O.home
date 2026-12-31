'use client';
// 화면 맨 아래 작업 표시줄 — 시작 버튼 · 창 버튼 · 방문자 수 · 시계. PC 전용 (모바일은 CSS로 숨김)
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { backend } from '@/lib/backend';
import { useWinState, winTaskClick, useBgmShown, setBgmShown } from '@/lib/winState';
import { useNBanners, useNBannerShown, setNBannerShown } from '@/lib/nbannerStore';
import { BannerBox } from '@/components/shell/BannerBox';
import { ClickSound } from '@/components/shell/ClickSound';

/* ===== 여기만 고치면 됩니다 ===== */
const START_TEXT = 'Start';              // 시작 버튼 글자
const MENU_BAND = 'shark-empire';        // 시작 메뉴 왼쪽 세로 띠 글자
const TASK_TEXT = 'shark-empire.exe';    // 작업 표시줄 창 버튼 글자
const MUSIC_TEXT = 'Music';              // 음악 플레이어 켜고 끄는 버튼 글자
const LINKS_TEXT = 'Banner';             // 이웃 배너 모음 창 버튼 글자
const CLOCK_24H = false;                 // true = 14:50 / false = 오후 2:50
// 시작 메뉴에 넣을 링크 — 비워 두면 빈 메뉴. 예) { label: 'Twitter', href: 'https://x.com/아이디' },
const START_LINKS: { label: string; href: string }[] = [
];
/* ============================== */

/* ---------- 방문자 수 (오늘 · 전체) ----------
   - 같은 브라우저는 하루 한 번만 센다
   - 관리자로 로그인한 적 있는 브라우저는 로그아웃해도 안 센다
   - Firestore 문서 stats/visits 에 저장 (규칙 추가 필요) */
const DAY_KEY = 'ohome.visit.day';
const SKIP_KEY = 'ohome.visit.skip';

function useVisits() {
  const { isAdmin, ready } = useAuth();
  const [v, setV] = useState<{ today: number; total: number } | null>(null);

  useEffect(() => {
    if (!ready) return;
    const be = backend();
    if (!be || be.kind !== 'firebase') return;   // 로컬 모드·다른 백엔드에서는 안 셈
    let dead = false;
    (async () => {
      const [{ getApp }, fs] = await Promise.all([import('firebase/app'), import('firebase/firestore')]);
      const ref = fs.doc(fs.getFirestore(getApp()), 'stats', 'visits');
      const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });   // 한국 날짜 기준
      let skip = false, counted = '';
      try {
        if (isAdmin) localStorage.setItem(SKIP_KEY, '1');
        skip = localStorage.getItem(SKIP_KEY) === '1';
        counted = localStorage.getItem(DAY_KEY) ?? '';
      } catch { /* 저장소를 못 쓰면 그냥 센다 */ }
      if (!skip && counted !== day) {
        try {
          await fs.setDoc(ref, { total: fs.increment(1), days: { [day]: fs.increment(1) } }, { merge: true });
          try { localStorage.setItem(DAY_KEY, day); } catch { /* 무시 */ }
        } catch { /* 규칙이 아직 없으면 조용히 넘어감 */ }
      }
      try {
        const d = (await fs.getDoc(ref)).data() as { total?: number; days?: Record<string, number> } | undefined;
        if (!dead) setV({ today: d?.days?.[day] ?? 0, total: d?.total ?? 0 });
      } catch { /* 못 읽으면 숨김 */ }
    })();
    return () => { dead = true; };
  }, [ready, isAdmin]);

  return v;
}

export function Taskbar() {
  const router = useRouter();
  const win = useWinState();
  const visits = useVisits();
  const bgmShown = useBgmShown();
  const nbShown = useNBannerShown();
  const [nbanners] = useNBanners();
  const { isAdmin: isAdminTb } = useAuth();
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState<Date | null>(null);   // 화면이 뜬 뒤에만 시계를 그림 (서버 시간과 어긋남 방지)
  const boxRef = useRef<HTMLDivElement>(null);

  // 시계 — 15초마다 갱신
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

  // 시작 메뉴 바깥을 누르면 닫기
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const go = (href: string) => {
    setOpen(false);
    if (/^https?:\/\//.test(href)) window.open(href, '_blank', 'noopener');
    else router.push(href);
  };

  const clock = now
    ? now.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit', hour12: !CLOCK_24H })
    : '';

  return (
    <>
    <div className="taskbar" ref={boxRef}>
      <button type="button" className={`tb-start ${open ? 'on' : ''}`} onClick={() => setOpen(o => !o)}>
        <i aria-hidden="true" />{START_TEXT}
      </button>

      {/* 시작 메뉴 — 링크를 넣기 전에는 빈 메뉴 */}
      {open && (
        <div className="tb-menu">
          <div className="tb-band"><span>{MENU_BAND}</span></div>
          <ul>
            {START_LINKS.map(l => (
              <li key={l.href}>
                <button type="button" onClick={() => go(l.href)}><i aria-hidden="true" />{l.label}</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <span className="tb-sep" aria-hidden="true" />
      {/* 창 버튼 — 창이 떠 있으면 눌린 모양. 누르면 최소화 ↔ 다시 띄우기 (닫았던 창은 메인으로 다시 열림) */}
      <button type="button" className={`tb-task ${win.hidden ? '' : 'on'}`}
        onClick={() => { if (winTaskClick()) router.push('/'); }}>
        <i aria-hidden="true" />{TASK_TEXT}
      </button>
      {/* 음악 플레이어 버튼 — 보이면 눌린 모양, 누르면 숨기기 ↔ 보이기 */}
      <button type="button" className={`tb-task tb-music ${bgmShown ? 'on' : ''}`} onClick={() => setBgmShown(!bgmShown)}>
        <i aria-hidden="true" />{MUSIC_TEXT}
      </button>
      {/* 이웃 배너 모음 버튼 — 배너가 하나도 없으면 관리자에게만 보임 */}
      {(isAdminTb || nbanners.length > 0) && (
        <button type="button" className={`tb-task tb-links ${nbShown ? 'on' : ''}`} onClick={() => setNBannerShown(!nbShown)}>
          <i aria-hidden="true" />{LINKS_TEXT}
        </button>
      )}

      {/* 오른쪽 칸 = 방문자 수 + 시계 */}
      <div className="tb-tray">
        {visits && (
          <span className="tb-visit" title="오늘 / 전체 방문자">
            <i aria-hidden="true" />
            <em>TODAY</em> {visits.today.toLocaleString()} <em>TOTAL</em> {visits.total.toLocaleString()}
          </span>
        )}
        <span className="tb-clock">{clock}</span>
      </div>
    </div>
    <BannerBox />
    <ClickSound />
    </>
  );
}
