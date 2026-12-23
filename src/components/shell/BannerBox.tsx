'use client';
// 이웃 배너 모음 창 (サメ帝国 추가) — 작업 표시줄 「Banner」 버튼으로 열고 닫는다
// 가로형 배너는 한 줄에 하나씩, 아이콘형 배너는 그 아래 작은 칸으로 모아서 보여준다
// 창은 작업 표시줄 Banner 버튼 바로 위에 뜬다
// 관리자는 창 아래 「배너 관리」에서 추가 · 수정 · 순서 변경
import React, { useLayoutEffect, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { Modal } from '@/components/ui/Modal';
import { KInput } from '@/components/ui/Kit';
import { BlobImg, putBlob } from '@/lib/blobStore';
import { useToast } from '@/components/ui/Toast';
import { NBanner, useNBanners, useNBannerShown, setNBannerShown } from '@/lib/nbannerStore';

/* ===== 여기만 고치면 됩니다 ===== */
const TITLE = 'BANNER';          // 창 제목줄 글자
const EMPTY_TEXT = '아직 걸린 배너가 없어요';
/* ============================== */

const newId = () => Math.random().toString(36).slice(2, 10);
const fixHref = (v: string) => {
  const s = v.trim();
  if (!s) return '';
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
};

/* 말풍선에 띄울 이름 — 이름을 안 적었으면 주소의 도메인 */
const nameOf = (b: NBanner) => {
  if (b.name) return b.name;
  try { return new URL(b.href).hostname; } catch { return b.href; }
};
type Tip = { text: string; x: number; y: number } | null;

function BannerLink({ b, onTip }: { b: NBanner; onTip: (t: Tip) => void }) {
  const show = (e: React.SyntheticEvent<HTMLAnchorElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onTip({ text: nameOf(b), x: r.left + r.width / 2, y: r.top });
  };
  return (
    <a href={b.href} target="_blank" rel="noopener noreferrer" aria-label={nameOf(b)}
      onMouseEnter={show} onFocus={show} onMouseLeave={() => onTip(null)} onBlur={() => onTip(null)}>
      <BlobImg fileRef={b.img} alt={b.name || '배너'}
        imgStyle={{ width: 'auto', height: 'auto', maxWidth: '100%', display: 'block' }} />
    </a>
  );
}

export function BannerBox() {
  const shown = useNBannerShown();
  const { isAdmin } = useAuth();
  const [list, setList] = useNBanners();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [rows, setRows] = useState<NBanner[]>([]);
  const [busy, setBusy] = useState(false);
  const winRef = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState<number | undefined>(undefined);
  const [tip, setTip] = useState<Tip>(null);

  // 작업 표시줄 Banner 버튼 바로 위로 — 화면 밖으로 나가지 않게 양끝은 8px 안쪽에서 멈춘다
  useLayoutEffect(() => {
    setTip(null);
    if (!shown) return;
    const place = () => {
      const btn = document.querySelector('.taskbar .tb-links');
      const win = winRef.current;
      if (!btn || !win) return;
      const b = btn.getBoundingClientRect();
      const max = window.innerWidth - win.offsetWidth - 8;
      setLeft(Math.max(8, Math.min(b.left + b.width / 2 - win.offsetWidth / 2, max)));
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [shown]);

  if (!shown) return null;

  const items = list.filter(b => b.img && b.href);
  const wide = items.filter(b => b.kind !== 'icon');
  const icons = items.filter(b => b.kind === 'icon');

  const setRow = (i: number, p: Partial<NBanner>) => setRows(rs => rs.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const move = (i: number, d: -1 | 1) => setRows(rs => {
    const j = i + d;
    if (j < 0 || j >= rs.length) return rs;
    const n = [...rs];
    [n[i], n[j]] = [n[j], n[i]];
    return n;
  });
  const upload = async (i: number, f: File) => {
    setBusy(true);
    try {
      setRow(i, { img: await putBlob(f) });   // 배너는 화질 그대로 (움짤도 그대로)
    } catch {
      toast('이미지를 올리지 못했습니다');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div ref={winRef} className="panel widget nb-win" role="dialog" aria-label="이웃 배너 모음"
      style={left === undefined ? { visibility: 'hidden' } : { left }}>
      <h4>{TITLE}</h4>
      <button type="button" className="nb-close" aria-label="배너 창 닫기" onClick={() => setNBannerShown(false)} />

      {/* 마우스를 올린 배너 위 말풍선 — 창 스크롤에 잘리지 않게 화면 기준으로 띄운다 */}
      {tip && <div className="nb-tip" role="tooltip" style={{ left: tip.x, top: tip.y }}>{tip.text}</div>}

      <div className="nb-body" onScroll={() => setTip(null)}>
        {items.length === 0 && <p className="nb-empty">{EMPTY_TEXT}</p>}
        {wide.length > 0 && (
          <ul className="nb-wide">
            {wide.map(b => <li key={b.id}><BannerLink b={b} onTip={setTip} /></li>)}
          </ul>
        )}
        {icons.length > 0 && (
          <ul className="nb-icons">
            {icons.map(b => <li key={b.id}><BannerLink b={b} onTip={setTip} /></li>)}
          </ul>
        )}
        {isAdmin && (
          <button type="button" className="nb-btn" onClick={() => {
            setRows(list.length ? list.map(b => ({ ...b })) : [{ id: newId(), kind: 'wide', img: '', name: '', href: '' }]);
            setEditing(true);
          }}>배너 관리</button>
        )}
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title="이웃 배너 관리"
        desc="가로형 = 한 줄에 하나 (예: 200×40) · 아이콘형 = 작은 칸 (예: 50×50) — 이미지와 주소가 있는 줄만 보입니다"
        actions={<>
          <button className="btn btn-ghost" onClick={() => setEditing(false)}>CANCEL</button>
          <button className="btn btn-dark" disabled={busy} onClick={() => {
            setList(rows.map(r => ({ ...r, name: r.name.trim(), href: fixHref(r.href) })).filter(r => r.img && r.href));
            setEditing(false);
          }}>SAVE</button>
        </>}>
        <div style={{ display: 'grid', gap: 12 }}>
          {rows.map((r, i) => (
            <div key={r.id} style={{ display: 'grid', gap: 6, padding: 10, border: '1.5px dashed var(--line)' }}>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                <b style={{ fontSize: 12 }}>{i + 1}</b>
                <button className={`btn ${r.kind !== 'icon' ? 'btn-dark' : 'btn-ghost'}`} onClick={() => setRow(i, { kind: 'wide' })}>가로형</button>
                <button className={`btn ${r.kind === 'icon' ? 'btn-dark' : 'btn-ghost'}`} onClick={() => setRow(i, { kind: 'icon' })}>아이콘형</button>
                <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                  <button className="btn btn-ghost" aria-label="위로" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
                  <button className="btn btn-ghost" aria-label="아래로" onClick={() => move(i, 1)} disabled={i === rows.length - 1}>↓</button>
                  <button className="btn btn-ghost" aria-label="이 배너 지우기" onClick={() => setRows(rs => rs.filter((_, j) => j !== i))}>✕</button>
                </span>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <div style={{
                  width: r.kind === 'icon' ? 56 : 160, height: r.kind === 'icon' ? 56 : 40, flexShrink: 0,
                  border: '1.5px dashed var(--line)', display: 'grid', placeItems: 'center', overflow: 'hidden',
                }}>
                  {r.img && <BlobImg fileRef={r.img} alt="" imgStyle={{ objectFit: 'contain' }} />}
                </div>
                <input id={`nb-file-${r.id}`} type="file" accept="image/*" style={{ display: 'none' }}
                  onChange={async e => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) await upload(i, f);
                  }} />
                <button className="btn btn-ghost" disabled={busy}
                  onClick={() => document.getElementById(`nb-file-${r.id}`)?.click()}>
                  {r.img ? '이미지 바꾸기' : '이미지 올리기'}
                </button>
              </div>
              <KInput placeholder="홈 이름 (예: Moonlight)" value={r.name} onChange={e => setRow(i, { name: e.target.value })} />
              <KInput placeholder="주소 (예: https://moonlight.vercel.app)" value={r.href} onChange={e => setRow(i, { href: e.target.value })} />
            </div>
          ))}
          <button className="btn btn-ghost" onClick={() => setRows(rs => [...rs, { id: newId(), kind: 'wide', img: '', name: '', href: '' }])}>
            + 배너 추가
          </button>
        </div>
      </Modal>
    </div>
  );
}
