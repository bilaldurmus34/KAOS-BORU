import {
  Color3,
  MeshBuilder,
  PBRMaterial,
  Scene,
  StandardMaterial,
  TransformNode
} from '@babylonjs/core';
import { AssetRegistry } from '../core/AssetRegistry';

export class WeaponViewModel {
  public readonly root: TransformNode;
  private readonly slots: TransformNode[] = [];
  private readonly fpsArms: TransformNode;

  constructor(private readonly scene: Scene) {
    this.root = new TransformNode('weaponViewRoot', scene);

    const steel = new PBRMaterial('wSteel', scene);
    steel.albedoColor = new Color3(0.08, 0.09, 0.11);
    steel.metallic = 0.92;
    steel.roughness = 0.24;

    const tan = new PBRMaterial('wTan', scene);
    tan.albedoColor = new Color3(0.45, 0.39, 0.28);
    tan.roughness = 0.62;

    const lens = new StandardMaterial('wLens', scene);
    lens.emissiveColor = new Color3(0.15, 0.72, 0.95);

    const sleeveMat = new PBRMaterial('fpsSleeve', scene);
    sleeveMat.albedoColor = new Color3(0.18, 0.24, 0.15);
    sleeveMat.roughness = 0.85;

    const gloveMat = new PBRMaterial('fpsGlove', scene);
    gloveMat.albedoColor = new Color3(0.1, 0.1, 0.1);
    gloveMat.roughness = 0.6;

    // FPS Kol & Taktik Eldiven Rigi
    this.fpsArms = new TransformNode('fpsArmsRig', scene);
    this.fpsArms.parent = this.root;
    this.fpsArms.setEnabled(false);

    const rArm = MeshBuilder.CreateCylinder('fpsRightArm', { diameterTop: 0.085, diameterBottom: 0.068, height: 0.42, tessellation: 18 }, scene);
    rArm.parent = this.fpsArms;
    rArm.rotation.x = Math.PI / 2.2;
    rArm.position.set(0.04, -0.07, -0.14);
    rArm.material = sleeveMat;

    const rHand = MeshBuilder.CreateSphere('fpsRightHand', { diameter: 0.085, segments: 16 }, scene);
    rHand.parent = this.fpsArms;
    rHand.position.set(0.01, -0.04, 0.04);
    rHand.material = gloveMat;

    const lArm = MeshBuilder.CreateCylinder('fpsLeftArm', { diameterTop: 0.085, diameterBottom: 0.068, height: 0.46, tessellation: 18 }, scene);
    lArm.parent = this.fpsArms;
    lArm.rotation.set(Math.PI / 2.3, 0.28, 0);
    lArm.position.set(-0.14, -0.08, -0.02);
    lArm.material = sleeveMat;

    const lHand = MeshBuilder.CreateSphere('fpsLeftHand', { diameter: 0.085, segments: 16 }, scene);
    lHand.parent = this.fpsArms;
    lHand.position.set(-0.02, -0.03, 0.24);
    lHand.material = gloveMat;

    // 3 Detaylı Silah Slotu (MPT-76, MP5, JNG-90 Bora)
    this.slots.push(this.buildRifle(steel, tan, lens, 0.56, 0.14));
    this.slots.push(this.buildRifle(steel, steel, lens, 0.38, 0.08));
    this.slots.push(this.buildRifle(steel, tan, lens, 0.78, 0.24));

    this.slots.forEach((s, i) => s.setEnabled(i === 0));
    this.root.getChildMeshes().forEach((m) => (m.isPickable = false));
    this.tryAttachCc0Weapon();
  }

  private buildRifle(steel: PBRMaterial, bodyMat: PBRMaterial, lens: StandardMaterial, barrelLen: number, scopeLen: number): TransformNode {
    const g = new TransformNode('gunMesh', this.scene);
    g.parent = this.root;

    const receiver = MeshBuilder.CreateBox('rec', { width: 0.046, height: 0.082, depth: 0.32 }, this.scene);
    receiver.parent = g;
    receiver.material = steel;

    const guard = MeshBuilder.CreateBox('guard', { width: 0.05, height: 0.064, depth: barrelLen * 0.52 }, this.scene);
    guard.parent = g;
    guard.position.set(0, 0.005, 0.26);
    guard.material = bodyMat;

    const barrel = MeshBuilder.CreateCylinder('barrel', { diameter: 0.018, height: barrelLen, tessellation: 14 }, this.scene);
    barrel.rotation.x = Math.PI / 2;
    barrel.parent = g;
    barrel.position.set(0, 0.012, 0.22 + barrelLen * 0.5);
    barrel.material = steel;

    const mag = MeshBuilder.CreateBox('mag', { width: 0.034, height: 0.17, depth: 0.07 }, this.scene);
    mag.parent = g;
    mag.position.set(0, -0.1, 0.06);
    mag.rotation.x = 0.2;
    mag.material = steel;

    const scope = MeshBuilder.CreateCylinder('scope', { diameter: 0.038, height: scopeLen, tessellation: 16 }, this.scene);
    scope.rotation.x = Math.PI / 2;
    scope.parent = g;
    scope.position.set(0, 0.065, 0.02);
    scope.material = steel;

    const optic = MeshBuilder.CreateSphere('optic', { diameter: 0.034, segments: 12 }, this.scene);
    optic.parent = scope;
    optic.position.y = -scopeLen * 0.48;
    optic.material = lens;

    return g;
  }

  private async tryAttachCc0Weapon(): Promise<void> {
    const reg = new AssetRegistry(this.scene);
    await reg.loadManifest();
    const wPaths = reg.getPathsByKeyword(['gun', 'rifle', 'weapon', 'blaster']);
    const first = wPaths.at(0);
    if (!first) return;
    const tpl = await reg.getTemplate(first, 0.85);
    if (!tpl) return;
    const clone = tpl.root.clone('cc0GunVis', this.slots[0]);
    if (!clone) return;
    clone.setEnabled(true);
    clone.position.z = 0.22;
    clone.scaling.set(tpl.scale, tpl.scale, tpl.scale);
    clone.getChildMeshes().forEach((m) => {
      m.isVisible = true;
      m.isPickable = false;
    });
  }

  public setFpsArmsVisible(visible: boolean): void {
    this.fpsArms.setEnabled(visible);
  }

  public setActiveSlot(idx: number): void {
    this.slots.forEach((s, i) => s.setEnabled(i === idx));
  }
}
