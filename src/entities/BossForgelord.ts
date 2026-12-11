import Phaser from 'phaser';
import { audio } from '../core/AudioSynth';
import { BaseBoss } from './BaseBoss';
import { Player } from './Player';

type ForgelordState =
  | 'dormant'
  | 'idle'
  | 'geyser_telegraph'
  | 'core_telegraph'
  | 'whirlwind_telegraph'
  | 'whirlwind_spin'
  | 'recover';

export class BossForgelord extends BaseBoss {
  public id = 'boss_forgelord';
  public name = '熔火锻造主';

  private state: ForgelordState = 'dormant';
  private whirlRing: Phaser.GameObjects.Image | null = null;
  private tideTimer = 5500;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    arenaMinX: number,
    arenaMaxX: number,
    hazards: Phaser.Physics.Arcade.Group,
    enemyBullets: Phaser.Physics.Arcade.Group
  ) {
    super(scene, x, y, 'boss_forgelord', 1400, 32, arenaMinX, arenaMaxX, hazards, enemyBullets, {
      floating: false,
      bodyW: 72,
      bodyH: 100,
      offsetX: 15,
      offsetY: 14,
      phase2Tint: 0xff5400,
    });
  }

  protected onActivate(): void {
    this.state = 'idle';
    this.stateTimer = 650;
  }

  protected onRecoverFromStagger(): void {
    this.destroyWhirlVisual();
    this.state = 'idle';
    this.stateTimer = 420;
  }

  protected onEnterPhase2(): void {
    this.customPhaseLabel = '熔炉全开 · 熔岩潮汐';
    this.tideTimer = 1800;
  }

  protected onUpdateAI(delta: number, playerX: number, _playerY: number, _player: Player): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const dx = playerX - this.sprite.x;
    const dist = Math.abs(dx);

    // Phase 2: Periodic Magma Tide sweeping from both arena edges
    if (this.phase === 2) {
      this.tideTimer -= delta;
      if (this.tideTimer <= 0) {
        this.tideTimer = 6800;
        this.triggerMagmaTide();
      }
    }

    if (this.whirlRing && this.whirlRing.active) {
      this.whirlRing.setPosition(this.sprite.x, this.sprite.y);
      this.whirlRing.angle += delta * 0.9;
    }

    switch (this.state) {
      case 'idle': {
        this.facing = dx >= 0 ? 1 : -1;
        this.sprite.setFlipX(this.facing > 0);
        body.setVelocityX(dist > 280 ? this.facing * 155 : 0);
        if (this.stateTimer <= 0) {
          this.pickNextSkill();
        }
        break;
      }

      case 'geyser_telegraph': {
        body.setVelocityX(0);
        if (this.stateTimer <= 0) {
          this.clearDangerObjects();
          this.warningText.setVisible(false);
          this.unleashLavaGeysers();
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 850 : 1080;
        }
        break;
      }

      case 'core_telegraph': {
        body.setVelocityX(0);
        if (this.stateTimer <= 0) {
          this.warningText.setVisible(false);
          this.summonOverheatCores();
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 780 : 960;
        }
        break;
      }

      case 'whirlwind_telegraph': {
        body.setVelocityX(0);
        if (this.stateTimer <= 0) {
          this.clearDangerObjects();
          this.warningText.setVisible(false);
          this.state = 'whirlwind_spin';
          this.stateTimer = 1150;
          this.whirlRing = this.scene.add.image(this.sprite.x, this.sprite.y, 'hammer_spin').setDepth(10).setScale(1.1);
          audio.playOverdrive();
        }
        break;
      }

      case 'whirlwind_spin': {
        const chaseDir = playerX >= this.sprite.x ? 1 : -1;
        const speed = this.phase === 2 ? 320 : 250;
        body.setVelocityX(chaseDir * speed);
        this.sprite.setAngle(Math.sin(this.animTime * 0.04) * 14);
        if (this.stateTimer <= 0) {
          body.setVelocityX(0);
          this.sprite.setAngle(0);
          this.destroyWhirlVisual();
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 760 : 980;
        }
        break;
      }

      case 'recover': {
        body.setVelocityX(body.velocity.x * 0.8);
        if (this.stateTimer <= 0) {
          this.resetTint();
          this.canParryContact = true;
          this.state = 'idle';
          this.stateTimer = this.phase === 2 ? 380 : 520;
        }
        break;
      }
    }
  }

  private pickNextSkill(): void {
    const roll = Math.random();
    const activeCores = this.interactables.length;

    if (activeCores === 0 && roll < 0.34) {
      this.state = 'core_telegraph';
      this.stateTimer = 520;
      this.showTelegraph('🔥 召唤过热矿核 · 击碎可反伤Boss！', 'arcane');
    } else if (roll < 0.68) {
      this.state = 'geyser_telegraph';
      this.stateTimer = this.phase === 2 ? 480 : 600;
      this.showTelegraph('🌋 熔岩地裂涌泉 · 跳跃躲避！', 'red');
      this.showGroundZone(this.sprite.x + this.facing * 260, 480, 0xff5400);
    } else {
      this.state = 'whirlwind_telegraph';
      this.stateTimer = this.phase === 2 ? 500 : 640;
      this.showTelegraph('⚡ 金光熔核旋风 · 按 S 弹反打断！', 'gold');
    }
  }

  private unleashLavaGeysers(): void {
    audio.playBossSlam();
    this.scene.cameras.main.shake(180, 0.01);
    const count = this.phase === 2 ? 6 : 5;
    const step = 125;
    const startX = this.sprite.x + this.facing * 90;

    for (let i = 0; i < count; i++) {
      const gx = Phaser.Math.Clamp(startX + this.facing * i * step, this.arenaMinX + 50, this.arenaMaxX - 50);
      this.scene.time.delayedCall(i * 150, () => {
        if (this.isDead) return;
        const warn = this.scene.add.rectangle(gx, 558, 48, 10, 0xff5400, 0.85).setDepth(7);
        this.scene.time.delayedCall(260, () => {
          warn.destroy();
          if (this.isDead) return;
          audio.playExplosion();
          const pillar = this.hazards.create(gx, 476, 'lava_pillar') as Phaser.Physics.Arcade.Image;
          pillar.setDepth(11).setData('damage', 28).setScale(1.05, 0.2);
          (pillar.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
          this.scene.tweens.add({
            targets: pillar,
            scaleY: 1.05,
            duration: 130,
            yoyo: true,
            hold: 180,
            onComplete: () => {
              if (pillar.active) pillar.destroy();
            },
          });
        });
      });
    }
  }

  private summonOverheatCores(): void {
    audio.playWave();
    const count = this.phase === 2 ? 2 : 1;
    const midX = (this.arenaMinX + this.arenaMaxX) / 2;

    for (let i = 0; i < count; i++) {
      const cx = count === 1 ? midX + Phaser.Math.Between(-160, 160) : midX + (i === 0 ? -210 : 210);
      const cy = 470;
      const core = this.scene.physics.add.image(cx, cy, 'boss_magma_core').setDepth(10);
      (core.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);

      // Countdown ring
      const ring = this.scene.add.circle(cx, cy, 42, 0xff5400, 0.08).setDepth(9);
      ring.setStrokeStyle(3, 0xffbe0b, 0.85);
      const ringTween = this.scene.tweens.add({
        targets: ring,
        scale: 0.25,
        duration: 4600,
      });

      const item = {
        id: `magma_core_${Date.now()}_${i}`,
        sprite: core,
        hp: 65,
        maxHp: 65,
        pogoable: true,
        isDestroyed: false,
        onHit: (damage: number) => {
          if (item.isDestroyed) return;
          item.hp -= damage;
          core.setTintFill(0xffffff);
          this.scene.time.delayedCall(60, () => {
            if (core.active) core.clearTint();
          });
          if (item.hp <= 0) {
            item.isDestroyed = true;
            ringTween.stop();
            ring.destroy();
            core.destroy();
            // Explode BACK onto Forgelord!
            audio.playExplosion();
            this.spawnSparkBurst(cx, cy, 0xffe066, 20);
            const bolt = this.scene.add.line(0, 0, cx, cy, this.sprite.x, this.sprite.y, 0xffe066, 0.95).setOrigin(0).setDepth(16);
            bolt.setLineWidth(6);
            this.scene.tweens.add({ targets: bolt, alpha: 0, duration: 280, onComplete: () => bolt.destroy() });
            this.takeDamage(95, true);
            this.stagger(1300);
          }
        },
      };
      this.registerInteractable(item);

      // If not destroyed in 4.6s, explodes into 8-way fire bullets!
      this.scene.time.delayedCall(4600, () => {
        if (item.isDestroyed || !core.active || this.isDead) return;
        item.isDestroyed = true;
        ring.destroy();
        core.destroy();
        audio.playExplosion();
        this.scene.cameras.main.shake(240, 0.014);
        this.spawnSparkBurst(cx, cy, 0xff3b00, 22);
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          const orb = this.enemyBullets.create(cx, cy, 'enemy_bullet') as Phaser.Physics.Arcade.Image;
          orb.setTint(0xff5400).setScale(1.4).setDepth(11).setData('damage', 26).setData('reflected', false);
          const b = orb.body as Phaser.Physics.Arcade.Body;
          b.setAllowGravity(false);
          b.setVelocity(Math.cos(a) * 320, Math.sin(a) * 320);
          this.scene.time.delayedCall(2200, () => {
            if (orb.active) orb.destroy();
          });
        }
      });
    }
  }

  private triggerMagmaTide(): void {
    audio.playBossSlam();
    [
      { x: this.arenaMinX + 40, dir: 1 },
      { x: this.arenaMaxX - 40, dir: -1 },
    ].forEach(({ x, dir }) => {
      const wave = this.hazards.create(x, 548, 'boss_shockwave') as Phaser.Physics.Arcade.Image;
      wave.setScale(1.3).setTint(0xff5400).setDepth(11).setData('damage', 24);
      const b = wave.body as Phaser.Physics.Arcade.Body;
      b.setAllowGravity(false);
      b.setVelocityX(dir * 310);
      this.scene.time.delayedCall(3200, () => {
        if (wave.active) wave.destroy();
      });
    });
  }

  private destroyWhirlVisual(): void {
    if (this.whirlRing) {
      this.whirlRing.destroy();
      this.whirlRing = null;
    }
  }

  protected onCleanupExtra(): void {
    this.destroyWhirlVisual();
  }
}
