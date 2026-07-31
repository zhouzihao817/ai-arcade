// ============================================================
//  CyberBackground — 全屏固定背景层
//  三层叠加：径向渐变霓虹光晕 + 网格线纹理 + 扫描线
//  ============================================================

export default function CyberBackground() {
  return (
    <div className="cyber-bg">
      {/* 径向渐变光晕（缓慢漂移） */}
      <div className="cyber-bg__glow" />
      {/* 网格线纹理（5% 透明度，径向遮罩） */}
      <div className="cyber-bg__grid" />
      {/* 扫描线纹理（复古 CRT 感） */}
      <div className="cyber-bg__scanlines" />
    </div>
  );
}