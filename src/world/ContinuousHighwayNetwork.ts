import { Color3, MeshBuilder, PBRMaterial, Scene } from '@babylonjs/core';
import { HighDetailPbrTextures } from '../core/HighDetailPbrTextures';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export class ContinuousHighwayNetwork {
  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.buildHighways();
  }

  private buildHighways(): void {
    const roadMat = HighDetailPbrTextures.createAsphaltMaterial(this.scene);
    const railMat = new PBRMaterial('kbRailPBR', this.scene);
    railMat.albedoColor = new Color3(0.68, 0.72, 0.76);
    railMat.metallic = 0.85;
    railMat.roughness = 0.3;

    const pairs = [
      { a: 0, b: 1 }, { a: 2, b: 3 }, { a: 2, b: 4 }, { a: 4, b: 5 },
      { a: 5, b: 6 }, { a: 6, b: 7 }, { a: 7, b: 8 }, { a: 8, b: 9 },
      { a: 9, b: 10 }, { a: 10, b: 11 }, { a: 11, b: 12 }, { a: 12, b: 13 }, { a: 13, b: 14 }
    ];

    pairs.forEach((p, rIdx) => {
      const regA = MARMARA_REGIONS.at(p.a)!;
      const regB = MARMARA_REGIONS.at(p.b)!;
      const dist = Math.hypot(regB.x - regA.x, regB.z - regA.z);
      const steps = Math.max(12, Math.ceil(dist / 26));
      const segLen = dist / steps + 1.8;
      const rotY = -Math.atan2(regB.z - regA.z, regB.x - regA.x);

      for (let s = 0; s < steps; s++) {
        const t = (s + 0.5) / steps;
        const sx = regA.x + (regB.x - regA.x) * t;
        const sz = regA.z + (regB.z - regA.z) * t;
        const sy = this.world.getHeightAt(sx, sz);
        if (sy < 0.2) continue;

        const seg = MeshBuilder.CreateBox(`hw_${rIdx}_${s}`, { width: segLen, height: 0.35, depth: 11 }, this.scene);
        seg.position.set(sx, sy + 0.16, sz);
        seg.rotation.y = rotY;
        seg.material = roadMat;
        seg.isPickable = false;

        if (s % 2 === 0) {
          const rail = MeshBuilder.CreateBox(`hwRail_${rIdx}_${s}`, { width: segLen * 0.9, height: 0.5, depth: 0.22 }, this.scene);
          rail.parent = seg;
          rail.position.set(0, 0.35, 5.2);
          rail.material = railMat;
          rail.isPickable = false;
        }
      }
    });
  }
}
