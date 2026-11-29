import { EngineManager } from './core/EngineManager';
import { detectPlatform } from './core/GameConfig';
import { BaseScene } from './scenes/BaseScene';
import { InputManager } from './systems/InputManager';
import { LobbyAndHud } from './ui/LobbyAndHud';

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('renderCanvas') as HTMLCanvasElement;
  const uiRoot = document.getElementById('ui-root') as HTMLElement;
  const platform = detectPlatform();
  const em = await EngineManager.create(canvas, platform);
  const input = new InputManager(canvas);

  const fpsBadge = document.createElement('div');
  fpsBadge.style.cssText =
    'position:fixed;top:52px;left:14px;background:rgba(10,15,24,0.86);border:1px solid #22c55e;color:#4ade80;font-family:monospace;font-size:12px;font-weight:bold;padding:4px 10px;border-radius:6px;z-index:60;pointer-events:none;';
  fpsBadge.textContent = '⚡ 120 FPS • AŞIRI AKICI';
  uiRoot.appendChild(fpsBadge);

  let gameRef: BaseScene | null = null;
  const hud = new LobbyAndHud(uiRoot, platform, em.backend, input, () => {
    input.setEnabled(true);
    gameRef?.startMatch();
  });

  const game = new BaseScene(em.engine, input, hud);
  gameRef = game;

  let frameCount = 0;
  let lastFpsTime = performance.now();

  em.engine.runRenderLoop(() => {
    const dt = Math.min(em.engine.getDeltaTime() / 1000, 0.05);
    game.update(dt);
    game.scene.render();

    frameCount++;
    const now = performance.now();
    if (now - lastFpsTime >= 400) {
      const fps = Math.round((frameCount * 1000) / (now - lastFpsTime));
      const ms = (1000 / Math.max(1, fps)).toFixed(1);
      fpsBadge.style.color = fps >= 55 ? '#4ade80' : '#facc15';
      fpsBadge.textContent = `⚡ ${fps} FPS (${ms} ms) • AŞIRI AKICI`;
      frameCount = 0;
      lastFpsTime = now;
    }
  });

  window.addEventListener('resize', () => em.engine.resize());
}

bootstrap();
