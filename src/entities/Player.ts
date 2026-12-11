import Phaser from 'phaser';
import { audio } from '../core/AudioSynth';
import { SaveData, SaveManager } from '../core/SaveManager';
import { eventBus } from '../core/EventBus';
import { WEAPONS, WEAPON_ORDER, WeaponDef, WeaponId } from '../data/weapons';
import { RelicId } from '../data/relics';
import { EchoId, getEchoDef } from '../data/echoes';
import { StatusType } from './Enemy';

export interface AttackHitbox {
  rect: Phaser.Geom.Rectangle;
  damage: number;
  knockbackX: number;
  knockbackY?: number;
  heavy: boolean;
  isCrit: boolean;
  isDownSlash: boolean;
  isUpSlash: boolean;
  breaksShield: boolean;
  lifesteal: number;
  element: StatusType | null;
  ultGain: number;
  appliesKatanaMark?: boolean;
  spearTipCheck?: { originX: number; reach: number; critMult: number };
  hitIds: Set<string>;
}

export type DamageOutcome = 'hit' | 'parried' | 'blocked' | 'invuln';

export class Player {
  public sprite: Phaser.Physics.Arcade.Sprite;
  private weaponSprite!: Phaser.GameObjects.Image;

  public hp: number;
  public maxHp: number;
  public stamina: number;
  public maxStamina = 100;
  private staminaRegenDelay = 0;

  // 大招能量条 (0..100)，取代原蓝条与 F 键爆气
  public ultEnergy = 0;
  public flasks: number;
  public maxFlasks: number;
  public baseAtk: number;
  public doubleJumpUnlocked: boolean;

  public equippedWeapon: WeaponId = 'katana';
  public unlockedWeapons: WeaponId[] = ['katana'];
  public weaponLevels: Record<WeaponId, number> = { katana: 1, bow: 1, spear: 1, hammer: 1 };
  public equippedRelics: RelicId[] = [];
  public activeEchoes: EchoId[] = [];

  private critLevel = 0;
  private atkLevel = 0;
  private energyLevel = 0;
  private speedLevel = 0;
  private flaskLevel = 0;
  private overdriveLevel = 0;
  private atkAuraRing: Phaser.GameObjects.Arc | null = null;
  private atkParticleAccum = 0;

  public facing = 1;
  public activeSlash: AttackHitbox | null = null;
  public isDead = false;
  public comboCount = 0;
  public onIceSurface = false;
  public inLowGravity = false;

  // 巨锤炉心过热被动层数 (0..3)
  private hammerHeat = 0;
  private totalHitCounter = 0;

  private scene: Phaser.Scene;
  private keys: {
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    q: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    r: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    f: Phaser.Input.Keyboard.Key;
    j: Phaser.Input.Keyboard.Key;
    l: Phaser.Input.Keyboard.Key;
    tab: Phaser.Input.Keyboard.Key;
    one: Phaser.Input.Keyboard.Key;
    two: Phaser.Input.Keyboard.Key;
    three: Phaser.Input.Keyboard.Key;
    four: Phaser.Input.Keyboard.Key;
    shift: Phaser.Input.Keyboard.Key;
  };

  private wasOnFloor = false;
  private airborneTime = 0;
  private lastAirVy = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpsRemaining = 1;
  private wallJumpLockTimer = 0;
  private isWallSliding = false;
  private wallDir = 0;

  private dashTimer = 0;
  private dashCooldown = 0;
  private invulnTimer = 0;
  private superArmorTimer = 0; // 霸体减伤状态（如巨锤大风车）

  // 切武冷却与汲魂战技内置冷却
  private weaponSwitchCooldown = 0;
  private readonly WEAPON_SWITCH_CD = 1400;
  private vampiricSkillCd = 0;

  // 弹反（S 键）：耗体力 + 冷却 CD
  private parryWindowTimer = 0;
  private guardWindowTimer = 0;
  private parryCooldown = 0;
  private readonly PARRY_MAX_CD = 1800;
  private guaranteedCrit = false;
  private parryRing: Phaser.GameObjects.Image | null = null;

  // 四柄武器各自独立的小技能冷却（Q / W / E）
  private weaponCds: Record<WeaponId, { q: number; w: number; e: number }> = {
    katana: { q: 0, w: 0, e: 0 },
    bow: { q: 0, w: 0, e: 0 },
    spear: { q: 0, w: 0, e: 0 },
    hammer: { q: 0, w: 0, e: 0 },
  };

  // 输入缓冲（卡肉期间持续采集）
  private attackCooldown = 0;
  private attackBufferTimer = 0;
  private qBufferTimer = 0;
  private wBufferTimer = 0;
  private eBufferTimer = 0;
  private rBufferTimer = 0;
  private dashBufferTimer = 0;
  private parryBufferTimer = 0;
  private healBufferTimer = 0;
  private pendingWeaponSwitch: WeaponId | 'cycle' | null = null;

  private comboStep = 0;
  private comboResetTimer = 0;
  private comboDecayTimer = 0;
  private rallyPool = 0;
  private rallyTimer = 0;

  // 长枪 [E] 旋风枪阵 & 巨锤 [W] 熔核大风车持续状态
  private whirlwindTimer = 0;
  private whirlwindTickTimer = 0;
  private whirlwindVisual: Phaser.GameObjects.Image | null = null;

  private hammerSpinTimer = 0;
  private hammerSpinTickTimer = 0;
  private hammerSpinVisual: Phaser.GameObjects.Image | null = null;

  private slashVisual: Phaser.GameObjects.Image | null = null;
  private slashOffsetX = 36;
  private slashOffsetY = -2;
  private hudSyncAccum = 0;
  private aimWorldPos: { x: number; y: number } | null = null;
  private walkAnimTime = 0;

  public projectiles: Phaser.Physics.Arcade.Group;

  constructor(scene: Phaser.Scene, x: number, y: number, save: SaveData) {
    this.scene = scene;
    this.maxHp = 100 + save.hpLevel * 15;
    this.hp = this.maxHp;
    this.maxStamina = 100 + save.speedLevel * 8;
    this.stamina = this.maxStamina;
    this.ultEnergy = 25;
    this.maxFlasks = 2 + save.flaskLevel;
    this.flasks = this.maxFlasks;
    this.baseAtk = 12 + save.atkLevel * 2;
    this.doubleJumpUnlocked = save.doubleJumpUnlocked;

    this.critLevel = save.critLevel;
    this.atkLevel = save.atkLevel;
    this.energyLevel = save.energyLevel;
    this.speedLevel = save.speedLevel;
    this.flaskLevel = save.flaskLevel;
    this.overdriveLevel = save.overdriveLevel;
    this.equippedWeapon = save.equippedWeapon;
    this.unlockedWeapons = [...save.unlockedWeapons];
    this.weaponLevels = { ...save.weaponLevels };
    this.equippedRelics = [...save.equippedRelics];

    this.sprite = scene.physics.add.sprite(x, y, 'player');
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setDepth(10);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setSize(24, 46);
    body.setOffset(8, 5);
    body.setMaxVelocity(640, 880);

    this.weaponSprite = scene.add.image(x + 16, y + 2, `weapon_${this.equippedWeapon}`).setDepth(11);
    this.refreshAtkTierVisual();

    this.projectiles = scene.physics.add.group({ allowGravity: false });

    const kb = scene.input.keyboard!;
    this.keys = {
      left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      q: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      e: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      r: kb.addKey(Phaser.Input.Keyboard.KeyCodes.R),
      s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      f: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F),
      j: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J),
      l: kb.addKey(Phaser.Input.Keyboard.KeyCodes.L),
      tab: kb.addKey(Phaser.Input.Keyboard.KeyCodes.TAB),
      one: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
      two: kb.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
      three: kb.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
      four: kb.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
      shift: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
    };

    scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isDead || !scene.scene.isActive() || scene.data.get('inputLocked')) return;
      if (pointer.rightButtonDown()) {
        this.dashBufferTimer = 180;
      } else if (pointer.leftButtonDown()) {
        this.aimWorldPos = { x: pointer.worldX, y: pointer.worldY };
        this.attackBufferTimer = 200;
      }
    });

    this.emitHud();
    this.emitCombo();
  }

  public getWeaponDef(): WeaponDef {
    return WEAPONS[this.equippedWeapon];
  }

  public hasRelic(id: RelicId): boolean {
    return this.equippedRelics.includes(id);
  }

  public hasEcho(id: EchoId): boolean {
    return this.activeEchoes.includes(id);
  }

  public addEcho(id: EchoId): void {
    if (!this.activeEchoes.includes(id)) {
      this.activeEchoes.push(id);
    }
    const def = getEchoDef(id);
    if (def) {
      this.spawnChainTag(`${def.icon} ${def.name}!`, def.color);
    }
    this.emitHud();
  }

  private get curCd(): { q: number; w: number; e: number } {
    return this.weaponCds[this.equippedWeapon];
  }

  public getStyleBonusPct(): number {
    if (this.comboCount >= 24) return 60;
    if (this.comboCount >= 16) return 40;
    if (this.comboCount >= 10) return 25;
    if (this.comboCount >= 6) return 15;
    if (this.comboCount >= 3) return 10;
    return 0;
  }

  public getStyleRank(): string {
    if (this.comboCount >= 24) return 'SS';
    if (this.comboCount >= 16) return 'S';
    if (this.comboCount >= 10) return 'A';
    if (this.comboCount >= 6) return 'B';
    if (this.comboCount >= 3) return 'C';
    return 'D';
  }

  public syncUpgrades(save: SaveData): void {
    const newMaxHp = 100 + save.hpLevel * 15;
    if (newMaxHp > this.maxHp) this.hp += newMaxHp - this.maxHp;
    this.maxHp = newMaxHp;
    this.baseAtk = 12 + save.atkLevel * 2;

    const newMaxStamina = 100 + save.speedLevel * 8;
    if (newMaxStamina > this.maxStamina) this.stamina += newMaxStamina - this.maxStamina;
    this.maxStamina = newMaxStamina;

    const newMaxFlasks = 2 + save.flaskLevel;
    if (newMaxFlasks > this.maxFlasks) this.flasks += newMaxFlasks - this.maxFlasks;
    this.maxFlasks = newMaxFlasks;

    this.doubleJumpUnlocked = save.doubleJumpUnlocked;
    this.critLevel = save.critLevel;
    this.atkLevel = save.atkLevel;
    this.energyLevel = save.energyLevel;
    this.speedLevel = save.speedLevel;
    this.flaskLevel = save.flaskLevel;
    this.overdriveLevel = save.overdriveLevel;
    this.equippedWeapon = save.equippedWeapon;
    this.unlockedWeapons = [...save.unlockedWeapons];
    this.weaponLevels = { ...save.weaponLevels };
    this.equippedRelics = [...save.equippedRelics];
    this.refreshWeaponVisual();
    this.refreshAtkTierVisual();
    this.emitHud();
  }

  public getAtkTier(): 0 | 1 | 2 | 3 {
    const wLv = this.weaponLevels[this.equippedWeapon] ?? 1;
    const wTier = wLv >= 6 ? 3 : wLv >= 4 ? 2 : wLv >= 2 ? 1 : 0;
    const aTier = this.atkLevel >= 6 ? 3 : this.atkLevel >= 4 ? 2 : this.atkLevel >= 2 ? 1 : 0;
    return Math.max(wTier, aTier) as 0 | 1 | 2 | 3;
  }

  private refreshAtkTierVisual(): void {
    const tier = this.getAtkTier();
    if (this.atkAuraRing) {
      this.atkAuraRing.destroy();
      this.atkAuraRing = null;
    }
    if (tier >= 2 && this.scene) {
      const color = tier === 3 ? 0xffe066 : 0xff7b3b;
      this.atkAuraRing = this.scene.add
        .circle(this.sprite.x, this.sprite.y, tier === 3 ? 32 : 26, color, tier === 3 ? 0.14 : 0.09)
        .setStrokeStyle(tier === 3 ? 2.5 : 1.5, color, tier === 3 ? 0.78 : 0.5)
        .setDepth(9);
      this.scene.tweens.add({
        targets: this.atkAuraRing,
        scale: { from: 0.9, to: 1.15 },
        alpha: { from: 0.55, to: 1 },
        yoyo: true,
        repeat: -1,
        duration: tier === 3 ? 520 : 780,
      });
    }
    if (this.weaponSprite && this.weaponSprite.active) {
      if (tier === 3) this.weaponSprite.setTint(0xfff3b0);
      else if (tier === 2) this.weaponSprite.setTint(0xffc87c);
      else this.weaponSprite.clearTint();
    }
  }

  private refreshWeaponVisual(): void {
    if (this.weaponSprite && this.weaponSprite.active) {
      this.weaponSprite.setTexture(`weapon_${this.equippedWeapon}`);
    }
  }

  public switchWeapon(weaponId: WeaponId): void {
    if (!this.unlockedWeapons.includes(weaponId)) {
      eventBus.emit('ui:toast', `尚未解锁「${WEAPONS[weaponId].name}」（按 Esc 在营地武器库解锁）`);
      return;
    }
    if (this.equippedWeapon === weaponId) return;
    if (this.weaponSwitchCooldown > 0) {
      eventBus.emit('ui:toast', `切武冷却中（${(this.weaponSwitchCooldown / 1000).toFixed(1)}s）`);
      return;
    }
    this.weaponSwitchCooldown = this.WEAPON_SWITCH_CD;
    const inComboChain = this.comboResetTimer > 0 || this.attackCooldown > 0;
    this.equippedWeapon = weaponId;
    this.refreshWeaponVisual();
    this.refreshAtkTierVisual();
    audio.playWeaponSwitch();
    const save = SaveManager.load();
    save.equippedWeapon = weaponId;
    SaveManager.updateSession(save);
    eventBus.emit('ui:toast', `切换武器：${WEAPONS[weaponId].icon} ${WEAPONS[weaponId].name}`);
    this.emitHud();

    if (inComboChain && !this.isDead && !this.scene.data.get('inputLocked')) {
      this.attackCooldown = 0;
      this.comboStep = 1;
      this.comboResetTimer = 1350;
      this.performSwitchStrike();
    } else {
      this.comboStep = 0;
    }
  }

  private cycleWeapon(): void {
    if (this.unlockedWeapons.length <= 1) return;
    const idx = this.unlockedWeapons.indexOf(this.equippedWeapon);
    const next = this.unlockedWeapons[(idx + 1) % this.unlockedWeapons.length];
    this.switchWeapon(next);
  }

  public refillAtBonfire(): void {
    this.hp = this.maxHp;
    this.stamina = this.maxStamina;
    this.flasks = this.maxFlasks;
    this.rallyPool = 0;
    audio.playHeal();
    this.emitHud();
  }

  public healDirect(amount: number): void {
    if (this.isDead || this.hp >= this.maxHp || amount <= 0) return;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.spawnDust(this.sprite.x, this.sprite.y, 0x52ff9b);
    this.emitHud();
  }

  public gainUlt(amount: number): void {
    const mult = 1 + (this.energyLevel + this.overdriveLevel) * 0.1;
    const prev = this.ultEnergy;
    this.ultEnergy = Math.min(100, this.ultEnergy + amount * mult);
    if (prev < 100 && this.ultEnergy >= 100) {
      eventBus.emit('ui:toast', `⚡ 终极大招「${this.getWeaponDef().ultR.name}」已就绪！按 [R] 释放！`);
    }
    this.emitHud();
  }

  // 兼容旧调用
  public gainEnergy(amount: number): void {
    this.gainUlt(amount * 0.45);
  }

  public registerCombatHit(targetX?: number, targetY?: number): void {
    this.comboCount++;
    this.totalHitCounter++;
    this.comboDecayTimer = 4200;
    this.gainUlt(this.getWeaponDef().ultGain * 0.65);

    if (this.equippedWeapon === 'hammer' && this.hammerHeat < 3) {
      this.hammerHeat++;
      if (this.hammerHeat === 3) {
        this.spawnChainTag('🔥 炉心过热!', '#ff5400');
      }
    }

    if (this.rallyPool > 0 && this.rallyTimer > 0 && this.hp < this.maxHp) {
      const recover = Math.min(this.rallyPool, 4);
      this.rallyPool -= recover;
      this.hp = Math.min(this.maxHp, this.hp + recover);
      this.emitHud();
    }

    if (this.hasEcho('aerial_dancer')) {
      const pBody = this.sprite.body as Phaser.Physics.Arcade.Body;
      if (!(pBody.blocked.down || pBody.touching.down)) {
        this.dashCooldown = 0;
      }
    }

    if (this.hasRelic('thunder_charm') && this.totalHitCounter % 4 === 0 && targetX !== undefined && targetY !== undefined) {
      eventBus.emit('player:chain_lightning', {
        x: targetX,
        y: targetY,
        damage: Math.round(this.getEffectiveAtk() * 0.9),
      });
    }

    this.emitCombo();
  }

  public resetAirMobility(): void {
    this.dashCooldown = 0;
    this.jumpsRemaining = Math.max(this.jumpsRemaining, this.doubleJumpUnlocked ? 2 : 1);
  }

  public triggerPogoBounce(velocityY = -560): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocityY(velocityY);
    this.dashCooldown = Math.min(this.dashCooldown, 60);
    this.jumpsRemaining = Math.max(this.jumpsRemaining, this.doubleJumpUnlocked ? 1 : 0);
    this.applySquashStretch(0.82, 1.2);
    this.spawnDust(this.sprite.x, this.sprite.y + 22, 0x52e5ff);
  }

  public getEffectiveAtk(): number {
    const w = this.getWeaponDef();
    const wLv = this.weaponLevels[w.id] ?? 1;
    const masteryMult = 1 + (wLv - 1) * 0.06;
    const berserkMult = this.hasRelic('berserker_sigil') ? 1.22 : 1.0;
    return this.baseAtk * masteryMult * berserkMult;
  }

  public consumeStamina(cost: number, label = '操作'): boolean {
    if (this.stamina < cost) {
      eventBus.emit('ui:toast', `体力不足（${label}需要 ${cost} 体力）`);
      return false;
    }
    this.stamina = Math.max(0, this.stamina - cost);
    this.staminaRegenDelay = 450;
    this.emitHud();
    return true;
  }

  public killByAbyss(): void {
    if (this.isDead) return;
    this.hp = 0;
    this.isDead = true;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 120);
    this.sprite.setTint(0x444444);
    audio.playExplosion();
    this.scene.cameras.main.shake(260, 0.015);
    this.scene.cameras.main.flash(220, 180, 20, 20, false);
    eventBus.emit('ui:toast', '💀 坠入无尽深渊！');
    this.emitHud();
    eventBus.emit('game:player_dead');
  }

  /**
   * 独立采集按键缓冲——卡肉期间同样执行，彻底杜绝吞键
   */
  public captureInputs(inputLocked: boolean): void {
    if (this.isDead || inputLocked) return;

    if (Phaser.Input.Keyboard.JustDown(this.keys.one)) this.pendingWeaponSwitch = WEAPON_ORDER[0];
    if (Phaser.Input.Keyboard.JustDown(this.keys.two)) this.pendingWeaponSwitch = WEAPON_ORDER[1];
    if (Phaser.Input.Keyboard.JustDown(this.keys.three)) this.pendingWeaponSwitch = WEAPON_ORDER[2];
    if (Phaser.Input.Keyboard.JustDown(this.keys.four)) this.pendingWeaponSwitch = WEAPON_ORDER[3];
    if (Phaser.Input.Keyboard.JustDown(this.keys.tab)) this.pendingWeaponSwitch = 'cycle';

    if (Phaser.Input.Keyboard.JustDown(this.keys.j)) {
      this.aimWorldPos = null;
      this.attackBufferTimer = 200;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.q)) this.qBufferTimer = 180;
    if (Phaser.Input.Keyboard.JustDown(this.keys.w)) this.wBufferTimer = 180;
    if (Phaser.Input.Keyboard.JustDown(this.keys.e)) this.eBufferTimer = 180;
    if (Phaser.Input.Keyboard.JustDown(this.keys.r)) this.rBufferTimer = 200;
    if (Phaser.Input.Keyboard.JustDown(this.keys.s)) this.parryBufferTimer = 160;
    if (Phaser.Input.Keyboard.JustDown(this.keys.f)) this.healBufferTimer = 180;
    if (Phaser.Input.Keyboard.JustDown(this.keys.shift) || Phaser.Input.Keyboard.JustDown(this.keys.l)) {
      this.dashBufferTimer = 180;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.space)) {
      this.jumpBufferTimer = 180;
    }
  }

  public update(delta: number, inputLocked: boolean): void {
    if (this.isDead) return;

    this.captureInputs(inputLocked);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const onFloor = body.blocked.down || body.touching.down;

    if (!onFloor) {
      this.airborneTime += delta;
      this.lastAirVy = Math.max(this.lastAirVy, body.velocity.y);
    }
    if (onFloor && !this.wasOnFloor && this.airborneTime > 110 && this.lastAirVy > 160) {
      this.applySquashStretch(1.14, 0.88);
      this.spawnDust(this.sprite.x, this.sprite.y + 24, 0xcab8a8);
      audio.playLand();
    }
    if (onFloor) {
      this.airborneTime = 0;
      this.lastAirVy = 0;
    }
    this.wasOnFloor = onFloor;

    this.coyoteTimer = onFloor ? 130 : Math.max(0, this.coyoteTimer - delta);
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - delta);
    this.wallJumpLockTimer = Math.max(0, this.wallJumpLockTimer - delta);
    this.dashCooldown = Math.max(0, this.dashCooldown - delta);
    this.invulnTimer = Math.max(0, this.invulnTimer - delta);
    this.superArmorTimer = Math.max(0, this.superArmorTimer - delta);
    this.attackCooldown = Math.max(0, this.attackCooldown - delta);
    this.attackBufferTimer = Math.max(0, this.attackBufferTimer - delta);
    this.qBufferTimer = Math.max(0, this.qBufferTimer - delta);
    this.wBufferTimer = Math.max(0, this.wBufferTimer - delta);
    this.eBufferTimer = Math.max(0, this.eBufferTimer - delta);
    this.rBufferTimer = Math.max(0, this.rBufferTimer - delta);
    this.dashBufferTimer = Math.max(0, this.dashBufferTimer - delta);
    this.parryBufferTimer = Math.max(0, this.parryBufferTimer - delta);
    this.healBufferTimer = Math.max(0, this.healBufferTimer - delta);
    this.comboResetTimer = Math.max(0, this.comboResetTimer - delta);
    this.parryWindowTimer = Math.max(0, this.parryWindowTimer - delta);
    this.guardWindowTimer = Math.max(0, this.guardWindowTimer - delta);
    this.parryCooldown = Math.max(0, this.parryCooldown - delta);
    this.weaponSwitchCooldown = Math.max(0, this.weaponSwitchCooldown - delta);
    this.vampiricSkillCd = Math.max(0, this.vampiricSkillCd - delta);
    const cdStep = delta * (this.hasEcho('cd_haste') ? 1.2 : 1.0);
    for (const wid of WEAPON_ORDER) {
      const c = this.weaponCds[wid];
      c.q = Math.max(0, c.q - cdStep);
      c.w = Math.max(0, c.w - cdStep);
      c.e = Math.max(0, c.e - cdStep);
    }
    this.staminaRegenDelay = Math.max(0, this.staminaRegenDelay - delta);

    // 体力自动回复
    if (this.staminaRegenDelay <= 0 && this.stamina < this.maxStamina) {
      this.stamina = Math.min(this.maxStamina, this.stamina + (34 + this.speedLevel * 2) * (delta / 1000));
    }

    // 手持武器跟随 + 淬刃阶级流火特效 + 程序化步态摆动
    const tier = this.getAtkTier();
    const isMovingHoriz = Math.abs(body.velocity.x) > 28;
    let walkBobY = 0;
    if (onFloor && isMovingHoriz && this.dashTimer <= 0) {
      this.walkAnimTime += delta * (Math.abs(body.velocity.x) / 260);
      walkBobY = -Math.abs(Math.sin(this.walkAnimTime * 0.016)) * 3.5;
      this.sprite.setRotation(Math.sin(this.walkAnimTime * 0.016) * 0.075);
    } else if (!onFloor && this.dashTimer <= 0) {
      this.sprite.setRotation(Phaser.Math.Clamp(body.velocity.x * 0.00035, -0.14, 0.14));
    } else {
      this.walkAnimTime += delta * 0.35;
      walkBobY = Math.sin(this.walkAnimTime * 0.006) * 1.2;
      this.sprite.setRotation(Phaser.Math.Linear(this.sprite.rotation, 0, 0.25));
    }
    if (this.weaponSprite && this.weaponSprite.active) {
      const offsetX = this.equippedWeapon === 'bow' ? 12 : this.equippedWeapon === 'spear' ? 18 : 15;
      this.weaponSprite.setPosition(this.sprite.x + this.facing * offsetX, this.sprite.y + 2 + walkBobY);
      this.weaponSprite.setFlipX(this.facing < 0);
    }
    if (this.atkAuraRing && this.atkAuraRing.active) {
      this.atkAuraRing.setPosition(this.sprite.x, this.sprite.y);
    }
    if (tier >= 1) {
      this.atkParticleAccum += delta;
      const interval = tier === 3 ? 110 : tier === 2 ? 170 : 260;
      if (this.atkParticleAccum >= interval) {
        this.atkParticleAccum = 0;
        const pCol = tier === 3 ? 0xffe066 : tier === 2 ? 0xc77dff : 0xff8c42;
        const px = this.sprite.x + this.facing * 18 + Phaser.Math.Between(-10, 10);
        const py = this.sprite.y + Phaser.Math.Between(-14, 14);
        const sp = this.scene.add.image(px, py, 'spark').setTint(pCol).setScale(tier === 3 ? 0.72 : 0.5).setAlpha(0.85).setDepth(11);
        this.scene.tweens.add({
          targets: sp,
          y: py - Phaser.Math.Between(18, 36),
          x: px + Phaser.Math.Between(-10, 10),
          alpha: 0,
          scale: 0.1,
          duration: 360,
          onComplete: () => sp.destroy(),
        });
      }
    }

    // 长枪 [E] 旋风护体持续状态
    if (this.whirlwindTimer > 0) {
      this.whirlwindTimer = Math.max(0, this.whirlwindTimer - delta);
      this.whirlwindTickTimer -= delta;
      if (this.whirlwindVisual && this.whirlwindVisual.active) {
        this.whirlwindVisual.setPosition(this.sprite.x, this.sprite.y);
        this.whirlwindVisual.rotation += delta * 0.026;
      }
      if (this.whirlwindTickTimer <= 0) {
        this.whirlwindTickTimer = 175;
        eventBus.emit('player:skill_whirlwind_tick', {
          x: this.sprite.x,
          y: this.sprite.y,
          radius: 98,
          damage: Math.round(this.getEffectiveAtk() * 0.62),
        });
      }
      if (this.whirlwindTimer <= 0 && this.whirlwindVisual) {
        this.whirlwindVisual.destroy();
        this.whirlwindVisual = null;
      }
    }

    // 巨锤 [W] 熔核大风车持续状态
    if (this.hammerSpinTimer > 0) {
      this.hammerSpinTimer = Math.max(0, this.hammerSpinTimer - delta);
      this.hammerSpinTickTimer -= delta;
      if (this.hammerSpinVisual && this.hammerSpinVisual.active) {
        this.hammerSpinVisual.setPosition(this.sprite.x, this.sprite.y);
        this.hammerSpinVisual.rotation += delta * 0.022;
      }
      if (this.hammerSpinTickTimer <= 0) {
        this.hammerSpinTickTimer = 210;
        audio.playSlash(3);
        eventBus.emit('player:hammer_spin_tick', {
          x: this.sprite.x,
          y: this.sprite.y,
          radius: 102,
          damage: Math.round(this.getEffectiveAtk() * 0.9),
        });
      }
      if (this.hammerSpinTimer <= 0 && this.hammerSpinVisual) {
        this.hammerSpinVisual.destroy();
        this.hammerSpinVisual = null;
      }
    }

    // 定时同步 HUD 冷却与体力
    this.hudSyncAccum += delta;
    if (this.hudSyncAccum >= 85) {
      this.hudSyncAccum = 0;
      const anyWeaponCooling = WEAPON_ORDER.some((wid) => {
        const c = this.weaponCds[wid];
        return c.q > 0 || c.w > 0 || c.e > 0;
      });
      if (this.stamina < this.maxStamina || this.parryCooldown > 0 || this.weaponSwitchCooldown > 0 || anyWeaponCooling) {
        this.emitHud();
      }
    }

    if (this.rallyTimer > 0) {
      this.rallyTimer -= delta;
      if (this.rallyTimer <= 0) this.rallyPool = 0;
    }

    if (this.comboResetTimer <= 0) this.comboStep = 0;

    if (this.comboCount > 0) {
      this.comboDecayTimer -= delta;
      if (this.comboDecayTimer <= 0) {
        this.comboCount = 0;
        this.emitCombo();
      }
    }

    if (onFloor) {
      this.jumpsRemaining = this.doubleJumpUnlocked ? 2 : 1;
      this.isWallSliding = false;
    }

    if (this.invulnTimer > 0 && this.dashTimer <= 0) {
      this.sprite.setAlpha(0.7 + 0.25 * Math.sin(this.scene.time.now * 0.018));
    } else if (this.dashTimer <= 0) {
      this.sprite.setAlpha(1);
    }

    if (this.slashVisual) {
      this.slashVisual.setPosition(this.sprite.x + this.slashOffsetX, this.sprite.y + this.slashOffsetY);
    }
    if (this.parryRing) {
      this.parryRing.setPosition(this.sprite.x, this.sprite.y);
      if (this.guardWindowTimer <= 0) {
        this.parryRing.destroy();
        this.parryRing = null;
      }
    }

    // 清理越界弹幕
    this.projectiles.children.each((obj) => {
      const proj = obj as Phaser.Physics.Arcade.Image;
      if (!proj.active) return true;
      if (Math.abs(proj.x - this.sprite.x) > 980 || proj.y > 660 || proj.y < -420) {
        proj.destroy();
      }
      return true;
    });

    if (inputLocked) {
      body.setVelocityX(body.velocity.x * 0.8);
      return;
    }

    // 武器切换
    if (this.pendingWeaponSwitch !== null) {
      const target = this.pendingWeaponSwitch;
      this.pendingWeaponSwitch = null;
      if (target === 'cycle') this.cycleWeapon();
      else this.switchWeapon(target);
    }

    // 冲刺状态
    if (this.dashTimer > 0) {
      this.dashTimer -= delta;
      body.setVelocityY(0);
      body.setVelocityX(this.facing * (565 + this.speedLevel * 18));
      this.spawnAfterimage();
      if (this.attackBufferTimer > 0) {
        this.attackBufferTimer = 0;
        this.dashTimer = 0;
        body.setAllowGravity(true);
        this.performDashStrike();
        return;
      }
      if (this.jumpBufferTimer > 0 && (this.coyoteTimer > 0 || this.jumpsRemaining > 0)) {
        this.dashTimer = 0;
        body.setAllowGravity(true);
      } else {
        if (this.dashTimer <= 0) {
          body.setAllowGravity(true);
          body.setVelocityX(this.facing * 200);
        }
        return;
      }
    }

    // 左右移动（A / D 或 ← / →）
    const moveLeft = this.keys.left.isDown || this.keys.a.isDown;
    const moveRight = this.keys.right.isDown || this.keys.d.isDown;
    const nearApex = !onFloor && Math.abs(body.velocity.y) < 85;
    const speedBonus = this.speedLevel * 18;
    const spinSlow = this.hammerSpinTimer > 0 ? 0.72 : 1.0;
    const maxSpeed = ((nearApex ? 310 : 290) + speedBonus + (onFloor && this.onIceSurface ? 55 : 0)) * spinSlow;
    const accel = onFloor ? (this.onIceSurface ? 680 : 2600) : 1900;
    const decel = onFloor ? (this.onIceSurface ? 240 : 2750) : 960;
    const dt = delta / 1000;

    if (this.wallJumpLockTimer <= 0) {
      if (moveLeft && !moveRight) {
        body.setVelocityX(Math.max(-maxSpeed, body.velocity.x - accel * dt));
        this.facing = -1;
        this.sprite.setFlipX(true);
      } else if (moveRight && !moveLeft) {
        body.setVelocityX(Math.min(maxSpeed, body.velocity.x + accel * dt));
        this.facing = 1;
        this.sprite.setFlipX(false);
      } else {
        if (Math.abs(body.velocity.x) <= decel * dt) body.setVelocityX(0);
        else body.setVelocityX(body.velocity.x - Math.sign(body.velocity.x) * decel * dt);
      }
    }

    // 贴墙滑行
    const touchingLeft = body.blocked.left && moveLeft;
    const touchingRight = body.blocked.right && moveRight;
    this.isWallSliding = !onFloor && body.velocity.y > 40 && (touchingLeft || touchingRight);
    if (this.isWallSliding) {
      this.wallDir = touchingLeft ? -1 : 1;
      body.setVelocityY(Math.min(body.velocity.y, 125));
    }

    // 非对称重力（含低重力场）
    if (!onFloor && !this.isWallSliding) {
      if (this.inLowGravity) body.setGravityY(-780);
      else if (nearApex) body.setGravityY(-360);
      else if (body.velocity.y > 50) body.setGravityY(260);
      else body.setGravityY(0);
    } else {
      body.setGravityY(0);
    }

    // 可变高度跳跃（Space）
    if (Phaser.Input.Keyboard.JustUp(this.keys.space) && body.velocity.y < -220) {
      body.setVelocityY(body.velocity.y * 0.64);
    }

    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        body.setVelocityY(-680);
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.jumpsRemaining = Math.max(0, (this.doubleJumpUnlocked ? 2 : 1) - 1);
        this.applySquashStretch(0.88, 1.14);
        audio.playJump();
        this.spawnJumpRing(this.sprite.x, this.sprite.y + 22, 0xffd8a8);
        this.spawnDust(this.sprite.x, this.sprite.y + 24);
      } else if (this.isWallSliding) {
        body.setVelocity(-this.wallDir * 340, -635);
        this.facing = -this.wallDir;
        this.sprite.setFlipX(this.facing < 0);
        this.wallJumpLockTimer = 140;
        this.jumpBufferTimer = 0;
        this.isWallSliding = false;
        this.applySquashStretch(0.88, 1.14);
        audio.playJump();
        this.spawnJumpRing(this.sprite.x + this.wallDir * 12, this.sprite.y, 0xffd166);
      } else if (this.jumpsRemaining > 0) {
        body.setVelocityY(-630);
        this.jumpsRemaining--;
        this.jumpBufferTimer = 0;
        this.applySquashStretch(0.86, 1.16);
        audio.playJump();
        this.spawnJumpRing(this.sprite.x, this.sprite.y + 20, 0x52e5ff);
      }
    }

    // 动作消费：Shift 冲刺 / S 弹反 / F 打药 / R 大招 / Q W E 小技能 / J 普攻
    if (this.dashBufferTimer > 0 && this.dashCooldown <= 0) {
      this.dashBufferTimer = 0;
      this.startDash();
    }

    if (this.parryBufferTimer > 0) {
      this.parryBufferTimer = 0;
      if (this.parryCooldown > 0) {
        eventBus.emit('ui:toast', `弹反冷却中（${(this.parryCooldown / 1000).toFixed(1)}s）`);
      } else {
        this.startParry();
      }
    }

    if (this.healBufferTimer > 0) {
      this.healBufferTimer = 0;
      this.tryHeal();
    }

    if (this.rBufferTimer > 0) {
      this.rBufferTimer = 0;
      this.tryUltimateR();
    }

    if (this.qBufferTimer > 0) {
      this.qBufferTimer = 0;
      this.trySkillQ();
    }

    if (this.wBufferTimer > 0) {
      this.wBufferTimer = 0;
      this.trySkillW();
    }

    if (this.eBufferTimer > 0) {
      this.eBufferTimer = 0;
      this.trySkillE();
    }

    if (this.attackBufferTimer > 0 && this.attackCooldown <= 0) {
      this.attackBufferTimer = 0;
      this.tryBasicAttack();
    }
  }

  private startDash(): void {
    if (!this.consumeStamina(26, '冲刺')) return;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    this.dashTimer = 165;
    this.dashCooldown = Math.max(240, 420 - this.speedLevel * 32);
    this.invulnTimer = 240;
    this.attackCooldown = 0;
    body.setAllowGravity(false);
    this.sprite.setAlpha(0.65);
    this.applySquashStretch(1.24, 0.82);
    audio.playDash();

    if (this.hasRelic('shadow_cloak')) {
      eventBus.emit('player:shadow_decoy', {
        x: this.sprite.x,
        y: this.sprite.y,
        damage: Math.round(this.getEffectiveAtk() * 1.1),
      });
    }
  }

  private startParry(): void {
    if (!this.consumeStamina(24, '弹反')) return;
    const bonusWindow = this.hasRelic('parry_master') ? 70 : 0;
    this.parryWindowTimer = 195 + bonusWindow;
    this.guardWindowTimer = 345 + bonusWindow;
    this.parryCooldown = this.PARRY_MAX_CD;
    if (this.parryRing) this.parryRing.destroy();
    this.parryRing = this.scene.add.image(this.sprite.x, this.sprite.y, 'parry_ring').setDepth(13).setAlpha(0.92);
    this.scene.tweens.add({
      targets: this.parryRing,
      scale: { from: 0.72, to: 1.15 },
      alpha: { from: 0.95, to: 0.2 },
      duration: 340,
    });
    this.emitHud();
  }

  private resolveElement(weaponElem: WeaponDef['element'], isSkill = false): StatusType | null {
    if (weaponElem !== 'none') return weaponElem;
    if (isSkill && this.hasRelic('frost_core')) return 'frost';
    if (this.hasRelic('flame_oil')) return 'burn';
    return null;
  }

  private rollCrit(extraChance = 0): { isCrit: boolean; mult: number } {
    const critChance = 0.05 + this.critLevel * 0.04 + extraChance + Math.min(0.15, this.comboCount * 0.01);
    const isCrit = this.guaranteedCrit || Math.random() < critChance;
    this.guaranteedCrit = false;
    const mult = isCrit ? 1.35 + this.critLevel * 0.05 : 1.0;
    return { isCrit, mult };
  }

  private consumeHammerOverheat(): { mult: number; radMult: number } {
    if (this.equippedWeapon === 'hammer' && this.hammerHeat >= 3) {
      this.hammerHeat = 0;
      this.spawnChainTag('🔥 过热强化!', '#ffbe0b');
      return { mult: 1.3, radMult: 1.28 };
    }
    return { mult: 1.0, radMult: 1.0 };
  }

  private tryVampiricSkillHeal(): void {
    if (this.hasEcho('vampiric_skill') && this.vampiricSkillCd <= 0) {
      this.vampiricSkillCd = 3000;
      this.healDirect(4);
    }
  }

  // ==================== [Q] 小技能 1 ====================
  private trySkillQ(): void {
    const w = this.getWeaponDef();
    if (this.curCd.q > 0) {
      eventBus.emit('ui:toast', `[Q] ${w.skillQ.name} 冷却中（${(this.curCd.q / 1000).toFixed(1)}s）`);
      return;
    }
    this.curCd.q = w.skillQ.cdMs;
    this.tryVampiricSkillHeal();
    this.comboResetTimer = 1350;
    this.attackCooldown = 120;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const effAtk = this.getEffectiveAtk();

    if (w.id === 'katana') {
      // Q: 燕返突刺（高速突刺贯穿 + 挂绯红印记）
      this.invulnTimer = Math.max(this.invulnTimer, 200);
      body.setVelocityX(this.facing * 440);
      audio.playDash();
      audio.playSlash(3);
      this.spawnChainTag('燕返突刺!', '#ff8c42');
      const width = 115;
      const rx = this.facing > 0 ? this.sprite.x - 4 : this.sprite.x - width + 4;
      this.activeSlash = {
        rect: new Phaser.Geom.Rectangle(rx, this.sprite.y - 30, width, 60),
        damage: Math.round(effAtk * 1.15),
        knockbackX: this.facing * 70,
        knockbackY: -50,
        heavy: true,
        isCrit: false,
        isDownSlash: false,
        isUpSlash: false,
        breaksShield: true,
        lifesteal: 0,
        element: this.resolveElement(w.element, true),
        ultGain: 10,
        appliesKatanaMark: true,
        hitIds: new Set(),
      };
      this.spawnSlashEffect('slash_katana', 1.35, 0xff2a55, 145);
      this.scene.time.delayedCall(135, () => {
        this.activeSlash = null;
      });
    } else if (w.id === 'bow') {
      // Q: 后跳散射（向后空翻 + 5 支感电散箭）
      this.invulnTimer = Math.max(this.invulnTimer, 220);
      body.setVelocity(-this.facing * 320, -390);
      audio.playJump();
      audio.playLightning();
      this.spawnChainTag('后跳散射!', '#52e5ff');
      const baseAng = this.facing > 0 ? 0.25 : Math.PI - 0.25;
      [-0.34, -0.17, 0, 0.17, 0.34].forEach((off) => {
        const ang = baseAng + off;
        const arr = this.projectiles.create(this.sprite.x + this.facing * 16, this.sprite.y + 4, 'arrow_proj') as Phaser.Physics.Arcade.Image;
        arr.setDepth(11).setRotation(ang);
        arr.setData('damage', Math.round(effAtk * 0.6));
        arr.setData('facing', this.facing);
        arr.setData('element', 'shock');
        arr.setData('breaksShield', false);
        arr.setData('destroyOnHit', true);
        arr.setData('ultGain', 4);
        arr.setData('hitIds', new Set<string>());
        (arr.body as Phaser.Physics.Arcade.Body).setVelocity(Math.cos(ang) * 790, Math.sin(ang) * 790);
      });
    } else if (w.id === 'spear') {
      // Q: 破军冲锋（长距离直线贯穿冲锋 + 推击破盾）
      this.invulnTimer = Math.max(this.invulnTimer, 260);
      body.setVelocity(this.facing * 520, -40);
      audio.playDash();
      audio.playSlash(3);
      this.spawnChainTag('破军冲锋!', '#52e5ff');
      const width = 152;
      const rx = this.facing > 0 ? this.sprite.x : this.sprite.x - width;
      this.activeSlash = {
        rect: new Phaser.Geom.Rectangle(rx, this.sprite.y - 24, width, 48),
        damage: Math.round(effAtk * 1.25),
        knockbackX: this.facing * 260,
        knockbackY: -95,
        heavy: true,
        isCrit: false,
        isDownSlash: false,
        isUpSlash: false,
        breaksShield: true,
        lifesteal: 1,
        element: 'frost',
        ultGain: 12,
        hitIds: new Set(),
      };
      this.spawnSlashEffect('spear_thrust', 1.2, 0x52e5ff, 180);
      this.scene.time.delayedCall(170, () => {
        this.activeSlash = null;
      });
    } else if (w.id === 'hammer') {
      // Q: 裂地冲击波（砸地向前轰出穿透岩浆波）
      const heat = this.consumeHammerOverheat();
      audio.playExplosion();
      this.scene.cameras.main.shake(120, 0.007);
      this.spawnChainTag('裂地冲击波!', '#ff6b35');
      const mag = this.projectiles.create(this.sprite.x + this.facing * 30, this.sprite.y + 8, 'magma_wave') as Phaser.Physics.Arcade.Image;
      mag.setDepth(11).setScale(heat.radMult);
      mag.setData('damage', Math.round(effAtk * 1.55 * heat.mult));
      mag.setData('facing', this.facing);
      mag.setData('element', 'burn');
      mag.setData('breaksShield', true);
      mag.setData('destroyOnHit', false);
      mag.setData('ultGain', 10);
      mag.setData('hitIds', new Set<string>());
      (mag.body as Phaser.Physics.Arcade.Body).setVelocityX(this.facing * 560);
    }

    this.animateWeaponSwing();
    this.emitHud();
  }

  // ==================== [W] 小技能 2 ====================
  private trySkillW(): void {
    const w = this.getWeaponDef();
    if (this.curCd.w > 0) {
      eventBus.emit('ui:toast', `[W] ${w.skillW.name} 冷却中（${(this.curCd.w / 1000).toFixed(1)}s）`);
      return;
    }
    this.curCd.w = w.skillW.cdMs;
    this.tryVampiricSkillHeal();
    this.comboResetTimer = 1350;
    this.attackCooldown = 140;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const effAtk = this.getEffectiveAtk();

    if (w.id === 'katana') {
      // W: 绯焰升龙（霸体上挑浮空，接跳起空连）
      this.superArmorTimer = Math.max(this.superArmorTimer, 300);
      body.setVelocity(this.facing * 110, -450);
      audio.playSlash(3);
      this.spawnChainTag('绯焰升龙!', '#ffbe0b');
      this.activeSlash = {
        rect: new Phaser.Geom.Rectangle(this.sprite.x - 48, this.sprite.y - 82, 96, 86),
        damage: Math.round(effAtk * 1.2),
        knockbackX: this.facing * 55,
        knockbackY: -470,
        heavy: true,
        isCrit: false,
        isDownSlash: false,
        isUpSlash: true,
        breaksShield: true,
        lifesteal: 0,
        element: this.resolveElement(w.element, true),
        ultGain: 12,
        appliesKatanaMark: true,
        hitIds: new Set(),
      };
      this.spawnSlashEffect('slash_katana', 1.35, 0xffbe0b, 160);
      this.scene.time.delayedCall(150, () => {
        this.activeSlash = null;
      });
    } else if (w.id === 'bow') {
      // W: 雷霆绊索陷阱（在前方布设电磁陷阱，踩中炸飞并禁锢 1.2s）
      audio.playWeaponSwitch();
      this.spawnChainTag('雷霆绊索!', '#ffe066');
      const tx = Phaser.Math.Clamp(this.sprite.x + this.facing * 72, 60, this.scene.physics.world.bounds.width - 60);
      eventBus.emit('player:bow_place_trap', {
        x: tx,
        y: this.sprite.y + 14,
        damage: Math.round(effAtk * 1.25),
      });
    } else if (w.id === 'spear') {
      // W: 龙骑坠击（高跃后高速斜向俯冲砸地）
      const dir = this.facing;
      this.invulnTimer = Math.max(this.invulnTimer, 360);
      body.setVelocity(dir * 120, -560);
      audio.playJump();
      this.spawnChainTag('龙骑坠击!', '#52e5ff');
      this.scene.time.delayedCall(210, () => {
        if (this.isDead || !this.sprite.active) return;
        audio.playDash();
        body.setVelocity(dir * 460, 670);
        this.spawnSlashEffect('spear_thrust', 1.18, 0x52e5ff, 200);
        this.scene.time.delayedCall(190, () => {
          if (this.isDead || !this.sprite.active) return;
          audio.playBossSlam();
          this.scene.cameras.main.shake(150, 0.009);
          const ring = this.scene.add.circle(this.sprite.x, this.sprite.y + 14, 18, 0x52e5ff, 0.7).setDepth(14);
          this.scene.tweens.add({ targets: ring, scale: 6.4, alpha: 0, duration: 260, onComplete: () => ring.destroy() });
          eventBus.emit('player:skill_dragoon_impact', {
            x: this.sprite.x,
            y: this.sprite.y,
            radius: 160,
            damage: Math.round(effAtk * 1.45),
          });
        });
      });
    } else if (w.id === 'hammer') {
      // W: 熔核大风车（1.2s 霸体+30%减伤可移动旋转重锤）
      const heat = this.consumeHammerOverheat();
      this.superArmorTimer = Math.max(this.superArmorTimer, 1200);
      this.hammerSpinTimer = 1200;
      this.hammerSpinTickTimer = 0;
      audio.playOverdrive();
      this.spawnChainTag('熔核大风车!', '#ff5400');
      if (this.hammerSpinVisual) this.hammerSpinVisual.destroy();
      this.hammerSpinVisual = this.scene.add
        .image(this.sprite.x, this.sprite.y, 'hammer_spin')
        .setDepth(13)
        .setScale(heat.radMult)
        .setAlpha(0.88);
    }

    this.animateWeaponSwing();
    this.emitHud();
  }

  // ==================== [E] 小技能 3 ====================
  private trySkillE(): void {
    const w = this.getWeaponDef();
    if (this.curCd.e > 0) {
      eventBus.emit('ui:toast', `[E] ${w.skillE.name} 冷却中（${(this.curCd.e / 1000).toFixed(1)}s）`);
      return;
    }
    this.curCd.e = w.skillE.cdMs;
    this.tryVampiricSkillHeal();
    this.comboResetTimer = 1350;
    this.attackCooldown = 140;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const effAtk = this.getEffectiveAtk();

    if (w.id === 'katana') {
      // E: 影步居合（短无敌后撤蓄刀 → 穿刺 210px → 0.3s 后引爆斩线与全场印记！）
      this.invulnTimer = Math.max(this.invulnTimer, 340);
      const dir = this.facing;
      body.setVelocity(-dir * 180, -60);
      this.spawnChainTag('影步居合!', '#ff2a55');
      audio.playWeaponSwitch();
      this.scene.time.delayedCall(120, () => {
        if (this.isDead || !this.sprite.active) return;
        const startX = this.sprite.x;
        const startY = this.sprite.y;
        const endX = Phaser.Math.Clamp(startX + dir * 210, 50, this.scene.physics.world.bounds.width - 50);
        this.spawnAfterimage();
        this.sprite.setPosition(endX, startY);
        audio.playDash();
        audio.playSlash(3);

        const line = this.scene.add.line(0, 0, startX, startY, endX, startY, 0xff2a55, 0.95).setOrigin(0).setDepth(15);
        line.setLineWidth(5);
        this.scene.tweens.add({ targets: line, alpha: 0.35, duration: 300 });

        const minX = Math.min(startX, endX) - 20;
        const spanW = Math.abs(endX - startX) + 40;
        this.activeSlash = {
          rect: new Phaser.Geom.Rectangle(minX, startY - 30, spanW, 60),
          damage: Math.round(effAtk * 1.0),
          knockbackX: dir * 40,
          knockbackY: -60,
          heavy: true,
          isCrit: false,
          isDownSlash: false,
          isUpSlash: false,
          breaksShield: true,
          lifesteal: 0,
          element: this.resolveElement(w.element, true),
          ultGain: 12,
          hitIds: new Set(),
        };
        this.scene.time.delayedCall(115, () => {
          this.activeSlash = null;
        });

        this.scene.time.delayedCall(300, () => {
          line.destroy();
          if (this.isDead) return;
          audio.playExplosion();
          this.scene.cameras.main.shake(120, 0.007);
          const midX = (startX + endX) / 2;
          const burst = this.scene.add.rectangle(midX, startY, spanW, 40, 0xff2a55, 0.75).setDepth(15);
          this.scene.tweens.add({ targets: burst, scaleY: 0.1, alpha: 0, duration: 220, onComplete: () => burst.destroy() });
          eventBus.emit('player:skill_iaijutsu_detonate', {
            minX,
            width: spanW,
            y: startY,
            damage: Math.round(effAtk * 1.25),
          });
        });
      });
    } else if (w.id === 'bow') {
      // E: 贯星狙击箭（短暂蓄力后贯穿全屏的超高速雷光狙击，必暴+破盾！）
      const dir = this.facing;
      body.setVelocityX(body.velocity.x * 0.2);
      this.spawnChainTag('贯星蓄力...', '#ffe066');
      audio.playWeaponSwitch();
      const sx = this.sprite.x + dir * 18;
      const sy = this.sprite.y - 4;
      const ex = Phaser.Math.Clamp(sx + dir * 720, 20, this.scene.physics.world.bounds.width - 20);
      const aimLine = this.scene.add.line(0, 0, sx, sy, ex, sy, 0x52e5ff, 0.55).setOrigin(0).setDepth(13);
      this.scene.time.delayedCall(220, () => {
        aimLine.destroy();
        if (this.isDead || !this.sprite.active) return;
        audio.playSniperShot();
        this.scene.cameras.main.shake(130, 0.008);
        const beam = this.scene.add.line(0, 0, this.sprite.x + dir * 18, this.sprite.y - 4, ex, this.sprite.y - 4, 0xffe066, 1).setOrigin(0).setDepth(16);
        beam.setLineWidth(8);
        this.scene.tweens.add({ targets: beam, alpha: 0, duration: 220, onComplete: () => beam.destroy() });
        eventBus.emit('player:bow_sniper_beam', {
          x1: Math.min(this.sprite.x, ex),
          x2: Math.max(this.sprite.x, ex),
          y: this.sprite.y - 4,
          facing: dir,
          damage: Math.round(effAtk * 1.85 * (1.35 + this.critLevel * 0.05)),
        });
      });
    } else if (w.id === 'spear') {
      // E: 旋风护体枪（1.2s 可移动旋风枪舞，持续切割并绞碎敌方弹幕）
      audio.playWave();
      this.spawnChainTag('旋风护体!', '#52e5ff');
      this.whirlwindTimer = 1200;
      this.whirlwindTickTimer = 0;
      if (this.whirlwindVisual) this.whirlwindVisual.destroy();
      this.whirlwindVisual = this.scene.add.image(this.sprite.x, this.sprite.y, 'spear_whirl').setDepth(13).setAlpha(0.88);
    } else if (w.id === 'hammer') {
      // E: 撼地跳砸（霸体跃砸 175px 地震波 + 1 秒强眩晕）
      const heat = this.consumeHammerOverheat();
      this.superArmorTimer = Math.max(this.superArmorTimer, 360);
      body.setVelocityY(-240);
      audio.playBossSlam();
      this.scene.cameras.main.shake(190, 0.011);
      this.spawnChainTag('撼地跳砸!', '#ff5400');
      const ring = this.scene.add.circle(this.sprite.x, this.sprite.y + 12, 20, 0xff5400, 0.72).setDepth(14);
      this.scene.tweens.add({ targets: ring, scale: 7.4 * heat.radMult, alpha: 0, duration: 300, onComplete: () => ring.destroy() });
      eventBus.emit('player:skill_seismic_slam', {
        x: this.sprite.x,
        y: this.sprite.y,
        radius: Math.round(175 * heat.radMult),
        damage: Math.round(effAtk * 1.55 * heat.mult),
      });
    }

    this.animateWeaponSwing();
    this.emitHud();
  }

  // ==================== [R] 武器终极大招（消耗 100% 大招能量） ====================
  private tryUltimateR(): void {
    const w = this.getWeaponDef();
    if (this.ultEnergy < 100) {
      eventBus.emit('ui:toast', `大招能量不足（当前 ${Math.floor(this.ultEnergy)}% / 100%）`);
      return;
    }

    this.ultEnergy = this.hasEcho('ult_refund') ? 18 : 0;
    if (this.hasEcho('ult_refund')) {
      this.healDirect(12);
    }
    this.invulnTimer = Math.max(this.invulnTimer, 650);
    this.comboResetTimer = 1500;
    const ultScale = 1 + this.overdriveLevel * 0.08;
    const effAtk = this.getEffectiveAtk() * ultScale;

    audio.playOverdrive();
    this.scene.cameras.main.shake(220, 0.012);
    this.scene.cameras.main.flash(180, 255, 210, 120, false);
    this.spawnChainTag(`⚡ ${w.ultR.name}!!`, '#ffe066');

    if (w.id === 'katana') {
      // R: 樱华·次元斩（8 段极速大范围次元斩 + 收刀全屏引爆）
      const zoneX = Phaser.Math.Clamp(this.sprite.x + this.facing * 110, 90, this.scene.physics.world.bounds.width - 90);
      eventBus.emit('player:ult_katana_dimension', {
        x: zoneX,
        y: this.sprite.y - 10,
        radius: 190,
        damage: Math.round(effAtk * 0.55),
      });
    } else if (w.id === 'bow') {
      // R: 苍穹星落箭雨（跃空滞空 + 20 支大范围雷电箭雨轰炸）
      (this.sprite.body as Phaser.Physics.Arcade.Body).setVelocity(-this.facing * 120, -340);
      const centerX = Phaser.Math.Clamp(this.sprite.x + this.facing * 200, 110, this.scene.physics.world.bounds.width - 110);
      for (let i = 0; i < 20; i++) {
        this.scene.time.delayedCall(90 + i * 75, () => {
          if (this.isDead) return;
          const rx = centerX + Phaser.Math.Between(-150, 150);
          const arr = this.projectiles.create(rx, Math.max(-200, this.sprite.y - 360), i % 3 === 0 ? 'arrow_heavy' : 'arrow_proj') as Phaser.Physics.Arcade.Image;
          arr.setDepth(13).setRotation(Math.PI / 2 + Phaser.Math.FloatBetween(-0.1, 0.1)).setTint(i % 3 === 0 ? 0xffe066 : 0x52e5ff);
          arr.setData('damage', Math.round(effAtk * 0.5));
          arr.setData('facing', this.facing);
          arr.setData('element', 'shock');
          arr.setData('breaksShield', true);
          arr.setData('destroyOnHit', true);
          arr.setData('ultGain', 0);
          arr.setData('hitIds', new Set<string>());
          (arr.body as Phaser.Physics.Arcade.Body).setVelocity(Phaser.Math.Between(-45, 45), 880);
        });
      }
    } else if (w.id === 'spear') {
      // R: 苍穹陨龙枪（巨型星穹光枪轰击 + 3 秒持续极寒领域）
      const targetX = Phaser.Math.Clamp(this.sprite.x + this.facing * 145, 90, this.scene.physics.world.bounds.width - 90);
      eventBus.emit('player:ult_spear_meteor', {
        x: targetX,
        y: this.sprite.y,
        damage: Math.round(effAtk * 2.2),
        tickDamage: Math.round(effAtk * 0.5),
      });
    } else if (w.id === 'hammer') {
      // R: 熔核火山末日（6 座冲天熔岩火柱 + 熔岩陨石雨）
      eventBus.emit('player:ult_hammer_doomsday', {
        x: this.sprite.x,
        y: this.sprite.y,
        facing: this.facing,
        damage: Math.round(effAtk * 1.15),
      });
    }

    this.emitHud();
  }

  // ==================== 普攻 & 派生攻击 ====================
  private performDashStrike(): void {
    const w = this.getWeaponDef();
    if (w.id === 'bow') {
      this.performBowShot();
      return;
    }
    this.attackCooldown = 180;
    this.comboStep = 1;
    this.comboResetTimer = 1300;
    const { isCrit, mult } = this.rollCrit(w.critBonus + 0.12);
    const damage = Math.round(this.getEffectiveAtk() * w.atkMult * 1.18 * mult);
    const width = w.rangeW + 22;
    const height = w.rangeH + 6;
    const rectX = this.facing > 0 ? this.sprite.x + 2 : this.sprite.x - width - 2;

    this.activeSlash = {
      rect: new Phaser.Geom.Rectangle(rectX, this.sprite.y - height / 2, width, height),
      damage,
      knockbackX: this.facing * Math.round(w.knockback * 0.4),
      knockbackY: -65,
      heavy: true,
      isCrit,
      isDownSlash: false,
      isUpSlash: false,
      breaksShield: true,
      lifesteal: w.lifesteal,
      element: this.resolveElement(w.element),
      ultGain: w.ultGain + 3,
      hitIds: new Set(),
    };

    audio.playSlash(3);
    (this.sprite.body as Phaser.Physics.Arcade.Body).setVelocityX(this.facing * 260);
    this.spawnSlashEffect(w.id === 'spear' ? 'spear_thrust' : w.id === 'hammer' ? 'slash_hammer' : 'slash_katana', 1.25, 0x52e5ff, 140);
    this.scene.time.delayedCall(125, () => {
      this.activeSlash = null;
    });
  }

  private performSwitchStrike(): void {
    const w = this.getWeaponDef();
    const hasSurge = this.hasEcho('switch_surge');
    if (hasSurge) {
      this.guaranteedCrit = true;
      const wave = this.projectiles.create(
        this.sprite.x + this.facing * 24,
        this.sprite.y - 2,
        'energy_wave'
      ) as Phaser.Physics.Arcade.Image;
      wave.setDepth(12).setFlipX(this.facing < 0).setTint(w.finisherTint).setScale(1.25);
      wave.setData('damage', Math.round(this.getEffectiveAtk() * 1.05));
      wave.setData('facing', this.facing);
      wave.setData('element', this.resolveElement(w.element, true));
      wave.setData('breaksShield', true);
      wave.setData('destroyOnHit', false);
      wave.setData('ultGain', 6);
      wave.setData('isCrit', true);
      wave.setData('hitIds', new Set<string>());
      (wave.body as Phaser.Physics.Arcade.Body).setVelocityX(this.facing * 680);
      audio.playWave();
    }
    if (w.id === 'bow') {
      this.spawnChainTag(hasSurge ? 'SWITCH WAVE!' : 'SWITCH!', '#52e5ff');
      this.performBowShot();
      return;
    }
    this.attackCooldown = 160;
    const { isCrit, mult } = this.rollCrit(w.critBonus + 0.1);
    const damage = Math.round(this.getEffectiveAtk() * w.atkMult * 1.15 * mult);
    const width = w.rangeW + 18;
    const height = w.rangeH + 6;
    const rectX = this.facing > 0 ? this.sprite.x + 2 : this.sprite.x - width - 2;

    this.activeSlash = {
      rect: new Phaser.Geom.Rectangle(rectX, this.sprite.y - height / 2, width, height),
      damage,
      knockbackX: this.facing * Math.round(w.knockback * 0.35),
      knockbackY: -60,
      heavy: true,
      isCrit,
      isDownSlash: false,
      isUpSlash: false,
      breaksShield: true,
      lifesteal: w.lifesteal,
      element: this.resolveElement(w.element),
      ultGain: w.ultGain + 3,
      hitIds: new Set(),
    };

    audio.playSlash(3);
    this.spawnChainTag('SWITCH!', '#52e5ff');
    this.spawnSlashEffect(w.id === 'spear' ? 'spear_thrust' : w.id === 'hammer' ? 'slash_hammer' : 'slash_katana', 1.25, w.finisherTint, 140);
    this.scene.time.delayedCall(120, () => {
      this.activeSlash = null;
    });
  }

  private performBowShot(): void {
    const w = this.getWeaponDef();
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const inAir = !(body.blocked.down || body.touching.down);

    this.comboStep = (this.comboStep % w.comboSteps) + 1;
    this.comboResetTimer = 1350;
    const isCharged = this.comboStep === w.comboSteps;
    this.attackCooldown = isCharged ? w.finisherCooldown : w.cooldownBase;

    const comboMult = 1 + Math.min(0.18, this.comboCount * 0.012);
    const { isCrit, mult } = this.rollCrit(w.critBonus + (isCharged ? 0.1 : 0));
    const stepMult = isCharged ? 1.35 : 1.0;
    const airMult = inAir && this.hasEcho('aerial_dancer') ? 1.2 : 1.0;
    const damage = Math.round(this.getEffectiveAtk() * w.atkMult * stepMult * comboMult * mult * airMult);

    if (inAir) {
      body.setVelocityY(Math.min(body.velocity.y, -70)); // 空中射箭轻微滞空
    }

    const tier = this.getAtkTier();
    let angle = this.facing > 0 ? 0 : Math.PI;
    if (this.aimWorldPos) {
      const dx = this.aimWorldPos.x - this.sprite.x;
      const dy = this.aimWorldPos.y - (this.sprite.y - 4);
      if (Math.hypot(dx, dy) > 12) {
        angle = Math.atan2(dy, dx);
        this.facing = dx >= 0 ? 1 : -1;
        this.sprite.setFlipX(this.facing < 0);
      }
      this.aimWorldPos = null;
    }
    const speed = isCharged ? 940 : 810;
    const arr = this.projectiles.create(
      this.sprite.x + Math.cos(angle) * 20,
      this.sprite.y - 4 + Math.sin(angle) * 12,
      isCharged || tier === 3 ? 'arrow_heavy' : 'arrow_proj'
    ) as Phaser.Physics.Arcade.Image;
    arr.setDepth(11).setRotation(angle).setScale(tier === 3 ? 1.25 : tier === 2 ? 1.15 : tier === 1 ? 1.08 : 1.0);
    if (tier === 3) arr.setTint(0xffe066);
    else if (tier === 2 && !isCharged) arr.setTint(0xc77dff);
    arr.setData('damage', damage);
    arr.setData('facing', this.facing);
    arr.setData('element', isCharged ? 'shock' : this.resolveElement(w.element));
    arr.setData('breaksShield', isCharged);
    arr.setData('destroyOnHit', !isCharged);
    arr.setData('ultGain', isCharged ? 10 : 6);
    arr.setData('isCrit', isCrit);
    arr.setData('hitIds', new Set<string>());
    (arr.body as Phaser.Physics.Arcade.Body).setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);

    if (isCharged) {
      audio.playLightning();
      this.scene.cameras.main.shake(70, 0.004);
      this.spawnDust(this.sprite.x + this.facing * 18, this.sprite.y, 0xffe066);
    } else {
      audio.playSlash(1, 'bow');
    }
    this.animateWeaponSwing();
  }

  private tryBasicAttack(): void {
    const w = this.getWeaponDef();
    if (w.id === 'bow') {
      this.performBowShot();
      return;
    }

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const inAir = !(body.blocked.down || body.touching.down);

    this.comboStep = (this.comboStep % w.comboSteps) + 1;
    this.comboResetTimer = 1300;
    const isFinisher = this.comboStep === w.comboSteps;
    this.attackCooldown = isFinisher ? w.finisherCooldown : w.cooldownBase;

    const comboMult = 1 + Math.min(0.18, this.comboCount * 0.012);
    const { isCrit, mult } = this.rollCrit(w.critBonus);
    const stepMult = isFinisher ? (w.id === 'spear' ? 0.65 : 1.35) : 1 + (this.comboStep - 1) * 0.1;
    const airMult = inAir && this.hasEcho('aerial_dancer') ? 1.2 : 1.0;
    const damage = Math.round(this.getEffectiveAtk() * w.atkMult * stepMult * comboMult * mult * airMult);

    const tier = this.getAtkTier();
    const tierRangeMult = tier === 3 ? 1.22 : tier === 2 ? 1.14 : tier === 1 ? 1.08 : 1.0;
    const width = Math.round((isFinisher ? w.rangeW + 18 : w.rangeW + 4) * tierRangeMult);
    const height = Math.round((isFinisher ? w.rangeH + 8 : w.rangeH) * tierRangeMult);
    const rectX = this.facing > 0 ? this.sprite.x + 2 : this.sprite.x - width - 2;

    this.activeSlash = {
      rect: new Phaser.Geom.Rectangle(rectX, this.sprite.y - height / 2, width, height),
      damage,
      knockbackX: this.facing * Math.round(isFinisher ? w.knockback * 1.25 : w.knockback * 0.34),
      knockbackY: inAir ? -160 : isFinisher ? -145 : -45,
      heavy: isFinisher || isCrit || w.breaksShield,
      isCrit,
      isDownSlash: false,
      isUpSlash: false,
      breaksShield: w.breaksShield || isFinisher,
      lifesteal: w.lifesteal,
      element: this.resolveElement(w.element),
      ultGain: w.ultGain,
      appliesKatanaMark: w.id === 'katana' && isFinisher,
      spearTipCheck:
        w.id === 'spear'
          ? { originX: this.sprite.x, reach: width, critMult: 1.35 + this.critLevel * 0.05 }
          : undefined,
      hitIds: new Set(),
    };

    audio.playSlash(Math.min(3, this.comboStep), w.id);

    if (w.id === 'katana' && isFinisher) {
      this.invulnTimer = Math.max(this.invulnTimer, 160);
      this.spawnAfterimage();
      body.setVelocityX(this.facing * 390);
    } else {
      const stepPush = isFinisher ? 145 : 88;
      body.setVelocityX(Phaser.Math.Clamp(body.velocity.x * 0.5 + this.facing * stepPush, -360, 360));
    }
    if (inAir) body.setVelocityY(Math.min(body.velocity.y, 40));

    const slashKey = w.id === 'spear' ? 'spear_thrust' : w.id === 'hammer' ? 'slash_hammer' : 'slash_katana';
    this.slashOffsetX = this.facing * (w.id === 'spear' ? 72 : w.id === 'hammer' ? 46 : 40);
    this.slashOffsetY = w.id === 'hammer' ? -4 : w.id === 'spear' ? (this.comboStep % 2 === 0 ? -6 : 2) : this.comboStep % 2 === 0 ? -8 : -2;
    this.spawnSlashEffect(slashKey, isFinisher ? 1.2 : 1.05, isCrit ? 0xffe066 : isFinisher ? w.finisherTint : 0xffffff, w.id === 'hammer' ? 165 : 120);
    this.animateWeaponSwing();

    // 长枪第 3 击：百烈三连刺
    if (w.id === 'spear' && isFinisher) {
      [85, 170].forEach((delay, idx) => {
        this.scene.time.delayedCall(delay, () => {
          if (this.isDead || !this.sprite.active) return;
          audio.playSlash(2);
          const tx = this.facing > 0 ? this.sprite.x + 2 : this.sprite.x - (w.rangeW + 18) - 2;
          this.activeSlash = {
            rect: new Phaser.Geom.Rectangle(tx, this.sprite.y - 22, w.rangeW + 18, 44),
            damage,
            knockbackX: this.facing * (idx === 1 ? 185 : 38),
            knockbackY: idx === 1 ? -120 : -35,
            heavy: idx === 1,
            isCrit,
            isDownSlash: false,
            isUpSlash: false,
            breaksShield: idx === 1,
            lifesteal: w.lifesteal,
            element: 'frost',
            ultGain: 4,
            spearTipCheck: { originX: this.sprite.x, reach: w.rangeW + 18, critMult: 1.35 + this.critLevel * 0.05 },
            hitIds: new Set(),
          };
          const fx = this.scene.add
            .image(this.sprite.x + this.facing * 74, this.sprite.y + (idx === 0 ? -8 : 6), 'spear_thrust')
            .setDepth(12)
            .setFlipX(this.facing < 0)
            .setTint(idx === 1 ? 0xc77dff : 0x52e5ff);
          this.scene.tweens.add({ targets: fx, alpha: 0, scaleX: 1.2, duration: 100, onComplete: () => fx.destroy() });
          this.scene.time.delayedCall(75, () => {
            this.activeSlash = null;
          });
        });
      });
    }

    // 巨锤第 2 击终结砸地：震出前方 2 座熔岩尖刺
    if (w.id === 'hammer') {
      this.scene.cameras.main.shake(isFinisher ? 120 : 65, isFinisher ? 0.008 : 0.004);
      const shock = this.scene.add
        .ellipse(this.sprite.x + this.facing * 46, this.sprite.y + 20, 26, 10, 0xff5400, 0.7)
        .setDepth(11);
      this.scene.tweens.add({ targets: shock, scaleX: 2.6, scaleY: 1.4, alpha: 0, duration: 180, onComplete: () => shock.destroy() });
      if (isFinisher) {
        eventBus.emit('player:hammer_ground_spikes', {
          x: this.sprite.x,
          y: this.sprite.y,
          facing: this.facing,
          damage: Math.round(this.getEffectiveAtk() * 0.95),
        });
      }
    }

    this.scene.time.delayedCall(120, () => {
      if (!(w.id === 'spear' && isFinisher)) this.activeSlash = null;
    });
  }

  private tryHeal(): void {
    if (this.flasks <= 0) {
      eventBus.emit('ui:toast', '回复瓶已用尽（按 G 在篝火处补满）');
      return;
    }
    if (this.hp >= this.maxHp) return;

    this.flasks--;
    const pct = 0.38 + this.flaskLevel * 0.04;
    const healAmt = Math.round(this.maxHp * pct);
    this.hp = Math.min(this.maxHp, this.hp + healAmt);
    this.rallyPool = 0;
    audio.playHeal();
    this.spawnDust(this.sprite.x, this.sprite.y, 0x52ff9b);
    eventBus.emit('ui:toast', `饮用回复瓶 +${healAmt} 生命`);
    this.emitHud();
  }

  public takeDamage(amount: number, sourceX: number, canParry = true): DamageOutcome {
    if (this.isDead || this.invulnTimer > 0) return 'invuln';

    if (canParry && this.parryWindowTimer > 0) {
      this.parryWindowTimer = 0;
      this.guardWindowTimer = 0;
      this.stamina = Math.min(this.maxStamina, this.stamina + 18);
      this.parryCooldown = 750;
      this.attackCooldown = 0;
      this.comboResetTimer = 1400;
      this.invulnTimer = 360;
      this.guaranteedCrit = true;
      this.gainUlt(25);
      this.registerCombatHit();
      if (this.hasEcho('parry_refresh')) {
        this.curCd.q = 0;
        this.stamina = Math.min(this.maxStamina, this.stamina + 15);
        this.spawnChainTag('🛡️ 弹反瞬息·Q刷新!', '#ffe066');
      }
      audio.playParry();
      this.scene.cameras.main.shake(110, 0.008);
      this.spawnParryBurst();
      if (this.hasRelic('parry_master')) {
        eventBus.emit('player:parry_burst', {
          x: this.sprite.x,
          y: this.sprite.y,
          radius: 170,
          damage: Math.round(this.getEffectiveAtk() * 1.6),
        });
      }
      return 'parried';
    }

    const incomingMult = (this.hasRelic('berserker_sigil') ? 1.25 : 1.0) * (this.superArmorTimer > 0 ? 0.7 : 1.0);
    const finalAmt = Math.round(amount * incomingMult);

    if (canParry && this.guardWindowTimer > 0) {
      this.guardWindowTimer = 0;
      this.stamina = Math.max(0, this.stamina - 12);
      const reduced = Math.max(4, Math.round(finalAmt * 0.45));
      this.hp = Math.max(1, this.hp - reduced);
      this.invulnTimer = 340;
      const knockDir = this.sprite.x < sourceX ? -1 : 1;
      (this.sprite.body as Phaser.Physics.Arcade.Body).setVelocity(knockDir * 150, -90);
      audio.playHit(false);
      this.emitHud();
      return 'blocked';
    }

    this.hp = Math.max(0, this.hp - finalAmt);
    this.rallyPool = Math.min(Math.round(finalAmt * 0.3), 12);
    this.rallyTimer = 2200;
    this.invulnTimer = 550;
    this.comboCount = 0;
    this.emitCombo();
    audio.playHit(true);

    if (this.superArmorTimer <= 0) {
      const knockDir = this.sprite.x < sourceX ? -1 : 1;
      (this.sprite.body as Phaser.Physics.Arcade.Body).setVelocity(knockDir * 230, -220);
    }

    this.sprite.setTintFill(0xff4d4d);
    this.scene.time.delayedCall(110, () => {
      if (this.sprite.active) this.sprite.clearTint();
    });

    this.scene.cameras.main.shake(150, 0.008);
    this.emitHud();

    if (this.hp <= 0) {
      this.isDead = true;
      (this.sprite.body as Phaser.Physics.Arcade.Body).setVelocity(0, -180);
      this.sprite.setTint(0x666666);
      eventBus.emit('game:player_dead');
    }
    return 'hit';
  }

  private animateWeaponSwing(): void {
    if (!this.weaponSprite || !this.weaponSprite.active) return;
    this.scene.tweens.killTweensOf(this.weaponSprite);
    this.weaponSprite.setRotation(this.facing * -1.0);
    this.scene.tweens.add({
      targets: this.weaponSprite,
      rotation: this.facing * 0.85,
      duration: 115,
      yoyo: true,
      onComplete: () => {
        if (this.weaponSprite && this.weaponSprite.active) this.weaponSprite.setRotation(0);
      },
    });
  }

  private spawnSlashEffect(textureKey: string, scale: number, tint: number, duration = 135): void {
    const tier = this.getAtkTier();
    const finalScale = scale * (tier === 3 ? 1.22 : tier === 2 ? 1.12 : tier === 1 ? 1.06 : 1.0);
    const finalTint =
      tint !== 0xffffff
        ? tint
        : tier === 3
          ? 0xfff099
          : tier === 2
            ? 0xff9f43
            : 0xffffff;

    if (this.slashVisual) this.slashVisual.destroy();
    this.slashVisual = this.scene.add.image(this.sprite.x + this.slashOffsetX, this.sprite.y + this.slashOffsetY, textureKey);
    this.slashVisual.setDepth(12).setFlipX(this.facing < 0).setScale(finalScale);
    if (finalTint !== 0xffffff) this.slashVisual.setTint(finalTint);
    this.scene.tweens.add({
      targets: this.slashVisual,
      alpha: 0,
      scaleX: finalScale * 1.25,
      duration,
      onComplete: () => {
        this.slashVisual?.destroy();
        this.slashVisual = null;
      },
    });

    // 二阶/三阶淬刃觉醒：挥砍附加双层残影刀光与冲击波！
    if (tier >= 2) {
      const echo = this.scene.add
        .image(this.sprite.x + this.slashOffsetX + this.facing * 8, this.sprite.y + this.slashOffsetY, textureKey)
        .setDepth(11)
        .setFlipX(this.facing < 0)
        .setScale(finalScale * 1.18)
        .setAlpha(0.6)
        .setTint(tier === 3 ? 0xffe066 : 0xc77dff);
      this.scene.tweens.add({
        targets: echo,
        alpha: 0,
        scaleX: finalScale * 1.45,
        duration: duration + 70,
        onComplete: () => echo.destroy(),
      });
    }
    if (tier === 3) {
      const sx = this.sprite.x + this.slashOffsetX + this.facing * 12;
      const sy = this.sprite.y + this.slashOffsetY;
      const ring = this.scene.add.circle(sx, sy, 10, 0xffe066, 0.5).setDepth(13);
      this.scene.tweens.add({ targets: ring, scale: 3.2, alpha: 0, duration: 190, onComplete: () => ring.destroy() });
      this.spawnDust(sx, sy, 0xffe066);
    }
  }

  private applySquashStretch(sx: number, sy: number): void {
    this.scene.tweens.killTweensOf(this.sprite);
    this.sprite.setScale(sx, sy);
    this.scene.tweens.add({ targets: this.sprite, scaleX: 1, scaleY: 1, duration: 130, ease: 'Back.easeOut' });
  }

  private spawnChainTag(label: string, color: string): void {
    const txt = this.scene.add
      .text(this.sprite.x, this.sprite.y - 44, label, {
        fontSize: '15px',
        fontStyle: 'bold',
        color,
        stroke: '#000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(22);
    this.scene.tweens.add({ targets: txt, y: txt.y - 24, alpha: 0, duration: 460, onComplete: () => txt.destroy() });
  }

  private spawnParryBurst(): void {
    const ring = this.scene.add.image(this.sprite.x, this.sprite.y, 'parry_ring').setDepth(18);
    this.scene.tweens.add({ targets: ring, scale: 2.2, alpha: 0, duration: 240, onComplete: () => ring.destroy() });
    this.spawnChainTag('PARRY +25%大招!', '#ffe066');
  }

  private spawnJumpRing(x: number, y: number, tint: number): void {
    const ring = this.scene.add.ellipse(x, y, 22, 8, tint, 0.6).setDepth(9);
    this.scene.tweens.add({ targets: ring, scaleX: 2.2, scaleY: 1.5, alpha: 0, duration: 210, onComplete: () => ring.destroy() });
  }

  private spawnDust(x: number, y: number, tint = 0xd8c8b8): void {
    for (let i = 0; i < 4; i++) {
      const p = this.scene.add.image(x + Phaser.Math.Between(-8, 8), y, 'spark');
      p.setTint(tint).setScale(0.6).setDepth(9).setAlpha(0.75);
      this.scene.tweens.add({
        targets: p,
        x: p.x + Phaser.Math.Between(-24, 24),
        y: p.y + Phaser.Math.Between(-16, 4),
        alpha: 0,
        scale: 0.15,
        duration: 240,
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnAfterimage(): void {
    const ghost = this.scene.add.image(this.sprite.x, this.sprite.y, 'player');
    ghost.setFlipX(this.sprite.flipX).setAlpha(0.38).setTint(0xff2a55).setDepth(9);
    this.scene.tweens.add({ targets: ghost, alpha: 0, duration: 190, onComplete: () => ghost.destroy() });
  }

  public emitHud(): void {
    const w = this.getWeaponDef();
    const cur = this.curCd;
    const weaponReadyCount: Record<WeaponId, number> = {
      katana: (this.weaponCds.katana.q <= 0 ? 1 : 0) + (this.weaponCds.katana.w <= 0 ? 1 : 0) + (this.weaponCds.katana.e <= 0 ? 1 : 0),
      bow: (this.weaponCds.bow.q <= 0 ? 1 : 0) + (this.weaponCds.bow.w <= 0 ? 1 : 0) + (this.weaponCds.bow.e <= 0 ? 1 : 0),
      spear: (this.weaponCds.spear.q <= 0 ? 1 : 0) + (this.weaponCds.spear.w <= 0 ? 1 : 0) + (this.weaponCds.spear.e <= 0 ? 1 : 0),
      hammer: (this.weaponCds.hammer.q <= 0 ? 1 : 0) + (this.weaponCds.hammer.w <= 0 ? 1 : 0) + (this.weaponCds.hammer.e <= 0 ? 1 : 0),
    };
    eventBus.emit('hud:player', {
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      stamina: Math.floor(this.stamina),
      maxStamina: this.maxStamina,
      ultEnergy: Math.floor(this.ultEnergy),
      flasks: this.flasks,
      maxFlasks: this.maxFlasks,
      parryCd: this.parryCooldown,
      weaponId: w.id,
      weaponName: w.name,
      weaponIcon: w.icon,
      weaponLevel: this.weaponLevels[w.id] ?? 1,
      atkTier: this.getAtkTier(),
      qName: w.skillQ.name,
      qCd: cur.q,
      wName: w.skillW.name,
      wCd: cur.w,
      eName: w.skillE.name,
      eCd: cur.e,
      rName: w.ultR.name,
      unlockedWeapons: this.unlockedWeapons,
      weaponReadyCount,
      weaponSwitchCd: this.weaponSwitchCooldown,
      relicCount: this.equippedRelics.length,
      activeEchoes: [...this.activeEchoes],
    });
  }

  private emitCombo(): void {
    eventBus.emit('hud:combo', {
      combo: this.comboCount,
      rank: this.getStyleRank(),
      bonusPct: this.getStyleBonusPct(),
    });
  }
}
