import Phaser from 'phaser';
import { audio } from '../core/AudioSynth';
import { BaseBoss } from './BaseBoss';
import { Player } from './Player';

type GravediggerState =
  | 'dormant'
  | 'idle'
  | 'approach'
  | 'combo_telegraph'
  | 'combo_hop'
  | 'charge_telegraph'
  | 'charge_dash'
  | 'boulder_telegraph'
  | 'recover';

export class BossGravedigger extends BaseBoss {
  public id = 'boss_gravedigger';
  public name = '锈铁掘墓者';

  private state: GravediggerState = 'dormant';
  private comboStep = 0;
  private comboMax = 2;
  private afterimageAccum = 0;
  private boulders: Array<{ sprite: Phaser.Physics.Arcade.Image; dir: number }> = [];

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    arenaMinX: number,
    arenaMaxX: number,
    hazards: Phaser.Physics.Arcade.Group,
    enemyBullets: Phaser.Physics.Arcade.Group
  ) {
    super(scene, x, y, 'boss_gravedigger', 780, 26, arenaMinX, arenaMaxX, hazards, enemyBullets, {
      floating: false,
      bodyW: 68,
      bodyH: 98,
      offsetX: 14,
      offsetY: 12,
      phase2Tint: 0xff6b35,
    });
  }

  protected onActivate(): void {
    this.state = 'idle';
    this.stateTimer = 650;
  }

  protected onRecoverFromStagger(): void {
    this.state = 'idle';
    this.stateTimer = 420;
  }

  protected onEnterPhase2(): void {
    this.customPhaseLabel = '炉核过载 · 余烬焦土';
    this.state = 'recover';
    this.stateTimer = 600;
    this.spawnFireZone(this.sprite.x, 220);
  }

  protected onUpdateAI(delta: number, playerX: number, _playerY: number, _player: Player): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const dx = playerX - this.sprite.x;
    const dist = Math.abs(dx);
    const speedMult = this.phase === 2 ? 1.24 : 1;

    // Spin rolling boulders and clean up at edges
    this.boulders = this.boulders.filter((b) => {
      if (!b.sprite.active) return false;
      b.sprite.angle += b.dir * delta * 0.45;
      if (b.sprite.x < this.arenaMinX - 20 || b.sprite.x > this.arenaMaxX + 20) {
        b.sprite.destroy();
        return false;
      }
      return true;
    });

    switch (this.state) {
      case 'idle': {
        body.setVelocityX(0);
        this.facing = dx >= 0 ? 1 : -1;
        this.sprite.setFlipX(this.facing > 0);
        if (this.stateTimer <= 0) {
          if (dist > 340) {
            this.state = 'approach';
            this.stateTimer = 850;
          } else {
            this.pickNextSkill(dist);
          }
        }
        break;
      }

      case 'approach': {
        this.facing = dx >= 0 ? 1 : -1;
        this.sprite.setFlipX(this.facing > 0);
        body.setVelocityX(this.facing * 165 * speedMult);
        if (dist < 220 || this.stateTimer <= 0) {
          this.pickNextSkill(dist);
        }
        break;
      }

      case 'combo_telegraph': {
        body.setVelocityX(0);
        if (this.stateTimer <= 0) {
          this.clearDangerObjects();
          this.warningText.setVisible(false);
          this.state = 'combo_hop';
          const isFinal = this.comboStep === this.comboMax - 1;
          const jumpVy = isFinal ? -560 : -360;
          const jumpVx = this.facing * (isFinal ? 230 : 165) * speedMult;
          body.setVelocity(jumpVx, jumpVy);
          this.stateTimer = 220;
        }
        break;
      }

      case 'combo_hop': {
        if (this.stateTimer <= 0 && body.blocked.down) {
          body.setVelocityX(0);
          const isFinal = this.comboStep === this.comboMax - 1;
          this.triggerSlamImpact(isFinal);
          this.comboStep++;
          if (this.comboStep < this.comboMax) {
            this.facing = dx >= 0 ? 1 : -1;
            this.sprite.setFlipX(this.facing > 0);
            this.state = 'combo_telegraph';
            this.stateTimer = this.phase === 2 ? 320 : 400;
            const nextIsFinal = this.comboStep === this.comboMax - 1;
            this.showTelegraph(
              nextIsFinal ? '🔥 终结重锤 · 跳跃躲避！' : '! 连续重砸 !',
              'red'
            );
            this.showGroundZone(this.sprite.x + this.facing * 110, nextIsFinal ? 220 : 140, 0xff4500);
          } else {
            this.state = 'recover';
            this.stateTimer = this.phase === 2 ? 780 : 980;
          }
        }
        break;
      }

      case 'charge_telegraph': {
        body.setVelocityX(0);
        if (this.stateTimer <= 0) {
          this.clearDangerObjects();
          this.warningText.setVisible(false);
          this.state = 'charge_dash';
          this.stateTimer = 680;
          this.resetTint();
          audio.playDash();
          body.setVelocityX(this.facing * 460 * speedMult);
        }
        break;
      }

      case 'charge_dash': {
        body.setVelocityX(this.facing * 460 * speedMult);
        this.afterimageAccum += delta;
        if (this.afterimageAccum >= 75) {
          this.afterimageAccum = 0;
          this.spawnAfterimage(0xffbe0b, 0.4, 200);
        }
        if (
          this.stateTimer <= 0 ||
          this.sprite.x <= this.arenaMinX + 55 ||
          this.sprite.x >= this.arenaMaxX - 55
        ) {
          body.setVelocityX(0);
          this.scene.cameras.main.shake(180, 0.009);
          audio.playBossSlam();
          // Wall impact drops a rolling boulder in Phase 2
          if (this.phase === 2) {
            this.spawnRollingBoulder(this.sprite.x, -this.facing, 280);
          }
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 820 : 1080;
        }
        break;
      }

      case 'boulder_telegraph': {
        body.setVelocityX(0);
        if (this.stateTimer <= 0) {
          this.clearDangerObjects();
          this.warningText.setVisible(false);
          this.launchBoulderBarrage();
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 840 : 1020;
        }
        break;
      }

      case 'recover': {
        body.setVelocityX(body.velocity.x * 0.8);
        if (this.stateTimer <= 0) {
          this.resetTint();
          this.canParryContact = true;
          this.state = 'idle';
          this.stateTimer = this.phase === 2 ? 380 : 540;
        }
        break;
      }
    }
  }

  private pickNextSkill(dist: number): void {
    const roll = Math.random();
    if (roll < 0.34) {
      // 滚石阵（可下劈踩踏）
      this.state = 'boulder_telegraph';
      this.stateTimer = this.phase === 2 ? 500 : 620;
      this.showTelegraph('🪨 矿坑滚石 · 跳跃或下劈踩踏！', 'arcane');
    } else if (dist > 150 && roll < 0.68) {
      // 金光冲锋（可按 S 弹反打断！）
      this.state = 'charge_telegraph';
      this.stateTimer = this.phase === 2 ? 520 : 660;
      this.showTelegraph('⚡ 金光冲锋 · 按 S 弹反破防！', 'gold');
      this.showGroundZone(this.sprite.x + this.facing * 210, 400, 0xffd166);
    } else {
      // 重锤连砸
      this.comboStep = 0;
      this.comboMax = this.phase === 2 ? 3 : 2;
      this.state = 'combo_telegraph';
      this.stateTimer = this.phase === 2 ? 460 : 580;
      this.showTelegraph('! 重锤连砸 · 跳跃躲避 !', 'red');
      this.showGroundZone(this.sprite.x + this.facing * 100, 150, 0xff3838);
    }
  }

  private triggerSlamImpact(isFinal: boolean): void {
    audio.playBossSlam();
    this.scene.cameras.main.shake(isFinal ? 240 : 130, isFinal ? 0.013 : 0.007);
    this.resetTint();

    if (isFinal) {
      [-1, 1].forEach((dir) => {
        const wave = this.hazards.create(
          this.sprite.x + dir * 40,
          this.sprite.y + 42,
          'boss_shockwave'
        ) as Phaser.Physics.Arcade.Image;
        wave.setDepth(11).setData('damage', 24);
        const b = wave.body as Phaser.Physics.Arcade.Body;
        b.setAllowGravity(false);
        b.setVelocityX(dir * (this.phase === 2 ? 355 : 285));
        this.scene.time.delayedCall(2100, () => {
          if (wave.active) wave.destroy();
        });
      });

      if (this.phase === 2) {
        this.spawnFireZone(this.sprite.x, 190);
      }
    } else {
      // Short shock burst
      this.spawnSparkBurst(this.sprite.x, 558, 0xff6b35, 10);
      const localWave = this.hazards.create(
        this.sprite.x + this.facing * 44,
        this.sprite.y + 42,
        'boss_shockwave'
      ) as Phaser.Physics.Arcade.Image;
      localWave.setDepth(11).setScale(0.85).setData('damage', 18);
      const b = localWave.body as Phaser.Physics.Arcade.Body;
      b.setAllowGravity(false);
      b.setVelocityX(this.facing * 240);
      this.scene.time.delayedCall(900, () => {
        if (localWave.active) localWave.destroy();
      });
    }
  }

  private launchBoulderBarrage(): void {
    audio.playBossSlam();
    this.scene.cameras.main.shake(180, 0.01);
    const count = this.phase === 2 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      this.scene.time.delayedCall(i * 340, () => {
        if (this.isDead || this.isStaggered) return;
        this.spawnRollingBoulder(this.sprite.x + this.facing * 40, this.facing, 270 + i * 35);
      });
    }
  }

  private spawnRollingBoulder(x: number, dir: number, speed: number): void {
    const boulder = this.hazards.create(x, 546, 'boss_boulder') as Phaser.Physics.Arcade.Image;
    boulder.setDepth(11).setData('damage', 20);
    const b = boulder.body as Phaser.Physics.Arcade.Body;
    b.setAllowGravity(false);
    b.setCircle(17, 2, 2);
    b.setVelocityX(dir * speed);
    this.boulders.push({ sprite: boulder, dir });

    // Register as pogoable & slashable interactable!
    const item = {
      id: `boulder_${Date.now()}_${Math.random()}`,
      sprite: boulder,
      hp: 35,
      maxHp: 35,
      pogoable: true,
      isDestroyed: false,
      onHit: (damage: number, _heavy: boolean, isDownSlash?: boolean) => {
        if (item.isDestroyed) return;
        if (isDownSlash) {
          this.spawnSparkBurst(boulder.x, boulder.y - 10, 0x52e5ff, 6);
        }
        item.hp -= damage;
        boulder.setTintFill(0xffffff);
        this.scene.time.delayedCall(60, () => {
          if (boulder.active) boulder.clearTint();
        });
        if (item.hp <= 0) {
          item.isDestroyed = true;
          this.spawnSparkBurst(boulder.x, boulder.y, 0xff6b35, 12);
          audio.playHit(true);
          boulder.destroy();
        }
      },
    };
    this.registerInteractable(item);
  }

  private spawnFireZone(centerX: number, width: number): void {
    const clampedX = Phaser.Math.Clamp(centerX, this.arenaMinX + width / 2, this.arenaMaxX - width / 2);
    const zone = this.hazards.create(clampedX, 558, 'boss_fire_zone') as Phaser.Physics.Arcade.Image;
    zone.setDisplaySize(width, 20).setDepth(7).setData('damage', 14);
    const b = zone.body as Phaser.Physics.Arcade.Body;
    b.setAllowGravity(false);
    b.setSize(width, 16);
    this.scene.tweens.add({
      targets: zone,
      alpha: 0.65,
      yoyo: true,
      repeat: -1,
      duration: 240,
    });
    this.scene.time.delayedCall(4200, () => {
      if (zone.active) zone.destroy();
    });
  }

  protected onCleanupExtra(): void {
    this.boulders.forEach((b) => {
      if (b.sprite.active) b.sprite.destroy();
    });
    this.boulders = [];
  }
}
