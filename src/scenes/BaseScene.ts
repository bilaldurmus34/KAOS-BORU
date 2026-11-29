import { Color3, Color4, DirectionalLight, Engine, HemisphericLight, MeshBuilder, Scene, TransformNode, Vector3, WebGPUEngine } from '@babylonjs/core';
import { GameConfig } from '../core/GameConfig';
import { SoundEngine } from '../core/SoundEngine';
import { SoldierModel } from '../player/SoldierModel';
import { CameraRig } from '../systems/CameraRig';
import { EnemyBotSystem } from '../systems/EnemyBotSystem';
import { InputManager } from '../systems/InputManager';
import { VehicleAndCombatSystem, WEAPONS } from '../systems/VehicleAndCombatSystem';
import { LobbyAndHud } from '../ui/LobbyAndHud';
import { ContinuousHighwayNetwork } from '../world/ContinuousHighwayNetwork';
import { MarmaraWorld } from '../world/MarmaraWorld';
import { WorldAssetPopulator } from '../world/WorldAssetPopulator';

export class BaseScene {
  public readonly scene: Scene;
  private readonly world: MarmaraWorld;
  private readonly playerRoot: TransformNode;
  private readonly soldier: SoldierModel;
  private readonly camRig: CameraRig;
  private readonly combat: VehicleAndCombatSystem;
  private readonly enemies: EnemyBotSystem;
  private stance: 'stand' | 'crouch' = 'stand';
  private vy = 0;
  private grounded = false;

  constructor(engine: Engine | WebGPUEngine, private readonly input: InputManager, private readonly hud: LobbyAndHud) {
    this.scene = new Scene(engine);
    this.scene.clearColor = new Color4(0.46, 0.68, 0.88, 1);

    const hemi = new HemisphericLight('kbHemi', new Vector3(0, 1, 0), this.scene);
    hemi.intensity = 0.75;
    const sun = new DirectionalLight('kbSun', new Vector3(-0.4, -0.8, 0.4), this.scene);
    sun.intensity = 1.45;

    this.world = new MarmaraWorld(this.scene);
    new ContinuousHighwayNetwork(this.scene, this.world);
    new WorldAssetPopulator(this.scene, this.world);

    this.combat = new VehicleAndCombatSystem(this.scene, this.world);
    this.enemies = new EnemyBotSystem(this.scene, this.world);

    this.playerRoot = new TransformNode('kbPlayerRoot', this.scene);
    const startY = this.world.getHeightAt(-1820, -160);
    this.playerRoot.position.set(-1820, startY, -160);

    this.soldier = new SoldierModel(this.scene, this.playerRoot);
    this.camRig = new CameraRig(this.scene, this.playerRoot);
    this.soldier.setPerspective('TPS', this.camRig.getCamera());
    this.world.updateChunks(this.playerRoot.position, 650);

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Digit1') { this.combat.weaponIdx = 0; this.soldier.weapons.setActiveSlot(0); this.combat.ammoInMag = WEAPONS.at(0)!.magSize; }
      if (e.code === 'Digit2') { this.combat.weaponIdx = 1; this.soldier.weapons.setActiveSlot(1); this.combat.ammoInMag = WEAPONS.at(1)!.magSize; }
      if (e.code === 'Digit3') { this.combat.weaponIdx = 2; this.soldier.weapons.setActiveSlot(2); this.combat.ammoInMag = WEAPONS.at(2)!.magSize; }
    });
  }

  private checkWall(pos: Vector3): boolean {
    for (const b of this.world.buildingBounds) {
      const min = b.boundingBox.minimumWorld;
      const max = b.boundingBox.maximumWorld;
      if (pos.x + 0.45 > min.x && pos.x - 0.45 < max.x && pos.z + 0.45 > min.z && pos.z - 0.45 < max.z && pos.y < max.y) {
        return true;
      }
    }
    return false;
  }

  public update(dt: number): void {
    const st = this.input.poll();
    if (st.cameraTogglePressed) {
      const m = this.camRig.togglePerspective();
      this.soldier.setPerspective(m, this.camRig.getCamera());
    }

    if (!this.combat.mounted) this.soldier.root.setEnabled(!st.aimHeld);
    this.camRig.update(st.lookDeltaX, st.lookDeltaY, dt, st.aimHeld);

    let prompt = '';
    let speed = 0;
    const scaleY = this.stance === 'crouch' ? 0.65 : 1;

    const nearVeh = this.combat.vehicles.find((v) => Vector3.Distance(v.root.position, this.playerRoot.position) < 4.5);
    if (this.combat.mounted) {
      prompt = `[F] ${this.combat.mounted.name} İn`;
      if (st.interactPressed) {
        this.playerRoot.position.copyFrom(this.combat.mounted.root.position).addInPlace(new Vector3(2.4, 0, 0));
        this.combat.mounted = null;
        this.soldier.root.setEnabled(true);
      }
    } else if (nearVeh) {
      prompt = `[F] ${nearVeh.name} Sür`;
      if (st.interactPressed) {
        this.combat.mounted = nearVeh;
        this.soldier.root.setEnabled(false);
      }
    }

    if (this.combat.mounted) {
      this.combat.updateVehicles(dt, st.moveZ, st.moveX);
      this.playerRoot.position.copyFrom(this.combat.mounted.root.position);
    } else {
      if (st.crouchPressed) this.stance = this.stance === 'crouch' ? 'stand' : 'crouch';
      this.camRig.setEyeHeight(GameConfig.PLAYER.eyeHeight * scaleY);

      if (st.fireHeld) {
        const cam = this.camRig.getCamera();
        const fired = this.combat.tryFire(
          cam,
          (p, y) => this.camRig.addRecoil(p, y),
          (name, dmg) => {
            const res = this.enemies.damageMesh(name, dmg);
            if (res.hit) {
              SoundEngine.playHit(res.isHead);
              this.hud.showHitmarker(res.isHead);
            }
            if (res.eliminated) this.combat.kills++;
          }
        );
        if (fired) {
          this.soldier.triggerFireEffect();
          SoundEngine.playShot(this.combat.weaponIdx);
          const start = cam.globalPosition.add(cam.getDirection(Vector3.Forward()).scale(0.8));
          const end = start.add(cam.getDirection(Vector3.Forward()).scale(55));
          const tracer = MeshBuilder.CreateLines('kbTracer', { points: [start, end] }, this.scene);
          tracer.color = new Color3(1, 0.85, 0.25);
          setTimeout(() => tracer.dispose(), 45);
        }
      }
      if (st.reloadPressed) {
        this.combat.reload();
        SoundEngine.playReload();
      }

      const yaw = this.camRig.getYaw();
      const dir = new Vector3(Math.sin(yaw), 0, Math.cos(yaw)).scale(st.moveZ).add(new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).scale(st.moveX));
      if (dir.lengthSquared() > 0.001) {
        dir.normalize();
        this.soldier.root.rotation.y = Math.atan2(dir.x, dir.z);
        speed = (st.sprint && this.stance === 'stand' ? GameConfig.PLAYER.sprintSpeed : GameConfig.PLAYER.walkSpeed) * (this.stance === 'crouch' ? 0.6 : 1);
        const next = this.playerRoot.position.add(dir.scale(speed * dt));
        if (!this.checkWall(next)) {
          this.playerRoot.position.x = next.x;
          this.playerRoot.position.z = next.z;
        }
      }

      const gy = Math.max(-0.3, this.world.getHeightAt(this.playerRoot.position.x, this.playerRoot.position.z));
      if (this.playerRoot.position.y <= gy + 0.08 && this.vy <= 0) this.grounded = true;
      if (st.jumpPressed && this.grounded) {
        this.stance = 'stand';
        this.vy = GameConfig.PLAYER.jumpVelocity;
        this.grounded = false;
      }
      this.vy -= GameConfig.PLAYER.gravity * dt;
      this.playerRoot.position.y += this.vy * dt;
      if (this.playerRoot.position.y <= gy && this.vy <= 0) {
        this.playerRoot.position.y = gy;
        this.vy = 0;
        this.grounded = true;
      }
    }

    this.enemies.update(dt, this.playerRoot.position, (dmg) => {
      this.combat.health = Math.max(0, this.combat.health - dmg);
    });
    this.soldier.update(dt, speed, scaleY, st.aimHeld);
    this.world.updateChunks(this.playerRoot.position, 650);

    const reg = this.world.getNearestRegion(this.playerRoot.position);
    const w = WEAPONS.at(this.combat.weaponIdx)!;
    this.hud.update(
      `${reg.city} • ${reg.district}`,
      Math.round(this.combat.health),
      Math.round(this.combat.armor),
      w.name,
      this.combat.isReloading ? 'Dolduruluyor...' : `${this.combat.ammoInMag} / ${this.combat.reserveAmmo}`,
      this.enemies.bots.length + 1,
      this.combat.kills,
      prompt,
      this.playerRoot.position.x,
      this.playerRoot.position.z,
      this.camRig.getYaw()
    );
  }
}
