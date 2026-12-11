import Phaser from 'phaser';
import { audio } from '../core/AudioSynth';
import { eventBus } from '../core/EventBus';
import { BossInteractable, IBoss } from './BossTypes';
import { Player } from './Player';

export type TelegraphStyle = 'gold' | 'red' | 'arcane';

export abstract class BaseBoss implements IBoss {
  public abstract id: string;
  public abstract name: string;
  public sprite: Phaser.Physics.Arcade.Sprite;
  public hp: number;
  public maxHp: number;
  public contactDamage: number;
  public phase: 1 | 2 = 1;
  public isDead = false;
  public active = false;
  public canParryContact = true;

  protected scene: Phaser.Scene;
  protected arenaMinX: number;
  protected arenaMaxX: number;
  protected hazards: Phaser.Physics.Arcade.Group;
  protected enemyBullets: Phaser.Physics.Arcade.Group;

  protected facing = -1;
  protected phase2Triggered = false;
  protected baseTint = 0xffffff;
  protected phase2Tint = 0xff7b3b;
  protected floating = false;

  protected shieldHp = 0;
  protected maxShieldHp = 0;
  protected shieldBarBg: Phaser.GameObjects.Rectangle | null = null;
  protected shieldBarFill: Phaser.GameObjects.Rectangle | null = null;
  protected shieldRing: Phaser.GameObjects.Arc | null = null;

  protected warningText: Phaser.GameObjects.Text;
  protected dangerObjects: Phaser.GameObjects.GameObject[] = [];
  protected interactables: BossInteractable[] = [];
  protected customPhaseLabel: string | undefined = undefined;

  protected stateTimer = 0;
  protected isStaggered = false;
  protected staggerTimer = 0;
  protected animTime = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    maxHp: number,
    contactDamage: number,
    arenaMinX: number,
    arenaMaxX: number,
    hazards: Phaser.Physics.Arcade.Group,
    enemyBullets: Phaser.Physics.Arcade.Group,
    opts?: {
      floating?: boolean;
      bodyW?: number;
      bodyH?: number;
      offsetX?: number;
      offsetY?: number;
      phase2Tint?: number;
    }
  ) {
    this.scene = scene;
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.contactDamage = contactDamage;
    this.arenaMinX = arenaMinX;
    this.arenaMaxX = arenaMaxX;
    this.hazards = hazards;
    this.enemyBullets = enemyBullets;
    this.floating = opts?.floating ?? false;
    this.phase2Tint = opts?.phase2Tint ?? 0xff7b3b;

    this.sprite = scene.physics.add.sprite(x, y, texture);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setDepth(9);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (this.floating) {
      body.setAllowGravity(false);
    }
    body.setSize(opts?.bodyW ?? 64, opts?.bodyH ?? 94);
    body.setOffset(opts?.offsetX ?? 14, opts?.offsetY ?? 12);

    this.warningText = scene.add
      .text(x, y - 82, '!', {
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#ff4d4d',
        stroke: '#000000',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(16)
      .setVisible(false);
  }

  public activate(): void {
    if (this.active) return;
    this.active = true;
    this.onActivate();
    this.emitHud();
  }

  protected abstract onActivate(): void;
  protected abstract onUpdateAI(delta: number, playerX: number, playerY: number, player: Player): void;
  protected abstract onRecoverFromStagger(): void;
  protected onEnterPhase2(): void {}
  protected onShieldBroken(): void {}
  protected onCleanupExtra(): void {}

  public stagger(ms = 1150): void {
    if (this.isDead || !this.active) return;
    this.clearDangerObjects();
    this.canParryContact = true;
    this.isStaggered = true;
    this.staggerTimer = ms;
    this.warningText.setText('⚡ 失衡破防！').setColor('#ffe066').setVisible(true);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, this.floating ? 0 : body.velocity.y);
    this.sprite.setTint(0xffe066);
    this.spawnSparkBurst(this.sprite.x, this.sprite.y, 0xffe066, 12);
  }

  public update(delta: number, playerX: number, playerY: number, frozen: boolean, player: Player): void {
    if (this.isDead || !this.active) return;

    this.animTime += delta;
    this.warningText.setPosition(this.sprite.x, this.sprite.y - 84);
    this.updateShieldVisuals();

    // Clean up destroyed interactables
    if (this.interactables.length > 0) {
      this.interactables = this.interactables.filter((i) => !i.isDestroyed && i.sprite.active);
    }

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (frozen) {
      body.setVelocity(0, this.floating ? 0 : body.velocity.y);
      return;
    }

    if (this.isStaggered) {
      body.setVelocityX(0);
      if (this.floating) body.setVelocityY(0);
      this.staggerTimer -= delta;
      // Subtle shake while staggered
      this.sprite.setAngle(Math.sin(this.animTime * 0.04) * 5);
      if (this.staggerTimer <= 0) {
        this.isStaggered = false;
        this.sprite.setAngle(0);
        this.warningText.setVisible(false);
        this.resetTint();
        this.onRecoverFromStagger();
      }
      return;
    }

    this.stateTimer -= delta;
    this.onUpdateAI(delta, playerX, playerY, player);
  }

  public takeDamage(damage: number, heavy: boolean): boolean {
    if (this.isDead || !this.active) return false;

    let hpDamage = damage;
    if (this.shieldHp > 0) {
      const shieldDmg = heavy ? Math.round(damage * 1.45) : damage;
      this.shieldHp = Math.max(0, this.shieldHp - shieldDmg);
      hpDamage = Math.max(1, Math.round(damage * 0.25));
      audio.playParry();
      if (this.shieldHp <= 0) {
        this.destroyShieldVisuals();
        this.scene.cameras.main.shake(260, 0.015);
        this.spawnSparkBurst(this.sprite.x, this.sprite.y, 0xffe066, 22);
        this.onShieldBroken();
      }
    } else {
      audio.playHit(heavy);
    }

    if (this.isStaggered) {
      hpDamage = Math.round(hpDamage * 1.25);
    }

    this.hp = Math.max(0, this.hp - hpDamage);

    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(75, () => {
      if (this.sprite.active && !this.isDead) {
        if (this.isStaggered) this.sprite.setTint(0xffe066);
        else this.resetTint();
      }
    });

    if (!this.phase2Triggered && this.hp > 0 && this.hp <= this.maxHp * 0.5) {
      this.phase2Triggered = true;
      this.phase = 2;
      this.clearDangerObjects();
      this.resetTint();
      this.scene.cameras.main.shake(320, 0.016);
      this.spawnSparkBurst(this.sprite.x, this.sprite.y, this.phase2Tint, 24);
      this.onEnterPhase2();
      eventBus.emit('boss:phase2');
    }

    this.emitHud();

    if (this.hp <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  public onReflectedBulletHit(damage: number): void {
    if (this.shieldHp > 0) {
      this.shieldHp = Math.max(0, this.shieldHp - Math.round(damage * 2.2));
      if (this.shieldHp <= 0) {
        this.destroyShieldVisuals();
        this.onShieldBroken();
      }
    }
    this.takeDamage(damage, true);
  }

  public getInteractables(): BossInteractable[] {
    return this.interactables.filter((i) => !i.isDestroyed && i.sprite.active);
  }

  protected setShield(amount: number, ringColor = 0xffd166): void {
    this.maxShieldHp = amount;
    this.shieldHp = amount;
    this.destroyShieldVisuals();
    this.shieldBarBg = this.scene.add.rectangle(this.sprite.x, this.sprite.y - 68, 76, 7, 0x11111a, 0.85).setDepth(15);
    this.shieldBarFill = this.scene.add.rectangle(this.sprite.x, this.sprite.y - 68, 74, 5, ringColor, 1).setDepth(16);
    this.shieldRing = this.scene.add.circle(this.sprite.x, this.sprite.y, 58, ringColor, 0.12).setDepth(10);
    this.shieldRing.setStrokeStyle(3, ringColor, 0.85);
    this.emitHud();
  }

  protected updateShieldVisuals(): void {
    if (this.shieldHp <= 0) return;
    if (this.shieldBarBg) this.shieldBarBg.setPosition(this.sprite.x, this.sprite.y - 68);
    if (this.shieldBarFill) {
      const ratio = Phaser.Math.Clamp(this.shieldHp / Math.max(1, this.maxShieldHp), 0, 1);
      this.shieldBarFill.setPosition(this.sprite.x - (74 * (1 - ratio)) / 2, this.sprite.y - 68);
      this.shieldBarFill.setSize(Math.max(1, 74 * ratio), 5);
    }
    if (this.shieldRing) {
      this.shieldRing.setPosition(this.sprite.x, this.sprite.y);
      this.shieldRing.setScale(1 + Math.sin(this.animTime * 0.008) * 0.05);
    }
  }

  protected destroyShieldVisuals(): void {
    this.shieldBarBg?.destroy();
    this.shieldBarFill?.destroy();
    this.shieldRing?.destroy();
    this.shieldBarBg = null;
    this.shieldBarFill = null;
    this.shieldRing = null;
  }

  protected resetTint(): void {
    this.sprite.setTint(this.phase === 2 ? this.phase2Tint : this.baseTint);
  }

  protected showTelegraph(label: string, style: TelegraphStyle = 'red'): void {
    const colorMap: Record<TelegraphStyle, { hex: number; css: string }> = {
      gold: { hex: 0xffd166, css: '#ffe066' },
      red: { hex: 0xff3838, css: '#ff4d4d' },
      arcane: { hex: 0x52e5ff, css: '#52e5ff' },
    };
    const c = colorMap[style];
    this.canParryContact = style !== 'red';
    this.sprite.setTint(c.hex);
    this.warningText.setColor(c.css).setText(label).setVisible(true);

    // Expanding telegraph ring for crisp visual readability
    const ring = this.scene.add.circle(this.sprite.x, this.sprite.y, 18, c.hex, 0.14).setDepth(13);
    ring.setStrokeStyle(3, c.hex, 0.95);
    this.scene.tweens.add({
      targets: ring,
      scale: 3.2,
      alpha: 0,
      duration: 320,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  protected showGroundZone(centerX: number, width: number, color = 0xff3838, y = 558): Phaser.GameObjects.Rectangle {
    const clampedX = Phaser.Math.Clamp(centerX, this.arenaMinX + width / 2, this.arenaMaxX - width / 2);
    const rect = this.scene.add.rectangle(clampedX, y, width, 12, color, 0.55).setDepth(6);
    this.scene.tweens.add({
      targets: rect,
      alpha: 0.15,
      yoyo: true,
      repeat: -1,
      duration: 110,
    });
    this.dangerObjects.push(rect);
    return rect;
  }

  protected clearDangerObjects(): void {
    this.dangerObjects.forEach((obj) => {
      if (obj && obj.active) obj.destroy();
    });
    this.dangerObjects = [];
  }

  protected spawnAfterimage(tint: number, alpha = 0.45, duration = 220): void {
    if (!this.sprite.active) return;
    const ghost = this.scene.add
      .image(this.sprite.x, this.sprite.y, this.sprite.texture.key)
      .setFlipX(this.sprite.flipX)
      .setTint(tint)
      .setAlpha(alpha)
      .setDepth(8);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      scale: 0.92,
      duration,
      onComplete: () => ghost.destroy(),
    });
  }

  protected spawnSparkBurst(x: number, y: number, color: number, count = 14): void {
    for (let i = 0; i < count; i++) {
      const p = this.scene.add.image(x, y, 'spark').setTint(color).setDepth(15);
      p.setScale(Phaser.Math.FloatBetween(0.7, 1.5));
      const ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.FloatBetween(35, 115);
      this.scene.tweens.add({
        targets: p,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist,
        alpha: 0,
        scale: 0.1,
        duration: Phaser.Math.Between(280, 560),
        onComplete: () => p.destroy(),
      });
    }
  }

  protected registerInteractable(item: BossInteractable): void {
    this.interactables.push(item);
  }

  protected die(): void {
    this.isDead = true;
    this.cleanup();
    audio.playVictory();
    this.scene.cameras.main.shake(400, 0.02);

    this.spawnSparkBurst(this.sprite.x, this.sprite.y, this.phase2Tint, 20);
    this.spawnSparkBurst(this.sprite.x, this.sprite.y, 0xffd166, 16);

    this.sprite.destroy();
    eventBus.emit('boss:defeated');
  }

  public cleanup(): void {
    this.clearDangerObjects();
    this.destroyShieldVisuals();
    this.interactables.forEach((i) => {
      i.isDestroyed = true;
      if (i.sprite.active) i.sprite.destroy();
    });
    this.interactables = [];
    if (this.warningText && this.warningText.active) {
      this.warningText.destroy();
    }
    this.onCleanupExtra();
  }

  public emitHud(): void {
    eventBus.emit('hud:boss', {
      visible: this.active && !this.isDead,
      name: this.name,
      hp: this.hp,
      maxHp: this.maxHp,
      phase: this.phase,
      phaseLabel: this.customPhaseLabel,
      shieldRatio: this.maxShieldHp > 0 && this.shieldHp > 0 ? this.shieldHp / this.maxShieldHp : 0,
    });
  }
}
