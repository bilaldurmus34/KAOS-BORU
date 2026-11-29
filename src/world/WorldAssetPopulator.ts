import { Scene, Vector3 } from '@babylonjs/core';
import { AssetRegistry } from '../core/AssetRegistry';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export class WorldAssetPopulator {
  public readonly registry: AssetRegistry;

  constructor(scene: Scene, private readonly world: MarmaraWorld) {
    this.registry = new AssetRegistry(scene);
    this.populateAllGlbAssets();
  }

  private async populateAllGlbAssets(): Promise<void> {
    const allPaths = await this.registry.loadManifest();
    console.log('KAOS-BORU Yuklenen GLB Sayisi:', allPaths.length);
    if (allPaths.length === 0) return;

    const trees = allPaths.filter((p) => /tree|pine|oak|bush|plant|palm|foliage/i.test(p));
    const rocks = allPaths.filter((p) => /rock|stone|cliff|boulder/i.test(p));
    const vehicles = allPaths.filter((p) => /car|jeep|truck|vehicle|heli|tank|buggy|van|suv|taxi|police|ambulance/i.test(p));
    const propsAndBuildings = allPaths.filter((p) => !trees.includes(p) && !rocks.includes(p) && !vehicles.includes(p));

    const treePool = trees.length > 0 ? trees : allPaths.slice(0, 8);
    const rockPool = rocks.length > 0 ? rocks : allPaths.slice(8, 16);
    const bldPool = propsAndBuildings.length > 0 ? propsAndBuildings : allPaths;
    const vehPool = vehicles.length > 0 ? vehicles : allPaths.slice(-8);

    // 1. 280 adet gerçek 3D GLB Ağaç & Bitki
    for (let i = 0; i < 280; i++) {
      const tx = -2450 + ((i * 137) % 5000);
      const tz = -420 + ((i * 173) % 740);
      const ty = this.world.getHeightAt(tx, tz);
      if (ty < 0.8) continue;
      const file = treePool.at(i % treePool.length)!;
      await this.registry.spawnInstance(file, `glbTree_${i}`, new Vector3(tx, ty, tz), (i * 0.7) % Math.PI, 7.5);
    }

    // 2. 120 adet gerçek 3D GLB Kaya & Doğa Detayı
    for (let i = 0; i < 120; i++) {
      const rx = -2450 + ((i * 191) % 5000);
      const rz = -420 + ((i * 211) % 740);
      const ry = this.world.getHeightAt(rx, rz);
      if (ry < 0.8) continue;
      const file = rockPool.at(i % rockPool.length)!;
      await this.registry.spawnInstance(file, `glbRock_${i}`, new Vector3(rx, ry, rz), (i * 1.1) % Math.PI, 2.8);
    }

    // 3. 15 Şehir & Karadeniz Sahil Kasabasına 180 adet gerçek 3D GLB Bina, Duvar, Kule ve Sokak Objesi
    for (let rIdx = 0; rIdx < MARMARA_REGIONS.length; rIdx++) {
      const reg = MARMARA_REGIONS.at(rIdx)!;
      for (let i = 0; i < 12; i++) {
        const bx = reg.x + ((i % 4) - 1.5) * 28;
        const bz = reg.z + (Math.floor(i / 4) - 1) * 28;
        const by = this.world.getHeightAt(bx, bz);
        if (by < 0.8) continue;
        const file = bldPool.at((rIdx * 11 + i) % bldPool.length)!;
        await this.registry.spawnInstance(file, `glbCity_${rIdx}_${i}`, new Vector3(bx, by, bz), (i % 4) * (Math.PI / 2), 9.0);
      }
    }

    // 4. Her şehre 2 adet gerçek 3D GLB Araç (Toplam 30 Araç)
    for (let rIdx = 0; rIdx < MARMARA_REGIONS.length; rIdx++) {
      const reg = MARMARA_REGIONS.at(rIdx)!;
      for (let v = 0; v < 2; v++) {
        const vx = reg.x + (v === 0 ? 18 : -18);
        const vz = reg.z + 14;
        const vy = Math.max(1.8, this.world.getHeightAt(vx, vz));
        const file = vehPool.at((rIdx + v) % vehPool.length)!;
        await this.registry.spawnInstance(file, `glbVeh_${rIdx}_${v}`, new Vector3(vx, vy, vz), (rIdx + v) * 0.8, 4.5);
      }
    }
  }
}
