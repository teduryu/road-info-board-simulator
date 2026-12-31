/**
 * 第1世代 C型（表示板の差し替え式）SVGリグ
 * 昭和47年通達の図-2（1,100×1,200mm）を 0.4 px/mm で描く。支柱は推定
 */
export const RIG_SVG = `
<g id="rig-gen1c" style="display:none">
        <g id="gen1cPole">
          <rect x="562" y="512" width="56" height="78" fill="url(#gen1PostOchre)" stroke="#1c1816" stroke-width="1.6"/>
          <polygon points="518,500 662,500 626,530 554,530" fill="url(#gen1BracketOchre)" stroke="#1a1512" stroke-width="1.5"/>
          <polygon points="522,500 658,500 650,510 530,510" fill="#000000" opacity="0.42"/>
        </g>
        <g filter="url(#dropShadow)">
          <rect x="367" y="17" width="446" height="486" rx="3" fill="#8a4200" stroke="#2a1400" stroke-width="1.8"/>
          <rect x="370" y="20" width="440" height="480" rx="1.5" fill="url(#gen1BoxOchre)" stroke="#5c2c00" stroke-width="1"/>
          <g fill="#6b3400" stroke="#2f1700" stroke-width="0.8">
            <circle cx="380" cy="30" r="3"/><circle cx="800" cy="30" r="3"/>
            <circle cx="380" cy="490" r="3"/><circle cx="800" cy="490" r="3"/>
          </g>
          <g id="gen1cHeader"></g>
          <g id="gen1cHolders"></g>
          <g id="gen1cPlates"></g>
          <g id="gen1cHolderLips"></g>
        </g>
</g>
`;
