import {
  BoundingInfo,
  Color3,
  DynamicTexture,
  Mesh,
  MeshBuilder,
  PBRMaterial,
  Scene,
  Vector3
} from '@babylonjs/core';
import { GameConfig } from '../core/GameConfig';
import { HighDetailPbrTextures } from '../core/HighDetailPbrTextures';

export interface RegionInfo {
  city: string;
  district: string;
  x: number;
  z: number;
  isMilitary?: boolean;
}

export const MARMARA_REGIONS: RegionInfo[] = [
  { city: 'İstanbul', district: 'Sultanahmet', x: -2400, z: -180 },
  { city: 'İstanbul', district: 'Taksim & Beşiktaş', x: -2340, z: 120 },
  { city: 'İstanbul', district: 'Kadıköy', x: -2160, z: -180 },
  { city: 'İstanbul', district: 'Üsküdar & Beykoz', x: -2140, z: 160 },
  { city: 'Kocaeli', district: 'Gebze', x: -1650, z: -80 },
  { city: 'Kocaeli', district: 'İzmit', x: -1200, z: -60 },
  { city: 'Sakarya', district: 'Sapanca & Adapazarı', x: -750, z: -40 },
  { city: 'Düzce', district: 'Düzce Merkez Üs', x: -300, z: 40, isMilitary: true },
  { city: 'Düzce', district: 'Akçakoca Sahil', x: -150, z: 270 },
  { city: 'Zonguldak', district: 'Karadeniz Ereğli', x: 220, z: 280 },
  { city: 'Zonguldak', district: 'Zonguldak Liman', x: 560, z: 290 },
  { city: 'Samsun', district: 'Samsun Sahil', x: 1150, z: 285 },
  { city: 'Ordu', district: 'Ordu Boztepe', x: 1620, z: 275 },
  { city: 'Trabzon', district: 'Trabzon Meydan & Üs', x: 2080, z: 285, isMilitary: true },
  { city: 'Rize', district: 'Rize Çayeli & Ayder', x: 2520, z: 265 }
];

export class MarmaraWorld {
  private readonly chunks = new Map<string, Mesh>();
  private readonly terrainMat: PBRMaterial;
  public readonly buildingBounds: BoundingInfo[] = [];
  private lastChunkKey = '';

  constructor(private readonly scene: Scene) {
    this.terrainMat = HighDetailPbrTextures.createTerrainMaterial(scene);
    this.terrainMat.backFaceCulling = false;
    this.terrainMat.freeze();
    this.buildWaterAndBridges();
    this.buildLandmarksAndCities();
  }

  public getHeightAt(x: number, z: number): number {
    if (z > 340) return -4.2;
    if (x > -2280 && x < -2200) return -3.8;
    if (x > -1580 && x < -1180 && z < -240) return -3.2;
    if (Math.hypot(x + 780, z + 260) < 110) return -2.5;

    const kackarBoost = x > 1400 && z < 160 ? Math.min(48, (160 - z) * 0.14) : 0;
    const hills = Math.abs(Math.sin(x * 0.0022) * Math.cos(z * 0.0026)) * 14;
    return 1.8 + hills + kackarBoost;
  }

  private buildWaterAndBridges(): void {
    const waterMat = HighDetailPbrTextures.createWaterMaterial(this.scene);
    waterMat.freeze();

    const blackSea = MeshBuilder.CreateGround('blackSeaWater', { width: 6400, height: 900 }, this.scene);
    blackSea.position.set(100, 0.25, 790);
    blackSea.material = waterMat;
    blackSea.isPickable = false;
    blackSea.freezeWorldMatrix();

    const bosphorus = MeshBuilder.CreateGround('bosphorusWater', { width: 84, height: 1400 }, this.scene);
    bosphorus.position.set(-2240, 0.25, -340);
    bosphorus.material = waterMat;
    bosphorus.isPickable = false;
    bosphorus.freezeWorldMatrix();

    const gulf = MeshBuilder.CreateGround('izmitGulfWater', { width: 420, height: 420 }, this.scene);
    gulf.position.set(-1380, 0.25, -450);
    gulf.material = waterMat;
    gulf.isPickable = false;
    gulf.freezeWorldMatrix();

    const asphaltMat = HighDetailPbrTextures.createAsphaltMaterial(this.scene);
    asphaltMat.freeze();
    const towerMat = new PBRMaterial('bridgeTowerPBR', this.scene);
    towerMat.albedoColor = new Color3(0.76, 0.79, 0.84);
    towerMat.metallic = 0.75;
    towerMat.freeze();

    const bridgeZs = new Array<number>(-40, 210);
    bridgeZs.forEach((bz, idx) => {
      const deck = MeshBuilder.CreateBox(`bosphorusDeck_${idx}`, { width: 230, height: 1.1, depth: 15 }, this.scene);
      deck.position.set(-2240, 15.0, bz);
      deck.material = asphaltMat;
      deck.isPickable = false;
      deck.freezeWorldMatrix();

      const pylons = new Array<number>(-2290, -2190);
      pylons.forEach((tx, tIdx) => {
        const pylon = MeshBuilder.CreateBox(`bridgePylon_${idx}_${tIdx}`, { width: 3.2, height: 42, depth: 17 }, this.scene);
        pylon.position.set(tx, 21, bz);
        pylon.material = towerMat;
        pylon.isPickable = false;
        pylon.freezeWorldMatrix();
      });
    });
  }
  private createFacadeMat(): PBRMaterial {
    const tex = new DynamicTexture('kbFacadeTex', { width: 128, height: 128 }, this.scene, false);
    const ctx = tex.getContext();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 8; y < 120; y += 24) {
      for (let x = 8; x < 120; x += 24) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x, y, 14, 16);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 2, y + 2, 10, 6);
      }
    }
    tex.update();
    const mat = new PBRMaterial('kbFacadePBR', this.scene);
    mat.albedoTexture = tex;
    mat.roughness = 0.55;
    mat.freeze();
    return mat;
  }

  private buildLandmarksAndCities(): void {
    const facadeMat = this.createFacadeMat();
    const stoneMat = new PBRMaterial('kbStonePBR', this.scene);
    stoneMat.albedoColor = new Color3(0.88, 0.85, 0.78);
    stoneMat.freeze();

    const domeMat = new PBRMaterial('kbDomePBR', this.scene);
    domeMat.albedoColor = new Color3(0.26, 0.34, 0.42);
    domeMat.metallic = 0.55;
    domeMat.freeze();

    const mx = -2405;
    const mz = -210;
    const my = this.getHeightAt(mx, mz);

    const hall = MeshBuilder.CreateBox('mosqueHall', { width: 28, height: 12, depth: 28 }, this.scene);
    hall.position.set(mx, my + 6, mz);
    hall.material = stoneMat;
    hall.isPickable = false;
    hall.freezeWorldMatrix();

    const mainDome = MeshBuilder.CreateSphere('mosqueMainDome', { diameter: 20, slice: 0.5, segments: 18 }, this.scene);
    mainDome.position.set(mx, my + 12, mz);
    mainDome.material = domeMat;
    mainDome.isPickable = false;
    mainDome.freezeWorldMatrix();

    const minarets = [{ ox: -16, oz: -16 }, { ox: 16, oz: -16 }, { ox: -16, oz: 16 }, { ox: 16, oz: 16 }];
    minarets.forEach((pos, idx) => {
      const m = MeshBuilder.CreateCylinder(`minaret_${idx}`, { diameter: 1.8, height: 32, tessellation: 12 }, this.scene);
      m.position.set(mx + pos.ox, my + 16, mz + pos.oz);
      m.material = stoneMat;
      m.isPickable = false;
      m.freezeWorldMatrix();

      const cone = MeshBuilder.CreateCylinder(`minCone_${idx}`, { diameterTop: 0.1, diameterBottom: 2.0, height: 5, tessellation: 12 }, this.scene);
      cone.position.set(mx + pos.ox, my + 34.5, mz + pos.oz);
      cone.material = domeMat;
      cone.isPickable = false;
      cone.freezeWorldMatrix();
    });

    const baseTower = MeshBuilder.CreateBox('baseCityTower', { width: 20, height: 1, depth: 20 }, this.scene);
    baseTower.material = facadeMat;
    baseTower.isVisible = false;

    MARMARA_REGIONS.forEach((reg, rIdx) => {
      for (let i = 0; i < 8; i++) {
        const bx = reg.x + ((i % 4) - 1.5) * 44;
        const bz = reg.z + (Math.floor(i / 4) === 0 ? -42 : 42);
        const by = this.getHeightAt(bx, bz);
        if (by < 0.5) continue;

        const h = reg.city === 'İstanbul' ? 32 + (i % 3) * 12 : 18 + (i % 3) * 7;
        const bld = baseTower.createInstance(`cityTower_${rIdx}_${i}`);
        bld.scaling.y = h;
        bld.position.set(bx, by + h / 2, bz);
        bld.isPickable = false;
        bld.computeWorldMatrix(true);
        this.buildingBounds.push(bld.getBoundingInfo());
        bld.freezeWorldMatrix();
      }
    });
  }

  public updateChunks(playerPos: Vector3, viewRadius: number): void {
    const cs = GameConfig.MAP.chunkSize;
    const cx = Math.floor(playerPos.x / cs);
    const cz = Math.floor(playerPos.z / cs);
    const currentKey = `${cx}_${cz}`;
    if (currentKey === this.lastChunkKey) return;
    this.lastChunkKey = currentKey;

    const range = Math.ceil(viewRadius / cs);

    for (const [key, mesh] of this.chunks.entries()) {
      const parts = key.split('_');
      const gx = Number(parts.at(0));
      const gz = Number(parts.at(1));
      if (Math.abs(gx - cx) > range + 1 || Math.abs(gz - cz) > range + 1) {
        mesh.dispose();
        this.chunks.delete(key);
      }
    }

    for (let dx = -range; dx <= range; dx++) {
      for (let dz = -range; dz <= range; dz++) {
        const gx = cx + dx;
        const gz = cz + dz;
        const key = `${gx}_${gz}`;
        if (this.chunks.has(key)) continue;

        const mesh = this.createChunkMesh(gx, gz, cs);
        this.chunks.set(key, mesh);
      }
    }
  }

  private createChunkMesh(gx: number, gz: number, size: number): Mesh {
    const startX = gx * size;
    const startZ = gz * size;
    const subs = 10;
    const step = size / subs;
    const positions: number[] = [];
    const indices: number[] = [];
    const uvs: number[] = [];

    for (let z = 0; z <= subs; z++) {
      for (let x = 0; x <= subs; x++) {
        const wx = startX + x * step;
        const wz = startZ + z * step;
        const wy = this.getHeightAt(wx, wz);
        positions.push(wx, wy, wz);
        uvs.push(x / subs, z / subs);
      }
    }

    for (let z = 0; z < subs; z++) {
      for (let x = 0; x < subs; x++) {
        const a = z * (subs + 1) + x;
        const b = a + 1;
        const c = a + subs + 1;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }

    const ground = new Mesh(`chunk_${gx}_${gz}`, this.scene);
    ground.setVerticesData('position', positions);
    ground.setVerticesData('uv', uvs);
    ground.setIndices(indices);
    ground.createNormals(true);
    ground.material = this.terrainMat;
    ground.isPickable = false;
    ground.freezeWorldMatrix();
    return ground;
  }

  public getNearestRegion(pos: Vector3): RegionInfo {
    let best = MARMARA_REGIONS.at(0)!;
    let minD = Infinity;
    for (const r of MARMARA_REGIONS) {
      const d = Math.hypot(r.x - pos.x, r.z - pos.z);
      if (d < minD) {
        minD = d;
        best = r;
      }
    }
    return best;
  }
}
