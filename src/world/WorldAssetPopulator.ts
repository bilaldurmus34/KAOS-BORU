import { Scene, Vector3 } from '@babylonjs/core';
import { AssetRegistry } from '../core/AssetRegistry';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export class WorldAssetPopulator {
  public readonly registry: AssetRegistry;

  constructor(scene: Scene, private readonly world: MarmaraWorld) {
    this.registry = new AssetRegistry(scene);
    this.populateAll();
  }

  private async populateAll(): Promise<void> {
    const allPaths = await this.registry.loadManifest();
    if (allPaths.length === 0) return;

    const trees = this.registry.getPathsByKeyword(['tree', 'pine', 'oak', 'bush', 'plant']);
    const rocks = this.registry.getPathsByKeyword(['rock', 'stone', 'cliff']);
    const buildings = this.registry.getPathsByKeyword(['building', 'house', 'tower', 'hangar', 'wall', 'structure']);
    const vehicles = this.registry.getPathsByKeyword(['car', 'jeep', 'truck', 'vehicle', 'heli', 'tank', 'buggy']);

    // 1. Organik Ağaç ve Kaya Dağılımı (GPU Instancing)
    if (trees.length > 0) {
      for (let i = 0; i < 180; i++) {
        const tx = -1880 + ((i * 113) % 3350);
        const tz = -520 + ((i * 157) % 1020);
        const ty = this.world.getHeightAt(tx, tz);
        if (ty < 0.35 || ty > 85) continue;
        const chosen = trees.at(i % trees.length)!;
        await this.registry.spawnInstance(chosen, `cc0Tree_${i}`, new Vector3(tx, ty, tz), (i * 0.7) % Math.PI, 7.5);
      }
    }

    if (rocks.length > 0) {
      for (let i = 0; i < 90; i++) {
        const rx = -1850 + ((i * 139) % 3300);
        const rz = -500 + ((i * 179) % 1000);
        const ry = this.world.getHeightAt(rx, rz);
        if (ry < 0.35) continue;
        const chosen = rocks.at(i % rocks.length)!;
        await this.registry.spawnInstance(chosen, `cc0Rock_${i}`, new Vector3(rx, ry, rz), (i * 0.9) % Math.PI, 2.8);
      }
    }

    // 2. Bölgesel Şehir ve Üs Yapıları
    if (buildings.length > 0) {
      for (let rIdx = 0; rIdx < MARMARA_REGIONS.length; rIdx++) {
        const reg = MARMARA_REGIONS.at(rIdx)!;
        for (let i = 0; i < 4; i++) {
          const bx = reg.x + (i % 2 === 0 ? -24 : 24);
          const bz = reg.z + (i < 2 ? -24 : 24);
          const by = this.world.getHeightAt(bx, bz);
          const nearBridge = (Math.abs(bz - 115) < 55 || Math.abs(bz - 420) < 55) && bx > -1780 && bx < -1540;
          if (by < 0.35 || nearBridge) continue;
          const chosen = buildings.at((rIdx + i) % buildings.length)!;
          await this.registry.spawnInstance(chosen, `cc0Bld_${rIdx}_${i}`, new Vector3(bx, by, bz), (i % 4) * (Math.PI / 2), 11.5);
        }
      }
    }

    // 3. Saha Araç Görselleri
    if (vehicles.length > 0) {
      for (let i = 0; i < Math.min(8, vehicles.length); i++) {
        const reg = MARMARA_REGIONS.at(i % MARMARA_REGIONS.length)!;
        const vx = reg.x + 15;
        const vz = reg.z + 12;
        const vy = Math.max(0.35, this.world.getHeightAt(vx, vz));
        await this.registry.spawnInstance(vehicles.at(i)!, `cc0Veh_${i}`, new Vector3(vx, vy, vz), 0, 4.4);
      }
    }
  }
}
