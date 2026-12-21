'use client';
// 바로가기 위젯 (LINKS) — サメ帝国 추가
// 줄마다 「제목 · 한 줄 설명 · 링크」 카드, 오른쪽에 › 표시
// 편집모드에서 우클릭 → 설정으로 줄을 추가 · 수정 · 순서 변경 (다른 위젯과 같은 방식)
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { WidgetConf, useMainStore } from '@/lib/mainStore';
import { useAuth } from '@/lib/auth';
import { Modal } from '@/components/ui/Modal';
import { KInput } from '@/components/ui/Kit';
import { normalizeInternalLink } from '@/lib/link';

interface ShortcutItem { label: string; desc?: string; href: string }
interface ShortcutSettings { title?: string; items?: ShortcutItem[] }

/* 편집모드 우클릭 「설정」 → 이 위젯의 설정 창 열기 (widgets.tsx와 같은 방식) */
function useEditEvent(id: string, onOpen: () => void) {
  useEffect(() => {
    const h = (e: Event) => { if ((e as CustomEvent).detail?.id === id) onOpen(); };
    window.addEventListener('ohome-widget-edit', h);
    return () => window.removeEventListener('ohome-widget-edit', h);
  }, [id, onOpen]);
}

const isExternal = (href: string) => /^https?:\/\//i.test(href);

export function ShortcutWidget({ conf }: { conf: WidgetConf }) {
  const router = useRouter();
  const { isAdmin } = useAuth();
  const { updateWidget } = useMainStore();
  const s = conf.settings as ShortcutSettings;
  const items = (s.items ?? []).filter(it => it.label && it.href);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(s.title ?? '');
  const [rows, setRows] = useState<ShortcutItem[]>([]);
  useEditEvent(conf.id, () => {
    setTitle(s.title ?? '');
    setRows((s.items ?? []).length ? (s.items ?? []).map(r => ({ ...r })) : [{ label: '', desc: '', href: '' }]);
    setOpen(true);
  });

  const go = (e: React.MouseEvent, href: string) => {
    if (isExternal(href)) return;            // 바깥 주소는 새 탭(a 태그 기본 동작)
    e.preventDefault();
    router.push(href);
  };
  const setRow = (i: number, p: Partial<ShortcutItem>) =>
    setRows(rs => rs.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const move = (i: number, d: -1 | 1) =>
    setRows(rs => {
      const j = i + d;
      if (j < 0 || j >= rs.length) return rs;
      const n = [...rs];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });

  return (
    <div className="panel widget sc-w">
      <h4>{s.title || 'LINKS'}</h4>

      {items.length === 0 ? (
        <p className="sc-empty">{isAdmin ? '바로가기 — 편집모드에서 우클릭 → 설정' : ''}</p>
      ) : (
        <ul className="sc-list">
          {items.map((it, i) => (
            <li key={i}>
              <a className="sc-item" href={it.href} onClick={e => go(e, it.href)}
                {...(isExternal(it.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                <span className="sc-ic" aria-hidden="true" />
                <span className="sc-tx">
                  <b>{it.label}</b>
                  {it.desc && <small>{it.desc}</small>}
                </span>
                <span className="sc-arr" aria-hidden="true">›</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="바로가기"
        desc="줄마다 제목 · 한 줄 설명(선택) · 주소 — 홈 안 주소는 /guest 처럼, 바깥 주소는 https:// 부터"
        actions={<>
          <button className="btn btn-ghost" onClick={() => setOpen(false)}>CANCEL</button>
          <button className="btn btn-dark" onClick={() => {
            const clean = rows
              .map(r => ({ label: r.label.trim(), desc: (r.desc ?? '').trim(), href: normalizeInternalLink(r.href) }))
              .filter(r => r.label && r.href);
            updateWidget(conf.id, { settings: { ...conf.settings, title, items: clean } }, { persist: true });
            setOpen(false);
          }}>SAVE</button>
        </>}>
        <div style={{ display: 'grid', gap: 12 }}>
          <KInput placeholder="제목줄 글자 (비우면 LINKS)" value={title} onChange={e => setTitle(e.target.value)} />
          {rows.map((r, i) => (
            <div key={i} style={{ display: 'grid', gap: 6, padding: 10, border: '1.5px dashed var(--line)' }}>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <b style={{ fontSize: 12, marginRight: 'auto' }}>{i + 1}</b>
                <button className="btn btn-ghost" aria-label="위로" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
                <button className="btn btn-ghost" aria-label="아래로" onClick={() => move(i, 1)} disabled={i === rows.length - 1}>↓</button>
                <button className="btn btn-ghost" aria-label="이 줄 지우기"
                  onClick={() => setRows(rs => rs.filter((_, j) => j !== i))}>✕</button>
              </div>
              <KInput placeholder="제목 (예: 공지 맞추기)" value={r.label} onChange={e => setRow(i, { label: e.target.value })} />
              <KInput placeholder="한 줄 설명 — 선택 (예: 처음 오셨다면)" value={r.desc ?? ''} onChange={e => setRow(i, { desc: e.target.value })} />
              <KInput placeholder="주소 (예: /board?b=... 또는 https://...)" value={r.href} onChange={e => setRow(i, { href: e.target.value })} />
            </div>
          ))}
          <button className="btn btn-ghost" onClick={() => setRows(rs => [...rs, { label: '', desc: '', href: '' }])}>
            + 바로가기 추가
          </button>
        </div>
      </Modal>
    </div>
  );
}
