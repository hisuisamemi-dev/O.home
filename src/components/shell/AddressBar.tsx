'use client';
// 주소 표시줄 — 메뉴 줄 아래에 옛날 인터넷 익스플로러처럼 지금 페이지 주소를 보여 준다.
// 주소를 직접 고쳐서 Enter(또는 「이동」)를 누르면 그 페이지로 간다. PC 전용 (모바일은 CSS로 숨김)
// ◀ 뒤로 / ▶ 앞으로 버튼 — 브라우저의 뒤로·앞으로와 같다 (사용자 추가)
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

/* ===== 여기만 고치면 됩니다 ===== */
const LABEL = '주소(D)';     // 왼쪽 글자
const GO_TEXT = '이동';      // 오른쪽 버튼 글자
const BACK_TITLE = '뒤로';   // 뒤로 버튼에 마우스를 올리면 뜨는 글자
const FWD_TITLE = '앞으로';  // 앞으로 버튼에 마우스를 올리면 뜨는 글자
/* ============================== */

// 크롬·엣지는 「갈 수 있는지」를 알려 줘서 못 갈 때 버튼을 흐리게 만든다 (다른 브라우저는 늘 켜 둠)
type NavApi = { canGoBack?: boolean; canGoForward?: boolean };
const navApi = (): NavApi | undefined =>
  typeof window === 'undefined' ? undefined : (window as unknown as { navigation?: NavApi }).navigation;

export function AddressBar() {
  const path = usePathname();
  const router = useRouter();
  const [value, setValue] = useState('');
  const [canBack, setCanBack] = useState(true);
  const [canFwd, setCanFwd] = useState(true);

  // 페이지가 바뀔 때마다 지금 주소로 채우기 (한글 주소도 읽을 수 있게 풀어서)
  useEffect(() => {
    const { origin, pathname, search, hash } = window.location;
    let shown = origin + pathname + search + hash;
    try { shown = decodeURI(shown); } catch { /* 그대로 */ }
    setValue(shown);
    const n = navApi();
    setCanBack(n?.canGoBack ?? true);
    setCanFwd(n?.canGoForward ?? true);
  }, [path]);

  const go = () => {
    const v = value.trim();
    if (!v) return;
    try {
      const u = new URL(v, window.location.origin);
      if (u.origin === window.location.origin) router.push(u.pathname + u.search + u.hash);
      else window.open(u.href, '_blank', 'noopener');
    } catch { /* 주소 모양이 아니면 아무것도 안 함 */ }
  };

  return (
    <div className="addr-bar">
      <span className="ab-label">{LABEL}</span>
      <div className="ab-field">
        <i className="ab-icon" aria-hidden="true" />
        <input
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') go(); }}
          onFocus={e => e.target.select()}
          spellCheck={false}
          aria-label="주소"
        />
        <b className="ab-drop" aria-hidden="true" />
      </div>
      <button type="button" className="ab-nav ab-back" title={BACK_TITLE} aria-label={BACK_TITLE}
        disabled={!canBack} onClick={() => router.back()} />
      <button type="button" className="ab-nav ab-fwd" title={FWD_TITLE} aria-label={FWD_TITLE}
        disabled={!canFwd} onClick={() => router.forward()} />
      <button type="button" className="ab-go" onClick={go}>
        <i aria-hidden="true" />{GO_TEXT}
      </button>
    </div>
  );
}
