import { Engine, WebGPUEngine } from '@babylonjs/core';
import { PlatformType } from './GameConfig';

export type ActiveBackend = 'WebGPU' | 'WebGL2';

export class EngineManager {
  public readonly engine: Engine | WebGPUEngine;
  public readonly backend: ActiveBackend;

  private constructor(engine: Engine | WebGPUEngine, backend: ActiveBackend, platform: PlatformType) {
    this.engine = engine;
    this.backend = backend;
    const dpr = platform === 'mobile' ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.25);
    this.engine.setHardwareScalingLevel(1 / dpr);
  }

  public static async create(canvas: HTMLCanvasElement, platform: PlatformType): Promise<EngineManager> {
    if (navigator.gpu && (await WebGPUEngine.IsSupportedAsync)) {
      try {
        const wgpu = new WebGPUEngine(canvas, { antialias: false, adaptToDeviceRatio: true });
        await wgpu.initAsync();
        return new EngineManager(wgpu, 'WebGPU', platform);
      } catch {}
    }
    const wgl = new Engine(canvas, false, {
      preserveDrawingBuffer: false,
      stencil: false,
      powerPreference: 'high-performance'
    });
    return new EngineManager(wgl, 'WebGL2', platform);
  }
}
