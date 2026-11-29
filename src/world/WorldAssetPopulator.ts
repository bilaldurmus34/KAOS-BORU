import { Color3, MeshBuilder, PBRMaterial, Scene, StandardMaterial } from '@babylonjs/core';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export class WorldAssetPopulator {
  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.buildRichEnvironment();
  }

  private buildRichEnvironment(): void {
    const trunkMat = new PBRMaterial('kbTrunkPBR', this.scene);
    trunkMat.albedoColor = new Color3(0.28, 0.19, 0.11);
    trunkMat.roughness = 0.9;

    const leafMat = new PBRMaterial('kbLeafPBR', this.scene);
    leafMat.albedoColor = new Color3(0.11, 0.32, 0.13);
    leafMat.roughness = 0.8;

    const baseTrunk = MeshBuilder.CreateCylinder('bTrunk', { diameter: 0.45, height: 3.5, tessellation: 10 }, this.scene);
    baseTrunk.material = trunkMat;
    baseTrunk.isVisible = false;

    const baseCrown = MeshBuilder.CreateCylinder('bCrown', { diameterTop: 0.2, diameterBottom: 3.8, height: 5.5, tessellation: 12 }, this.scene);
    baseCrown.material = leafMat;
    baseCrown.isVisible = false;

    for (let i = 0; i < 360; i++) {
      const tx = -1900 + ((i * 113) % 3450);
      const tz = -540 + ((i * 157) % 1080);
      const ty = this.world.getHeightAt(tx, tz);
      if (ty < 0.8) continue;

      const t = baseTrunk.createInstance(`t_${i}`);
      t.position.set(tx, ty + 1.75, tz);
      t.isPickable = false;

      const c = baseCrown.createInstance(`c_${i}`);
      c.position.set(tx, ty + 5.2, tz);
      c.isPickable = false;
    }

    const poleMat = new PBRMaterial('kbPolePBR', this.scene);
    poleMat.albedoColor = new Color3(0.18, 0.2, 0.22);
    poleMat.metallic = 0.85;

    const lampMat = new StandardMaterial('kbLampMat', this.scene);
    lampMat.emissiveColor = new Color3(1.0, 0.88, 0.6);

    MARMARA_REGIONS.forEach((reg, idx) => {
      for (let k = 0; k < 4; k++) {
        const lx = reg.x + (k - 1.5) * 16;
        const lz = reg.z + 12;
        const ly = this.world.getHeightAt(lx, lz);
        if (ly < 0.8) continue;

        const pole = MeshBuilder.CreateCylinder(`pole_${idx}_${k}`, { diameter: 0.2, height: 6.2, tessellation: 8 }, this.scene);
        pole.position.set(lx, ly + 3.1, lz);
        pole.material = poleMat;
        pole.isPickable = false;

        const bulb = MeshBuilder.CreateSphere(`bulb_${idx}_${k}`, { diameter: 0.5, segments: 8 }, this.scene);
        bulb.position.set(lx, ly + 6.2, lz);
        bulb.material = lampMat;
        bulb.isPickable = false;
      }
    });
  }
}
