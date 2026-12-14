'use client';
// 빈 창 위젯 (WINDOW) — 제목줄 글자만 있는 빈 창
// 위에 「이미지」·「자유 텍스트」 위젯을 겹쳐 올려 꾸미는 바탕용
// 편집모드에서 우클릭 → 설정으로 제목을 고친다 (다른 위젯과 같은 방식)
import React, { useEffect, useState } from 'react';
import { WidgetConf, useMainStore } from '@/lib/mainStore';
import { Modal } from '@/components/ui/Modal';
import { KInput } from '@/components/ui/Kit';

/* 편집모드 우클릭 「설정」 → 이 위젯의 설정 창 열기 (widgets.tsx와 같은 방식) */
function useEditEvent(id: string, onOpen: () => void) {
  useEffect(() => {
    const h = (e: Event) => { if ((e as CustomEvent).detail?.id === id) onOpen(); };
    window.addEventListener('ohome-widget-edit', h);
    return () => window.removeEventListener('ohome-widget-edit', h);
  }, [id, onOpen]);
}

export function BlankWidget({ conf }: { conf: WidgetConf }) {
  const { updateWidget } = useMainStore();
  const title = (conf.settings.title as string) ?? '';
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(title);
  useEditEvent(conf.id, () => { setDraft(title); setOpen(true); });

  return (
    <div className="panel widget blank-w">
      <h4>{title || ' '}</h4>
      <div className="bk-body" />

      <Modal open={open} onClose={() => setOpen(false)} title="빈 창"
        desc="제목줄 글자만 정해요 — 안쪽은 「이미지」·「자유 텍스트」 위젯을 겹쳐 올려 꾸미세요"
        actions={<>
          <button className="btn btn-ghost" onClick={() => setOpen(false)}>CANCEL</button>
          <button className="btn btn-dark" onClick={() => {
            updateWidget(conf.id, { settings: { ...conf.settings, title: draft } }, { persist: true }); setOpen(false);
          }}>SAVE</button>
        </>}>
        <KInput value={draft} placeholder="제목 (비우면 글자 없이 파란 줄만)"
          onChange={e => setDraft(e.target.value)} />
      </Modal>
    </div>
  );
}
