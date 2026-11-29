import { Color3, MeshBuilder, PBRMaterial, Scene, StandardMaterial, Vector3 } from '@babylonjs/core';
import { AssetRegistry } from '../core/AssetRegistry';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export class WorldAssetPopulator {
  public readonly registry: AssetRegistry;

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.registry = new AssetRegistry(scene);
    this.buildRich3DWorld();
    this.loadOptionalGlbs();
  }

  private buildRich3DWorld(): void {
    const trunkMat = new PBRMaterial('kbTrunkPBR', this.scene);
    trunkMat.albedoColor = new Color3(0.28, 0.19, 0.11);
    trunkMat.freeze();

    const pineMat = new PBRMaterial('kbPinePBR', this.scene);
    pineMat.albedoColor = new Color3(0.11, 0.33, 0.14);
    pineMat.freeze();

    const rockMat = new PBRMaterial('kbRockPBR', this.scene);
    rockMat.albedoColor = new Color3(0.42, 0.44, 0.46);
    rockMat.roughness = 0.9;
    rockMat.freeze();

    const baseTrunk = MeshBuilder.CreateCylinder('bTrunk', { diameter: 0.45, height: 3.6, tessellation: 10 }, this.scene);
    baseTrunk.material = trunkMat;
    baseTrunk.isVisible = false;

    const baseCrown1 = MeshBuilder.CreateCylinder('bCrown1', { diameterTop: 0.4, diameterBottom: 4.2, height: 4.5, tessellation: 12 }, this.scene);
    baseCrown1.material = pineMat;
    baseCrown1.isVisible = false;

    const baseCrown2 = MeshBuilder.CreateCylinder('bCrown2', { diameterTop: 0.1, diameterBottom: 2.8, height: 3.8, tessellation: 12 }, this.scene);
    baseCrown2.material = pineMat;
    baseCrown2.isVisible = false;

    const baseRock = MeshBuilder.CreatePolyhedron('bRock', { type: 1, size: 1.5 }, this.scene);
    baseRock.material = rockMat;
    baseRock.isVisible = false;

    for (let i = 0; i < 450; i++) {
      const tx = -2450 + ((i * 137) % 5050);
      const tz = -420 + ((i * 173) % 740);
      const ty = this.world.getHeightAt(tx, tz);
      if (ty < 0.8) continue;

      const t = baseTrunk.createInstance(`t_${i}`);
      t.position.set(tx, ty + 1.8, tz);
      t.freezeWorldMatrix();

      const c1 = baseCrown1.createInstance(`c1_${i}`);
      c1.position.set(tx, ty + 4.4, tz);
      c1.freezeWorldMatrix();

      const c2 = baseCrown2.createInstance(`c2_${i}`);
      c2.position.set(tx, ty + 6.8, tz);
      c2.freezeWorldMatrix();

      if (i % 3 === 0) {
        const r = baseRock.createInstance(`rk_${i}`);
        r.position.set(tx + 3.5, ty + 0.8, tz + 2.5);
        r.scaling.set(1.4, 0.9, 1.2);
        r.freezeWorldMatrix();
      }
    }

    const poleMat = new PBRMaterial('kbPolePBR', this.scene);
    poleMat.albedoColor = new Color3(0.18, 0.2, 0.22);
    poleMat.metallic = 0.85;
    poleMat.freeze();

    const lampMat = new StandardMaterial('kbLampMat', this.scene);
    lampMat.emissiveColor = new Color3(1.0, 0.9, 0.65);

    const sandMat = new PBRMaterial('kbSandPBR', this.scene);
    sandMat.albedoColor = new Color3(0.62, 0.54, 0.36);
    sandMat.freeze();

    MARMARA_REGIONS.forEach((reg, idx) => {
      for (let k = 0; k < 4; k++) {
        const lx = reg.x + (k - 1.5) * 18;
        const lz = reg.z + 14;
        const ly = this.world.getHeightAt(lx, lz);
        if (ly < 0.8) continue;

        const pole = MeshBuilder.CreateCylinder(`pole_${idx}_${k}`, { diameter: 0.22, height: 6.4, tessellation: 8 }, this.scene);
        pole.position.set(lx, ly + 3.2, lz);
        pole.material = poleMat;
        pole.isPickable = false;
        pole.freezeWorldMatrix();

        const bulb = MeshBuilder.CreateSphere(`bulb_${idx}_${k}`, { diameter: 0.55, segments: 8 }, this.scene);
        bulb.position.set(lx, ly + 6.4, lz);
        bulb.material = lampMat;
        bulb.isPickable = false;
        bulb.freezeWorldMatrix();

        const cover = MeshBuilder.CreateBox(`cover_${idx}_${k}`, { width: 3.4, height: 1.1, depth: 0.8 }, this.scene);
        cover.position.set(lx + 4, ly + 0.55, lz - 6);
        cover.material = sandMat;
        cover.isPickable = false;
        cover.freezeWorldMatrix();
      }
    });
  }

  private async loadOptionalGlbs(): Promise<void> {
    const allPaths = await this.registry.loadManifest();
    if (allPaths.length === 0) return;

    for (let rIdx = 0; rIdx < MARMARA_REGIONS.length; rIdx++) {
      const reg = MARMARA_REGIONS.at(rIdx)!;
      for (let i = 0; i < 6; i++) {
        const bx = reg.x + ((i % 3) - 1) * 26;
        const bz = reg.z + (Math.floor(i / 3) - 0.5) * 26;
        const by = this.world.getHeightAt(bx, bz);
        if (by < 0.8) continue;
        const file = allPaths.at((rIdx * 6 + i) % allPaths.length)!;
        await this.registry.spawnInstance(file, `optGlb_${rIdx}_${i}`, new Vector3(bx, by, bz), 0, 6.5);
      }
    }
  }
}
