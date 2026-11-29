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

    const naturePool = allPaths.filter((p) => /tree|pine|oak|bush|plant|rock|stone|grass|log/i.test(p));
    const vehiclePool = allPaths.filter((p) => /car|jeep|truck|vehicle|heli|tank|buggy|van|suv|taxi|police/i.test(p));
    const buildingPool = allPaths.filter((p) => !naturePool.includes(p) && !vehiclePool.includes(p));

    const activeNature = naturePool.length > 0 ? naturePool : allPaths.slice(0, 10);
    const activeBuildings = buildingPool.length > 0 ? buildingPool : allPaths;

    // 1. Harita geneline 320 adet CC0 ağaç, kaya ve doğa objesi
    for (let i = 0; i < 320; i++) {
      const tx = -1900 + ((i * 113) % 3450);
      const tz = -540 + ((i * 157) % 1080);
      const ty = this.world.getHeightAt(tx, tz);
      if (ty < 0.35 || ty > 95) continue;

      const path = activeNature.at(i % activeNature.length)!;
      const isRock = /rock|stone/i.test(path);
      await this.registry.spawnInstance(path, `nat_${i}`, new Vector3(tx, ty, tz), (i * 0.7) % Math.PI, isRock ? 2.6 : 7.8);
    }

    // 2. Her bölgeye 14 adet CC0 bina, kule, duvar ve şehir yapısı (Toplam 154+ yapı)
    for (let rIdx = 0; rIdx < MARMARA_REGIONS.length; rIdx++) {
      const reg = MARMARA_REGIONS.at(rIdx)!;
      for (let i = 0; i < 14; i++) {
        const col = (i % 4) - 1.5;
        const row = Math.floor(i / 4) - 1.5;
        const bx = reg.x + col * 24;
        const bz = reg.z + row * 24;
        const by = this.world.getHeightAt(bx, bz);
        if (by < 0.35) continue;

        const path = activeBuildings.at((rIdx * 7 + i) % activeBuildings.length)!;
        await this.registry.spawnInstance(path, `cityBld_${rIdx}_${i}`, new Vector3(bx, by, bz), (i % 4) * (Math.PI / 2), 9.5);
      }
    }

    // 3. Bölgelere CC0 araçlar
    const activeVeh = vehiclePool.length > 0 ? vehiclePool : allPaths.slice(-6);
    for (let rIdx = 0; rIdx < MARMARA_REGIONS.length; rIdx++) {
      const reg = MARMARA_REGIONS.at(rIdx)!;
      const vx = reg.x + 12;
      const vz = reg.z - 12;
      const vy = Math.max(0.35, this.world.getHeightAt(vx, vz));
      const path = activeVeh.at(rIdx % activeVeh.length)!;
      await this.registry.spawnInstance(path, `cityVeh_${rIdx}`, new Vector3(vx, vy, vz), (rIdx * 0.5) % Math.PI, 4.4);
    }
  }
}
