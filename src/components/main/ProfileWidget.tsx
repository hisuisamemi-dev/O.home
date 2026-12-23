'use client';
// 자기소개 위젯 (PROFILE) — サメ帝国 추가
// 대표 이미지 한 장 · 자기소개 글 · 교환용 배너(+ 홈 주소 복사)
// 편집모드에서 우클릭 → 설정으로 내용을 고친다 (다른 위젯과 같은 방식)
import React, { useEffect, useState } from 'react';
import { WidgetConf, useMainStore } from '@/lib/mainStore';
import { useAuth } from '@/lib/auth';
import { Modal } from '@/components/ui/Modal';
import { KInput, KTextarea } from '@/components/ui/Kit';
import { BlobImg, putBlob } from '@/lib/blobStore';
import { shrinkImage } from '@/lib/shrinkImage';
import { useToast } from '@/components/ui/Toast';

interface ProfileSettings {
  title?: string;   // 제목줄 글자 (기본 PROFILE)
  img?: string;     // 대표 이미지
  bio?: string;     // 자기소개 글 (여러 줄)
  banner?: string;  // 교환용 배너 이미지
}

/* 편집모드 우클릭 「설정」 → 이 위젯의 설정 창 열기 (widgets.tsx와 같은 방식) */
function useEditEvent(id: string, onOpen: () => void) {
  useEffect(() => {
    const h = (e: Event) => { if ((e as CustomEvent).detail?.id === id) onOpen(); };
    window.addEventListener('ohome-widget-edit', h);
    return () => window.removeEventListener('ohome-widget-edit', h);
  }, [id, onOpen]);
}

export function ProfileWidget({ conf }: { conf: WidgetConf }) {
  const { isAdmin } = useAuth();
  const { updateWidget } = useMainStore();
  const toast = useToast();
  const s = conf.settings as ProfileSettings;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ProfileSettings>(s);
  const [copied, setCopied] = useState<'' | 'home' | 'banner'>('');
  const [busy, setBusy] = useState(false);
  useEditEvent(conf.id, () => { setDraft({ ...s }); setOpen(true); });

  const empty = !s.img && !s.bio && !s.banner;
  const set = (p: Partial<ProfileSettings>) => setDraft(d => ({ ...d, ...p }));

  // 배너 교환용 — 다른 홈의 배너 칸에 「이미지 주소」와 「링크(홈 주소)」를 넣어 가게 한다
  const bannerUrl = s.banner && /^https?:\/\//i.test(s.banner) ? s.banner : '';
  const copy = async (what: 'home' | 'banner') => {
    try {
      await navigator.clipboard.writeText(what === 'home' ? window.location.origin + '/' : bannerUrl);
      setCopied(what);
      setTimeout(() => setCopied(''), 1600);
    } catch {
      toast('복사하지 못했습니다 — 길게 눌러 직접 복사해 주세요');
    }
  };

  // 대표 이미지는 줄여서(위치 정보도 지움), 배너는 화질 그대로(움짤 포함) 올린다
  const upload = async (f: File, key: 'img' | 'banner') => {
    setBusy(true);
    try {
      const id = await putBlob(key === 'img' ? await shrinkImage(f, 1600) : f);
      set({ [key]: id } as Partial<ProfileSettings>);
      toast('이미지가 올라갔습니다 — SAVE를 눌러야 저장됩니다');
    } finally {
      setBusy(false);
    }
  };
  const pick = (key: 'img' | 'banner') => document.getElementById(`pf-${key}-${conf.id}`)?.click();

  return (
    <div className="panel widget prof-w">
      <h4>{s.title || 'PROFILE'}</h4>

      {empty ? (
        <p className="pf-empty">{isAdmin ? '자기소개 — 편집모드에서 우클릭 → 설정' : ''}</p>
      ) : (
        <div className="pf-body">
          {s.img && (
            <div className="pf-img">
              <BlobImg fileRef={s.img} alt="대표 이미지" imgStyle={{ height: 'auto', display: 'block' }} />
            </div>
          )}
          {s.bio && <p className="pf-bio">{s.bio}</p>}
          {s.banner && (
            <div className="pf-banner">
              <span className="pf-banner-h">BANNER</span>
              <div className="pf-banner-img">
                <BlobImg fileRef={s.banner} alt="교환용 배너" imgStyle={{ width: 'auto', height: 'auto', maxWidth: '100%', display: 'block' }} />
              </div>
              <div className="pf-copies">
                {bannerUrl && (
                  <button type="button" className="pf-copy" onClick={() => copy('banner')}>
                    {copied === 'banner' ? '복사됨!' : '배너 주소 복사'}
                  </button>
                )}
                <button type="button" className="pf-copy" onClick={() => copy('home')}>
                  {copied === 'home' ? '복사됨!' : '홈 주소 복사'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="자기소개"
        desc="대표 이미지 · 자기소개 글 · 교환용 배너 — 비워 둔 칸은 위젯에 안 나옵니다"
        actions={<>
          <button className="btn btn-ghost" onClick={() => setOpen(false)}>CANCEL</button>
          <button className="btn btn-dark" disabled={busy} onClick={() => {
            updateWidget(conf.id, { settings: { ...conf.settings, ...draft } }, { persist: true });
            setOpen(false);
          }}>SAVE</button>
        </>}>
        <div style={{ display: 'grid', gap: 12 }}>
          <KInput placeholder="제목줄 글자 (비우면 PROFILE)" value={draft.title ?? ''}
            onChange={e => set({ title: e.target.value })} />

          {(['img', 'banner'] as const).map(key => (
            <div key={key} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <div style={{
                width: key === 'img' ? 72 : 140, height: key === 'img' ? 72 : 36, flexShrink: 0,
                overflow: 'hidden', border: '1.5px dashed var(--line)', display: 'grid', placeItems: 'center',
              }}>
                {draft[key] && <BlobImg fileRef={draft[key]} alt="" imgStyle={{ objectFit: 'contain' }} />}
              </div>
              <input id={`pf-${key}-${conf.id}`} type="file" accept="image/*" style={{ display: 'none' }}
                onChange={async e => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) await upload(f, key);
                }} />
              <div style={{ display: 'grid', gap: 6 }}>
                <b style={{ fontSize: 12 }}>{key === 'img' ? '대표 이미지' : '교환용 배너'}</b>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-ghost" disabled={busy} onClick={() => pick(key)}>
                    {draft[key] ? '바꾸기' : '올리기'}
                  </button>
                  {draft[key] && <button className="btn btn-ghost" onClick={() => set({ [key]: undefined })}>빼기</button>}
                </div>
              </div>
            </div>
          ))}
          <KInput placeholder="또는 배너 이미지 주소 직접 입력 (예: https://내홈주소/banner.png)"
            value={draft.banner && /^https?:\/\//i.test(draft.banner) ? draft.banner : ''}
            onChange={e => set({ banner: e.target.value.trim() || undefined })} />

          <KTextarea placeholder="자기소개 글 (여러 줄 가능)" value={draft.bio ?? ''} rows={6}
            onChange={e => set({ bio: e.target.value })} />
        </div>
      </Modal>
    </div>
  );
}
