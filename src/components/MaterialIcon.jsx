import React, { useState } from 'react';
import { createPortal } from 'react-dom';

// 아이템 아이콘.
//  - 마우스를 올리면 현재 언어로 아이템 이름을 툴팁으로 표시
//  - 아이콘 파일이 없거나 로드에 실패하면 이름 첫 글자를 넣은 회색 칸으로 대체
export default function MaterialIcon({ item, language, className = '' }) {
  const [failed, setFailed] = useState(false);
  const [tip, setTip] = useState(null); // { x, y } : 아이콘 위쪽 중앙 (화면 좌표)
  const name = item.names?.[language] || item.names?.en || item.id;

  const showTip = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setTip({ x: r.left + r.width / 2, y: r.top });
  };
  const hideTip = () => setTip(null);

  const icon = (!item.icon || failed) ? (
    <span
      className={`w-6 h-6 rounded bg-[#e5e7eb] text-[#4b5563] text-[11px] font-bold flex items-center justify-center shrink-0 ${className}`}
    >
      {name.slice(0, 1)}
    </span>
  ) : (
    <img
      src={`${import.meta.env.BASE_URL}items/${item.icon}`}
      alt={name}
      className={`w-6 h-6 object-contain ${className}`}
      onError={() => setFailed(true)}
    />
  );

  return (
    <span className="inline-flex shrink-0" onMouseEnter={showTip} onMouseLeave={hideTip}>
      {icon}
      {/* 카드의 overflow-hidden / 헤더의 backdrop-blur에 잘리지 않도록 body에 직접 렌더링 */}
      {tip && createPortal(
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-full -mt-1.5 px-2 py-1 rounded-md bg-[#1f2937] text-white text-xs font-bold whitespace-nowrap shadow-lg"
          style={{ left: tip.x, top: tip.y }}
        >
          {name}
        </div>,
        document.body
      )}
    </span>
  );
}
