/* =========================================================
   음악 플레이어 = 작업 표시줄 바로 위 (원래 자리) + 작업 표시줄 「Music」 버튼으로 켜고 끄기
   - 맨 아래에 붙이세요 (비율 조정 블록보다 아래)
   ========================================================= */
@media (min-width: 621px) {
  /* 원래 자리 = 오른쪽 아래, 작업 표시줄 바로 위 */
  .bgm {
    right: 20px !important;
    bottom: calc(var(--taskbar-h) + 12px) !important;
  }
  .bgm.bgm-left {
    bottom: var(--taskbar-h) !important;
  }

  /* Music 버튼으로 숨겼을 때 — 화면에서만 사라지고 음악은 계속 재생 */
  body.bgm-off .bgm {
    visibility: hidden !important;
    pointer-events: none !important;
  }

  /* Music 버튼 (창 버튼보다 짧게 · 음표 아이콘) */
  .taskbar .tb-music {
    width: 120px !important;
  }
  .taskbar .tb-music i {
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' shape-rendering='crispEdges'%3E%3Cpath d='M6 2h8v2H8v8H6z' fill='%230d2a8a'/%3E%3Cpath d='M12 4h2v7h-2z' fill='%230d2a8a'/%3E%3Crect x='2' y='10' width='5' height='4' fill='%233a78e8' stroke='%230d2a8a'/%3E%3Crect x='9' y='9' width='5' height='4' fill='%233a78e8' stroke='%230d2a8a'/%3E%3C/svg%3E") !important;
  }
}
