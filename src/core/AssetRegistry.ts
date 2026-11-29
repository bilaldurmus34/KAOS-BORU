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
      const root = res.meshes.at(0);
      if (!root) return null;

      root.rotationQuaternion = null;
      root.computeWorldMatrix(true);
      const b = root.getHierarchyBoundingVectors(true);
      const maxDim = Math.max(0.05, b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z);
      const scale = targetMaxDim / maxDim;
      const offsetY = -b.min.y * scale;

      const validMeshes = res.meshes.filter((m): m is Mesh => m instanceof Mesh && m.getTotalVertices() > 0);
      validMeshes.forEach((m) => {
        m.isVisible = false;
        m.isPickable = false;
      });
      root.setEnabled(false);

      const tpl: GlbTemplate = { path: relPath, root, meshes: validMeshes, scale, offsetY };
      this.cache.set(key, tpl);
      return tpl;
    } catch {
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
      inst.rotation.y = rotY;
      inst.scaling.set(tpl.scale, tpl.scale, tpl.scale);
      inst.isPickable = false;
      inst.freezeWorldMatrix();
      out.push(inst);
    });
    return out;
  }

  public disposeAll(): void {
    for (const tpl of this.cache.values()) {
      tpl.meshes.forEach((m) => m.dispose());
      tpl.root.dispose();
    }
    this.cache.clear();
  }
}
