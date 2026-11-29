import { Color3, MeshBuilder, PBRMaterial, Scene, StandardMaterial, Vector3 } from '@babylonjs/core';
import { AssetRegistry } from '../core/AssetRegistry';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export class WorldAssetPopulator {
  public readonly registry: AssetRegistry;

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.registry = new AssetRegistry(scene);
    this.buildBaseEnvironment();
    this.populateAll100Glbs();
  }

  private buildBaseEnvironment(): void {
    const trunkMat = new PBRMaterial('kbTrunkPBR', this.scene);
    trunkMat.albedoColor = new Color3(0.28, 0.19, 0.11);
    trunkMat.freeze();

    const pineMat = new PBRMaterial('kbPinePBR', this.scene);
    pineMat.albedoColor = new Color3(0.11, 0.33, 0.14);
    pineMat.freeze();

    const baseTrunk = MeshBuilder.CreateCylinder('bTrunk', { diameter: 0.45, height: 3.6, tessellation: 10 }, this.scene);
    baseTrunk.material = trunkMat;
    baseTrunk.isVisible = false;

    const baseCrown = MeshBuilder.CreateCylinder('bCrown', { diameterTop: 0.2, diameterBottom: 4.0, height: 5.5, tessellation: 12 }, this.scene);
    baseCrown.material = pineMat;
    baseCrown.isVisible = false;

    for (let i = 0; i < 320; i++) {
      const tx = -2450 + ((i * 137) % 5050);
      const tz = -420 + ((i * 173) % 740);
      const ty = this.world.getHeightAt(tx, tz);
      if (ty < 0.8) continue;

      const t = baseTrunk.createInstance(`t_${i}`);
      t.position.set(tx, ty + 1.8, tz);
      t.freezeWorldMatrix();

      const c = baseCrown.createInstance(`c_${i}`);
      c.position.set(tx, ty + 5.2, tz);
      c.freezeWorldMatrix();
    }

    const poleMat = new PBRMaterial('kbPolePBR', this.scene);
    poleMat.albedoColor = new Color3(0.18, 0.2, 0.22);
    poleMat.metallic = 0.85;
    poleMat.freeze();

    const lampMat = new StandardMaterial('kbLampMat', this.scene);
    lampMat.emissiveColor = new Color3(1.0, 0.9, 0.65);

    MARMARA_REGIONS.forEach((reg, idx) => {
      for (let k = 0; k < 3; k++) {
        const lx = reg.x + (k - 1) * 20;
        const lz = reg.z + 15;
        const ly = this.world.getHeightAt(lx, lz);
        if (ly < 0.8) continue;

        const pole = MeshBuilder.CreateCylinder(`pole_${idx}_${k}`, { diameter: 0.22, height: 6.2, tessellation: 8 }, this.scene);
        pole.position.set(lx, ly + 3.1, lz);
        pole.material = poleMat;
        pole.isPickable = false;
        pole.freezeWorldMatrix();

        const bulb = MeshBuilder.CreateSphere(`bulb_${idx}_${k}`, { diameter: 0.5, segments: 8 }, this.scene);
        bulb.position.set(lx, ly + 6.2, lz);
        bulb.material = lampMat;
        bulb.isPickable = false;
        bulb.freezeWorldMatrix();
      }
    });
  }

  private async populateAll100Glbs(): Promise<void> {
    const glbFiles = await this.registry.loadManifest();
    console.log('KAOS-BORU Yuklenen 100 GLB:', glbFiles.length);
    if (glbFiles.length === 0) return;

    // 100 gerçek GLB dosyasının tamamını 15 şehrin tamamına 10'arlı gruplar halinde dağıt (150 yerleşim)
    for (let rIdx = 0; rIdx < MARMARA_REGIONS.length; rIdx++) {
      const reg = MARMARA_REGIONS.at(rIdx)!;

      for (let i = 0; i < 10; i++) {
        const globalIdx = (rIdx * 10 + i) % glbFiles.length;
        const file = glbFiles.at(globalIdx)!;

        const isVeh = /car|jeep|truck|excavator|loader|vehicle|buggy|van|bus|tank|heli/i.test(file);
        const isSmall = /scope|sight|grip|mag|barrel|silencer|lamp|crate|box|prop|chair|table/i.test(file);
        const dim = isVeh ? 4.8 : isSmall ? 1.8 : 11.5;

        const offsetX = ((i % 5) - 2) * 24;
        const offsetZ = (Math.floor(i / 5) === 0 ? -20 : 20);
        const px = reg.x + offsetX;
        const pz = reg.z + offsetZ;
        const py = this.world.getHeightAt(px, pz);
        if (py < 0.8) continue;

        await this.registry.spawnInstance(
          file,
          `glb100_${rIdx}_${i}`,
          new Vector3(px, py, pz),
          (i % 4) * (Math.PI / 2),
          dim
        );
      }
    }
  }
}
