/**
 * 描画の仕上げ（4倍MSAAのHDR描画先 → 明るいLEDと灯だけのにじみ → 表示用の色 → 写真らしい仕上げ）
 */

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { bloomPureRedByRedChannel } from "./led-optics.js";

export function createPostProcessing({ renderer, scene, camera, width, height }) {
  // ※ GTAOPass は透明ハロー・雨だれ・発光LEDを遮蔽して表示面を黒潰れさせるため使用せず、
  //    高解像度シャドウマップ＋接地コンタクトシャドウでクリーンに陰影を表現する。
  const isWebGL2 = renderer.capabilities.isWebGL2;
  const supportsHalfFloat =
    isWebGL2 &&
    (renderer.extensions.has("EXT_color_buffer_half_float") ||
      renderer.extensions.has("EXT_color_buffer_float"));
  const renderTarget = new THREE.WebGLRenderTarget(width, height, {
    type: supportsHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
    samples: isWebGL2 ? 4 : 0,
  });
  const composer = new EffectComposer(renderer, renderTarget);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(width, height);
  composer.addPass(new RenderPass(scene, camera));

  // ブルームは柔らかい低周波発光のため半解像度で計算し、見た目を維持しつつフラグメント負荷を1/4化
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
    0.22, // strength（昼間は控えめ）
    0.26, // radius
    1.25  // threshold（1.25超の高輝度LED・白熱灯コアのみ選択発光、空は発光させない）
  );
  bloomPureRedByRedChannel(bloomPass);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // カメラ光学仕上げパス（極微な周辺減光・画面端色収差・実写CMOSグレイン・穏やかなS字コントラスト）
  const photoFinishPass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uVignette: { value: 0.15 },
      uGrain: { value: 0.008 },
      uChroma: { value: 0.00055 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uVignette;
      uniform float uGrain;
      uniform float uChroma;
      varying vec2 vUv;

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      void main() {
        vec2 centered = vUv - 0.5;
        float r2 = dot(centered, centered);

        // 画面端のみに極微細な横方向色収差（中央はゼロで文字・LEDの鮮鋭度を維持）
        vec2 shift = centered * r2 * uChroma;
        float cr = texture2D(tDiffuse, vUv + shift).r;
        float cg = texture2D(tDiffuse, vUv).g;
        float cb = texture2D(tDiffuse, vUv - shift).b;
        vec3 col = vec3(cr, cg, cb);

        // 穏やかな写真調S字マイクロコントラスト（暗部を引き締めハイライトを自然にロールオフ）
        vec3 sCurve = col * col * (3.0 - 2.0 * col);
        col = mix(col, sCurve, 0.07);

        // 自然なレンズ周辺減光（ヴィネット）
        float vig = 1.0 - smoothstep(0.32, 1.18, r2 * 2.4) * uVignette;
        col *= vig;

        // 微細な実写CMOSセンサーグレイン（中間調に軽く乗り、白飛び部では抑える）
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        float g = (hash12(gl_FragCoord.xy) - 0.5) * uGrain * (1.0 - luma * 0.45);
        col = clamp(col + g, 0.0, 1.0);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  composer.addPass(photoFinishPass);

  return {
    render: () => composer.render(),
    setSize(w, h) {
      composer.setSize(w, h);
      bloomPass.setSize(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    },
    setTimeMode(isNight) {
      bloomPass.strength = isNight ? 0.48 : 0.22;
      bloomPass.radius = isNight ? 0.34 : 0.26;
      bloomPass.threshold = isNight ? 1.05 : 1.25;
      photoFinishPass.uniforms.uVignette.value = isNight ? 0.22 : 0.15;
      photoFinishPass.uniforms.uGrain.value = isNight ? 0.014 : 0.008;
    },
  };
}
