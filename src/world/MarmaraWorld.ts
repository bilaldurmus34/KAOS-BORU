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
  { city: 'İstanbul', district: 'Sultanahmet', x: -1820, z: -160 },
  { city: 'İstanbul', district: 'Taksim', x: -1780, z: 180 },
  { city: 'İstanbul', district: 'Maslak', x: -1740, z: 480 },
  { city: 'İstanbul', district: 'Kadıköy', x: -1580, z: -180 },
  { city: 'İstanbul', district: 'Üsküdar', x: -1560, z: 160 },
  { city: 'Kocaeli', district: 'Gebze', x: -950, z: -60 },
  { city: 'Kocaeli', district: 'İzmit', x: -320, z: -40 },
  { city: 'Kocaeli', district: 'Kartepe Üssü', x: -180, z: 360, isMilitary: true },
  { city: 'Sakarya', district: 'Sapanca', x: 240, z: -120 },
  { city: 'Sakarya', district: 'Adapazarı', x: 680, z: -80 },
  { city: 'Düzce', district: 'Düzce Merkez Üs', x: 1480, z: 60, isMilitary: true }
];

export class MarmaraWorld {
  private readonly chunks = new Map<string, Mesh>();
  private readonly terrainMat: PBRMaterial;
  public readonly buildingBounds: BoundingInfo[] = [];

  constructor(private readonly scene: Scene) {
    this.terrainMat = HighDetailPbrTextures.createTerrainMaterial(scene);
    this.terrainMat.backFaceCulling = false;
    this.buildWaterAndBridges();
    this.buildSultanahmetAndCityBlocks();
  }

  public getHeightAt(x: number, z: number): number {
    if (x > -1695 && x < -1615) return -3.8;
    if (x > -880 && x < -340 && z < -240) return -3.2;
    if (Math.hypot(x - 240, z + 280) < 120) return -2.6;

    const gentleHills = Math.abs(Math.sin(x * 0.0025) * Math.cos(z * 0.0028)) * 12;
    const mountain = x > -250 && z > 240 ? (z - 240) * 0.12 : 0;
    return 1.6 + gentleHills + mountain;
  }

  private buildWaterAndBridges(): void {
    const waterMat = HighDetailPbrTextures.createWaterMaterial(this.scene);

    const bosphorus = MeshBuilder.CreateGround('bosphorusWater', { width: 82, height: 1800 }, this.scene);
    bosphorus.position.set(-1655, 0.2, 0);
    bosphorus.material = waterMat;
    bosphorus.isPickable = false;

    const gulf = MeshBuilder.CreateGround('izmitGulfWater', { width: 540, height: 480 }, this.scene);
    gulf.position.set(-610, 0.2, -480);
    gulf.material = waterMat;
    gulf.isPickable = false;

    const lake = MeshBuilder.CreateGround('sapancaLakeWater', { width: 240, height: 220 }, this.scene);
    lake.position.set(240, 0.2, -390);
    lake.material = waterMat;
    lake.isPickable = false;

    const asphaltMat = HighDetailPbrTextures.createAsphaltMaterial(this.scene);
    const towerMat = new PBRMaterial('bridgeTowerPBR', this.scene);
    towerMat.albedoColor = new Color3(0.76, 0.79, 0.84);
    towerMat.metallic = 0.75;
    towerMat.roughness = 0.3;

    const bridgeZs = new Array<number>(115, 420);
    bridgeZs.forEach((bz, idx) => {
      const deck = MeshBuilder.CreateBox(`bosphorusDeck_${idx}`, { width: 230, height: 1.1, depth: 15 }, this.scene);
      deck.position.set(-1655, 14.5, bz);
      deck.material = asphaltMat;
      deck.isPickable = false;

      const pylons = new Array<number>(-1705, -1605);
      pylons.forEach((tx, tIdx) => {
        const pylon = MeshBuilder.CreateBox(`bridgePylon_${idx}_${tIdx}`, { width: 3.2, height: 42, depth: 17 }, this.scene);
        pylon.position.set(tx, 21, bz);
        pylon.material = towerMat;
        pylon.isPickable = false;
      });
    });
  }
  private createFacadeMat(): PBRMaterial {
    const tex = new DynamicTexture('kbFacadeTex', { width: 256, height: 256 }, this.scene, true);
    const ctx = tex.getContext();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 256, 256);

    for (let y = 14; y < 245; y += 36) {
      for (let x = 14; x < 245; x += 36) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x, y, 22, 24);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 2, y + 2, 18, 9);
      }
    }
    tex.update();

    const mat = new PBRMaterial('kbFacadePBR', this.scene);
    mat.albedoTexture = tex;
    mat.roughness = 0.55;
    return mat;
  }

  private buildSultanahmetAndCityBlocks(): void {
    const facadeMat = this.createFacadeMat();
    const stoneMat = new PBRMaterial('kbStonePBR', this.scene);
    stoneMat.albedoColor = new Color3(0.88, 0.85, 0.78);
    stoneMat.roughness = 0.65;

    const domeMat = new PBRMaterial('kbDomePBR', this.scene);
    domeMat.albedoColor = new Color3(0.26, 0.34, 0.42);
    domeMat.metallic = 0.55;
    domeMat.roughness = 0.35;

    const mx = -1825;
    const mz = -195;
    const my = this.getHeightAt(mx, mz);

    const hall = MeshBuilder.CreateBox('mosqueHall', { width: 28, height: 12, depth: 28 }, this.scene);
    hall.position.set(mx, my + 6, mz);
    hall.material = stoneMat;
    hall.isPickable = false;

    const mainDome = MeshBuilder.CreateSphere('mosqueMainDome', { diameter: 20, slice: 0.5, segments: 24 }, this.scene);
    mainDome.position.set(mx, my + 12, mz);
    mainDome.material = domeMat;
    mainDome.isPickable = false;

    const minaretOffsets = [
      { ox: -16, oz: -16 },
      { ox: 16, oz: -16 },
      { ox: -16, oz: 16 },
      { ox: 16, oz: 16 }
    ];
    minaretOffsets.forEach((pos, idx) => {
      const m = MeshBuilder.CreateCylinder(`minaret_${idx}`, { diameter: 1.8, height: 32, tessellation: 16 }, this.scene);
      m.position.set(mx + pos.ox, my + 16, mz + pos.oz);
      m.material = stoneMat;
      m.isPickable = false;

      const cone = MeshBuilder.CreateCylinder(`minCone_${idx}`, { diameterTop: 0.1, diameterBottom: 2.0, height: 5, tessellation: 16 }, this.scene);
      cone.position.set(mx + pos.ox, my + 34.5, mz + pos.oz);
      cone.material = domeMat;
      cone.isPickable = false;
    });

    MARMARA_REGIONS.forEach((reg, rIdx) => {
      for (let i = 0; i < 6; i++) {
        const bx = reg.x + ((i % 3) - 1) * 32 + 18;
        const bz = reg.z + (Math.floor(i / 3) === 0 ? -34 : 34);
        const by = this.getHeightAt(bx, bz);
        if (by < 0.5) continue;

        const h = reg.district === 'Maslak' ? 32 + (i % 3) * 10 : 12 + (i % 3) * 5;
        const bld = MeshBuilder.CreateBox(`cityTower_${rIdx}_${i}`, { width: 13, height: h, depth: 13 }, this.scene);
        bld.position.set(bx, by + h / 2, bz);
        bld.material = facadeMat;
        bld.isPickable = false;
        bld.computeWorldMatrix(true);
        this.buildingBounds.push(bld.getBoundingInfo());
      }
    });
  }

  public updateChunks(playerPos: Vector3, viewRadius: number): void {
    const cs = GameConfig.MAP.chunkSize;
    const cx = Math.floor(playerPos.x / cs);
    const cz = Math.floor(playerPos.z / cs);
    const range = Math.ceil(viewRadius / cs);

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
    const subs = 14;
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
