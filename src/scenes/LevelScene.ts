import Phaser from 'phaser';
import { generateGameTextures } from '../core/TextureFactory';
import { Player } from '../entities/Player';
import { Enemy, EnemyType, StatusType } from '../entities/Enemy';
import { BossGravedigger } from '../entities/BossGravedigger';
import { BossChronomancer } from '../entities/BossChronomancer';
import { BossForgelord } from '../entities/BossForgelord';
import { BossInquisitor } from '../entities/BossInquisitor';
import { BossKing } from '../entities/BossKing';
import { BossFrostweaver } from '../entities/BossFrostweaver';
import { BossVoidlord } from '../entities/BossVoidlord';
import { BossPrimordial } from '../entities/BossPrimordial';
import { IBoss } from '../entities/BossTypes';
import { SaveData, SaveManager } from '../core/SaveManager';
import { eventBus } from '../core/EventBus';
import { audio } from '../core/AudioSynth';
import { STORIES } from '../data/stories';
import { EchoId, rollEchoChoices } from '../data/echoes';

export type ChapterNum = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

interface MovingPlatform {
  sprite: Phaser.Physics.Arcade.Image;
  startX: number;
  startY: number;
  rangeX: number;
  rangeY: number;
  speed: number;
  phase: number;
}

interface DashCrystal {
  sprite: Phaser.GameObjects.Image;
  active: boolean;
}

interface CrumbleTile {
  sprite: Phaser.Physics.Arcade.Image;
  triggered: boolean;
}

interface UpdraftVent {
  x: number;
  y: number;
  height: number;
  rect: Phaser.Geom.Rectangle;
}

interface LaserTrap {
  x: number;
  y: number;
  beam: Phaser.GameObjects.Image;
  emitter: Phaser.GameObjects.Image;
  rect: Phaser.Geom.Rectangle;
  cycleMs: number;
  phaseMs: number;
  active: boolean;
}

interface AmbushArena {
  triggerX: number;
  minX: number;
  maxX: number;
  triggered: boolean;
  cleared: boolean;
  wave: number;
  leftGate: Phaser.Physics.Arcade.Image;
  rightGate: Phaser.Physics.Arcade.Image;
  waveEnemies: Enemy[];
  wave1Specs: Array<{ dx: number; y: number; type: EnemyType; elite?: boolean }>;
  wave2Specs: Array<{ dx: number; y: number; type: EnemyType; elite?: boolean }>;
  wave3Specs?: Array<{ dx: number; y: number; type: EnemyType; elite?: boolean }>;
}

interface WarpPortal {
  sprite: Phaser.GameObjects.Image;
  targetX: number;
  targetY: number;
  rect: Phaser.Geom.Rectangle;
}

interface LowGravZone {
  rect: Phaser.Geom.Rectangle;
}

interface PhasePlatform {
  sprite: Phaser.Physics.Arcade.Image;
  group: 0 | 1;
}

interface ChestObj {
  sprite: Phaser.GameObjects.Image;
  id: string;
  reward: number;
  opened: boolean;
}

interface TabletObj {
  sprite: Phaser.GameObjects.Image;
  storyId: string;
  flag: string;
  reward: number;
}

const CHAPTER_META: Record<
  ChapterNum,
  {
    name: string;
    bg: string;
    pillarFar: number;
    pillarMid: number;
    lampGlow: number;
    lampBulb: number;
    spark: number;
    tile: string;
    worldW: number;
    bossTriggerX: number;
    gateX: number;
    gateTint: number;
    introStory: string;
    bossIntro: string;
    bossPhase2: string;
    bossVictory: string;
    bossTitle: string;
  }
> = {
  1: {
    name: '第一章：遗忘矿道',
    bg: '#120e16',
    pillarFar: 0x1b1524,
    pillarMid: 0x231b2e,
    lampGlow: 0xff7b3b,
    lampBulb: 0xffd166,
    spark: 0xff8c42,
    tile: 'stone_tile',
    worldW: 7600,
    bossTriggerX: 6560,
    gateX: 6460,
    gateTint: 0xff5e1a,
    introStory: 'intro',
    bossIntro: 'boss_intro',
    bossPhase2: 'boss_phase2',
    bossVictory: 'boss_victory',
    bossTitle: '前方高能 · 锈铁掘墓者领地 →',
  },
  2: {
    name: '第二章：钟楼废墟',
    bg: '#0e1326',
    pillarFar: 0x161e3b,
    pillarMid: 0x1d2747,
    lampGlow: 0x52e5ff,
    lampBulb: 0x9bf6ff,
    spark: 0x52e5ff,
    tile: 'clock_tile',
    worldW: 7900,
    bossTriggerX: 6860,
    gateX: 6760,
    gateTint: 0x52e5ff,
    introStory: 'ch2_intro',
    bossIntro: 'ch2_boss_intro',
    bossPhase2: 'ch2_boss_phase2',
    bossVictory: 'ch2_boss_victory',
    bossTitle: '钟楼之巅 · 失序时计师领地 →',
  },
  3: {
    name: '第三章：熔炉深渊',
    bg: '#1c0c0d',
    pillarFar: 0x2b1214,
    pillarMid: 0x3b1819,
    lampGlow: 0xff5400,
    lampBulb: 0xffbe0b,
    spark: 0xff5400,
    tile: 'forge_tile',
    worldW: 8000,
    bossTriggerX: 6960,
    gateX: 6860,
    gateTint: 0xff5400,
    introStory: 'ch3_intro',
    bossIntro: 'ch3_boss_intro',
    bossPhase2: 'ch3_boss_phase2',
    bossVictory: 'ch3_boss_victory',
    bossTitle: '熔炉核心 · 熔火锻造主领地 →',
  },
  4: {
    name: '第四章：星穹回廊',
    bg: '#140e24',
    pillarFar: 0x20163b,
    pillarMid: 0x2c1e52,
    lampGlow: 0xc77dff,
    lampBulb: 0xffe066,
    spark: 0xc77dff,
    tile: 'astral_tile',
    worldW: 8200,
    bossTriggerX: 7160,
    gateX: 7060,
    gateTint: 0xc77dff,
    introStory: 'ch4_intro',
    bossIntro: 'ch4_boss_intro',
    bossPhase2: 'ch4_boss_phase2',
    bossVictory: 'ch4_boss_victory',
    bossTitle: '星穹圣坛 · 圣殿审判官领地 →',
  },
  5: {
    name: '第五章：余烬王座',
    bg: '#1a0c12',
    pillarFar: 0x29131c,
    pillarMid: 0x3a1b24,
    lampGlow: 0xffbe0b,
    lampBulb: 0xfff3d6,
    spark: 0xffbe0b,
    tile: 'throne_tile',
    worldW: 8400,
    bossTriggerX: 7360,
    gateX: 7260,
    gateTint: 0xffbe0b,
    introStory: 'ch5_intro',
    bossIntro: 'ch5_boss_intro',
    bossPhase2: 'ch5_boss_phase2',
    bossVictory: 'ch5_ending',
    bossTitle: '终焉王座 · 熄灭之王领地 →',
  },
  6: {
    name: '第六章：寒霜冰窟',
    bg: '#091522',
    pillarFar: 0x10253b,
    pillarMid: 0x173756,
    lampGlow: 0x4cc9f0,
    lampBulb: 0xe0fbff,
    spark: 0x90e0ef,
    tile: 'frost_tile',
    worldW: 8500,
    bossTriggerX: 7460,
    gateX: 7360,
    gateTint: 0x4cc9f0,
    introStory: 'ch6_intro',
    bossIntro: 'ch6_boss_intro',
    bossPhase2: 'ch6_boss_phase2',
    bossVictory: 'ch6_boss_victory',
    bossTitle: '极寒深渊 · 永冬织霜者领地 →',
  },
  7: {
    name: '第七章：虚空裂隙',
    bg: '#0c0618',
    pillarFar: 0x190b2e,
    pillarMid: 0x261147,
    lampGlow: 0x9d4edd,
    lampBulb: 0x52e5ff,
    spark: 0xb5179e,
    tile: 'void_tile',
    worldW: 8600,
    bossTriggerX: 7560,
    gateX: 7460,
    gateTint: 0x9d4edd,
    introStory: 'ch7_intro',
    bossIntro: 'ch7_boss_intro',
    bossPhase2: 'ch7_boss_phase2',
    bossVictory: 'ch7_boss_victory',
    bossTitle: '裂隙彼端 · 虚空吞噬者领地 →',
  },
  8: {
    name: '第八章：原初炉心殿',
    bg: '#1c0c0a',
    pillarFar: 0x2f1310,
    pillarMid: 0x451c14,
    lampGlow: 0xffbe0b,
    lampBulb: 0xfff5d6,
    spark: 0xff9f1c,
    tile: 'core_tile',
    worldW: 8800,
    bossTriggerX: 7760,
    gateX: 7660,
    gateTint: 0xffbe0b,
    introStory: 'ch8_intro',
    bossIntro: 'ch8_boss_intro',
    bossPhase2: 'ch8_boss_phase2',
    bossVictory: 'ch8_ending',
    bossTitle: '原初圣殿 · 原初炉心领地 →',
  },
};

export class LevelScene extends Phaser.Scene {
  public player!: Player;
  private chapter: ChapterNum = 1;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private bouncePads!: Phaser.Physics.Arcade.StaticGroup;
  private spikes!: Phaser.Physics.Arcade.StaticGroup;
  private healthOrbs!: Phaser.Physics.Arcade.Group;
  private enemyBullets!: Phaser.Physics.Arcade.Group;
  private bossHazards!: Phaser.Physics.Arcade.Group;

  private movingPlatforms: MovingPlatform[] = [];
  private dashCrystals: DashCrystal[] = [];
  private crumbleTiles: CrumbleTile[] = [];
  private updrafts: UpdraftVent[] = [];
  private laserTraps: LaserTrap[] = [];
  private icePlatforms!: Phaser.Physics.Arcade.StaticGroup;
  private warpPortals: WarpPortal[] = [];
  private lowGravZones: LowGravZone[] = [];
  private phasePlatforms: PhasePlatform[] = [];
  private warpCooldown = 0;
  private ambushArena: AmbushArena | null = null;
  private enemies: Enemy[] = [];
  private boss!: IBoss;
  private bossGate!: Phaser.Physics.Arcade.Image;
  private bossTriggered = false;

  private npcSprite: Phaser.GameObjects.Image | null = null;
  private bonfires: Phaser.GameObjects.Image[] = [];
  private checkpointX = 120;
  private checkpointY = 490;
  private respawnMode = false;
  private ambushClearedOnRespawn = false;
  private savedAmbushCleared = false;
  private bossIntroSeen = false;
  private restoredEchoes: EchoId[] = [];
  private savedEchoes: EchoId[] = [];
  private bossStatuses: { burn: number; shock: number; frost: number } = { burn: 0, shock: 0, frost: 0 };
  private bossReactionIcd = 0;
  private bossSuperconductStaggerCd = 0;
  private chests: ChestObj[] = [];
  private tablets: TabletObj[] = [];
  private bowTraps: Array<{ sprite: Phaser.GameObjects.Image; x: number; y: number; damage: number; triggered: boolean }> = [];

  private keyG!: Phaser.Input.Keyboard.Key;
  private keyEsc!: Phaser.Input.Keyboard.Key;

  private saveData!: SaveData;
  private hitstopTimer = 0;
  private inputLocked = false;
  private sessionKills = 0;
  private lastProgressPct = -1;
  private minimapTimer = 0;
  private unsubs: Array<() => void> = [];

  private readonly WORLD_TOP = -220;
  private readonly WORLD_H = 860; // -220 to 640
  private readonly ABYSS_DEATH_Y = 592;

  constructor() {
    super('LevelScene');
  }

  public init(data?: {
    chapter?: number;
    respawn?: boolean;
    checkpointX?: number;
    checkpointY?: number;
    ambushCleared?: boolean;
    bossIntroSeen?: boolean;
    activeEchoes?: EchoId[];
  }): void {
    const raw = data?.chapter ?? SaveManager.loadCommitted().currentChapter ?? 1;
    this.chapter = (raw >= 1 && raw <= 8 ? raw : 1) as ChapterNum;
    if (data?.respawn) {
      this.respawnMode = true;
      this.checkpointX = data.checkpointX ?? 120;
      this.checkpointY = data.checkpointY ?? 490;
      this.ambushClearedOnRespawn = Boolean(data.ambushCleared);
      this.savedAmbushCleared = this.ambushClearedOnRespawn;
      this.bossIntroSeen = Boolean(data.bossIntroSeen);
      this.restoredEchoes = Array.isArray(data.activeEchoes) ? [...data.activeEchoes] : [];
      this.savedEchoes = [...this.restoredEchoes];
    } else {
      this.respawnMode = false;
      this.checkpointX = 120;
      this.checkpointY = 490;
      this.ambushClearedOnRespawn = false;
      this.savedAmbushCleared = false;
      this.bossIntroSeen = false;
      this.restoredEchoes = [];
      this.savedEchoes = [];
    }
  }

  public create(): void {
    generateGameTextures(this);
    const meta = CHAPTER_META[this.chapter];

    this.saveData = SaveManager.rollback();
    if (!this.respawnMode) {
      this.saveData.currentChapter = this.chapter;
      SaveManager.commit(this.saveData);
    }

    this.enemies = [];
    this.movingPlatforms = [];
    this.dashCrystals = [];
    this.crumbleTiles = [];
    this.updrafts = [];
    this.laserTraps = [];
    this.warpPortals = [];
    this.lowGravZones = [];
    this.phasePlatforms = [];
    this.warpCooldown = 0;
    this.ambushArena = null;
    this.bonfires = [];
    this.chests = [];
    this.tablets = [];
    this.bowTraps = [];
    this.npcSprite = null;
    this.bossTriggered = false;
    this.hitstopTimer = 0;
    this.inputLocked = false;
    this.sessionKills = 0;
    this.lastProgressPct = -1;
    if (!this.respawnMode) {
      this.checkpointX = 120;
      this.checkpointY = 490;
    }
    this.data.set('inputLocked', false);

    this.physics.world.setBounds(0, this.WORLD_TOP, meta.worldW, this.WORLD_H, true, true, true, false);
    this.input.mouse?.disableContextMenu();

    this.buildAtmosphere();
    this.buildLevelGeometry();
    const restoredArena = this.ambushArena as AmbushArena | null;
    if (this.ambushClearedOnRespawn && restoredArena) {
      restoredArena.triggered = true;
      restoredArena.cleared = true;
    }
    this.buildInteractables();

    this.enemyBullets = this.physics.add.group({ allowGravity: false });
    this.bossHazards = this.physics.add.group({ allowGravity: false });
    this.healthOrbs = this.physics.add.group({ allowGravity: true });

    this.player = new Player(this, this.checkpointX, this.checkpointY, this.saveData);
    this.bossStatuses = { burn: 0, shock: 0, frost: 0 };
    this.bossReactionIcd = 0;
    this.bossSuperconductStaggerCd = 0;
    if (this.restoredEchoes.length > 0) {
      this.player.activeEchoes = [...this.restoredEchoes];
      this.player.emitHud();
    }
    this.spawnEnemies();
    this.spawnBoss();

    // 基础碰撞
    this.physics.add.collider(this.player.sprite, this.platforms);
    this.physics.add.collider(this.player.sprite, this.icePlatforms, () => {
      const pBody = this.player.sprite.body as Phaser.Physics.Arcade.Body;
      if (pBody.blocked.down || pBody.touching.down) {
        this.player.onIceSurface = true;
      }
    });
    this.physics.add.collider(this.healthOrbs, this.platforms);
    this.physics.add.collider(this.healthOrbs, this.icePlatforms);
    this.movingPlatforms.forEach((mp) => {
      this.physics.add.collider(this.player.sprite, mp.sprite);
    });
    this.crumbleTiles.forEach((ct) => {
      this.physics.add.collider(this.player.sprite, ct.sprite, () => {
        if (!ct.triggered) this.triggerCrumble(ct);
      });
    });
    this.phasePlatforms.forEach((pp) => {
      this.physics.add.collider(this.player.sprite, pp.sprite);
    });
    if (this.chapter === 1 || this.chapter === 3 || this.chapter === 5 || this.chapter === 8) {
      this.physics.add.collider(this.boss.sprite, this.platforms);
    }

    // 蒸汽弹跳垫
    this.physics.add.overlap(this.player.sprite, this.bouncePads, (_p, padObj) => {
      const pBody = this.player.sprite.body as Phaser.Physics.Arcade.Body;
      if (pBody.velocity.y >= -60) {
        this.player.resetAirMobility();
        this.player.triggerPogoBounce(-780);
        audio.playJump();
        const pad = padObj as Phaser.GameObjects.Image;
        this.tweens.add({ targets: pad, scaleY: 0.55, yoyo: true, duration: 90 });
      }
    });

    // 拾取回血微粒
    this.physics.add.overlap(this.player.sprite, this.healthOrbs, (_p, orbObj) => {
      const orb = orbObj as Phaser.Physics.Arcade.Image;
      orb.destroy();
      this.player.healDirect(12);
      audio.playHeal();
      eventBus.emit('ui:toast', '拾取生命微粒 +12 HP');
    });

    // 地刺伤害（随章节成长）
    this.physics.add.overlap(this.player.sprite, this.spikes, (_p, s) => {
      const spike = s as Phaser.GameObjects.Image;
      const spikeDmg = 22 + Math.floor((this.chapter - 1) * 3);
      this.player.takeDamage(spikeDmg, spike.x, false);
    });

    // 玩家弹幕命中 Boss（注意：Phaser overlap(sprite, group) 回调参数顺序为 (sprite, groupChild)）
    this.physics.add.overlap(this.boss.sprite, this.player.projectiles, (_bossObj, projObj) => {
      if (!this.boss.active || this.boss.isDead) return;
      const proj = projObj as Phaser.Physics.Arcade.Image;
      if (!proj.active) return;
      let hitIds = proj.getData('hitIds') as Set<string> | undefined;
      if (!hitIds) {
        hitIds = new Set<string>();
        proj.setData('hitIds', hitIds);
      }
      if (hitIds.has(this.boss.id)) return;
      hitIds.add(this.boss.id);
      const baseDmg = (proj.getData('damage') as number) || 0;
      const dmg = this.applyExecutionBonus(baseDmg, this.boss.hp, this.boss.maxHp);
      const elem = proj.getData('element') as StatusType | null;
      const ultGain = (proj.getData('ultGain') as number) || 0;
      const isCrit = Boolean(proj.getData('isCrit'));
      if (proj.getData('destroyOnHit')) proj.destroy();
      if (ultGain > 0) this.player.gainUlt(ultGain);
      this.player.registerCombatHit(this.boss.sprite.x, this.boss.sprite.y);
      this.boss.takeDamage(dmg, true);
      if (elem) this.applyElementToBoss(elem);
      this.spawnDamageNumber(this.boss.sprite.x, this.boss.sprite.y - 50, dmg, true, isCrit);
      this.triggerHitstop(24);
    });

    // 敌方弹幕命中玩家
    this.physics.add.overlap(this.player.sprite, this.enemyBullets, (_p, bObj) => {
      const b = bObj as Phaser.Physics.Arcade.Image;
      if (b.getData('reflected')) return;
      const dmg = (b.getData('damage') as number) || 12;
      const outcome = this.player.takeDamage(dmg, b.x, true);
      if (outcome === 'parried') {
        b.setData('reflected', true);
        b.setTint(0xffe066);
        const bBody = b.body as Phaser.Physics.Arcade.Body;
        bBody.setVelocity(-bBody.velocity.x * 2.1, -bBody.velocity.y * 2.1);
        this.triggerHitstop(75);
      } else if (outcome === 'hit' || outcome === 'blocked') {
        b.destroy();
      }
    });

    // 反弹弹幕命中 Boss
    this.physics.add.overlap(this.boss.sprite, this.enemyBullets, (_bossObj, bObj) => {
      const b = bObj as Phaser.Physics.Arcade.Image;
      if (!b.active || !b.getData('reflected') || !this.boss.active || this.boss.isDead) return;
      b.destroy();
      const dmg = Math.round(this.player.getEffectiveAtk() * 2.6);
      if (this.boss.onReflectedBulletHit) {
        this.boss.onReflectedBulletHit(dmg);
      } else {
        this.boss.takeDamage(dmg, true);
      }
      this.spawnDamageNumber(this.boss.sprite.x, this.boss.sprite.y - 52, dmg, true, true);
      this.spawnHitSparks(this.boss.sprite.x, this.boss.sprite.y);
      this.triggerHitstop(65);
    });

    // Boss 危险物命中玩家
    this.physics.add.overlap(this.player.sprite, this.bossHazards, (_p, hObj) => {
      const h = hObj as Phaser.Physics.Arcade.Image;
      const dmg = (h.getData('damage') as number) || 18;
      const outcome = this.player.takeDamage(dmg, h.x, true);
      if (outcome === 'parried') {
        h.destroy();
        this.triggerHitstop(75);
      }
    });

    const cam = this.cameras.main;
    cam.setBounds(0, this.WORLD_TOP, meta.worldW, this.WORLD_H);
    cam.startFollow(this.player.sprite, true, 0.1, 0.1, 0, 30);

    const kb = this.input.keyboard!;
    this.keyG = kb.addKey(Phaser.Input.Keyboard.KeyCodes.G);
    this.keyEsc = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    this.registerEvents();

    eventBus.emit('hud:chapter', meta.name);
    eventBus.emit('hud:embers', this.saveData.embers);
    eventBus.emit('hud:boss', { visible: false, name: '', hp: 0, maxHp: 1, phase: 1 });
    this.player.emitHud();
    audio.startBgm('explore');

    if (this.respawnMode && this.checkpointX > 200) {
      eventBus.emit('ui:toast', '🔥 已从最近篝火检查点复活！');
    }

    const introFlag = `ch${this.chapter}_intro_seen`;
    if (!this.saveData.storyFlags[introFlag]) {
      this.saveData.storyFlags[introFlag] = true;
      SaveManager.commit(this.saveData);
      this.time.delayedCall(260, () => {
        eventBus.emit('story:start', meta.introStory);
      });
    }
  }

  private bindEnemyColliders(enemy: Enemy): void {
    if (enemy.type !== 'drone' && enemy.type !== 'mage') {
      this.physics.add.collider(enemy.sprite, this.platforms);
      this.physics.add.collider(enemy.sprite, this.icePlatforms);
    }

    this.physics.add.overlap(enemy.sprite, this.player.projectiles, (_enemyObj, projObj) => {
      if (enemy.isDead) return;
      const proj = projObj as Phaser.Physics.Arcade.Image;
      if (!proj.active) return;
      let hitIds = proj.getData('hitIds') as Set<string> | undefined;
      if (!hitIds) {
        hitIds = new Set<string>();
        proj.setData('hitIds', hitIds);
      }
      if (hitIds.has(enemy.id)) return;
      hitIds.add(enemy.id);
      const baseDmg = (proj.getData('damage') as number) || 0;
      const dmg = this.applyExecutionBonus(baseDmg, enemy.hp, enemy.maxHp);
      const facing = (proj.getData('facing') as number) || this.player.facing;
      const elem = proj.getData('element') as StatusType | null;
      const breaksShield = Boolean(proj.getData('breaksShield'));
      const ultGain = (proj.getData('ultGain') as number) || 0;
      const isCrit = Boolean(proj.getData('isCrit'));
      const projX = proj.x;
      if (proj.getData('destroyOnHit')) proj.destroy();
      if (ultGain > 0) this.player.gainUlt(ultGain);
      this.player.registerCombatHit(enemy.sprite.x, enemy.sprite.y);
      const killed = enemy.takeDamage(dmg, facing * 130, breaksShield || isCrit, projX, breaksShield);
      this.spawnDamageNumber(enemy.sprite.x, enemy.sprite.y - 26, dmg, breaksShield || isCrit, isCrit);
      this.spawnHitSparks(enemy.sprite.x, enemy.sprite.y);
      this.triggerHitstop(16);
      if (killed) this.onEnemyKilled(enemy);
      else if (elem) this.applyElementToEnemy(enemy, elem);
    });

    this.physics.add.overlap(enemy.sprite, this.enemyBullets, (_enemyObj, bObj) => {
      const b = bObj as Phaser.Physics.Arcade.Image;
      if (!b.active || !b.getData('reflected') || enemy.isDead) return;
      b.destroy();
      const dmg = Math.round(this.player.getEffectiveAtk() * 2.2);
      const killed = enemy.takeDamage(dmg, this.player.facing * 240, true, undefined, true);
      this.spawnDamageNumber(enemy.sprite.x, enemy.sprite.y - 28, dmg, true, true);
      this.spawnHitSparks(enemy.sprite.x, enemy.sprite.y);
      if (killed) this.onEnemyKilled(enemy);
    });
  }

  private registerEvents(): void {
    this.cleanupEvents();
    const meta = CHAPTER_META[this.chapter];

    this.unsubs.push(
      eventBus.on('game:lock_input', (locked: boolean) => {
        this.inputLocked = locked;
        this.data.set('inputLocked', locked);
      }),
      eventBus.on('save:updated', (data: SaveData) => {
        this.saveData = data;
        this.player.syncUpgrades(data);
        eventBus.emit('hud:embers', data.embers);
      }),
      eventBus.on('player:overdrive_nova', (p: { x: number; y: number; radius: number; damage: number }) => {
        this.applyAoeDamage(p.x, p.y, p.radius, p.damage, 'burn', 0xff9f43);
      }),
      eventBus.on('player:parry_burst', (p: { x: number; y: number; radius: number; damage: number }) => {
        this.applyAoeDamage(p.x, p.y, p.radius, p.damage, 'shock', 0xffe066);
      }),
      eventBus.on('player:chain_lightning', (p: { x: number; y: number; damage: number }) => {
        this.triggerChainLightning(p.x, p.y, p.damage);
      }),
      eventBus.on('player:shadow_decoy', (p: { x: number; y: number; damage: number }) => {
        this.spawnShadowDecoy(p.x, p.y, p.damage);
      }),
      eventBus.on('player:skill_seismic_slam', (p: { x: number; y: number; radius: number; damage: number }) => {
        this.applyAoeDamage(p.x, p.y, p.radius, p.damage, 'burn', 0xff5400);
        this.enemies.forEach((e) => {
          if (!e.isDead && Phaser.Math.Distance.Between(p.x, p.y, e.sprite.x, e.sprite.y) <= p.radius) {
            e.stagger(1000);
          }
        });
      }),
      eventBus.on('player:skill_iaijutsu_detonate', (p: { minX: number; width: number; y: number; damage: number }) => {
        const rect = new Phaser.Geom.Rectangle(p.minX, p.y - 45, p.width, 90);
        this.enemies.forEach((e) => {
          if (e.isDead) return;
          const inLine = Phaser.Geom.Intersects.RectangleToRectangle(rect, e.sprite.getBounds());
          const hadMark = e.consumeKatanaMark();
          if (inLine || hadMark) {
            const totalDmg = inLine && hadMark ? Math.round(p.damage * 1.45) : p.damage;
            this.player.registerCombatHit(e.sprite.x, e.sprite.y);
            const killed = e.takeDamage(totalDmg, 0, true, p.minX, true, false, -150);
            this.spawnDamageNumber(e.sprite.x, e.sprite.y - 30, totalDmg, true, true);
            this.spawnHitSparks(e.sprite.x, e.sprite.y, 0xff2a55);
            if (killed) this.onEnemyKilled(e);
          }
        });
        if (this.boss.active && !this.boss.isDead && Phaser.Geom.Intersects.RectangleToRectangle(rect, this.boss.sprite.getBounds())) {
          this.player.registerCombatHit(this.boss.sprite.x, this.boss.sprite.y);
          this.boss.takeDamage(p.damage, true);
          this.spawnDamageNumber(this.boss.sprite.x, this.boss.sprite.y - 54, p.damage, true, true);
          this.spawnHitSparks(this.boss.sprite.x, this.boss.sprite.y, 0xff2a55);
        }
      }),
      eventBus.on('player:ult_katana_dimension', (p: { x: number; y: number; radius: number; damage: number }) => {
        // 太刀 [R] 樱华·次元斩：8 段极速大范围次元斩 + 收刀引爆！
        for (let i = 0; i < 8; i++) {
          this.time.delayedCall(i * 70, () => {
            if (this.player.isDead) return;
            audio.playSlash((i % 3) + 1);
            const ox = p.x + Phaser.Math.Between(-90, 90);
            const oy = p.y + Phaser.Math.Between(-60, 60);
            const line = this.add
              .line(0, 0, ox - 80, oy - 45, ox + 80, oy + 45, i === 7 ? 0xffe066 : 0xff2a55, 0.95)
              .setOrigin(0)
              .setRotation(Phaser.Math.FloatBetween(-1.3, 1.3))
              .setDepth(17);
            line.setLineWidth(i === 7 ? 6 : 3);
            this.tweens.add({ targets: line, alpha: 0, duration: 180, onComplete: () => line.destroy() });
            this.applyAoeDamage(p.x, p.y, p.radius, i === 7 ? Math.round(p.damage * 2.1) : p.damage, 'burn', 0xff2a55);
          });
        }
      }),
      eventBus.on('player:bow_place_trap', (p: { x: number; y: number; damage: number }) => {
        const sprite = this.add.image(p.x, p.y, 'bow_trap').setDepth(8);
        this.tweens.add({ targets: sprite, alpha: { from: 0.7, to: 1 }, yoyo: true, repeat: -1, duration: 350 });
        const trap = { sprite, x: p.x, y: p.y, damage: p.damage, triggered: false };
        this.bowTraps.push(trap);
        this.time.delayedCall(12000, () => {
          if (!trap.triggered) {
            trap.triggered = true;
            sprite.destroy();
          }
        });
      }),
      eventBus.on('player:bow_sniper_beam', (p: { x1: number; x2: number; y: number; facing: number; damage: number }) => {
        const rect = new Phaser.Geom.Rectangle(p.x1, p.y - 26, Math.max(40, p.x2 - p.x1), 52);
        this.enemies.forEach((e) => {
          if (!e.isDead && Phaser.Geom.Intersects.RectangleToRectangle(rect, e.sprite.getBounds())) {
            e.applyStatus('shock');
            this.player.registerCombatHit(e.sprite.x, e.sprite.y);
            const killed = e.takeDamage(p.damage, p.facing * 260, true, p.x1, true, false, -110);
            this.spawnDamageNumber(e.sprite.x, e.sprite.y - 30, p.damage, true, true);
            this.spawnHitSparks(e.sprite.x, e.sprite.y, 0xffe066);
            if (killed) this.onEnemyKilled(e);
          }
        });
        if (this.boss.active && !this.boss.isDead && Phaser.Geom.Intersects.RectangleToRectangle(rect, this.boss.sprite.getBounds())) {
          this.player.registerCombatHit(this.boss.sprite.x, this.boss.sprite.y);
          this.boss.takeDamage(p.damage, true);
          this.spawnDamageNumber(this.boss.sprite.x, this.boss.sprite.y - 54, p.damage, true, true);
          this.spawnHitSparks(this.boss.sprite.x, this.boss.sprite.y, 0xffe066);
        }
      }),
      eventBus.on('player:skill_dragoon_impact', (p: { x: number; y: number; radius: number; damage: number }) => {
        this.applyAoeDamage(p.x, p.y, p.radius, p.damage, 'frost', 0x52e5ff);
      }),
      eventBus.on('player:skill_whirlwind_tick', (p: { x: number; y: number; radius: number; damage: number }) => {
        this.enemyBullets.children.each((obj) => {
          const b = obj as Phaser.Physics.Arcade.Image;
          if (b.active && !b.getData('reflected') && Phaser.Math.Distance.Between(p.x, p.y, b.x, b.y) <= p.radius + 14) {
            this.spawnHitSparks(b.x, b.y, 0x52e5ff);
            b.destroy();
          }
          return true;
        });
        this.applyAoeDamage(p.x, p.y, p.radius, p.damage, 'frost', 0x52e5ff);
      }),
      eventBus.on('player:ult_spear_meteor', (p: { x: number; y: number; damage: number; tickDamage: number }) => {
        // 长枪 [R] 苍穹陨龙枪：巨型光枪轰击 + 3 秒极寒领域
        const lance = this.add.image(p.x, p.y - 380, 'meteor_lance').setDepth(17).setScale(1.4);
        this.tweens.add({
          targets: lance,
          y: p.y - 30,
          duration: 210,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            audio.playBossSlam();
            this.cameras.main.shake(220, 0.012);
            this.applyAoeDamage(p.x, p.y, 200, p.damage, 'frost', 0x52e5ff);
            this.tweens.add({ targets: lance, alpha: 0, duration: 350, onComplete: () => lance.destroy() });

            // 3 秒持续极寒领域
            const field = this.add.ellipse(p.x, p.y + 18, 280, 44, 0x52e5ff, 0.28).setDepth(6);
            field.setStrokeStyle(2, 0xc77dff, 0.8);
            for (let t = 1; t <= 5; t++) {
              this.time.delayedCall(t * 550, () => {
                if (this.player.isDead) return;
                this.applyAoeDamage(p.x, p.y, 165, p.tickDamage, 'frost', 0x52e5ff);
              });
            }
            this.time.delayedCall(2900, () => field.destroy());
          },
        });
      }),
      eventBus.on('player:hammer_spin_tick', (p: { x: number; y: number; radius: number; damage: number }) => {
        this.applyAoeDamage(p.x, p.y, p.radius, p.damage, 'burn', 0xff5400);
      }),
      eventBus.on('player:hammer_ground_spikes', (p: { x: number; y: number; facing: number; damage: number }) => {
        [78, 140].forEach((dist, idx) => {
          this.time.delayedCall(idx * 90, () => {
            if (this.player.isDead) return;
            const sx = Phaser.Math.Clamp(p.x + p.facing * dist, 50, CHAPTER_META[this.chapter].worldW - 50);
            const pillar = this.add.image(sx, p.y + 8, 'lava_pillar').setDepth(13).setScale(0.75, 0.45);
            this.tweens.add({ targets: pillar, scaleY: 0.72, alpha: 0, duration: 280, onComplete: () => pillar.destroy() });
            this.applyAoeDamage(sx, p.y, 62, p.damage, 'burn', 0xff5400);
          });
        });
      }),
      eventBus.on('player:ult_hammer_doomsday', (p: { x: number; y: number; facing: number; damage: number }) => {
        // 巨锤 [R] 熔核火山末日：6 座连续冲天火柱 + 天降熔岩陨石雨
        [65, 130, 195, 260, 325, 390].forEach((dist, idx) => {
          this.time.delayedCall(idx * 105, () => {
            if (this.player.isDead) return;
            audio.playExplosion();
            this.cameras.main.shake(100, 0.007);
            const sx = Phaser.Math.Clamp(p.x + p.facing * dist, 50, CHAPTER_META[this.chapter].worldW - 50);
            const pillar = this.add.image(sx, p.y - 36, 'lava_pillar').setDepth(14).setScale(1.1, 0.25);
            this.tweens.add({ targets: pillar, scaleY: 1.25, duration: 150, yoyo: true, onComplete: () => pillar.destroy() });
            const rect = new Phaser.Geom.Rectangle(sx - 38, p.y - 145, 76, 185);
            this.enemies.forEach((e) => {
              if (!e.isDead && Phaser.Geom.Intersects.RectangleToRectangle(rect, e.sprite.getBounds())) {
                const dmg = this.applyExecutionBonus(p.damage, e.hp, e.maxHp);
                const killed = e.takeDamage(dmg, p.facing * 140, true, sx, true, false, -280);
                this.spawnDamageNumber(e.sprite.x, e.sprite.y - 32, dmg, true, true);
                this.spawnHitSparks(e.sprite.x, e.sprite.y, 0xff5400);
                if (killed) this.onEnemyKilled(e);
                else this.applyElementToEnemy(e, 'burn');
              }
            });
            if (this.boss.active && !this.boss.isDead && Phaser.Geom.Intersects.RectangleToRectangle(rect, this.boss.sprite.getBounds())) {
              const bDmg = this.applyExecutionBonus(p.damage, this.boss.hp, this.boss.maxHp);
              this.boss.takeDamage(bDmg, true);
              this.applyElementToBoss('burn');
              this.spawnDamageNumber(this.boss.sprite.x, this.boss.sprite.y - 54, bDmg, true, true);
              this.spawnHitSparks(this.boss.sprite.x, this.boss.sprite.y, 0xff5400);
            }
          });
        });

        // 随后天降 8 颗熔岩陨石雨清场
        const meteorDmg = Math.round(p.damage * 0.78);
        for (let m = 0; m < 8; m++) {
          this.time.delayedCall(620 + m * 120, () => {
            if (this.player.isDead) return;
            const mx = Phaser.Math.Clamp(
              p.x + p.facing * Phaser.Math.Between(40, 440) + Phaser.Math.Between(-60, 60),
              60,
              CHAPTER_META[this.chapter].worldW - 60
            );
            const meteor = this.add.circle(mx - p.facing * 70, p.y - 340, 14, 0xff5400, 0.95).setDepth(16);
            meteor.setStrokeStyle(3, 0xffe066, 0.95);
            this.tweens.add({
              targets: meteor,
              x: mx,
              y: p.y + 12,
              duration: 280,
              ease: 'Cubic.easeIn',
              onComplete: () => {
                meteor.destroy();
                audio.playExplosion();
                this.cameras.main.shake(90, 0.006);
                const blast = this.add.circle(mx, p.y + 8, 16, 0xff6b35, 0.75).setDepth(15);
                this.tweens.add({ targets: blast, scale: 4.2, alpha: 0, duration: 240, onComplete: () => blast.destroy() });
                this.applyAoeDamage(mx, p.y, 105, meteorDmg, 'burn', 0xff5400);
              },
            });
          });
        }
      }),
      eventBus.on('player:skill_pulse_nova', (p: { x: number; y: number; radius: number; damage: number }) => {
        // 震爆清除范围内敌方弹幕，并破盾击退周围敌人
        this.enemyBullets.children.each((obj) => {
          const b = obj as Phaser.Physics.Arcade.Image;
          if (b.active && !b.getData('reflected') && Phaser.Math.Distance.Between(p.x, p.y, b.x, b.y) <= p.radius + 20) {
            this.spawnHitSparks(b.x, b.y, 0x52e5ff);
            b.destroy();
          }
          return true;
        });
        let hitAny = false;
        this.enemies.forEach((e) => {
          if (!e.isDead && Phaser.Math.Distance.Between(p.x, p.y, e.sprite.x, e.sprite.y) <= p.radius) {
            hitAny = true;
            const dir = e.sprite.x >= p.x ? 1 : -1;
            const killed = e.takeDamage(p.damage, dir * 320, true, p.x, true, false, -140);
            this.spawnDamageNumber(e.sprite.x, e.sprite.y - 28, p.damage, true, false);
            this.spawnHitSparks(e.sprite.x, e.sprite.y, 0x52e5ff);
            if (killed) this.onEnemyKilled(e);
          }
        });
        if (this.boss.active && !this.boss.isDead && Phaser.Math.Distance.Between(p.x, p.y, this.boss.sprite.x, this.boss.sprite.y) <= p.radius + 45) {
          hitAny = true;
          this.boss.takeDamage(p.damage, true);
          this.spawnDamageNumber(this.boss.sprite.x, this.boss.sprite.y - 54, p.damage, true, false);
        }
        if (hitAny) this.player.gainEnergy(12);
      }),
      eventBus.on('boss:phase2', () => {
        const script = STORIES[meta.bossPhase2];
        const line = script?.lines[0];
        this.cameras.main.shake(220, 0.01);
        audio.playOverdrive();
        if (line) {
          eventBus.emit('ui:boss_banner', {
            portrait: line.portrait,
            speaker: line.speaker,
            text: line.text,
          });
        }
      }),
      eventBus.on('boss:defeated', () => {
        audio.startBgm('explore');
        const baseReward = 120 + this.chapter * 50;
        const reward = this.applyEmberBonus(baseReward);
        this.saveData.embers += reward;
        this.saveData.chapterCleared = Math.max(this.saveData.chapterCleared, this.chapter);
        SaveManager.commit(this.saveData);
        eventBus.emit('hud:embers', this.saveData.embers);
        eventBus.emit('hud:boss', { visible: false, name: '', hp: 0, maxHp: 1, phase: 2 });

        this.time.delayedCall(800, () => {
          eventBus.emit('story:start', {
            id: meta.bossVictory,
            onComplete: () => {
              eventBus.emit('game:victory', {
                chapter: this.chapter,
                kills: this.sessionKills + 1,
                embers: this.saveData.embers,
              });
            },
          });
        });
      }),
      eventBus.on('game:player_dead', () => {
        // 死亡不保留未存档期间的资源与强化，立即回溯至上次存档点（篝火/章节起点）
        const restored = SaveManager.rollback();
        this.saveData = restored;
        eventBus.emit('hud:embers', restored.embers);
        this.time.delayedCall(700, () => {
          eventBus.emit('game:defeat', {
            chapter: this.chapter,
            kills: this.sessionKills,
            embers: restored.embers,
            hasCheckpoint: this.checkpointX > 200,
          });
        });
      }),
      eventBus.on('game:request_toggle_camp', () => {
        if (this.player.isDead) return;
        const inBoss = this.boss.active && !this.boss.isDead;
        const inAmbush = Boolean(this.ambushArena && this.ambushArena.triggered && !this.ambushArena.cleared);
        const nearBonfire = this.bonfires.some(
          (bf) => Phaser.Math.Distance.Between(this.player.sprite.x, this.player.sprite.y, bf.x, bf.y) < 95
        );
        eventBus.emit('ui:toggle_camp', {
          combatLocked: inBoss || inAmbush,
          reason: inBoss ? 'Boss 战激战中无法强化构筑，请先击败 Boss 或在战前篝火整备' : '试炼封锁战中无法强化构筑，请先清完当前波次',
          atBonfire: nearBonfire,
        });
      }),
      eventBus.on('player:select_echo', (echoId: EchoId) => {
        this.player.addEcho(echoId);
        audio.playVictory();
      }),
      eventBus.on('game:respawn_checkpoint', () => {
        this.scene.restart({
          chapter: this.chapter,
          respawn: true,
          checkpointX: this.checkpointX,
          checkpointY: this.checkpointY,
          ambushCleared: this.savedAmbushCleared,
          bossIntroSeen: this.bossIntroSeen,
          activeEchoes: [...this.savedEchoes],
        });
      }),
      eventBus.on('game:restart_level', () => {
        this.scene.restart({ chapter: this.chapter, respawn: false });
      }),
      eventBus.on('game:load_chapter', (chapter: number) => {
        this.scene.restart({ chapter, respawn: false });
      })
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupEvents();
      if (this.boss) this.boss.cleanup();
    });
  }

  private cleanupEvents(): void {
    this.unsubs.forEach((fn) => fn());
    this.unsubs = [];
  }

  private applyExecutionBonus(baseDmg: number, curHp: number, maxHp: number): number {
    if (this.player.hasEcho('execution_edge') && maxHp > 0 && curHp / maxHp < 0.35) {
      return Math.round(baseDmg * 1.25);
    }
    return baseDmg;
  }

  private applyElementToEnemy(enemy: Enemy, status: StatusType, durationMs = 3200): void {
    if (enemy.isDead) return;
    const reaction = enemy.applyOrReactStatus(status, durationMs);
    if (reaction) {
      this.triggerElementalReaction(reaction, enemy.sprite.x, enemy.sprite.y, enemy, false);
    }
  }

  private applyElementToBoss(status: StatusType, durationMs = 3600): void {
    if (!this.boss.active || this.boss.isDead) return;
    let reaction: 'melt' | 'superconduct' | 'overload' | null = null;
    if (this.bossReactionIcd <= 0) {
      if ((status === 'burn' && this.bossStatuses.frost > 0) || (status === 'frost' && this.bossStatuses.burn > 0)) {
        this.bossStatuses.burn = 0;
        this.bossStatuses.frost = 0;
        this.bossReactionIcd = 1800;
        reaction = 'melt';
      } else if ((status === 'shock' && this.bossStatuses.frost > 0) || (status === 'frost' && this.bossStatuses.shock > 0)) {
        this.bossStatuses.shock = 0;
        this.bossStatuses.frost = 0;
        this.bossReactionIcd = 1800;
        reaction = 'superconduct';
      } else if ((status === 'burn' && this.bossStatuses.shock > 0) || (status === 'shock' && this.bossStatuses.burn > 0)) {
        this.bossStatuses.burn = 0;
        this.bossStatuses.shock = 0;
        this.bossReactionIcd = 1800;
        reaction = 'overload';
      }
    }
    if (!reaction) {
      this.bossStatuses[status] = Math.max(this.bossStatuses[status], durationMs);
      const badgeMap: Record<StatusType, { label: string; color: string }> = {
        burn: { label: '🔥 灼烧', color: '#ff6b35' },
        shock: { label: '⚡ 感电', color: '#ffe066' },
        frost: { label: '❄️ 冰蚀', color: '#52e5ff' },
      };
      this.spawnWorldFloatText(this.boss.sprite.x, this.boss.sprite.y - 84, badgeMap[status].label, badgeMap[status].color);
    } else {
      this.triggerElementalReaction(reaction, this.boss.sprite.x, this.boss.sprite.y, undefined, true);
    }
  }

  private triggerElementalReaction(
    type: 'melt' | 'superconduct' | 'overload',
    x: number,
    y: number,
    primaryEnemy?: Enemy,
    isBoss = false
  ): void {
    const amp = this.player.hasEcho('resonance_amp') ? 1.3 : 1.0;
    if (this.player.hasEcho('resonance_amp')) {
      this.player.gainUlt(8);
    }
    const effAtk = this.player.getEffectiveAtk();

    if (type === 'melt') {
      const dmg = Math.round(effAtk * 1.55 * amp);
      audio.playExplosion();
      this.cameras.main.shake(150, 0.009);
      const ring = this.add.circle(x, y, 16, 0xff6b35, 0.72).setDepth(16);
      ring.setStrokeStyle(3, 0x52e5ff, 0.95);
      this.tweens.add({ targets: ring, scale: 5.5, alpha: 0, duration: 280, onComplete: () => ring.destroy() });
      this.spawnWorldFloatText(x, y - 56, '🔥❄️ 融化爆破!', '#ff9f43');

      if (primaryEnemy && !primaryEnemy.isDead) {
        const finalD = this.applyExecutionBonus(dmg, primaryEnemy.hp, primaryEnemy.maxHp);
        const killed = primaryEnemy.takeDamage(finalD, 0, true, x, true, false, -140);
        this.spawnDamageNumber(x, y - 34, finalD, true, true);
        if (killed) this.onEnemyKilled(primaryEnemy);
      } else if (isBoss && this.boss.active && !this.boss.isDead) {
        const finalD = this.applyExecutionBonus(dmg, this.boss.hp, this.boss.maxHp);
        this.boss.takeDamage(finalD, true);
        this.spawnDamageNumber(x, y - 58, finalD, true, true);
      }
    } else if (type === 'superconduct') {
      const dmg = Math.round(effAtk * 1.0 * amp);
      audio.playLightning();
      this.cameras.main.shake(120, 0.007);
      const ring = this.add.circle(x, y, 18, 0x52e5ff, 0.65).setDepth(16);
      ring.setStrokeStyle(3, 0xffe066, 0.95);
      this.tweens.add({ targets: ring, scale: 7.2, alpha: 0, duration: 280, onComplete: () => ring.destroy() });
      this.spawnWorldFloatText(x, y - 56, '⚡❄️ 超导僵直!', '#52e5ff');

      this.enemies.forEach((e) => {
        if (!e.isDead && Phaser.Math.Distance.Between(x, y, e.sprite.x, e.sprite.y) <= 145) {
          const finalD = this.applyExecutionBonus(dmg, e.hp, e.maxHp);
          const killed = e.takeDamage(finalD, 0, true, x, true);
          this.spawnDamageNumber(e.sprite.x, e.sprite.y - 30, finalD, true, false);
          if (killed) this.onEnemyKilled(e);
          else e.stagger(1600);
        }
      });
      if (this.boss.active && !this.boss.isDead && Phaser.Math.Distance.Between(x, y, this.boss.sprite.x, this.boss.sprite.y) <= 185) {
        const finalD = this.applyExecutionBonus(dmg, this.boss.hp, this.boss.maxHp);
        this.boss.takeDamage(finalD, true);
        if (this.bossSuperconductStaggerCd <= 0) {
          this.boss.stagger(750);
          this.bossSuperconductStaggerCd = 8000;
        }
        this.spawnDamageNumber(this.boss.sprite.x, this.boss.sprite.y - 56, finalD, true, false);
      }
    } else {
      const dmg = Math.round(effAtk * 1.25 * amp);
      audio.playExplosion();
      this.cameras.main.shake(160, 0.01);
      const ring = this.add.circle(x, y, 20, 0xc77dff, 0.72).setDepth(16);
      ring.setStrokeStyle(3, 0xff5400, 0.95);
      this.tweens.add({ targets: ring, scale: 8.0, alpha: 0, duration: 300, onComplete: () => ring.destroy() });
      this.spawnWorldFloatText(x, y - 56, '🔥⚡ 过载震荡!', '#ffbe0b');

      this.enemyBullets.children.each((obj) => {
        const b = obj as Phaser.Physics.Arcade.Image;
        if (b.active && !b.getData('reflected') && Phaser.Math.Distance.Between(x, y, b.x, b.y) <= 185) {
          this.spawnHitSparks(b.x, b.y, 0xffbe0b);
          b.destroy();
        }
        return true;
      });
      this.enemies.forEach((e) => {
        if (!e.isDead && Phaser.Math.Distance.Between(x, y, e.sprite.x, e.sprite.y) <= 165) {
          const dir = e.sprite.x >= x ? 1 : -1;
          const finalD = this.applyExecutionBonus(dmg, e.hp, e.maxHp);
          const killed = e.takeDamage(finalD, dir * 340, true, x, true, false, -240);
          this.spawnDamageNumber(e.sprite.x, e.sprite.y - 30, finalD, true, true);
          if (killed) this.onEnemyKilled(e);
        }
      });
      if (this.boss.active && !this.boss.isDead && Phaser.Math.Distance.Between(x, y, this.boss.sprite.x, this.boss.sprite.y) <= 200) {
        const finalD = this.applyExecutionBonus(dmg, this.boss.hp, this.boss.maxHp);
        this.boss.takeDamage(finalD, true);
        this.spawnDamageNumber(this.boss.sprite.x, this.boss.sprite.y - 56, finalD, true, true);
      }
    }
  }

  private applyAoeDamage(
    x: number,
    y: number,
    radius: number,
    damage: number,
    status: StatusType | null,
    tint: number
  ): void {
    this.enemies.forEach((enemy) => {
      if (enemy.isDead) return;
      if (Phaser.Math.Distance.Between(x, y, enemy.sprite.x, enemy.sprite.y) <= radius) {
        const dir = enemy.sprite.x >= x ? 1 : -1;
        const finalD = this.applyExecutionBonus(damage, enemy.hp, enemy.maxHp);
        const killed = enemy.takeDamage(finalD, dir * 280, true, x, true);
        this.spawnDamageNumber(enemy.sprite.x, enemy.sprite.y - 30, finalD, true, true);
        this.spawnHitSparks(enemy.sprite.x, enemy.sprite.y, tint);
        if (killed) this.onEnemyKilled(enemy);
        else if (status) this.applyElementToEnemy(enemy, status);
      }
    });

    if (this.boss.active && !this.boss.isDead) {
      if (Phaser.Math.Distance.Between(x, y, this.boss.sprite.x, this.boss.sprite.y) <= radius + 45) {
        const finalD = this.applyExecutionBonus(damage, this.boss.hp, this.boss.maxHp);
        this.boss.takeDamage(finalD, true);
        if (status) this.applyElementToBoss(status);
        this.spawnDamageNumber(this.boss.sprite.x, this.boss.sprite.y - 54, finalD, true, true);
        this.spawnHitSparks(this.boss.sprite.x, this.boss.sprite.y, tint);
      }
      this.boss.getInteractables().forEach((item) => {
        if (!item.isDestroyed && Phaser.Math.Distance.Between(x, y, item.sprite.x, item.sprite.y) <= radius + 24) {
          item.onHit(damage, true, false);
          this.spawnDamageNumber(item.sprite.x, item.sprite.y - 24, damage, true, false);
          this.spawnHitSparks(item.sprite.x, item.sprite.y, tint);
        }
      });
    }
  }

  private triggerChainLightning(x: number, y: number, damage: number): void {
    const targets = this.enemies
      .filter((e) => !e.isDead && Phaser.Math.Distance.Between(x, y, e.sprite.x, e.sprite.y) < 260)
      .slice(0, 3);
    if (targets.length === 0) return;

    audio.playLightning();
    let prevX = x;
    let prevY = y;
    targets.forEach((enemy) => {
      const bolt = this.add.line(0, 0, prevX, prevY, enemy.sprite.x, enemy.sprite.y, 0x52e5ff, 0.95).setOrigin(0).setDepth(17);
      bolt.setLineWidth(3);
      this.tweens.add({ targets: bolt, alpha: 0, duration: 200, onComplete: () => bolt.destroy() });
      prevX = enemy.sprite.x;
      prevY = enemy.sprite.y;
      const finalD = this.applyExecutionBonus(damage, enemy.hp, enemy.maxHp);
      const killed = enemy.takeDamage(finalD, 0, false, x, false);
      this.spawnDamageNumber(enemy.sprite.x, enemy.sprite.y - 34, finalD, false, false);
      if (killed) this.onEnemyKilled(enemy);
      else this.applyElementToEnemy(enemy, 'shock');
    });
  }

  private spawnShadowDecoy(x: number, y: number, damage: number): void {
    const decoy = this.add.image(x, y, 'shadow_decoy').setDepth(9).setAlpha(0.85);
    this.tweens.add({
      targets: decoy,
      scale: 1.25,
      alpha: 0.4,
      duration: 420,
      onComplete: () => {
        decoy.destroy();
        audio.playExplosion();
        const ring = this.add.circle(x, y, 16, 0xff6b35, 0.7).setDepth(14);
        this.tweens.add({ targets: ring, scale: 5.5, alpha: 0, duration: 240, onComplete: () => ring.destroy() });
        this.applyAoeDamage(x, y, 115, damage, 'burn', 0xff6b35);
      },
    });
  }

  private buildAtmosphere(): void {
    const meta = CHAPTER_META[this.chapter];
    this.cameras.main.setBackgroundColor(meta.bg);

    const bg = this.add.graphics().setScrollFactor(0.22).setDepth(0);
    bg.fillStyle(meta.pillarFar, 1);
    for (let x = 0; x < 3000; x += 140) {
      const h = 300 + ((x * 37 + this.chapter * 29) % 260);
      bg.fillRect(x, 640 - h, 72, h);
    }

    if (this.chapter === 2 || this.chapter === 4 || this.chapter === 5) {
      for (let x = 260; x < 3400; x += 480) {
        this.add
          .circle(x, 120 + (x % 120), 88, meta.pillarMid, 0.24)
          .setStrokeStyle(5, meta.lampGlow, 0.25)
          .setScrollFactor(0.32)
          .setDepth(1);
      }
    }

    const mid = this.add.graphics().setScrollFactor(0.48).setDepth(1);
    mid.fillStyle(meta.pillarMid, 0.85);
    for (let x = 40; x < 4600; x += 220) {
      mid.fillRect(x, -160, 38, 800);
      mid.fillRect(x - 14, 100, 66, 16);
    }

    for (let x = 220; x < meta.worldW; x += 420) {
      const glow = this.add.circle(x, 200, 78, meta.lampGlow, 0.08).setDepth(2);
      const bulb = this.add.circle(x, 200, 5, meta.lampBulb, 0.9).setDepth(3);
      this.tweens.add({
        targets: [glow, bulb],
        alpha: { from: 0.55, to: 1 },
        duration: 1400 + (x % 500),
        yoyo: true,
        repeat: -1,
      });
    }

    const fallDown = this.chapter === 2 || this.chapter === 4 || this.chapter === 6;
    this.time.addEvent({
      delay: 240,
      loop: true,
      callback: () => {
        const camX = this.cameras.main.scrollX;
        const px = camX + Phaser.Math.Between(0, 1120);
        const ember = this.add.image(px, fallDown ? -120 : 610, 'spark').setTint(meta.spark).setAlpha(0.55).setScale(0.45).setDepth(4);
        this.tweens.add({
          targets: ember,
          x: px + Phaser.Math.Between(-50, 70),
          y: fallDown ? Phaser.Math.Between(360, 610) : Phaser.Math.Between(-60, 340),
          alpha: 0,
          duration: 3200,
          onComplete: () => ember.destroy(),
        });
      },
    });
  }

  private buildLevelGeometry(): void {
    const meta = CHAPTER_META[this.chapter];
    this.platforms = this.physics.add.staticGroup();
    this.icePlatforms = this.physics.add.staticGroup();
    this.bouncePads = this.physics.add.staticGroup();
    this.spikes = this.physics.add.staticGroup();
    const tileKey = meta.tile;

    const addGround = (startX: number, count: number, y = 584) => {
      for (let i = 0; i < count; i++) {
        this.platforms.create(startX + i * 64 + 32, y, tileKey).setDepth(5).refreshBody();
        this.platforms.create(startX + i * 64 + 32, y + 32, tileKey).setDepth(5).refreshBody();
      }
    };
    const addPlatform = (x: number, y: number, tiles: number) => {
      for (let i = 0; i < tiles; i++) {
        this.platforms.create(x + i * 64 + 32, y, tileKey).setDepth(5).refreshBody();
      }
    };
    const addWall = (x: number, bottomY: number, blocks: number) => {
      for (let i = 0; i < blocks; i++) {
        this.platforms.create(x, bottomY - i * 32, tileKey).setDepth(5).refreshBody();
      }
    };
    const addSpikes = (x: number, count: number, y = 560) => {
      for (let i = 0; i < count; i++) {
        this.spikes.create(x + i * 32 + 16, y, 'spikes').setDepth(6).refreshBody();
      }
    };
    const addBounce = (x: number, y = 559) => {
      this.bouncePads.create(x, y, 'bounce_pad').setDepth(7).refreshBody();
    };
    const addCrystal = (x: number, y: number) => {
      const sprite = this.add.image(x, y, 'dash_crystal').setDepth(8);
      this.tweens.add({ targets: sprite, y: y - 7, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.easeInOut' });
      this.dashCrystals.push({ sprite, active: true });
    };
    const addCrumble = (x: number, y: number, count = 1) => {
      for (let i = 0; i < count; i++) {
        const s = this.physics.add.staticImage(x + i * 66, y, 'crumble_tile').setDepth(6);
        s.refreshBody();
        this.crumbleTiles.push({ sprite: s, triggered: false });
      }
    };
    const addMovingPlat = (x: number, y: number, rangeX: number, rangeY: number, speed: number, phase = 0) => {
      const sprite = this.physics.add.image(x, y, 'moving_platform').setDepth(6);
      const body = sprite.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setImmovable(true);
      body.setFrictionX(1);
      this.movingPlatforms.push({ sprite, startX: x, startY: y, rangeX, rangeY, speed, phase });
    };
    const addUpdraft = (x: number, y: number, height = 340) => {
      this.add.image(x, y, 'updraft_vent').setDepth(6);
      const stream = this.add.rectangle(x, y - height / 2, 54, height, 0x52e5ff, 0.14).setDepth(4);
      this.tweens.add({ targets: stream, alpha: { from: 0.08, to: 0.24 }, duration: 700, yoyo: true, repeat: -1 });
      this.updrafts.push({
        x,
        y,
        height,
        rect: new Phaser.Geom.Rectangle(x - 28, y - height, 56, height),
      });
    };
    const addLaser = (x: number, topY: number, cycleMs = 3400, phaseMs = 0) => {
      const emitter = this.add.image(x, topY, 'laser_emitter').setDepth(7);
      const beam = this.add.image(x, topY + 136, 'laser_beam').setDepth(6).setAlpha(0);
      this.laserTraps.push({
        x,
        y: topY,
        beam,
        emitter,
        rect: new Phaser.Geom.Rectangle(x - 7, topY + 8, 14, 256),
        cycleMs,
        phaseMs,
        active: false,
      });
    };
    const addIce = (x: number, y: number, count = 2) => {
      for (let i = 0; i < count; i++) {
        this.icePlatforms.create(x + i * 64 + 32, y, 'ice_tile').setDepth(6).refreshBody();
      }
    };
    const addPortalPair = (x1: number, y1: number, x2: number, y2: number, tint = 0xb5179e) => {
      const makeOne = (px: number, py: number, tx: number, ty: number) => {
        const sprite = this.add.image(px, py, 'warp_portal').setDepth(7).setTint(tint);
        this.tweens.add({ targets: sprite, scaleY: 1.08, scaleX: 0.92, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.easeInOut' });
        this.warpPortals.push({
          sprite,
          targetX: tx,
          targetY: ty,
          rect: new Phaser.Geom.Rectangle(px - 20, py - 30, 40, 60),
        });
      };
      makeOne(x1, y1, x2, y2);
      makeOne(x2, y2, x1, y1);
    };
    const addLowGrav = (x: number, y: number, w: number, h: number) => {
      const zone = this.add.rectangle(x + w / 2, y + h / 2, w, h, 0x7209b7, 0.14).setDepth(3);
      zone.setStrokeStyle(2, 0x52e5ff, 0.35);
      this.tweens.add({ targets: zone, alpha: { from: 0.1, to: 0.22 }, duration: 1100, yoyo: true, repeat: -1 });
      this.add
        .text(x + w / 2, y + 18, '✦ 低重力虚空场 ✦', { fontSize: '12px', color: '#9bf6ff', stroke: '#000', strokeThickness: 3 })
        .setOrigin(0.5)
        .setDepth(5);
      this.lowGravZones.push({ rect: new Phaser.Geom.Rectangle(x, y, w, h) });
    };
    const addPhaseTile = (x: number, y: number, group: 0 | 1, count = 2) => {
      const key = group === 0 ? 'phase_tile_a' : 'phase_tile_b';
      for (let i = 0; i < count; i++) {
        const s = this.physics.add.staticImage(x + i * 66 + 32, y, key).setDepth(6);
        s.refreshBody();
        this.phasePlatforms.push({ sprite: s, group });
      }
    };
    const setupAmbush = (
      minX: number,
      maxX: number,
      wave1Specs: AmbushArena['wave1Specs'],
      wave2Specs: AmbushArena['wave2Specs'],
      wave3Specs?: AmbushArena['wave3Specs']
    ) => {
      const makeGate = (gx: number) => {
        const g = this.physics.add.staticImage(gx, 460, tileKey);
        g.setDisplaySize(22, 240).setTint(0xff5400).setAlpha(0).setDepth(8);
        (g.body as Phaser.Physics.Arcade.StaticBody).enable = false;
        return g;
      };
      this.add
        .text((minX + maxX) / 2, 330, wave3Specs ? '⚔️ 终极三波试炼区 · 击败全部波次开启奖励' : '⚔️ 试炼封锁区 · 击败全部波次开启奖励', {
          fontSize: '13px',
          color: '#ffcf96',
          stroke: '#000',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(6);
      this.ambushArena = {
        triggerX: minX + 120,
        minX,
        maxX,
        triggered: false,
        cleared: false,
        wave: 0,
        leftGate: makeGate(minX),
        rightGate: makeGate(maxX),
        waveEnemies: [],
        wave1Specs,
        wave2Specs,
        wave3Specs,
      };
    };

    if (this.chapter === 1) {
      // 第一章：遗忘矿道 (7600px, 含高空矿道捷径 + 试炼封锁房)
      addGround(0, 14);
      addGround(960, 12);
      addGround(1792, 12);
      addGround(2816, 16); // 中途篝火 + 试炼房前置
      addGround(3968, 15); // 试炼房区域 (4000..4800)
      addGround(5120, 18); // 后半矿道 + Boss 前篝火
      addGround(6400, 19); // Boss 竞技场

      // 下层与中层矿道
      addPlatform(520, 460, 3);
      addPlatform(820, 405, 2);
      addPlatform(1180, 450, 3);
      addPlatform(1470, 355, 3);
      // 上层隐藏天空矿道（通过上升气流到达！）
      addUpdraft(1660, 566, 390);
      addPlatform(1720, 200, 4);
      addPlatform(2080, 160, 3); // 隐藏高空宝箱！

      addPlatform(1920, 450, 3);
      addBounce(2020, 559);
      addWall(2480, 552, 4);
      addMovingPlat(2670, 460, 100, 0, 1.5);
      addMovingPlat(3120, 415, 0, 85, 1.7, 1.2);
      addPlatform(3320, 445, 3);
      addPlatform(3560, 350, 3);
      addLaser(3480, 310, 3400, 0);

      // 试炼房（4020..4780）
      addPlatform(4240, 445, 2);
      addPlatform(4480, 445, 2);
      setupAmbush(
        4020,
        4780,
        [
          { dx: 180, y: 520, type: 'patrol' },
          { dx: 560, y: 520, type: 'assassin' },
          { dx: 380, y: 310, type: 'drone' },
        ],
        [
          { dx: 170, y: 520, type: 'bomber' },
          { dx: 580, y: 520, type: 'brute', elite: true },
          { dx: 380, y: 290, type: 'mage' },
        ]
      );

      // 后半段冲刺水晶 + 坍塌踏板 + 激光
      addCrystal(4960, 430);
      addCrumble(5260, 445, 2);
      addPlatform(5480, 360, 3);
      addUpdraft(5780, 566, 370);
      addPlatform(5860, 210, 3); // 隐藏宝箱 3
      addLaser(5660, 305, 3200, 1200);
      addPlatform(6600, 445, 2);
      addPlatform(7160, 445, 2);

      addSpikes(1050, 3);
      addSpikes(1840, 3);
      addSpikes(3010, 4);
      addSpikes(5360, 3);
    } else if (this.chapter === 2) {
      // 第二章：钟楼废墟 (7900px)
      addGround(0, 12);
      addGround(1088, 10);
      addGround(2176, 14);
      addGround(3328, 12);
      addGround(4352, 15); // 试炼房 (4400..5160)
      addGround(5504, 18);
      addGround(6720, 19);

      addMovingPlat(928, 490, 85, 0, 1.65);
      addPlatform(460, 450, 3);
      addPlatform(1280, 445, 3);
      addUpdraft(1460, 566, 390);
      addPlatform(1540, 195, 4); // 高空宝箱
      addMovingPlat(1860, 460, 0, 85, 1.8);
      addMovingPlat(2040, 390, 75, 0, 1.5, 1.5);
      addCrystal(1950, 350);
      addPlatform(2340, 450, 3);
      addPlatform(2580, 345, 3);
      addLaser(2760, 305, 3000, 500);
      addWall(2940, 552, 5);
      addMovingPlat(3120, 450, 75, 0, 2.0);
      addPlatform(3520, 445, 3);
      addLaser(3840, 305, 3200, 1400);
      addCrystal(4180, 410);

      addPlatform(4620, 440, 2);
      addPlatform(4860, 440, 2);
      setupAmbush(
        4400,
        5160,
        [
          { dx: 180, y: 520, type: 'shield' },
          { dx: 560, y: 520, type: 'sniper' },
          { dx: 380, y: 290, type: 'mage' },
        ],
        [
          { dx: 160, y: 520, type: 'assassin', elite: true },
          { dx: 580, y: 520, type: 'charger' },
          { dx: 380, y: 520, type: 'bomber' },
        ]
      );

      addMovingPlat(5340, 450, 80, 0, 1.9);
      addUpdraft(5760, 566, 380);
      addPlatform(5860, 200, 3);
      addPlatform(6100, 420, 3);
      addPlatform(6940, 430, 2);
      addPlatform(7240, 360, 2);
      addPlatform(7540, 430, 2);

      addSpikes(1180, 3);
      addSpikes(2260, 4);
      addSpikes(3430, 3);
      addSpikes(5620, 4);
    } else if (this.chapter === 3) {
      // 第三章：熔炉深渊 (8000px)
      addGround(0, 12);
      addGround(1152, 10);
      addGround(2304, 12);
      addGround(3392, 12);
      addGround(4416, 15); // 试炼房 (4460..5220)
      addGround(5568, 18);
      addGround(6816, 19);

      addBounce(700, 559);
      addCrumble(860, 430, 2);
      addCrumble(1030, 460, 1);
      addPlatform(1320, 440, 3);
      addUpdraft(1540, 566, 390);
      addPlatform(1620, 195, 3); // 高空宝箱
      addBounce(1720, 559);
      addCrumble(1890, 380, 2);
      addCrystal(2070, 340);
      addCrumble(2160, 430, 2);
      addPlatform(2500, 345, 3);
      addBounce(2420, 559);
      addLaser(2820, 305, 2900, 300);
      addMovingPlat(3140, 450, 110, 0, 1.85);
      addPlatform(3540, 445, 3);
      addLaser(3920, 305, 2800, 1200);
      addCrystal(4240, 400);

      addPlatform(4680, 440, 2);
      addPlatform(4920, 440, 2);
      setupAmbush(
        4460,
        5220,
        [
          { dx: 180, y: 520, type: 'bomber' },
          { dx: 560, y: 520, type: 'brute' },
          { dx: 380, y: 290, type: 'drone' },
        ],
        [
          { dx: 180, y: 520, type: 'brute', elite: true },
          { dx: 560, y: 520, type: 'assassin' },
          { dx: 380, y: 520, type: 'bomber' },
        ]
      );

      addBounce(5380, 559);
      addCrumble(5780, 420, 2);
      addUpdraft(6020, 566, 380);
      addPlatform(6100, 200, 3);
      addPlatform(7040, 435, 2);
      addPlatform(7560, 435, 2);

      addSpikes(1260, 4);
      addSpikes(2600, 4);
      addSpikes(3460, 3);
      addSpikes(5660, 4);
    } else if (this.chapter === 4) {
      // 第四章：星穹回廊 (8200px)
      addGround(0, 11);
      addGround(1216, 10);
      addGround(2368, 12);
      addGround(3520, 12);
      addGround(4608, 15); // 试炼房 (4660..5420)
      addGround(5760, 18);
      addGround(7008, 19);

      addCrystal(820, 440);
      addCrystal(980, 390);
      addCrumble(1090, 450, 1);
      addPlatform(1380, 430, 3);
      addUpdraft(1620, 566, 400);
      addPlatform(1700, 185, 3);
      addCrystal(1920, 410);
      addMovingPlat(2080, 420, 0, 90, 1.9);
      addCrystal(2240, 380);
      addPlatform(2580, 330, 3);
      addBounce(2500, 559);
      addLaser(2920, 300, 2700, 0);
      addCrystal(3200, 410);
      addCrystal(3360, 360);
      addPlatform(3660, 435, 3);
      addLaser(4060, 300, 2600, 900);
      addCrystal(4420, 400);

      addPlatform(4880, 440, 2);
      addPlatform(5120, 440, 2);
      setupAmbush(
        4660,
        5420,
        [
          { dx: 180, y: 520, type: 'sniper' },
          { dx: 560, y: 520, type: 'assassin' },
          { dx: 380, y: 280, type: 'mage' },
        ],
        [
          { dx: 170, y: 520, type: 'shield', elite: true },
          { dx: 560, y: 520, type: 'sniper', elite: true },
          { dx: 380, y: 280, type: 'mage' },
        ]
      );

      addCrystal(5600, 410);
      addUpdraft(6120, 566, 390);
      addPlatform(6220, 190, 3);
      addPlatform(7220, 420, 2);
      addPlatform(7520, 355, 2);
      addPlatform(7820, 420, 2);

      addSpikes(1320, 3);
      addSpikes(2680, 3);
      addSpikes(3580, 3);
      addSpikes(5860, 4);
    } else if (this.chapter === 5) {
      // 第五章：余烬王座 (8400px 全机制终极融合)
      addGround(0, 12);
      addGround(1216, 10);
      addGround(2432, 12);
      addGround(3584, 12);
      addGround(4736, 15); // 终极试炼房 (4780..5540)
      addGround(5888, 19);
      addGround(7232, 19);

      addBounce(690, 559);
      addCrystal(880, 390);
      addCrumble(1020, 440, 2);
      addPlatform(1380, 430, 3);
      addUpdraft(1620, 566, 400);
      addPlatform(1720, 185, 3);
      addMovingPlat(1980, 450, 95, 0, 2.0);
      addCrystal(2180, 380);
      addCrumble(2300, 430, 1);
      addPlatform(2640, 330, 3);
      addBounce(2550, 559);
      addLaser(2960, 300, 2600, 400);
      addMovingPlat(3280, 420, 0, 85, 2.1);
      addCrystal(3440, 380);
      addPlatform(3760, 430, 3);
      addLaser(4140, 300, 2500, 1000);
      addCrystal(4520, 400);

      addPlatform(5000, 440, 2);
      addPlatform(5240, 440, 2);
      setupAmbush(
        4780,
        5540,
        [
          { dx: 180, y: 520, type: 'brute' },
          { dx: 560, y: 520, type: 'assassin' },
          { dx: 380, y: 280, type: 'mage' },
        ],
        [
          { dx: 170, y: 520, type: 'brute', elite: true },
          { dx: 580, y: 520, type: 'sniper', elite: true },
          { dx: 380, y: 520, type: 'bomber' },
          { dx: 380, y: 270, type: 'mage' },
        ]
      );

      addCrystal(5720, 410);
      addUpdraft(6240, 566, 400);
      addPlatform(6340, 185, 3);
      addLaser(6520, 300, 2400, 0);
      addPlatform(7440, 430, 2);
      addPlatform(7740, 360, 2);
      addPlatform(8040, 430, 2);

      addSpikes(1300, 4);
      addSpikes(2700, 4);
      addSpikes(3660, 4);
      addSpikes(6000, 4);
    } else if (this.chapter === 6) {
      // 第六章：寒霜冰窟 (8500px · 寒冰滑面 + 急升气流 + 崩裂冰桥)
      addGround(0, 12);
      addGround(1280, 11);
      addGround(2496, 12);
      addGround(3648, 12);
      addGround(4800, 15); // 试炼房 (4840..5600)
      addGround(5952, 19);
      addGround(7296, 19);

      // 寒冰滑道与冰桥
      addIce(380, 560, 4);
      addIce(840, 480, 3);
      addCrystal(1120, 400);
      addIce(1420, 450, 4);
      addUpdraft(1780, 566, 400);
      addPlatform(1860, 185, 3); // 隐藏高空宝箱
      addIce(2060, 455, 3);
      addCrumble(2320, 430, 2);
      addIce(2620, 560, 5);
      addBounce(2580, 559);
      addPlatform(2760, 340, 3);
      addLaser(3120, 300, 2600, 200);
      addMovingPlat(3400, 440, 95, 0, 2.0);
      addIce(3820, 445, 4);
      addLaser(4220, 300, 2500, 900);
      addCrystal(4600, 405);

      // 冰窟试炼房
      addIce(5020, 445, 2);
      addIce(5300, 445, 2);
      setupAmbush(
        4840,
        5600,
        [
          { dx: 170, y: 520, type: 'assassin' },
          { dx: 570, y: 520, type: 'shield' },
          { dx: 380, y: 270, type: 'mage' },
        ],
        [
          { dx: 160, y: 520, type: 'brute', elite: true },
          { dx: 580, y: 520, type: 'sniper', elite: true },
          { dx: 380, y: 270, type: 'mage' },
        ]
      );

      addCrystal(5780, 410);
      addIce(6100, 560, 5);
      addUpdraft(6380, 566, 395);
      addPlatform(6480, 190, 3);
      addLaser(6680, 300, 2400, 400);
      addPlatform(7520, 425, 2);
      addPlatform(7820, 355, 2);
      addPlatform(8120, 425, 2);

      addSpikes(1340, 4);
      addSpikes(2980, 4);
      addSpikes(3720, 3);
      addSpikes(6040, 4);
    } else if (this.chapter === 7) {
      // 第七章：虚空裂隙 (8600px · 裂隙传送门 + 低重力虚空场 + 水晶连跳)
      addGround(0, 11);
      addGround(1344, 10);
      addGround(2624, 12);
      addGround(3776, 12);
      addGround(4928, 15); // 试炼房 (4960..5720)
      addGround(6080, 19);
      addGround(7424, 19);

      // 第一段：低重力虚空深渊
      addLowGrav(660, 80, 740, 490);
      addPlatform(840, 410, 2);
      addCrystal(1080, 330);
      addPlatform(1180, 220, 2);
      // 传送门对 1：直达高空秘境宝箱
      addPortalPair(1520, 530, 1840, 165, 0x52e5ff);
      addPlatform(1780, 210, 4);

      // 第二段：传送门跨跃绝壁 + 低重力跳跃
      addPortalPair(2080, 530, 2380, 310, 0xb5179e);
      addPlatform(2320, 360, 3);
      addPlatform(2800, 340, 3);
      addLaser(3180, 300, 2500, 0);
      addLowGrav(3320, 110, 520, 460);
      addCrystal(3520, 340);
      addMovingPlat(3660, 420, 0, 95, 2.0);
      addLaser(4320, 300, 2400, 800);
      addPortalPair(4480, 530, 4760, 390, 0x52e5ff);
      addPlatform(4700, 430, 2);

      // 虚空试炼房（内置低重力场！）
      addLowGrav(4980, 150, 720, 400);
      addPlatform(5160, 410, 2);
      addPlatform(5440, 410, 2);
      setupAmbush(
        4960,
        5720,
        [
          { dx: 180, y: 520, type: 'assassin', elite: true },
          { dx: 560, y: 520, type: 'sniper' },
          { dx: 380, y: 260, type: 'mage' },
        ],
        [
          { dx: 170, y: 520, type: 'brute', elite: true },
          { dx: 570, y: 520, type: 'assassin', elite: true },
          { dx: 380, y: 250, type: 'mage', elite: true },
        ]
      );

      addCrystal(5900, 400);
      addPortalPair(6340, 530, 6620, 170, 0xb5179e);
      addPlatform(6560, 210, 3); // 宝箱 3
      addLaser(6840, 300, 2300, 400);
      addPlatform(7640, 420, 2);
      addPlatform(7940, 345, 2);
      addPlatform(8240, 420, 2);

      addSpikes(1400, 3);
      addSpikes(2900, 4);
      addSpikes(3860, 3);
      addSpikes(6160, 4);
    } else {
      // 第八章：原初炉心殿 (8800px · 相位闪烁平台 + 全机关融合 + 三波终极试炼)
      addGround(0, 11);
      addGround(1408, 10);
      addGround(2688, 12);
      addGround(3904, 12);
      addGround(5056, 16); // 三波终极试炼房 (5100..5920)
      addGround(6272, 19);
      addGround(7616, 19);

      // 相位平台节拍跳（金/蓝交替）
      addPhaseTile(760, 490, 0, 2);
      addPhaseTile(960, 430, 1, 2);
      addPhaseTile(1160, 470, 0, 2);

      addIce(1520, 445, 3);
      addUpdraft(1840, 566, 410);
      addPlatform(1920, 180, 3); // 宝箱 1
      addPhaseTile(2140, 450, 0, 2);
      addCrystal(2360, 380);
      addPhaseTile(2460, 420, 1, 2);

      addBounce(2820, 559);
      addPlatform(2940, 330, 3);
      addLaser(3260, 300, 2400, 0);
      addLowGrav(3400, 100, 500, 460);
      addPhaseTile(3500, 380, 0, 2);
      addPhaseTile(3700, 340, 1, 2);
      addLaser(4440, 300, 2300, 900);
      addPortalPair(4580, 530, 4880, 360, 0xffbe0b);
      addPlatform(4820, 410, 2);

      // 终极三波试炼房
      addPlatform(5320, 435, 2);
      addPlatform(5600, 435, 2);
      setupAmbush(
        5100,
        5920,
        [
          { dx: 180, y: 520, type: 'shield', elite: true },
          { dx: 640, y: 520, type: 'assassin' },
          { dx: 410, y: 270, type: 'mage' },
        ],
        [
          { dx: 180, y: 520, type: 'bomber' },
          { dx: 640, y: 520, type: 'sniper', elite: true },
          { dx: 410, y: 520, type: 'brute', elite: true },
        ],
        [
          { dx: 170, y: 520, type: 'brute', elite: true },
          { dx: 650, y: 520, type: 'assassin', elite: true },
          { dx: 410, y: 260, type: 'mage', elite: true },
        ]
      );

      addPhaseTile(6040, 430, 0, 2);
      addCrystal(6180, 390);
      addUpdraft(6640, 566, 405);
      addPlatform(6740, 180, 3); // 宝箱 3
      addLaser(7020, 300, 2200, 300);
      addPlatform(7840, 425, 2);
      addPlatform(8140, 350, 2);
      addPlatform(8440, 425, 2);

      addSpikes(1480, 3);
      addSpikes(3020, 4);
      addSpikes(4000, 4);
      addSpikes(6380, 4);
    }

    this.bossGate = this.physics.add.staticImage(meta.gateX, 460, tileKey);
    this.bossGate.setDisplaySize(24, 240);
    this.bossGate.setTint(meta.gateTint);
    this.bossGate.setAlpha(0);
    this.bossGate.setDepth(8);
    (this.bossGate.body as Phaser.Physics.Arcade.StaticBody).enable = false;
  }

  private buildInteractables(): void {
    const meta = CHAPTER_META[this.chapter];
    const addChest = (x: number, y: number, id: string, reward: number) => {
      const opened = Boolean(this.saveData.storyFlags[id]);
      const sprite = this.add.image(x, y, opened ? 'chest_open' : 'chest_closed').setDepth(7);
      this.chests.push({ sprite, id, reward, opened });
    };
    const addTablet = (x: number, y: number, storyId: string, flag: string, reward: number) => {
      const sprite = this.add.image(x, y, 'lore_tablet').setDepth(7);
      this.tablets.push({ sprite, storyId, flag, reward });
    };
    const addBonfire = (x: number, label: string) => {
      const bf = this.add.image(x, 545, 'bonfire').setDepth(7);
      this.bonfires.push(bf);
      this.add
        .text(x, 505, label, { fontSize: '12px', color: '#ffbe0b', stroke: '#000', strokeThickness: 3 })
        .setOrigin(0.5)
        .setDepth(8);
    };

    // 每章双篝火：中段检查点 + Boss 前终极整备篝火
    const midBonfireMap: Record<ChapterNum, number> = {
      1: 3720,
      2: 3960,
      3: 4020,
      4: 4200,
      5: 4300,
      6: 4340,
      7: 4380,
      8: 4520,
    };
    addBonfire(midBonfireMap[this.chapter], '中段余烬篝火');
    addBonfire(meta.gateX - 180, '战前余烬篝火');

    this.add
      .text(meta.gateX + 36, 310, meta.bossTitle, {
        fontSize: '14px',
        color: '#ffe2be',
        stroke: '#000',
        strokeThickness: 4,
      })
      .setDepth(6);

    if (this.chapter === 1) {
      this.npcSprite = this.add.image(340, 542, 'npc_vera').setDepth(7);
      this.add.text(340, 502, '维拉', { fontSize: '12px', color: '#ffd8a8', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(8);
      addChest(2160, 128, 'ch1_chest_sky', 55);
      addChest(3620, 318, 'ch1_chest_1', 45);
      addChest(5940, 178, 'ch1_chest_2', 65);
      addTablet(1960, 544, 'lore_mine', 'lore_mine_read', 25);
    } else if (this.chapter === 2) {
      addChest(1640, 163, 'ch2_chest_sky', 65);
      addChest(2680, 314, 'ch2_chest_1', 55);
      addChest(5940, 168, 'ch2_chest_2', 75);
      addTablet(2420, 544, 'lore_clocktower', 'lore_clocktower_read', 30);
    } else if (this.chapter === 3) {
      addChest(1700, 163, 'ch3_chest_sky', 75);
      addChest(2600, 314, 'ch3_chest_1', 65);
      addChest(6180, 168, 'ch3_chest_2', 85);
      addTablet(2380, 544, 'lore_forge', 'lore_forge_read', 35);
    } else if (this.chapter === 4) {
      addChest(1780, 153, 'ch4_chest_sky', 85);
      addChest(2680, 298, 'ch4_chest_1', 75);
      addChest(6300, 158, 'ch4_chest_2', 95);
      addTablet(2460, 544, 'lore_astral', 'lore_astral_read', 40);
    } else if (this.chapter === 5) {
      addChest(1800, 153, 'ch5_chest_sky', 100);
      addChest(2740, 298, 'ch5_chest_1', 100);
      addChest(6420, 153, 'ch5_chest_2', 120);
    } else if (this.chapter === 6) {
      addChest(1940, 153, 'ch6_chest_sky', 120);
      addChest(2840, 308, 'ch6_chest_1', 115);
      addChest(6560, 158, 'ch6_chest_2', 140);
      addTablet(2660, 544, 'lore_frost', 'lore_frost_read', 45);
    } else if (this.chapter === 7) {
      addChest(1960, 178, 'ch7_chest_sky', 140);
      addChest(2880, 308, 'ch7_chest_1', 135);
      addChest(6660, 178, 'ch7_chest_2', 165);
      addTablet(2740, 544, 'lore_void', 'lore_void_read', 50);
    } else {
      addChest(2000, 148, 'ch8_chest_sky', 170);
      addChest(3020, 298, 'ch8_chest_1', 165);
      addChest(6820, 148, 'ch8_chest_2', 200);
      addTablet(2780, 544, 'lore_core', 'lore_core_read', 60);
    }
  }

  private spawnEnemies(): void {
    const tables: Record<ChapterNum, Array<{ x: number; y: number; type: EnemyType; range: number; elite?: boolean }>> = {
      1: [
        { x: 640, y: 520, type: 'patrol', range: 110 },
        { x: 860, y: 310, type: 'drone', range: 80 },
        { x: 1240, y: 520, type: 'patrol', range: 130 },
        { x: 1510, y: 315, type: 'turret', range: 20 },
        { x: 1580, y: 520, type: 'bomber', range: 140 },
        { x: 1860, y: 150, type: 'assassin', range: 90 },
        { x: 2060, y: 390, type: 'turret', range: 20 },
        { x: 2320, y: 520, type: 'charger', range: 120, elite: true },
        { x: 2720, y: 300, type: 'mage', range: 90 },
        { x: 3180, y: 520, type: 'shield', range: 140, elite: true },
        { x: 3420, y: 520, type: 'bomber', range: 120 },
        { x: 3600, y: 305, type: 'sniper', range: 20 },
        { x: 5220, y: 520, type: 'assassin', range: 130 },
        { x: 5520, y: 315, type: 'sniper', range: 20 },
        { x: 5640, y: 520, type: 'brute', range: 120, elite: true },
        { x: 5980, y: 520, type: 'shield', range: 120 },
        { x: 6100, y: 300, type: 'mage', range: 90 },
      ],
      2: [
        { x: 560, y: 520, type: 'patrol', range: 110 },
        { x: 920, y: 320, type: 'drone', range: 90 },
        { x: 1360, y: 520, type: 'shield', range: 120 },
        { x: 1620, y: 150, type: 'sniper', range: 20 },
        { x: 1960, y: 280, type: 'mage', range: 95 },
        { x: 2380, y: 520, type: 'assassin', range: 150 },
        { x: 2660, y: 520, type: 'shield', range: 130 },
        { x: 2840, y: 520, type: 'bomber', range: 120 },
        { x: 3150, y: 270, type: 'drone', range: 90 },
        { x: 3560, y: 400, type: 'sniper', range: 20 },
        { x: 3740, y: 520, type: 'brute', range: 120, elite: true },
        { x: 5680, y: 520, type: 'charger', range: 130 },
        { x: 5900, y: 520, type: 'assassin', range: 140, elite: true },
        { x: 6140, y: 375, type: 'turret', range: 20 },
        { x: 6320, y: 520, type: 'shield', range: 120 },
        { x: 6420, y: 290, type: 'mage', range: 90 },
      ],
      3: [
        { x: 540, y: 520, type: 'bomber', range: 120 },
        { x: 960, y: 300, type: 'drone', range: 90 },
        { x: 1420, y: 520, type: 'shield', range: 120 },
        { x: 1450, y: 395, type: 'turret', range: 20 },
        { x: 1680, y: 150, type: 'assassin', range: 80 },
        { x: 2040, y: 260, type: 'mage', range: 90 },
        { x: 2540, y: 520, type: 'brute', range: 120 },
        { x: 2780, y: 520, type: 'bomber', range: 130 },
        { x: 3600, y: 400, type: 'sniper', range: 20 },
        { x: 3800, y: 520, type: 'charger', range: 130, elite: true },
        { x: 5720, y: 520, type: 'bomber', range: 130 },
        { x: 5940, y: 520, type: 'brute', range: 130, elite: true },
        { x: 6220, y: 290, type: 'mage', range: 90 },
        { x: 6420, y: 520, type: 'shield', range: 120 },
        { x: 6560, y: 520, type: 'assassin', range: 120 },
      ],
      4: [
        { x: 520, y: 520, type: 'shield', range: 110 },
        { x: 920, y: 290, type: 'mage', range: 90 },
        { x: 1420, y: 385, type: 'sniper', range: 20 },
        { x: 1560, y: 520, type: 'assassin', range: 140 },
        { x: 1760, y: 140, type: 'mage', range: 80 },
        { x: 2060, y: 270, type: 'drone', range: 90 },
        { x: 2600, y: 520, type: 'shield', range: 130, elite: true },
        { x: 2850, y: 520, type: 'bomber', range: 120 },
        { x: 3200, y: 260, type: 'mage', range: 95 },
        { x: 3720, y: 390, type: 'sniper', range: 20 },
        { x: 3920, y: 520, type: 'brute', range: 120 },
        { x: 5940, y: 520, type: 'assassin', range: 130, elite: true },
        { x: 6260, y: 270, type: 'mage', range: 90 },
        { x: 6480, y: 520, type: 'sniper', range: 20 },
        { x: 6680, y: 520, type: 'brute', range: 120, elite: true },
      ],
      5: [
        { x: 560, y: 520, type: 'shield', range: 120 },
        { x: 920, y: 280, type: 'mage', range: 95 },
        { x: 1440, y: 385, type: 'sniper', range: 20 },
        { x: 1580, y: 520, type: 'assassin', range: 140 },
        { x: 1760, y: 140, type: 'sniper', range: 20 },
        { x: 2150, y: 260, type: 'drone', range: 90 },
        { x: 2660, y: 520, type: 'brute', range: 140, elite: true },
        { x: 2920, y: 520, type: 'bomber', range: 130 },
        { x: 3800, y: 385, type: 'sniper', range: 20 },
        { x: 3980, y: 520, type: 'shield', range: 120, elite: true },
        { x: 6040, y: 520, type: 'assassin', range: 140, elite: true },
        { x: 6320, y: 270, type: 'mage', range: 95 },
        { x: 6560, y: 520, type: 'bomber', range: 130 },
        { x: 6760, y: 520, type: 'brute', range: 130, elite: true },
        { x: 6960, y: 520, type: 'shield', range: 110 },
      ],
      6: [
        { x: 540, y: 520, type: 'assassin', range: 130 },
        { x: 960, y: 290, type: 'mage', range: 90 },
        { x: 1520, y: 405, type: 'sniper', range: 20 },
        { x: 1680, y: 520, type: 'shield', range: 130 },
        { x: 1920, y: 140, type: 'assassin', range: 80 },
        { x: 2220, y: 270, type: 'drone', range: 95 },
        { x: 2740, y: 520, type: 'brute', range: 140, elite: true },
        { x: 3040, y: 520, type: 'bomber', range: 130 },
        { x: 3920, y: 400, type: 'sniper', range: 20 },
        { x: 4100, y: 520, type: 'shield', range: 120, elite: true },
        { x: 6200, y: 520, type: 'assassin', range: 140, elite: true },
        { x: 6460, y: 270, type: 'mage', range: 95 },
        { x: 6760, y: 520, type: 'bomber', range: 130 },
        { x: 6940, y: 520, type: 'brute', range: 130, elite: true },
        { x: 7080, y: 520, type: 'sniper', range: 20 },
      ],
      7: [
        { x: 520, y: 520, type: 'shield', range: 120 },
        { x: 920, y: 260, type: 'mage', range: 95 },
        { x: 1580, y: 520, type: 'assassin', range: 140 },
        { x: 1860, y: 165, type: 'sniper', range: 20 },
        { x: 2420, y: 315, type: 'mage', range: 90 },
        { x: 2820, y: 520, type: 'brute', range: 140, elite: true },
        { x: 3060, y: 520, type: 'bomber', range: 130 },
        { x: 3560, y: 250, type: 'drone', range: 100 },
        { x: 3980, y: 520, type: 'shield', range: 130, elite: true },
        { x: 4220, y: 520, type: 'sniper', range: 20 },
        { x: 6260, y: 520, type: 'assassin', range: 150, elite: true },
        { x: 6600, y: 165, type: 'mage', range: 80 },
        { x: 6900, y: 520, type: 'bomber', range: 130 },
        { x: 7060, y: 520, type: 'brute', range: 130, elite: true },
        { x: 7200, y: 520, type: 'shield', range: 120, elite: true },
      ],
      8: [
        { x: 540, y: 520, type: 'shield', range: 120, elite: true },
        { x: 1020, y: 260, type: 'mage', range: 95 },
        { x: 1600, y: 400, type: 'sniper', range: 20 },
        { x: 1740, y: 520, type: 'assassin', range: 140, elite: true },
        { x: 1980, y: 135, type: 'sniper', range: 20 },
        { x: 2340, y: 250, type: 'mage', range: 95 },
        { x: 2940, y: 520, type: 'brute', range: 140, elite: true },
        { x: 3160, y: 520, type: 'bomber', range: 130 },
        { x: 3620, y: 240, type: 'drone', range: 100 },
        { x: 4120, y: 520, type: 'shield', range: 130, elite: true },
        { x: 4320, y: 520, type: 'sniper', range: 20 },
        { x: 6460, y: 520, type: 'assassin', range: 150, elite: true },
        { x: 6780, y: 135, type: 'mage', range: 80, elite: true },
        { x: 7080, y: 520, type: 'bomber', range: 130 },
        { x: 7240, y: 520, type: 'brute', range: 130, elite: true },
        { x: 7380, y: 520, type: 'sniper', range: 20, elite: true },
      ],
    };

    tables[this.chapter].forEach((s) => {
      const enemy = new Enemy(this, s.x, s.y, s.type, s.range, this.enemyBullets, Boolean(s.elite), this.chapter);
      this.enemies.push(enemy);
      this.bindEnemyColliders(enemy);
    });
  }

  private spawnBoss(): void {
    const meta = CHAPTER_META[this.chapter];
    const minX = meta.gateX + 35;
    const maxX = meta.worldW - 60;
    const spawnX = maxX - 240;

    if (this.chapter === 1) {
      this.boss = new BossGravedigger(this, spawnX, 460, minX, maxX, this.bossHazards, this.enemyBullets);
    } else if (this.chapter === 2) {
      this.boss = new BossChronomancer(this, spawnX, 380, minX, maxX, this.bossHazards, this.enemyBullets);
    } else if (this.chapter === 3) {
      this.boss = new BossForgelord(this, spawnX, 460, minX, maxX, this.bossHazards, this.enemyBullets);
    } else if (this.chapter === 4) {
      this.boss = new BossInquisitor(this, spawnX, 380, minX, maxX, this.bossHazards, this.enemyBullets);
    } else if (this.chapter === 5) {
      this.boss = new BossKing(this, spawnX, 450, minX, maxX, this.bossHazards, this.enemyBullets);
    } else if (this.chapter === 6) {
      this.boss = new BossFrostweaver(this, spawnX, 370, minX, maxX, this.bossHazards, this.enemyBullets);
    } else if (this.chapter === 7) {
      this.boss = new BossVoidlord(this, spawnX, 360, minX, maxX, this.bossHazards, this.enemyBullets);
    } else {
      this.boss = new BossPrimordial(this, spawnX, 450, minX, maxX, this.bossHazards, this.enemyBullets);
    }
  }

  public update(time: number, delta: number): void {
    if (this.hitstopTimer > 0) {
      // 卡肉期间依然采集按键输入缓冲，防止连招/战技/冲刺吞键
      this.player.captureInputs(this.inputLocked);
      this.hitstopTimer -= delta;
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keyEsc) && !this.player.isDead) {
      const inBoss = this.boss.active && !this.boss.isDead;
      const inAmbush = Boolean(this.ambushArena && this.ambushArena.triggered && !this.ambushArena.cleared);
      const nearBonfire = this.bonfires.some(
        (bf) => Phaser.Math.Distance.Between(this.player.sprite.x, this.player.sprite.y, bf.x, bf.y) < 95
      );
      eventBus.emit('ui:toggle_camp', {
        combatLocked: inBoss || inAmbush,
        reason: inBoss ? 'Boss 战激战中无法强化构筑，请先击败 Boss 或在战前篝火整备' : '试炼封锁战中无法强化构筑，请先清完当前波次',
        atBonfire: nearBonfire,
      });
    }

    this.updateMovingPlatforms(time);
    this.updatePhasePlatforms(time);
    this.updateUpdrafts();
    this.updateLowGravZones();
    this.updateWarpPortals(delta);
    this.updateLaserTraps(time);
    this.updateAmbushArena();
    this.player.update(delta, this.inputLocked);
    if (this.bossStatuses.burn > 0) this.bossStatuses.burn = Math.max(0, this.bossStatuses.burn - delta);
    if (this.bossStatuses.shock > 0) this.bossStatuses.shock = Math.max(0, this.bossStatuses.shock - delta);
    if (this.bossStatuses.frost > 0) this.bossStatuses.frost = Math.max(0, this.bossStatuses.frost - delta);
    if (this.bossReactionIcd > 0) this.bossReactionIcd = Math.max(0, this.bossReactionIcd - delta);
    if (this.bossSuperconductStaggerCd > 0) this.bossSuperconductStaggerCd = Math.max(0, this.bossSuperconductStaggerCd - delta);
    // 重置冰面标记，下一帧碰撞回调会重新置 true
    this.player.onIceSurface = false;

    const meta = CHAPTER_META[this.chapter];
    const pct = Math.min(100, Math.max(0, Math.round((this.player.sprite.x / (meta.worldW - 300)) * 100)));
    if (pct !== this.lastProgressPct) {
      this.lastProgressPct = pct;
      eventBus.emit('hud:progress', pct);
    }

    // 定期同步小地图数据
    this.minimapTimer += delta;
    if (this.minimapTimer >= 120) {
      this.minimapTimer = 0;
      eventBus.emit('hud:minimap', {
        worldW: meta.worldW,
        playerX: this.player.sprite.x,
        bonfires: this.bonfires.map((b) => b.x),
        chests: this.chests.filter((c) => !c.opened).map((c) => c.sprite.x),
        enemies: this.enemies.filter((e) => !e.isDead).map((e) => ({ x: e.sprite.x, elite: e.isElite })),
        ambushX: this.ambushArena && !this.ambushArena.cleared ? (this.ambushArena.minX + this.ambushArena.maxX) / 2 : null,
        bossX: meta.gateX,
      });
    }

    // 掉下悬崖：直接触发坠落深渊死亡机制！
    if (this.player.sprite.y > this.ABYSS_DEATH_Y && !this.player.isDead) {
      this.player.killByAbyss();
    }

    // 以太冲刺水晶
    this.dashCrystals.forEach((c) => {
      if (!c.active) return;
      if (Phaser.Geom.Intersects.RectangleToRectangle(this.player.sprite.getBounds(), c.sprite.getBounds())) {
        this.activateDashCrystal(c);
      }
    });

    // 更新敌人
    this.enemies.forEach((enemy) => {
      enemy.update(delta, this.player.sprite.x, this.player.sprite.y, this.inputLocked, (e, dotDmg, killed) => {
        this.spawnDamageNumber(e.sprite.x, e.sprite.y - 26, dotDmg, false, false);
        if (killed) this.onEnemyKilled(e);
      });
      if (enemy.isDead) return;
      if (enemy.sprite.y > this.ABYSS_DEATH_Y) {
        const ex = enemy.sprite.x;
        const ey = Math.min(enemy.sprite.y, 580);
        if (enemy.killByAbyss()) {
          this.spawnWorldFloatText(ex, ey - 18, '💀 坠崖!', '#ff6b6b');
          this.onEnemyKilled(enemy);
        }
        return;
      }
      if (this.inputLocked) return;

      if (enemy.activeAttack && !enemy.activeAttack.hitPlayer) {
        if (Phaser.Geom.Intersects.RectangleToRectangle(this.player.sprite.getBounds(), enemy.activeAttack.rect)) {
          enemy.activeAttack.hitPlayer = true;
          const outcome = this.player.takeDamage(enemy.activeAttack.damage, enemy.activeAttack.sourceX, true);
          if (outcome === 'parried') {
            enemy.stagger(1450);
            this.triggerHitstop(90);
          }
        }
      }

      if (enemy.isCharging || enemy.type === 'drone') {
        if (Phaser.Geom.Intersects.RectangleToRectangle(this.player.sprite.getBounds(), enemy.sprite.getBounds())) {
          const outcome = this.player.takeDamage(enemy.contactDamage, enemy.sprite.x, true);
          if (outcome === 'parried') {
            enemy.stagger(1450);
            this.triggerHitstop(90);
          }
        }
      }
    });

    // Boss 触发与更新
    if (!this.bossTriggered && this.player.sprite.x > meta.bossTriggerX) {
      this.triggerBossFight();
    }
    this.boss.update(delta, this.player.sprite.x, this.player.sprite.y, this.inputLocked, this.player);
    if (this.boss.active && !this.boss.isDead && !this.inputLocked) {
      if (Phaser.Geom.Intersects.RectangleToRectangle(this.player.sprite.getBounds(), this.boss.sprite.getBounds())) {
        const outcome = this.player.takeDamage(
          this.boss.contactDamage,
          this.boss.sprite.x,
          this.boss.canParryContact
        );
        if (outcome === 'parried') {
          this.boss.stagger(1300);
          this.triggerHitstop(95);
        }
      }

      // 玩家弹幕命中 Boss 专属召唤物（过热矿核、冰晶棱镜、时间齿轮、滚石、共鸣火种）
      const interactables = this.boss.getInteractables();
      if (interactables.length > 0) {
        this.player.projectiles.children.each((projObj) => {
          const proj = projObj as Phaser.Physics.Arcade.Image;
          if (!proj.active) return true;
          const hitIds = (proj.getData('hitIds') as Set<string>) ?? new Set<string>();
          for (const item of interactables) {
            if (item.isDestroyed || !item.sprite.active || hitIds.has(item.id)) continue;
            if (Phaser.Geom.Intersects.RectangleToRectangle(proj.getBounds(), item.sprite.getBounds())) {
              hitIds.add(item.id);
              const dmg = (proj.getData('damage') as number) || 20;
              item.onHit(dmg, true, false);
              this.spawnDamageNumber(item.sprite.x, item.sprite.y - 22, dmg, true, false);
              this.spawnHitSparks(item.sprite.x, item.sprite.y);
              if (proj.getData('destroyOnHit') || !proj.getData('boomerang')) {
                proj.destroy();
                break;
              }
            }
          }
          return true;
        });

        // 触碰原初共鸣火种也可直接触发充能
        for (const item of interactables) {
          if (!item.isDestroyed && item.id.startsWith('resonance_') && item.sprite.active) {
            if (Phaser.Geom.Intersects.RectangleToRectangle(this.player.sprite.getBounds(), item.sprite.getBounds())) {
              item.onHit(1, false, false);
              eventBus.emit('ui:toast', '☀️ 吸收原初共鸣火种 · 大招能量 +30%！');
            }
          }
        }
      }
    }

    this.processMeleeHits();
    this.updateBowTraps();
    this.processInteractions();
  }

  private updateUpdrafts(): void {
    if (this.inputLocked || this.player.isDead) return;
    const pBounds = this.player.sprite.getBounds();
    const pBody = this.player.sprite.body as Phaser.Physics.Arcade.Body;
    for (const vent of this.updrafts) {
      if (Phaser.Geom.Intersects.RectangleToRectangle(pBounds, vent.rect)) {
        pBody.setVelocityY(Math.max(pBody.velocity.y - 46, -480));
        this.player.resetAirMobility();
      }
    }
  }

  private updateLowGravZones(): void {
    if (this.lowGravZones.length === 0 || this.player.isDead) {
      this.player.inLowGravity = false;
      return;
    }
    const pBounds = this.player.sprite.getBounds();
    let inside = false;
    for (const z of this.lowGravZones) {
      if (Phaser.Geom.Intersects.RectangleToRectangle(pBounds, z.rect)) {
        inside = true;
        break;
      }
    }
    this.player.inLowGravity = inside;
  }

  private updateWarpPortals(delta: number): void {
    this.warpCooldown = Math.max(0, this.warpCooldown - delta);
    if (this.warpCooldown > 0 || this.inputLocked || this.player.isDead || this.warpPortals.length === 0) return;

    const pBounds = this.player.sprite.getBounds();
    for (const portal of this.warpPortals) {
      if (Phaser.Geom.Intersects.RectangleToRectangle(pBounds, portal.rect)) {
        this.warpCooldown = 900;
        this.spawnHitSparks(this.player.sprite.x, this.player.sprite.y, 0x52e5ff);
        this.player.sprite.setPosition(portal.targetX, portal.targetY);
        this.player.resetAirMobility();
        audio.playWave();
        this.spawnHitSparks(portal.targetX, portal.targetY, 0xb5179e);
        this.cameras.main.flash(140, 120, 60, 220, false);
        break;
      }
    }
  }

  private updatePhasePlatforms(time: number): void {
    if (this.phasePlatforms.length === 0) return;
    const cycle = 2400;
    const activeGroup = Math.floor(time / cycle) % 2;
    const remaining = cycle - (time % cycle);
    const flickering = remaining < 450;

    for (const pp of this.phasePlatforms) {
      const isSolid = pp.group === activeGroup;
      const body = pp.sprite.body as Phaser.Physics.Arcade.StaticBody;
      body.enable = isSolid;
      if (isSolid) {
        pp.sprite.setAlpha(flickering ? 0.5 + 0.45 * Math.sin(time * 0.04) : 1);
      } else {
        pp.sprite.setAlpha(0.16);
      }
    }
  }

  private updateLaserTraps(time: number): void {
    const pBounds = this.player.sprite.getBounds();
    const laserDmg = 22 + Math.floor((this.chapter - 1) * 3);
    for (const trap of this.laserTraps) {
      const t = (time + trap.phaseMs) % trap.cycleMs;
      const warnStart = trap.cycleMs * 0.52;
      const fireStart = trap.cycleMs * 0.68;

      if (t >= fireStart) {
        trap.active = true;
        trap.beam.setAlpha(0.95).setTint(0xffffff);
        if (!this.inputLocked && !this.player.isDead && Phaser.Geom.Intersects.RectangleToRectangle(pBounds, trap.rect)) {
          this.player.takeDamage(laserDmg, trap.x, false);
        }
      } else if (t >= warnStart) {
        trap.active = false;
        trap.beam.setAlpha(0.28).setTint(0xff2a55);
      } else {
        trap.active = false;
        trap.beam.setAlpha(0);
      }
    }
  }

  private updateAmbushArena(): void {
    const arena = this.ambushArena;
    if (!arena || arena.cleared) return;

    if (!arena.triggered && this.player.sprite.x >= arena.triggerX) {
      arena.triggered = true;
      arena.wave = 1;
      [arena.leftGate, arena.rightGate].forEach((g) => {
        g.setAlpha(0.8);
        (g.body as Phaser.Physics.Arcade.StaticBody).enable = true;
        g.refreshBody();
        this.physics.add.collider(this.player.sprite, g);
      });
      audio.playBossSlam();
      eventBus.emit('ui:toast', '⚔️ 试炼封锁启动！击败第 1 波敌人！');
      this.spawnAmbushWave(arena, arena.wave1Specs);
      return;
    }

    if (arena.triggered) {
      const alive = arena.waveEnemies.filter((e) => !e.isDead);
      if (alive.length === 0) {
        if (arena.wave === 1) {
          arena.wave = 2;
          eventBus.emit('ui:toast', '🔥 第 2 波精英来袭！坚持住！');
          this.spawnAmbushWave(arena, arena.wave2Specs);
        } else if (arena.wave === 2 && arena.wave3Specs && arena.wave3Specs.length > 0) {
          arena.wave = 3;
          eventBus.emit('ui:toast', '⚡ 最终第 3 波原初守卫降临！');
          this.spawnAmbushWave(arena, arena.wave3Specs);
        } else {
          arena.cleared = true;
          [arena.leftGate, arena.rightGate].forEach((g) => {
            g.setAlpha(0);
            (g.body as Phaser.Physics.Arcade.StaticBody).enable = false;
          });
          const bonus = this.applyEmberBonus(60 + this.chapter * 18);
          this.saveData.embers += bonus;
          SaveManager.updateSession(this.saveData);
          this.player.healDirect(35);
          audio.playVictory();
          eventBus.emit('hud:embers', this.saveData.embers);
          eventBus.emit('ui:toast', `🏆 试炼封锁室通关！回复 +35 HP，获得 +${bonus} 余烬碎片！`);
          const choices = rollEchoChoices(this.player.activeEchoes, 3);
          this.time.delayedCall(380, () => {
            eventBus.emit('ui:echo_draft', { choices });
          });
        }
      }
    }
  }

  private spawnAmbushWave(arena: AmbushArena, specs: AmbushArena['wave1Specs']): void {
    arena.waveEnemies = [];
    specs.forEach((s) => {
      const ex = arena.minX + s.dx;
      const enemy = new Enemy(this, ex, s.y, s.type, 130, this.enemyBullets, Boolean(s.elite), this.chapter);
      this.enemies.push(enemy);
      arena.waveEnemies.push(enemy);
      this.bindEnemyColliders(enemy);
      this.spawnHitSparks(ex, s.y, 0xffbe0b);
    });
  }

  private activateDashCrystal(c: DashCrystal): void {
    c.active = false;
    c.sprite.setAlpha(0.18);
    this.player.resetAirMobility();
    this.player.triggerPogoBounce(-360);
    audio.playParry();
    this.spawnHitSparks(c.sprite.x, c.sprite.y);
    this.time.delayedCall(2800, () => {
      c.active = true;
      c.sprite.setAlpha(1);
    });
  }

  private triggerCrumble(ct: CrumbleTile): void {
    ct.triggered = true;
    const origX = ct.sprite.x;
    this.tweens.add({
      targets: ct.sprite,
      x: origX + 4,
      yoyo: true,
      repeat: 5,
      duration: 50,
      onComplete: () => {
        ct.sprite.setX(origX);
        ct.sprite.setAlpha(0.12);
        (ct.sprite.body as Phaser.Physics.Arcade.StaticBody).enable = false;
        this.time.delayedCall(2800, () => {
          ct.triggered = false;
          ct.sprite.setAlpha(1);
          (ct.sprite.body as Phaser.Physics.Arcade.StaticBody).enable = true;
        });
      },
    });
  }

  private updateMovingPlatforms(time: number): void {
    const t = time * 0.001;
    const pBody = this.player.sprite.body as Phaser.Physics.Arcade.Body;
    this.movingPlatforms.forEach((mp) => {
      const mBody = mp.sprite.body as Phaser.Physics.Arcade.Body;
      const targetX = mp.startX + Math.sin(t * mp.speed + mp.phase) * mp.rangeX;
      const targetY = mp.startY + Math.sin(t * mp.speed + mp.phase) * mp.rangeY;
      const vx = Math.cos(t * mp.speed + mp.phase) * mp.rangeX * mp.speed + (targetX - mp.sprite.x) * 4;
      const vy = Math.cos(t * mp.speed + mp.phase) * mp.rangeY * mp.speed + (targetY - mp.sprite.y) * 4;
      mBody.setVelocity(vx, vy);

      if (
        (pBody.blocked.down || pBody.touching.down) &&
        mBody.touching.up &&
        Math.abs(this.player.sprite.x - mp.sprite.x) < 60
      ) {
        pBody.x += vx * (this.game.loop.delta / 1000);
      }
    });
  }

  private processMeleeHits(): void {
    const slash = this.player.activeSlash;
    if (!slash) return;

    this.dashCrystals.forEach((c) => {
      if (c.active && Phaser.Geom.Intersects.RectangleToRectangle(slash.rect, c.sprite.getBounds())) {
        this.activateDashCrystal(c);
      }
    });

    this.enemyBullets.children.each((obj) => {
      const b = obj as Phaser.Physics.Arcade.Image;
      if (!b.active || b.getData('reflected')) return true;
      if (Phaser.Geom.Intersects.RectangleToRectangle(slash.rect, b.getBounds())) {
        this.spawnHitSparks(b.x, b.y);
        b.destroy();
      }
      return true;
    });

    if (slash.isDownSlash && !slash.hitIds.has('pogo_spike')) {
      this.spikes.children.each((obj) => {
        const s = obj as Phaser.Physics.Arcade.Image;
        if (Phaser.Geom.Intersects.RectangleToRectangle(slash.rect, s.getBounds())) {
          slash.hitIds.add('pogo_spike');
          this.player.triggerPogoBounce();
          this.spawnHitSparks(s.x, s.y - 6);
          return false;
        }
        return true;
      });
    }

    this.enemies.forEach((enemy) => {
      if (enemy.isDead || slash.hitIds.has(enemy.id)) return;
      if (Phaser.Geom.Intersects.RectangleToRectangle(slash.rect, enemy.sprite.getBounds())) {
        slash.hitIds.add(enemy.id);
        this.player.gainUlt(slash.ultGain);
        if (slash.lifesteal > 0) this.player.healDirect(slash.lifesteal);
        this.player.registerCombatHit(enemy.sprite.x, enemy.sprite.y);
        if (slash.isDownSlash) this.player.triggerPogoBounce();
        if (slash.appliesKatanaMark) enemy.markKatana();

        const prevHp = enemy.hp;
        let finalDmg = slash.damage;
        let finalCrit = slash.isCrit;
        let tipperFrost = false;
        if (slash.spearTipCheck) {
          const tipDist = Math.abs(enemy.sprite.x - slash.spearTipCheck.originX);
          if (tipDist >= slash.spearTipCheck.reach * 0.52) {
            if (!finalCrit) {
              finalDmg = Math.round(finalDmg * slash.spearTipCheck.critMult);
              finalCrit = true;
            }
            tipperFrost = true;
            this.spawnWorldFloatText(enemy.sprite.x, enemy.sprite.y - 46, '🎯 枪尖破绽!', '#52e5ff');
          }
        }
        finalDmg = this.applyExecutionBonus(finalDmg, enemy.hp, enemy.maxHp);
        const killed = enemy.takeDamage(
          finalDmg,
          slash.knockbackX,
          slash.heavy || finalCrit,
          this.player.sprite.x,
          slash.breaksShield,
          false,
          slash.knockbackY
        );
        const actualDmg = Math.max(1, prevHp - enemy.hp);
        this.spawnDamageNumber(enemy.sprite.x, enemy.sprite.y - 26, actualDmg, slash.heavy || finalCrit, finalCrit);
        if (!killed) {
          if (tipperFrost) this.applyElementToEnemy(enemy, 'frost', 3600);
          else if (slash.element) this.applyElementToEnemy(enemy, slash.element);
        }
        const atkTier = this.player.getAtkTier();
        const sparkTint = atkTier === 3 ? 0xffe066 : atkTier === 2 ? 0xc77dff : 0xffd166;
        this.spawnHitSparks(enemy.sprite.x, enemy.sprite.y, sparkTint);
        // 二阶/三阶淬刃觉醒：重击命中额外迸发余烬冲击环！
        if (atkTier >= 2 && slash.heavy) {
          const burst = this.add.circle(enemy.sprite.x, enemy.sprite.y, 12, sparkTint, 0.55).setDepth(14);
          this.tweens.add({ targets: burst, scale: atkTier === 3 ? 4.4 : 3.2, alpha: 0, duration: 200, onComplete: () => burst.destroy() });
          if (atkTier === 3) {
            const cross1 = this.add.line(0, 0, enemy.sprite.x - 28, enemy.sprite.y - 28, enemy.sprite.x + 28, enemy.sprite.y + 28, 0xffe066, 0.95).setOrigin(0).setDepth(15);
            const cross2 = this.add.line(0, 0, enemy.sprite.x + 28, enemy.sprite.y - 28, enemy.sprite.x - 28, enemy.sprite.y + 28, 0xfff3b0, 0.95).setOrigin(0).setDepth(15);
            cross1.setLineWidth(3);
            cross2.setLineWidth(3);
            this.tweens.add({ targets: [cross1, cross2], alpha: 0, duration: 180, onComplete: () => { cross1.destroy(); cross2.destroy(); } });
          }
        }
        this.triggerHitstop(slash.heavy ? 44 : 18);
        if (slash.heavy) this.cameras.main.shake(95, 0.006);
        if (killed) this.onEnemyKilled(enemy);
      }
    });

    if (this.boss.active && !this.boss.isDead) {
      // 玩家近战斩击命中 Boss 专属召唤物（支持下劈弹跳 Pogo！）
      this.boss.getInteractables().forEach((item) => {
        if (item.isDestroyed || !item.sprite.active || slash.hitIds.has(item.id)) return;
        if (Phaser.Geom.Intersects.RectangleToRectangle(slash.rect, item.sprite.getBounds())) {
          slash.hitIds.add(item.id);
          if (slash.isDownSlash && item.pogoable) {
            this.player.triggerPogoBounce();
          }
          item.onHit(slash.damage, slash.heavy, slash.isDownSlash);
          this.spawnDamageNumber(item.sprite.x, item.sprite.y - 24, slash.damage, slash.heavy, slash.isCrit);
          this.spawnHitSparks(item.sprite.x, item.sprite.y);
          this.triggerHitstop(22);
        }
      });
    }

    if (this.boss.active && !this.boss.isDead && !slash.hitIds.has(this.boss.id)) {
      if (Phaser.Geom.Intersects.RectangleToRectangle(slash.rect, this.boss.sprite.getBounds())) {
        slash.hitIds.add(this.boss.id);
        this.player.gainUlt(slash.ultGain + 2);
        if (slash.lifesteal > 0) this.player.healDirect(slash.lifesteal);
        this.player.registerCombatHit(this.boss.sprite.x, this.boss.sprite.y);
        if (slash.isDownSlash) this.player.triggerPogoBounce();
        let bossDmg = slash.damage;
        let bossCrit = slash.isCrit;
        if (slash.spearTipCheck) {
          const tipDist = Math.abs(this.boss.sprite.x - slash.spearTipCheck.originX);
          if (tipDist >= slash.spearTipCheck.reach * 0.52) {
            if (!bossCrit) {
              bossDmg = Math.round(bossDmg * slash.spearTipCheck.critMult);
              bossCrit = true;
            }
            this.spawnWorldFloatText(this.boss.sprite.x, this.boss.sprite.y - 74, '🎯 枪尖破绽!', '#52e5ff');
          }
        }
        bossDmg = this.applyExecutionBonus(bossDmg, this.boss.hp, this.boss.maxHp);
        this.boss.takeDamage(bossDmg, slash.heavy || bossCrit);
        if (slash.element) this.applyElementToBoss(slash.element);
        this.spawnDamageNumber(this.boss.sprite.x, this.boss.sprite.y - 54, bossDmg, slash.heavy || bossCrit, bossCrit);
        this.spawnHitSparks(this.boss.sprite.x, this.boss.sprite.y);
        this.triggerHitstop(slash.heavy ? 44 : 18);
        if (slash.heavy) this.cameras.main.shake(105, 0.006);
      }
    }
  }

  private updateBowTraps(): void {
    if (this.bowTraps.length === 0) return;
    this.bowTraps.forEach((trap) => {
      if (trap.triggered) return;
      const hitEnemy = this.enemies.find(
        (e) => !e.isDead && Phaser.Math.Distance.Between(trap.x, trap.y, e.sprite.x, e.sprite.y) < 58
      );
      const hitBoss =
        this.boss.active &&
        !this.boss.isDead &&
        Phaser.Math.Distance.Between(trap.x, trap.y, this.boss.sprite.x, this.boss.sprite.y) < 76;

      if (hitEnemy || hitBoss) {
        trap.triggered = true;
        trap.sprite.destroy();
        audio.playLightning();
        this.cameras.main.shake(110, 0.006);
        const ring = this.add.circle(trap.x, trap.y, 14, 0x52e5ff, 0.7).setDepth(14);
        this.tweens.add({ targets: ring, scale: 5.2, alpha: 0, duration: 240, onComplete: () => ring.destroy() });
        this.applyAoeDamage(trap.x, trap.y, 115, trap.damage, 'shock', 0x52e5ff);
        this.enemies.forEach((e) => {
          if (!e.isDead && Phaser.Math.Distance.Between(trap.x, trap.y, e.sprite.x, e.sprite.y) <= 115) {
            e.stagger(1200);
          }
        });
      }
    });
    this.bowTraps = this.bowTraps.filter((t) => !t.triggered);
  }

  private processInteractions(): void {
    if (this.inputLocked || this.player.isDead) {
      eventBus.emit('hud:interact_hint', '');
      return;
    }

    const px = this.player.sprite.x;
    const py = this.player.sprite.y;

    if (this.npcSprite && Phaser.Math.Distance.Between(px, py, this.npcSprite.x, this.npcSprite.y) < 72) {
      eventBus.emit('hud:interact_hint', '按 <kbd>G</kbd> 与引路人维拉交谈');
      if (Phaser.Input.Keyboard.JustDown(this.keyG)) {
        eventBus.emit('story:start', 'npc_vera');
      }
      return;
    }

    for (const bf of this.bonfires) {
      const distBf = Phaser.Math.Distance.Between(px, py, bf.x, bf.y);
      if (distBf < 95 && bf.x > this.checkpointX) {
        this.checkpointX = bf.x;
        this.checkpointY = bf.y - 40;
        this.savedAmbushCleared = Boolean(this.ambushArena?.cleared);
        this.savedEchoes = [...this.player.activeEchoes];
        SaveManager.commit(this.saveData);
        this.spawnHitSparks(bf.x, bf.y - 12, 0xffbe0b);
        eventBus.emit('ui:toast', '🔥 已点燃篝火并存档！按 G 可休整与强化');
      }
      if (distBf < 75) {
        eventBus.emit('hud:interact_hint', '按 <kbd>G</kbd> 在篝火存档休整并打开强化营地');
        if (Phaser.Input.Keyboard.JustDown(this.keyG)) {
          this.checkpointX = bf.x;
          this.checkpointY = bf.y - 40;
          this.player.refillAtBonfire();
          this.savedAmbushCleared = Boolean(this.ambushArena?.cleared);
          this.savedEchoes = [...this.player.activeEchoes];
          SaveManager.commit(this.saveData);
          eventBus.emit('ui:toast', '🔥 进度已存档！生命与回复瓶已补满');
          eventBus.emit('ui:open_camp', { combatLocked: false, reason: '', atBonfire: true });
        }
        return;
      }
    }

    for (const chest of this.chests) {
      if (!chest.opened && Phaser.Math.Distance.Between(px, py, chest.sprite.x, chest.sprite.y) < 64) {
        eventBus.emit('hud:interact_hint', '按 <kbd>G</kbd> 开启隐藏宝箱');
        if (Phaser.Input.Keyboard.JustDown(this.keyG)) {
          chest.opened = true;
          chest.sprite.setTexture('chest_open');
          this.saveData.storyFlags[chest.id] = true;
          const gain = this.applyEmberBonus(chest.reward);
          this.saveData.embers += gain;
          SaveManager.updateSession(this.saveData);
          audio.playVictory();
          eventBus.emit('hud:embers', this.saveData.embers);
          eventBus.emit('ui:toast', `开启隐藏宝箱！获得 +${gain} 余烬碎片`);
        }
        return;
      }
    }

    for (const tab of this.tablets) {
      if (Phaser.Math.Distance.Between(px, py, tab.sprite.x, tab.sprite.y) < 68) {
        eventBus.emit('hud:interact_hint', '按 <kbd>G</kbd> 阅读记忆石碑');
        if (Phaser.Input.Keyboard.JustDown(this.keyG)) {
          if (!this.saveData.storyFlags[tab.flag]) {
            this.saveData.storyFlags[tab.flag] = true;
            this.saveData.embers += this.applyEmberBonus(tab.reward);
            SaveManager.updateSession(this.saveData);
            eventBus.emit('hud:embers', this.saveData.embers);
          }
          eventBus.emit('story:start', tab.storyId);
        }
        return;
      }
    }

    eventBus.emit('hud:interact_hint', '');
  }

  private triggerBossFight(): void {
    const meta = CHAPTER_META[this.chapter];
    this.bossTriggered = true;
    this.bossGate.setAlpha(0.78);
    (this.bossGate.body as Phaser.Physics.Arcade.StaticBody).enable = true;
    this.bossGate.refreshBody();
    this.physics.add.collider(this.player.sprite, this.bossGate);
    audio.startBgm('boss');

    if (this.bossIntroSeen) {
      this.boss.activate();
      return;
    }
    this.bossIntroSeen = true;

    eventBus.emit('story:start', {
      id: meta.bossIntro,
      onComplete: () => {
        this.boss.activate();
      },
    });
  }

  private applyEmberBonus(base: number): number {
    let mult = 1 + this.player.getStyleBonusPct() / 100;
    if (this.player.hasRelic('greed_core')) mult += 0.35;
    return Math.round(base * mult);
  }

  private onEnemyKilled(enemy: Enemy): void {
    this.sessionKills++;
    this.saveData.kills++;
    const gain = this.applyEmberBonus(enemy.emberReward);
    this.saveData.embers += gain;
    SaveManager.updateSession(this.saveData);
    eventBus.emit('hud:embers', this.saveData.embers);

    if (this.player.hasRelic('vampiric_ember')) {
      this.player.healDirect(5);
    }

    if (enemy.isElite) {
      this.spawnWorldFloatText(enemy.sprite.x, enemy.sprite.y - 36, `👑 +${gain} 🔥`, '#ffe066');
      eventBus.emit('ui:toast', `👑 精英击破！获得 +${gain} 余烬碎片`);
    } else {
      this.spawnWorldFloatText(enemy.sprite.x, enemy.sprite.y - 32, `+${gain} 🔥`, '#ffb87a');
    }

    if (enemy.isElite || Math.random() < 0.14) {
      const orb = this.healthOrbs.create(enemy.sprite.x, enemy.sprite.y - 10, 'health_orb') as Phaser.Physics.Arcade.Image;
      orb.setDepth(10);
      const b = orb.body as Phaser.Physics.Arcade.Body;
      b.setBounce(0.45);
      b.setVelocity(Phaser.Math.Between(-70, 70), -220);
      this.time.delayedCall(9000, () => {
        if (orb.active) orb.destroy();
      });
    }
  }

  private triggerHitstop(ms: number): void {
    this.hitstopTimer = Math.max(this.hitstopTimer, ms);
  }

  private spawnWorldFloatText(x: number, y: number, label: string, color: string): void {
    const txt = this.add
      .text(x, y, label, {
        fontSize: '14px',
        fontStyle: 'bold',
        color,
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(21);
    this.tweens.add({
      targets: txt,
      y: y - 30,
      alpha: 0,
      duration: 680,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private spawnDamageNumber(x: number, y: number, dmg: number, heavy: boolean, isCrit = false): void {
    const label = isCrit ? `-${dmg} CRIT!` : `-${dmg}`;
    const txt = this.add
      .text(x + Phaser.Math.Between(-12, 12), y, label, {
        fontSize: isCrit ? '24px' : heavy ? '21px' : '16px',
        fontStyle: 'bold',
        color: isCrit ? '#ffe066' : heavy ? '#ff9f43' : '#ffffff',
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.tweens.add({
      targets: txt,
      y: y - 38,
      alpha: 0,
      duration: isCrit ? 720 : 580,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private spawnHitSparks(x: number, y: number, tint = 0xffd166): void {
    for (let i = 0; i < 6; i++) {
      const p = this.add.image(x, y, 'spark').setTint(tint).setDepth(14).setScale(0.7);
      this.tweens.add({
        targets: p,
        x: x + Phaser.Math.Between(-42, 42),
        y: y + Phaser.Math.Between(-42, 42),
        alpha: 0,
        scale: 0.15,
        duration: 240,
        onComplete: () => p.destroy(),
      });
    }
  }
}
