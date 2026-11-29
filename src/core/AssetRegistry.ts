import { AbstractMesh, Mesh, Scene, SceneLoader, TransformNode, Vector3 } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

export interface GlbTemplate {
  path: string;
  root: TransformNode;
  meshes: Mesh[];
  scale: number;
  offsetY: number;
}

export class AssetRegistry {
  private readonly cache = new Map<string, GlbTemplate>();
  private manifestPaths: string[] = [];

  constructor(private readonly scene: Scene) {}

  private getBaseModelsUrl(): string {
    return `${new URL('./', document.baseURI).href}models/`;
  }

  public async loadManifest(): Promise<string[]> {
    if (this.manifestPaths.length > 0) return this.manifestPaths;
    try {
      const resp = await fetch(`${this.getBaseModelsUrl()}manifest.json`);
      if (!resp.ok) return [];
      const list: unknown = await resp.json();
      if (Array.isArray(list)) {
        this.manifestPaths = list.filter((x): x is string => typeof x === 'string' && x.toLowerCase().endsWith('.glb'));
      }
    } catch {}
    return this.manifestPaths;
  }

  public getPathsByKeyword(keywords: string[]): string[] {
    return this.manifestPaths.filter((p) => {
      const low = p.toLowerCase();
      return keywords.some((k) => low.includes(k));
    });
  }

  public async getTemplate(relPath: string, targetMaxDim: number): Promise<GlbTemplate | null> {
    const key = `${relPath}_${targetMaxDim}`;
    const cached = this.cache.get(key);
    if (cached) return cached;

    try {
      const res = await SceneLoader.ImportMeshAsync('', this.getBaseModelsUrl(), relPath, this.scene);
      const validMeshes = res.meshes.filter((m): m is Mesh => m instanceof Mesh && m.getTotalVertices() > 0);
      if (validMeshes.length === 0) return null;

      let minX = Infinity, minY = Infinity, minZ = Infinity;
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

      validMeshes.forEach((m) => {
        m.computeWorldMatrix(true);
        const bi = m.getBoundingInfo().boundingBox;
        minX = Math.min(minX, bi.minimumWorld.x);
        minY = Math.min(minY, bi.minimumWorld.y);
        minZ = Math.min(minZ, bi.minimumWorld.z);
        maxX = Math.max(maxX, bi.maximumWorld.x);
        maxY = Math.max(maxY, bi.maximumWorld.y);
        maxZ = Math.max(maxZ, bi.maximumWorld.z);
        m.isVisible = false;
        m.isPickable = false;
      });

      const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ);
      const safeSpan = Number.isFinite(span) && span > 0.001 ? span : 1;
      const scale = Math.max(0.05, Math.min(50, targetMaxDim / safeSpan));
      const offsetY = Number.isFinite(minY) ? -minY * scale : 0;

      const root = res.meshes.at(0) as TransformNode;
      if (root) root.setEnabled(false);

      const tpl: GlbTemplate = { path: relPath, root, meshes: validMeshes, scale, offsetY };
      this.cache.set(key, tpl);
      return tpl;
    } catch (err) {
      console.warn('GLB yukleme hatasi:', relPath, err);
      return null;
    }
  }

  public async spawnInstance(
    relPath: string,
    prefix: string,
    pos: Vector3,
    rotY: number,
    targetMaxDim: number
  ): Promise<AbstractMesh[]> {
    const tpl = await this.getTemplate(relPath, targetMaxDim);
    if (!tpl) return [];

    const out: AbstractMesh[] = [];
    tpl.meshes.forEach((tm, idx) => {
      const inst = tm.createInstance(`${prefix}_${idx}`);
      inst.position.set(pos.x, pos.y + tpl.offsetY, pos.z);
      inst.rotationQuaternion = null;
      inst.rotation.y = rotY;
      inst.scaling.set(tpl.scale, tpl.scale, tpl.scale);
      inst.isVisible = true;
      inst.isPickable = false;
      out.push(inst);
    });
    return out;
  }

  public disposeAll(): void {
    for (const tpl of this.cache.values()) {
      tpl.meshes.forEach((m) => m.dispose());
      tpl.root?.dispose();
    }
    this.cache.clear();
  }
}
