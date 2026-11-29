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

  const hud = new LobbyAndHud(uiRoot, platform, em.backend, input, () => {
    input.setEnabled(true);
  });

  const game = new BaseScene(em.engine, input, hud);

  em.engine.runRenderLoop(() => {
    const dt = Math.min(em.engine.getDeltaTime() / 1000, 0.05);
    game.update(dt);
    game.scene.render();
  });

  window.addEventListener('resize', () => em.engine.resize());
}

bootstrap();
