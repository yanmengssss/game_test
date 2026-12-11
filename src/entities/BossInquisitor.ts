import Phaser from 'phaser';
import { audio } from '../core/AudioSynth';
import { BaseBoss } from './BaseBoss';
import { Player } from './Player';

type InquisitorState =
  | 'dormant'
  | 'hover'
  | 'swords_telegraph'
  | 'sweep_telegraph'
  | 'cross_telegraph'
  | 'recover';

export class BossInquisitor extends BaseBoss {
  public id = 'boss_inquisitor';
  public name = '圣殿审判官';

  private state: InquisitorState = 'dormant';
  private hoverPhase = 0;
  private sweepIsLow = true;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    arenaMinX: number,
    arenaMaxX: number,
    hazards: Phaser.Physics.Arcade.Group,
    enemyBullets: Phaser.Physics.Arcade.Group
  ) {
    super(scene, x, y, 'boss_inquisitor', 1800, 34, arenaMinX, arenaMaxX, hazards, enemyBullets, {
      floating: true,
      bodyW: 58,
      bodyH: 90,
      offsetX: 15,
      offsetY: 10,
      phase2Tint: 0xffbe0b,
    });
  }

  protected onActivate(): void {
    this.state = 'hover';
    this.stateTimer = 650;
  }

  protected onRecoverFromStagger(): void {
    this.state = 'hover';
    this.stateTimer = 420;
  }

  protected onEnterPhase2(): void {
    this.customPhaseLabel = '星光护盾 · 弹反光剑破盾';
    this.setShield(180, 0xffd166);
  }

  protected onShieldBroken(): void {
    this.customPhaseLabel = '护盾击碎 · 虚弱处决！';
    this.stagger(2200);
    this.emitHud();
    this.scene.time.delayedCall(2300, () => {
      if (!this.isDead) {
        this.customPhaseLabel = '星光裁决 · 狂暴';
        this.emitHud();
      }
    });
  }

  protected onUpdateAI(delta: number, playerX: number, playerY: number, _player: Player): void {
    this.hoverPhase += delta * 0.0045;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    this.facing = playerX >= this.sprite.x ? 1 : -1;
    this.sprite.setFlipX(this.facing > 0);

    switch (this.state) {
      case 'hover': {
        const ty = 355 + Math.sin(this.hoverPhase) * 24;
        body.setVelocity(0, (ty - this.sprite.y) * 3);
        if (this.stateTimer <= 0) {
          this.pickNextSkill(playerX);
        }
        break;
      }

      case 'swords_telegraph': {
        body.setVelocity(0, Math.sin(this.hoverPhase * 2) * 16);
        if (this.stateTimer <= 0) {
          this.warningText.setVisible(false);
          this.launchLightSwordHalo(playerX, playerY);
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 900 : 1150;
        }
        break;
      }

      case 'sweep_telegraph': {
        const targetY = this.sweepIsLow ? 515 : 435;
        body.setVelocity(0, (targetY - this.sprite.y) * 5);
        if (this.stateTimer <= 0) {
          this.clearDangerObjects();
          this.warningText.setVisible(false);
          this.fireHorizontalBeam(targetY);
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 780 : 1020;
        }
        break;
      }

      case 'cross_telegraph': {
        body.setVelocity(0, Math.sin(this.hoverPhase * 2) * 16);
        if (this.stateTimer <= 0) {
          this.warningText.setVisible(false);
          this.summonCrossJudgment(playerX);
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 820 : 1050;
        }
        break;
      }

      case 'recover': {
        const ty = 430 + Math.sin(this.hoverPhase) * 16;
        body.setVelocity(0, (ty - this.sprite.y) * 2.5);
        if (this.stateTimer <= 0) {
          this.resetTint();
          this.state = 'hover';
          this.stateTimer = this.phase === 2 ? 340 : 480;
        }
        break;
      }
    }
  }

  private pickNextSkill(playerX: number): void {
    const roll = Math.random();
    const midX = (this.arenaMinX + this.arenaMaxX) / 2;

    if (roll < 0.42) {
      // 星辉光剑阵（强烈鼓励连续弹反！）
      const tx = playerX > midX ? this.arenaMinX + 160 : this.arenaMaxX - 160;
      this.blinkTo(tx, 340);
      this.state = 'swords_telegraph';
      this.stateTimer = this.phase === 2 ? 460 : 580;
      this.showTelegraph('⚔️ 星辉剑阵 · 按 S 连续弹反破盾！', 'gold');
    } else if (roll < 0.74) {
      // 横扫激光（低扫跳起躲 / 高扫贴地躲）
      const fromLeft = Math.random() < 0.5;
      this.sweepIsLow = Math.random() < 0.6;
      const tx = fromLeft ? this.arenaMinX + 90 : this.arenaMaxX - 90;
      const ty = this.sweepIsLow ? 515 : 435;
      this.blinkTo(tx, ty);
      this.facing = fromLeft ? 1 : -1;
      this.state = 'sweep_telegraph';
      this.stateTimer = this.phase === 2 ? 540 : 660;
      this.showTelegraph(
        this.sweepIsLow ? '⚡ 低空横扫激光 · 跳跃滞空躲避！' : '⚡ 中空横扫激光 · 贴地躲避！',
        'red'
      );
      const line = this.scene.add
        .rectangle(midX, ty, this.arenaMaxX - this.arenaMinX - 80, 12, 0xff3838, 0.45)
        .setDepth(6);
      this.scene.tweens.add({ targets: line, alpha: 0.12, yoyo: true, repeat: -1, duration: 110 });
      this.dangerObjects.push(line);
    } else {
      // 天平交叉圣光柱
      this.blinkTo(midX, 300);
      this.state = 'cross_telegraph';
      this.stateTimer = this.phase === 2 ? 460 : 580;
      this.showTelegraph('⚖️ 天平圣光裁决 · 走位躲避！', 'arcane');
    }
  }

  private blinkTo(x: number, y: number): void {
    this.spawnSparkBurst(this.sprite.x, this.sprite.y, 0xffd166, 8);
    this.sprite.setPosition(x, y);
    this.spawnSparkBurst(x, y, 0xc77dff, 8);
    audio.playWave();
  }

  private launchLightSwordHalo(playerX: number, playerY: number): void {
    const count = this.phase === 2 ? 5 : 3;
    const swords: Phaser.Physics.Arcade.Image[] = [];

    for (let i = 0; i < count; i++) {
      const angleOffset = -Math.PI * 0.8 + (i / Math.max(1, count - 1)) * Math.PI * 0.6;
      const sx = this.sprite.x + Math.cos(angleOffset) * 82;
      const sy = this.sprite.y - 30 + Math.sin(angleOffset) * 65;

      const sword = this.enemyBullets.create(sx, sy, 'boss_light_sword') as Phaser.Physics.Arcade.Image;
      sword.setDepth(12).setData('damage', 24).setData('reflected', false);
      const b = sword.body as Phaser.Physics.Arcade.Body;
      b.setAllowGravity(false);
      sword.setRotation(Math.atan2(playerY - sy, playerX - sx));
      swords.push(sword);

      // Launch one by one in crisp rhythm so player can parry them!
      this.scene.time.delayedCall(260 + i * 240, () => {
        if (!sword.active || sword.getData('reflected') || this.isDead) return;
        audio.playSniperShot();
        const aimAngle = Math.atan2(playerY - sword.y, playerX - sword.x);
        sword.setRotation(aimAngle);
        const speed = this.phase === 2 ? 460 : 400;
        b.setVelocity(Math.cos(aimAngle) * speed, Math.sin(aimAngle) * speed);
        this.scene.time.delayedCall(2200, () => {
          if (sword.active) sword.destroy();
        });
      });
    }
  }

  private fireHorizontalBeam(y: number): void {
    audio.playBossSlam();
    this.scene.cameras.main.shake(180, 0.01);
    const midX = (this.arenaMinX + this.arenaMaxX) / 2;
    const width = this.arenaMaxX - this.arenaMinX - 60;
    const beam = this.hazards.create(midX, y, 'boss_hbeam') as Phaser.Physics.Arcade.Image;
    beam.setDisplaySize(width, 28).setDepth(12).setData('damage', 30);
    const b = beam.body as Phaser.Physics.Arcade.Body;
    b.setAllowGravity(false);
    b.setSize(width, 20);

    this.scene.tweens.add({
      targets: beam,
      alpha: 0,
      scaleY: 0.2,
      duration: 420,
      onComplete: () => {
        if (beam.active) beam.destroy();
      },
    });
  }

  private summonCrossJudgment(playerX: number): void {
    const offsets = this.phase === 2 ? [-260, -130, 0, 130, 260] : [-170, 0, 170];
    offsets.forEach((off, idx) => {
      const tx = Phaser.Math.Clamp(playerX + off, this.arenaMinX + 60, this.arenaMaxX - 60);
      this.scene.time.delayedCall(idx * 90, () => {
        if (this.isDead) return;
        const marker = this.scene.add.rectangle(tx, 558, 44, 10, 0xffd166, 0.85).setDepth(7);
        const guide = this.scene.add.rectangle(tx, 380, 4, 360, 0xc77dff, 0.3).setDepth(6);
        this.scene.tweens.add({
          targets: [marker, guide],
          alpha: 0.15,
          yoyo: true,
          repeat: 2,
          duration: 110,
          onComplete: () => {
            marker.destroy();
            guide.destroy();
            if (this.isDead) return;
            audio.playLightning();
            const beam = this.hazards.create(tx, 380, 'chrono_beam') as Phaser.Physics.Arcade.Image;
            beam.setTint(0xffd166).setDepth(11).setData('damage', 28);
            (beam.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
            this.scene.tweens.add({
              targets: beam,
              alpha: 0,
              scaleX: 0.25,
              duration: 320,
              onComplete: () => {
                if (beam.active) beam.destroy();
              },
            });
          },
        });
      });
    });
  }
}
