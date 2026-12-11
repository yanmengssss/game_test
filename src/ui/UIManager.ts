import { eventBus } from '../core/EventBus';
import { SaveData, SaveManager } from '../core/SaveManager';
import { audio } from '../core/AudioSynth';
import { DialogueChoice, DialogueLine, STORIES } from '../data/stories';
import { WEAPONS, WEAPON_ORDER, WeaponId } from '../data/weapons';
import { MAX_EQUIPPED_RELICS, RELICS } from '../data/relics';
import { EchoDef, EchoId, getEchoDef } from '../data/echoes';

interface StoryStartPayload {
  id: string;
  onComplete?: () => void;
}

type CampTab = 'stats' | 'weapons' | 'relics';

export class UIManager {
  private mainMenu = document.getElementById('main-menu')!;
  private btnStart = document.getElementById('btn-start-game')!;
  private chapterGrid = document.getElementById('chapter-grid')!;
  private btnContinue = document.getElementById('btn-continue-game')!;
  private btnControls = document.getElementById('btn-controls')!;
  private controlsPanel = document.getElementById('controls-panel')!;

  private hud = document.getElementById('hud')!;
  private hpGroup = document.getElementById('hud-hp-group')!;
  private hpText = document.getElementById('hud-hp-text')!;
  private hpTrail = document.getElementById('hud-hp-trail')!;
  private hpFill = document.getElementById('hud-hp-fill')!;
  private staminaText = document.getElementById('hud-stamina-text')!;
  private staminaFill = document.getElementById('hud-stamina-fill')!;
  private ultText = document.getElementById('hud-ult-text')!;
  private ultFill = document.getElementById('hud-ult-fill')!;
  private flasksEl = document.getElementById('hud-flasks')!;
  private flasksMaxEl = document.getElementById('hud-flasks-max')!;
  private parryPill = document.getElementById('hud-parry-pill')!;
  private parryCdEl = document.getElementById('hud-parry-cd')!;
  private embersEl = document.getElementById('hud-embers')!;
  private relicsEl = document.getElementById('hud-relics')!;
  private echoBarEl = document.getElementById('hud-echo-bar')!;
  private echoOverlay = document.getElementById('echo-overlay')!;
  private echoCardGrid = document.getElementById('echo-card-grid')!;
  private weaponActiveCard = document.getElementById('hud-weapon-active')!;
  private weaponTitleEl = document.getElementById('hud-weapon-title')!;
  private atkTierEl = document.getElementById('hud-atk-tier')!;
  private skillQPill = document.getElementById('hud-skill-q')!;
  private skillQNameEl = document.getElementById('hud-skill-q-name')!;
  private skillQCdEl = document.getElementById('hud-skill-q-cd')!;
  private skillWPill = document.getElementById('hud-skill-w')!;
  private skillWNameEl = document.getElementById('hud-skill-w-name')!;
  private skillWCdEl = document.getElementById('hud-skill-w-cd')!;
  private skillEPill = document.getElementById('hud-skill-e')!;
  private skillENameEl = document.getElementById('hud-skill-e-name')!;
  private skillECdEl = document.getElementById('hud-skill-e-cd')!;
  private skillRPill = document.getElementById('hud-skill-r')!;
  private skillRNameEl = document.getElementById('hud-skill-r-name')!;
  private skillRCdEl = document.getElementById('hud-skill-r-cd')!;
  private weaponBar = document.getElementById('hud-weapon-bar')!;
  private chapterNameEl = document.getElementById('hud-chapter-name')!;
  private progressEl = document.getElementById('hud-progress')!;
  private minimapEl = document.getElementById('hud-minimap')!;
  private interactHint = document.getElementById('interact-hint')!;
  private toastMsg = document.getElementById('toast-msg')!;
  private btnCampOpen = document.getElementById('btn-camp-open')!;
  private btnMute = document.getElementById('btn-mute')!;
  private comboBadge = document.getElementById('combo-badge')!;

  private bossHud = document.getElementById('boss-hud')!;
  private bossName = document.getElementById('boss-name')!;
  private bossPhaseTag = document.getElementById('boss-phase-tag')!;
  private bossHpFill = document.getElementById('boss-hp-fill')!;
  private bossBanner = document.getElementById('boss-banner')!;
  private bossBannerPortrait = document.getElementById('boss-banner-portrait')!;
  private bossBannerSpeaker = document.getElementById('boss-banner-speaker')!;
  private bossBannerText = document.getElementById('boss-banner-text')!;

  private dialogueBox = document.getElementById('dialogue-box')!;
  private dialoguePortrait = document.getElementById('dialogue-portrait')!;
  private dialogueSpeaker = document.getElementById('dialogue-speaker')!;
  private dialogueText = document.getElementById('dialogue-text')!;
  private dialogueChoices = document.getElementById('dialogue-choices')!;

  private campOverlay = document.getElementById('camp-overlay')!;
  private campLockBanner = document.getElementById('camp-lock-banner')!;
  private campEmberCount = document.getElementById('camp-ember-count')!;
  private campTabs = document.getElementById('camp-tabs')!;
  private campRelicSlots = document.getElementById('camp-relic-slots')!;
  private upgradeList = document.getElementById('upgrade-list')!;
  private btnCampResume = document.getElementById('btn-camp-resume')!;
  private btnCampRestart = document.getElementById('btn-camp-restart')!;
  private btnCampMenu = document.getElementById('btn-camp-menu')!;

  private resultOverlay = document.getElementById('result-overlay')!;
  private resultBadge = document.getElementById('result-badge')!;
  private resultTitle = document.getElementById('result-title')!;
  private resultDesc = document.getElementById('result-desc')!;
  private resultStats = document.getElementById('result-stats')!;
  private btnResultPrimary = document.getElementById('btn-result-primary')!;
  private btnResultMenu = document.getElementById('btn-result-menu')!;

  private activeLines: DialogueLine[] = [];
  private lineIndex = 0;
  private isTyping = false;
  private fullText = '';
  private typeTimer: number | null = null;
  private onStoryComplete: (() => void) | null = null;
  private toastTimer: number | null = null;
  private bossBannerTimer: number | null = null;
  private campOpen = false;
  private campCombatLocked = false;
  private campLockReason = '';
  private campAtBonfire = false;
  private activeCampTab: CampTab = 'stats';
  private inGame = false;
  private pendingNextChapter: number | null = null;
  private respawnOnDefeat = false;
  private confirmResetArmed = false;
  private confirmResetTimer: number | null = null;
  private activeEchoDraft: EchoDef[] | null = null;
  private lastHp = 100;
  private lastCombo = 0;
  private wasCoolingQ = false;
  private wasCoolingW = false;
  private wasCoolingE = false;
  private wasUltReady = false;
  private lastUpgradedIdx = -1;

  private onStartGameCallback: (chapter: number) => void;

  constructor(onStartGame: (chapter: number) => void) {
    this.onStartGameCallback = onStartGame;
    this.bindMenuButtons();
    this.bindDialogueInputs();
    this.bindEvents();
    this.refreshMainMenu();
  }

  private refreshMainMenu(): void {
    const save = SaveManager.load();
    if (SaveManager.hasSave()) {
      this.btnContinue.classList.remove('hidden');
    } else {
      this.btnContinue.classList.add('hidden');
    }
    const maxUnlocked = Math.min(8, save.chapterCleared + 1);
    this.chapterGrid.querySelectorAll<HTMLButtonElement>('.chapter-btn').forEach((btn) => {
      const ch = Number(btn.dataset.chapter) || 1;
      btn.classList.toggle('cleared', ch <= save.chapterCleared);
      btn.classList.toggle('locked', ch > maxUnlocked);
    });
    this.disarmResetConfirm();
  }

  private disarmResetConfirm(): void {
    this.confirmResetArmed = false;
    if (this.confirmResetTimer) {
      window.clearTimeout(this.confirmResetTimer);
      this.confirmResetTimer = null;
    }
    this.btnStart.classList.remove('confirm-danger');
    this.btnStart.textContent = '新旅途（重置存档 · 第一章）';
  }

  private bindMenuButtons(): void {
    this.btnStart.addEventListener('click', () => {
      if (SaveManager.hasSave() && !this.confirmResetArmed) {
        this.confirmResetArmed = true;
        this.btnStart.classList.add('confirm-danger');
        this.btnStart.textContent = '⚠️ 确认清空存档？再次点击重置';
        if (this.confirmResetTimer) window.clearTimeout(this.confirmResetTimer);
        this.confirmResetTimer = window.setTimeout(() => this.disarmResetConfirm(), 3500);
        return;
      }
      this.disarmResetConfirm();
      SaveManager.reset();
      this.enterGame(1);
    });

    this.chapterGrid.querySelectorAll<HTMLButtonElement>('.chapter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = Number(btn.dataset.chapter) || 1;
        const save = SaveManager.load();
        if (ch > save.chapterCleared + 1) {
          btn.title = `请先通关第 ${ch - 1} 章以解锁`;
          this.triggerAnim(btn, 'hp-shake');
          return;
        }
        this.enterGame(ch);
      });
    });

    this.btnContinue.addEventListener('click', () => {
      const save = SaveManager.load();
      this.enterGame(save.currentChapter || 1);
    });

    this.btnControls.addEventListener('click', () => {
      this.controlsPanel.classList.toggle('hidden');
    });

    this.btnCampOpen.addEventListener('click', () => {
      if (this.inGame && this.dialogueBox.classList.contains('hidden')) {
        eventBus.emit('game:request_toggle_camp');
      }
    });

    this.campTabs.querySelectorAll<HTMLButtonElement>('.camp-tab').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        this.activeCampTab = (tabBtn.dataset.tab as CampTab) || 'stats';
        this.campTabs.querySelectorAll('.camp-tab').forEach((b) => b.classList.remove('active'));
        tabBtn.classList.add('active');
        this.renderCampContent();
      });
    });

    this.btnMute.addEventListener('click', () => {
      const muted = audio.toggleMute();
      this.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    this.btnCampResume.addEventListener('click', () => this.closeCamp());
    this.btnCampRestart.addEventListener('click', () => {
      this.closeCamp();
      eventBus.emit('game:restart_level');
    });
    this.btnCampMenu.addEventListener('click', () => {
      this.closeCamp();
      this.returnToMenu();
    });

    this.btnResultPrimary.addEventListener('click', () => {
      this.resultOverlay.classList.add('hidden');
      if (this.pendingNextChapter !== null) {
        const target = this.pendingNextChapter;
        this.pendingNextChapter = null;
        eventBus.emit('game:load_chapter', target);
      } else if (this.respawnOnDefeat) {
        this.respawnOnDefeat = false;
        eventBus.emit('game:respawn_checkpoint');
      } else {
        eventBus.emit('game:restart_level');
      }
    });

    this.btnResultMenu.addEventListener('click', () => {
      this.resultOverlay.classList.add('hidden');
      this.returnToMenu();
    });
  }

  private enterGame(chapter: number): void {
    this.inGame = true;
    this.mainMenu.classList.add('hidden');
    this.hud.classList.remove('hidden');
    this.onStartGameCallback(chapter);
  }

  private returnToMenu(): void {
    this.inGame = false;
    this.hud.classList.add('hidden');
    this.dialogueBox.classList.add('hidden');
    this.bossBanner.classList.add('hidden');
    this.echoOverlay.classList.add('hidden');
    this.activeEchoDraft = null;
    this.mainMenu.classList.remove('hidden');
    audio.stopBgm();
    this.refreshMainMenu();
    eventBus.emit('game:lock_input', true);
  }

  private bindEvents(): void {
    eventBus.on(
      'hud:player',
      (p: {
        hp: number;
        maxHp: number;
        stamina: number;
        maxStamina: number;
        ultEnergy: number;
        flasks: number;
        maxFlasks: number;
        parryCd: number;
        weaponId: WeaponId;
        weaponName: string;
        weaponIcon: string;
        weaponLevel: number;
        atkTier?: 0 | 1 | 2 | 3;
        qName: string;
        qCd: number;
        wName: string;
        wCd: number;
        eName: string;
        eCd: number;
        rName: string;
        unlockedWeapons: WeaponId[];
        weaponReadyCount?: Record<WeaponId, number>;
        weaponSwitchCd?: number;
        relicCount: number;
        activeEchoes?: EchoId[];
      }) => {
        const hpPct = Math.max(0, (p.hp / p.maxHp) * 100);
        this.hpText.textContent = `${p.hp} / ${p.maxHp}`;
        this.hpFill.style.width = `${hpPct}%`;
        this.hpTrail.style.width = `${hpPct}%`;
        this.hpGroup.classList.toggle('hp-low', hpPct > 0 && hpPct < 30);
        if (p.hp < this.lastHp) {
          this.triggerAnim(this.hpGroup, 'hp-shake');
        }
        this.lastHp = p.hp;

        const stamPct = Math.max(0, (p.stamina / p.maxStamina) * 100);
        this.staminaText.textContent = `${p.stamina} / ${p.maxStamina}`;
        this.staminaFill.style.width = `${stamPct}%`;
        this.staminaFill.classList.toggle('low', stamPct < 30);

        const ultReady = p.ultEnergy >= 100;
        this.ultText.textContent = ultReady ? '已就绪 [R]!' : `${p.ultEnergy}%`;
        this.ultFill.style.width = `${Math.max(0, Math.min(100, p.ultEnergy))}%`;
        this.ultFill.classList.toggle('ready', ultReady);
        if (ultReady && !this.wasUltReady) {
          this.triggerAnim(this.skillRPill, 'skill-ready-flash');
        }
        this.wasUltReady = ultReady;

        this.flasksEl.textContent = String(p.flasks);
        this.flasksMaxEl.textContent = String(p.maxFlasks);
        this.parryCdEl.textContent = p.parryCd > 0 ? `${(p.parryCd / 1000).toFixed(1)}s` : '就绪';
        this.parryPill.classList.toggle('cooling', p.parryCd > 0);
        this.relicsEl.textContent = String(p.relicCount);

        this.weaponTitleEl.textContent = `${p.weaponIcon} ${p.weaponName} Lv.${p.weaponLevel}`;
        const tier = p.atkTier ?? 0;
        const tierLabels = ['灰烬', '🔥一阶·炽燃', '⚡二阶·雷火', '☀️三阶·圣焰'];
        this.atkTierEl.textContent = tierLabels[tier];
        this.atkTierEl.className = `aw-tier-badge${tier > 0 ? ` tier-${tier}` : ''}`;
        this.weaponActiveCard.classList.toggle('tier-2', tier === 2);
        this.weaponActiveCard.classList.toggle('tier-3', tier === 3);

        this.skillQNameEl.textContent = p.qName;
        this.skillQCdEl.textContent = p.qCd > 0 ? `${(p.qCd / 1000).toFixed(1)}s` : '就绪';
        this.skillQPill.classList.toggle('cooling', p.qCd > 0);
        if (this.wasCoolingQ && p.qCd <= 0) this.triggerAnim(this.skillQPill, 'skill-ready-flash');
        this.wasCoolingQ = p.qCd > 0;

        this.skillWNameEl.textContent = p.wName;
        this.skillWCdEl.textContent = p.wCd > 0 ? `${(p.wCd / 1000).toFixed(1)}s` : '就绪';
        this.skillWPill.classList.toggle('cooling', p.wCd > 0);
        if (this.wasCoolingW && p.wCd <= 0) this.triggerAnim(this.skillWPill, 'skill-ready-flash');
        this.wasCoolingW = p.wCd > 0;

        this.skillENameEl.textContent = p.eName;
        this.skillECdEl.textContent = p.eCd > 0 ? `${(p.eCd / 1000).toFixed(1)}s` : '就绪';
        this.skillEPill.classList.toggle('cooling', p.eCd > 0);
        if (this.wasCoolingE && p.eCd <= 0) this.triggerAnim(this.skillEPill, 'skill-ready-flash');
        this.wasCoolingE = p.eCd > 0;

        this.skillRNameEl.textContent = p.rName;
        this.skillRCdEl.textContent = ultReady ? '就绪!' : `${p.ultEnergy}%`;
        this.skillRPill.classList.toggle('ready', ultReady);
        this.skillRPill.classList.toggle('cooling', !ultReady);

        this.renderWeaponBar(p.weaponId, p.unlockedWeapons, p.weaponReadyCount, p.weaponSwitchCd ?? 0);
        this.renderEchoBar(p.activeEchoes ?? []);
      }
    );

    eventBus.on('hud:embers', (embers: number) => {
      this.embersEl.textContent = String(embers);
      this.campEmberCount.textContent = String(embers);
      this.triggerAnim(this.embersEl, 'ember-pulse');
      this.triggerAnim(this.campEmberCount, 'ember-pulse');
    });

    eventBus.on('hud:chapter', (title: string) => {
      this.chapterNameEl.textContent = title;
    });

    eventBus.on('hud:progress', (pct: number) => {
      this.progressEl.textContent = `探索 ${pct}%`;
    });

    eventBus.on(
      'hud:minimap',
      (m: {
        worldW: number;
        playerX: number;
        bonfires: number[];
        chests: number[];
        enemies: Array<{ x: number; elite: boolean }>;
        ambushX: number | null;
        bossX: number;
      }) => {
        const pct = (x: number) => `${Math.max(1, Math.min(99, (x / m.worldW) * 100)).toFixed(1)}%`;
        const parts: string[] = [];
        m.enemies.forEach((e) => {
          parts.push(`<span class="mm-dot ${e.elite ? 'mm-elite' : 'mm-enemy'}" style="left:${pct(e.x)}"></span>`);
        });
        m.chests.forEach((cx) => {
          parts.push(`<span class="mm-dot mm-chest" style="left:${pct(cx)}"></span>`);
        });
        m.bonfires.forEach((bx) => {
          parts.push(`<span class="mm-dot mm-bonfire" style="left:${pct(bx)}"></span>`);
        });
        if (m.ambushX !== null) {
          parts.push(`<span class="mm-dot mm-ambush" style="left:${pct(m.ambushX)}"></span>`);
        }
        parts.push(`<span class="mm-dot mm-boss" style="left:${pct(m.bossX)}"></span>`);
        parts.push(`<span class="mm-dot mm-player" style="left:${pct(m.playerX)}"></span>`);
        this.minimapEl.innerHTML = parts.join('');
      }
    );

    eventBus.on('hud:combo', (payload: number | { combo: number; rank: string; bonusPct: number }) => {
      const combo = typeof payload === 'number' ? payload : payload.combo;
      const rank = typeof payload === 'number' ? 'C' : payload.rank;
      const bonus = typeof payload === 'number' ? Math.min(25, Math.round(combo * 2.5)) : payload.bonusPct;
      if (combo <= 1) {
        this.comboBadge.classList.add('hidden');
      } else {
        this.comboBadge.textContent = `${rank} · ${combo} HIT · 余烬+${bonus}%`;
        this.comboBadge.classList.remove('hidden');
        if (combo > this.lastCombo) this.triggerAnim(this.comboBadge, 'combo-pop');
      }
      this.lastCombo = combo;
    });

    eventBus.on(
      'hud:boss',
      (b: { visible: boolean; name: string; hp: number; maxHp: number; phase: number; phaseLabel?: string }) => {
        if (!b.visible) {
          this.bossHud.classList.add('hidden');
          return;
        }
        this.bossHud.classList.remove('hidden');
        this.bossName.textContent = b.name;
        this.bossPhaseTag.textContent =
          b.phaseLabel ?? (b.phase === 2 ? '第二阶段 · 过载狂暴' : '第一阶段');
        this.bossHpFill.style.width = `${Math.max(0, (b.hp / b.maxHp) * 100)}%`;
      }
    );

    eventBus.on('hud:interact_hint', (html: string) => {
      if (!html) {
        this.interactHint.classList.add('hidden');
      } else {
        this.interactHint.innerHTML = html;
        this.interactHint.classList.remove('hidden');
      }
    });

    eventBus.on('ui:toast', (msg: string) => {
      this.toastMsg.textContent = msg;
      this.toastMsg.classList.remove('hidden');
      if (this.toastTimer) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.toastMsg.classList.add('hidden');
      }, 2400);
    });

    eventBus.on('ui:boss_banner', (b: { portrait: string; speaker: string; text: string }) => {
      this.bossBannerPortrait.textContent = b.portrait;
      this.bossBannerSpeaker.textContent = b.speaker;
      this.bossBannerText.textContent = b.text;
      this.bossBanner.classList.remove('hidden');
      if (this.bossBannerTimer) window.clearTimeout(this.bossBannerTimer);
      this.bossBannerTimer = window.setTimeout(() => {
        this.bossBanner.classList.add('hidden');
      }, 3200);
    });

    eventBus.on('ui:echo_draft', (payload: { choices: EchoDef[] }) => {
      if (!this.inGame || !payload.choices || payload.choices.length === 0) return;
      this.openEchoDraft(payload.choices);
    });

    eventBus.on('story:start', (payload: string | StoryStartPayload) => {
      const id = typeof payload === 'string' ? payload : payload.id;
      const onComplete = typeof payload === 'string' ? null : payload.onComplete ?? null;
      this.startStory(id, onComplete);
    });

    eventBus.on('ui:toggle_camp', (ctx?: { combatLocked?: boolean; reason?: string; atBonfire?: boolean }) => {
      if (!this.inGame || !this.dialogueBox.classList.contains('hidden')) return;
      this.campCombatLocked = Boolean(ctx?.combatLocked);
      this.campLockReason = ctx?.reason ?? '';
      this.campAtBonfire = Boolean(ctx?.atBonfire);
      this.toggleCamp();
    });

    eventBus.on('ui:open_camp', (ctx?: { combatLocked?: boolean; reason?: string; atBonfire?: boolean }) => {
      if (!this.inGame) return;
      this.campCombatLocked = Boolean(ctx?.combatLocked);
      this.campLockReason = ctx?.reason ?? '';
      this.campAtBonfire = Boolean(ctx?.atBonfire);
      this.openCamp();
    });

    eventBus.on('game:defeat', (stats: { chapter?: number; kills: number; embers: number; hasCheckpoint?: boolean }) => {
      this.pendingNextChapter = null;
      this.respawnOnDefeat = Boolean(stats.hasCheckpoint);
      this.resultBadge.textContent = 'DEFEATED';
      this.resultTitle.textContent = '余烬暂时熄灭';
      this.resultDesc.textContent = stats.hasCheckpoint
        ? '死亡不会保留未存档期间的资源与强化，已恢复至最近篝火的存档状态。点击下方即可从该篝火继续挑战！'
        : '死亡不会保留未存档期间的资源与强化，已恢复至本章起点时的存档状态。抵达篝火即可保存进度！';
      this.resultStats.innerHTML = `<span>⚔️ 本次击杀：${stats.kills}</span><span>🔥 存档余烬：${stats.embers}</span>`;
      this.btnResultPrimary.textContent = stats.hasCheckpoint
        ? '🔥 从最近篝火复活'
        : `重新挑战第 ${stats.chapter ?? 1} 章`;
      this.resultOverlay.classList.remove('hidden');
    });

    eventBus.on('game:victory', (stats: { chapter?: number; kills: number; embers: number }) => {
      const ch = stats.chapter ?? 1;
      const nextNames: Record<number, string> = {
        2: '前往第二章：钟楼废墟',
        3: '前往第三章：熔炉深渊',
        4: '前往第四章：星穹回廊',
        5: '前往第五章：余烬王座',
        6: '前往第六章：寒霜冰窟',
        7: '前往第七章：虚空裂隙',
        8: '前往第八章：原初炉心殿',
      };
      if (ch < 8) {
        this.pendingNextChapter = ch + 1;
        this.resultBadge.textContent = `CHAPTER ${ch} CLEARED`;
        this.resultTitle.textContent = `第 ${ch} 章通关！`;
        this.resultDesc.textContent = '记忆残片已融入炉核，通往下一重遗迹的道路已经开启。';
        this.btnResultPrimary.textContent = nextNames[ch + 1];
      } else {
        this.pendingNextChapter = null;
        this.resultBadge.textContent = 'ALL 8 CHAPTERS CLEARED';
        this.resultTitle.textContent = '全八章真结局达成！';
        this.resultDesc.textContent = '你跨越八重巨型遗迹，击败了原初炉心·终焉化身，为浮空城迎来永恒黎明。感谢游玩《余烬回响》！';
        this.btnResultPrimary.textContent = '再战原初炉心殿';
      }
      this.resultStats.innerHTML = `<span>⚔️ 击败敌人：${stats.kills}</span><span>🔥 总计余烬：${stats.embers}</span>`;
      this.resultOverlay.classList.remove('hidden');
    });
  }

  private renderEchoBar(echoIds: EchoId[]): void {
    this.echoBarEl.innerHTML = '';
    echoIds.forEach((id) => {
      const def = getEchoDef(id);
      if (!def) return;
      const pill = document.createElement('div');
      pill.className = 'hud-echo-pill';
      pill.title = `${def.name}（${def.tag}）：${def.desc}`;
      pill.style.borderColor = def.color;
      pill.innerHTML = `<span>${def.icon}</span><span>${def.name}</span>`;
      this.echoBarEl.appendChild(pill);
    });
  }

  private openEchoDraft(choices: EchoDef[]): void {
    this.activeEchoDraft = choices;
    eventBus.emit('game:lock_input', true);
    this.echoCardGrid.innerHTML = '';
    choices.forEach((echo, idx) => {
      const card = document.createElement('button');
      card.className = 'echo-card';
      card.innerHTML = `
        <div class="echo-card-top">
          <span class="echo-card-icon">${echo.icon}</span>
          <span class="echo-card-tag" style="color:${echo.color};border-color:${echo.color}">${echo.tag}</span>
        </div>
        <div class="echo-card-name">${echo.name}</div>
        <div class="echo-card-desc">${echo.desc}</div>
        <div class="echo-card-key">点击或按 <kbd>${idx + 1}</kbd> 汲取残响</div>
      `;
      card.addEventListener('click', () => this.pickEchoChoice(echo));
      this.echoCardGrid.appendChild(card);
    });
    this.echoOverlay.classList.remove('hidden');
  }

  private pickEchoChoice(echo: EchoDef): void {
    if (!this.activeEchoDraft) return;
    this.activeEchoDraft = null;
    this.echoOverlay.classList.add('hidden');
    eventBus.emit('player:select_echo', echo.id);
    eventBus.emit('ui:toast', `✨ 汲取单局残响：${echo.icon} ${echo.name}`);
    eventBus.emit('game:lock_input', false);
  }

  private renderWeaponBar(
    equipped: WeaponId,
    unlocked: WeaponId[],
    readyCount?: Record<WeaponId, number>,
    switchCd = 0
  ): void {
    this.weaponBar.innerHTML = '';
    const isSwitchingCd = switchCd > 0;
    WEAPON_ORDER.forEach((id, idx) => {
      const def = WEAPONS[id];
      const isUnlocked = unlocked.includes(id);
      const isActive = equipped === id;
      const ready = readyCount?.[id] ?? 3;
      const dots = isUnlocked
        ? `<span class="weapon-cd-dots" title="就绪技能数：${ready}/3">${[0, 1, 2]
            .map((i) => `<i class="weapon-cd-dot${i < ready ? ' ready' : ''}"></i>`)
            .join('')}</span>`
        : '';
      const btn = document.createElement('button');
      btn.className = `weapon-slot${isActive ? ' active' : ''}${isUnlocked ? '' : ' locked'}${!isActive && isUnlocked && isSwitchingCd ? ' cooling' : ''}`;
      btn.title = `${def.name}（独立冷却）· Q:${def.skillQ.name} / W:${def.skillW.name} / E:${def.skillE.name} / R:${def.ultR.name}`;
      const shortName = def.name.slice(-2);
      const cdLabel = !isActive && isUnlocked && isSwitchingCd ? `<em>${(switchCd / 1000).toFixed(1)}s</em>` : '';
      btn.innerHTML = `<small>${idx + 1}</small>${def.icon}<span>${shortName}</span>${cdLabel || dots}`;
      btn.addEventListener('click', () => {
        if (!isUnlocked) {
          eventBus.emit('ui:toast', `按 Esc 在武器库解锁「${def.name}」`);
          return;
        }
        if (isSwitchingCd && !isActive) {
          eventBus.emit('ui:toast', `切武冷却中（${(switchCd / 1000).toFixed(1)}s）`);
          return;
        }
        const save = SaveManager.load();
        save.equippedWeapon = id;
        SaveManager.updateSession(save);
        audio.playWeaponSwitch();
        eventBus.emit('save:updated', save);
      });
      this.weaponBar.appendChild(btn);
    });
  }

  private bindDialogueInputs(): void {
    this.dialogueBox.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).classList.contains('choice-btn')) return;
      this.advanceDialogue();
    });

    window.addEventListener('keydown', (e) => {
      if (this.activeEchoDraft && !this.echoOverlay.classList.contains('hidden')) {
        const idx = e.code === 'Digit1' ? 0 : e.code === 'Digit2' ? 1 : e.code === 'Digit3' ? 2 : -1;
        if (idx >= 0 && this.activeEchoDraft[idx]) {
          e.preventDefault();
          this.pickEchoChoice(this.activeEchoDraft[idx]);
        }
        return;
      }
      if (this.dialogueBox.classList.contains('hidden')) return;
      if (e.code === 'KeyG' || e.code === 'Space' || e.code === 'Enter') {
        if (!this.dialogueChoices.classList.contains('hidden')) return;
        e.preventDefault();
        this.advanceDialogue();
      }
    });
  }

  private startStory(id: string, onComplete: (() => void) | null): void {
    const script = STORIES[id];
    if (!script) {
      onComplete?.();
      return;
    }
    this.activeLines = [...script.lines];
    this.lineIndex = 0;
    this.onStoryComplete = onComplete;
    eventBus.emit('game:lock_input', true);
    this.dialogueBox.classList.remove('hidden');
    this.renderCurrentLine();
  }

  private renderCurrentLine(): void {
    const line = this.activeLines[this.lineIndex];
    if (!line) {
      this.finishStory();
      return;
    }

    this.dialogueSpeaker.textContent = line.speaker;
    this.dialoguePortrait.textContent = line.portrait;
    this.dialogueChoices.innerHTML = '';
    this.dialogueChoices.classList.add('hidden');
    this.fullText = line.text;
    this.dialogueText.textContent = '';
    this.isTyping = true;

    let idx = 0;
    if (this.typeTimer) window.clearInterval(this.typeTimer);
    this.typeTimer = window.setInterval(() => {
      idx++;
      this.dialogueText.textContent = this.fullText.slice(0, idx);
      if (idx % 3 === 0) audio.playDialogueBlip();
      if (idx >= this.fullText.length) {
        this.stopTyping();
        this.maybeShowChoices(line);
      }
    }, 22);
  }

  private stopTyping(): void {
    if (this.typeTimer) {
      window.clearInterval(this.typeTimer);
      this.typeTimer = null;
    }
    this.isTyping = false;
    this.dialogueText.textContent = this.fullText;
  }

  private maybeShowChoices(line: DialogueLine): void {
    if (!line.choices || line.choices.length === 0) return;
    this.dialogueChoices.innerHTML = '';
    line.choices.forEach((choice) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.textContent = choice.label;
      btn.addEventListener('click', () => this.selectChoice(choice));
      this.dialogueChoices.appendChild(btn);
    });
    this.dialogueChoices.classList.remove('hidden');
  }

  private selectChoice(choice: DialogueChoice): void {
    const save = SaveManager.load();
    if (choice.flag && !save.storyFlags[choice.flag]) {
      save.storyFlags[choice.flag] = true;
      if (choice.rewardEmbers) {
        save.embers += choice.rewardEmbers;
      }
      SaveManager.updateSession(save);
      eventBus.emit('save:updated', save);
    }

    this.dialogueChoices.classList.add('hidden');
    this.activeLines.splice(this.lineIndex + 1, 0, {
      speaker: choice.replySpeaker ?? '引路人 · 维拉',
      portrait: choice.replyPortrait ?? '🕯️',
      text: choice.replyText,
    });
    this.lineIndex++;
    this.renderCurrentLine();
  }

  private advanceDialogue(): void {
    if (this.isTyping) {
      this.stopTyping();
      this.maybeShowChoices(this.activeLines[this.lineIndex]);
      return;
    }
    if (!this.dialogueChoices.classList.contains('hidden')) return;
    this.lineIndex++;
    this.renderCurrentLine();
  }

  private finishStory(): void {
    this.dialogueBox.classList.add('hidden');
    eventBus.emit('game:lock_input', false);
    const cb = this.onStoryComplete;
    this.onStoryComplete = null;
    cb?.();
  }

  private toggleCamp(): void {
    if (this.campOpen) this.closeCamp();
    else this.openCamp();
  }

  private openCamp(): void {
    this.campOpen = true;
    eventBus.emit('game:lock_input', true);
    this.renderCampContent();
    this.campOverlay.classList.remove('hidden');
  }

  private closeCamp(): void {
    this.campOpen = false;
    this.campOverlay.classList.add('hidden');
    eventBus.emit('game:lock_input', false);
  }

  private persistCampSave(data: SaveData): void {
    if (this.campAtBonfire) {
      SaveManager.commit(data);
    } else {
      SaveManager.updateSession(data);
    }
  }

  private renderCampContent(): void {
    const save = SaveManager.load();
    this.campEmberCount.textContent = String(save.embers);
    this.campRelicSlots.textContent = `${save.equippedRelics.length}/${MAX_EQUIPPED_RELICS}`;

    if (this.campCombatLocked) {
      this.campLockBanner.textContent = `🔒 ${this.campLockReason || '激战中无法强化构筑，请前往篝火处整备'}`;
      this.campLockBanner.classList.remove('hidden');
    } else {
      this.campLockBanner.classList.add('hidden');
    }

    if (this.activeCampTab === 'stats') {
      this.renderStatsTab(save);
    } else if (this.activeCampTab === 'weapons') {
      this.renderWeaponsTab(save);
    } else {
      this.renderRelicsTab(save);
    }

    if (this.campCombatLocked) {
      this.upgradeList.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
        b.disabled = true;
      });
    }
  }

  private renderStatsTab(save: SaveData): void {
    const items: Array<{
      title: string;
      levelText: string;
      desc: string;
      cost: number;
      maxed: boolean;
      buy: (s: SaveData) => void;
    }> = [
      {
        title: '炉心装甲（最大生命）',
        levelText: `Lv.${save.hpLevel} / 8`,
        desc: '每级 +15 最大生命值（最高 220），保持紧凑生死博弈。',
        cost: 20 + save.hpLevel * 22 + save.hpLevel * save.hpLevel * 6,
        maxed: save.hpLevel >= 8,
        buy: (s) => { s.hpLevel++; },
      },
      {
        title: '余烬淬刃（基础攻击）',
        levelText: `Lv.${save.atkLevel} / 8`,
        desc: '每级 +2 基础攻击力（最高 28），稳步提升所有武器与技能伤害。',
        cost: 25 + save.atkLevel * 24 + save.atkLevel * save.atkLevel * 7,
        maxed: save.atkLevel >= 8,
        buy: (s) => { s.atkLevel++; },
      },
      {
        title: '暴击核心（暴击率/爆伤）',
        levelText: `Lv.${save.critLevel} / 5`,
        desc: '每级 +4% 暴击率与 +5% 暴击伤害倍率。',
        cost: 25 + save.critLevel * 25 + save.critLevel * save.critLevel * 8,
        maxed: save.critLevel >= 5,
        buy: (s) => { s.critLevel++; },
      },
      {
        title: '大招充能（能量获取）',
        levelText: `Lv.${save.energyLevel} / 5`,
        desc: '每级提升 [R] 终极大招能量充能速度 +10%。',
        cost: 20 + save.energyLevel * 22 + save.energyLevel * save.energyLevel * 6,
        maxed: save.energyLevel >= 5,
        buy: (s) => { s.energyLevel++; },
      },
      {
        title: '疾风推进（移速与体力）',
        levelText: `Lv.${save.speedLevel} / 5`,
        desc: '每级 +8 体力上限、加快体力回复并缩短冲刺冷却。',
        cost: 22 + save.speedLevel * 22 + save.speedLevel * save.speedLevel * 6,
        maxed: save.speedLevel >= 5,
        buy: (s) => { s.speedLevel++; },
      },
      {
        title: '余烬回复瓶（容量与效用）',
        levelText: `Lv.${save.flaskLevel} / 3`,
        desc: '每级 +1 回复瓶上限（最高 5 瓶），单次回复比例 +4%。',
        cost: 35 + save.flaskLevel * 35 + save.flaskLevel * save.flaskLevel * 15,
        maxed: save.flaskLevel >= 3,
        buy: (s) => { s.flaskLevel++; },
      },
      {
        title: '终极威能（大招强化）',
        levelText: `Lv.${save.overdriveLevel} / 5`,
        desc: '每级提升 [R] 终极大招伤害 +8% 并加速大招充能 +10%。',
        cost: 28 + save.overdriveLevel * 26 + save.overdriveLevel * save.overdriveLevel * 8,
        maxed: save.overdriveLevel >= 5,
        buy: (s) => { s.overdriveLevel++; },
      },
      {
        title: '空中喷射（二段跳）',
        levelText: save.doubleJumpUnlocked ? '已解锁' : '未解锁',
        desc: '解锁空中二段跳，配合气流与冲刺水晶探索高空秘境。',
        cost: 20,
        maxed: save.doubleJumpUnlocked,
        buy: (s) => { s.doubleJumpUnlocked = true; },
      },
    ];

    this.upgradeList.innerHTML = '';
    items.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = `upgrade-item${this.lastUpgradedIdx === idx ? ' upgrade-pop' : ''}`;
      if (this.lastUpgradedIdx !== idx) {
        card.style.animationDelay = `${idx * 32}ms`;
      }
      const canBuy = !item.maxed && save.embers >= item.cost;
      const isAtkCard = idx === 1;
      const tierHtml = isAtkCard
        ? `<div class="tier-chips">
            <span class="tier-chip${save.atkLevel >= 2 ? ' unlocked' : ''}">Lv.2 🔥炽燃锋芒</span>
            <span class="tier-chip${save.atkLevel >= 4 ? ' unlocked' : ''}">Lv.4 ⚡雷火残影</span>
            <span class="tier-chip${save.atkLevel >= 6 ? ' unlocked' : ''}">Lv.6 ☀️原初圣焰</span>
          </div>`
        : '';
      card.innerHTML = `
        <div>
          <div class="upgrade-title"><span>${item.title}</span><span>${item.levelText}</span></div>
          <p class="upgrade-desc">${item.desc}</p>
          ${tierHtml}
        </div>
        <button class="upgrade-buy-btn" ${canBuy ? '' : 'disabled'}>
          ${item.maxed ? '已满级' : `消耗 🔥 ${item.cost} 强化`}
        </button>
      `;
      const btn = card.querySelector('button')!;
      btn.addEventListener('click', () => {
        const latest = SaveManager.load();
        if (item.maxed || latest.embers < item.cost) return;
        const prevAtk = latest.atkLevel;
        latest.embers -= item.cost;
        item.buy(latest);
        this.persistCampSave(latest);
        audio.playHeal();
        const rect = btn.getBoundingClientRect();
        let floatText = '+1 LV!';
        if (isAtkCard && latest.atkLevel === 2 && prevAtk < 2) floatText = '🔥 一阶觉醒 · 炽燃锋芒!';
        else if (isAtkCard && latest.atkLevel === 4 && prevAtk < 4) floatText = '⚡ 二阶觉醒 · 雷火残影!';
        else if (isAtkCard && latest.atkLevel === 6 && prevAtk < 6) floatText = '☀️ 三阶觉醒 · 原初圣焰!';
        this.spawnFloatingBadge(rect.left + rect.width / 2, rect.top, floatText);
        this.lastUpgradedIdx = idx;
        eventBus.emit('save:updated', latest);
        this.renderCampContent();
        this.lastUpgradedIdx = -1;
      });
      this.upgradeList.appendChild(card);
    });
  }

  private triggerAnim(el: HTMLElement, className: string): void {
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
  }

  private spawnFloatingBadge(x: number, y: number, text: string): void {
    const badge = document.createElement('div');
    badge.className = 'float-upgrade-badge';
    badge.textContent = text;
    badge.style.left = `${x}px`;
    badge.style.top = `${y}px`;
    document.body.appendChild(badge);
    window.setTimeout(() => badge.remove(), 900);
  }

  private renderWeaponsTab(save: SaveData): void {
    const weaponTierNames: Record<WeaponId, [string, string, string]> = {
      katana: ['🔥绯焰流火', '⚡双影居合', '☀️原初圣焰'],
      bow: ['🔥疾风雷羽', '⚡雷矢星环', '☀️天穹圣矢'],
      spear: ['🔥寒芒贯云', '⚡苍雷枪影', '☀️圣焰龙枪'],
      hammer: ['🔥赤熔震波', '⚡爆裂双震', '☀️焚天圣锤'],
    };

    this.upgradeList.innerHTML = '';
    WEAPON_ORDER.forEach((id, idx) => {
      const w = WEAPONS[id];
      const unlocked = save.unlockedWeapons.includes(id);
      const equipped = save.equippedWeapon === id;
      const lv = save.weaponLevels[id] ?? 1;
      const maxed = lv >= w.maxLevel;
      const upgradeCost = 30 + (lv - 1) * 30 + (lv - 1) * (lv - 1) * 12;
      const [t1, t2, t3] = weaponTierNames[id];

      const card = document.createElement('div');
      card.className = `upgrade-item${equipped ? ' equipped' : ''}${this.lastUpgradedIdx === idx ? ' upgrade-pop' : ''}`;
      if (this.lastUpgradedIdx !== idx) {
        card.style.animationDelay = `${idx * 40}ms`;
      }
      card.innerHTML = `
        <div>
          <div class="upgrade-title">
            <span>${w.icon} ${w.name}</span>
            <span>${unlocked ? `Lv.${lv}/${w.maxLevel}` : '未解锁'}</span>
          </div>
          <p class="upgrade-desc"><strong>${w.subtitle}</strong> · 被动「${w.passiveName}」：${w.passiveDesc}</p>
          <p class="upgrade-desc" style="margin-top:4px;color:#ffe066;">[Q] ${w.skillQ.name} / [W] ${w.skillW.name} / [E] ${w.skillE.name}</p>
          <p class="upgrade-desc" style="margin-top:3px;color:#80ecff;">[R] 终极大招「${w.ultR.name}」：${w.ultR.desc}</p>
          <div class="tier-chips">
            <span class="tier-chip${unlocked && lv >= 2 ? ' unlocked' : ''}">Lv.2 ${t1}</span>
            <span class="tier-chip${unlocked && lv >= 4 ? ' unlocked' : ''}">Lv.4 ${t2}</span>
            <span class="tier-chip${unlocked && lv >= 6 ? ' unlocked' : ''}">Lv.6 ${t3}</span>
          </div>
        </div>
        <div class="upgrade-actions"></div>
      `;

      const actions = card.querySelector('.upgrade-actions')!;
      if (!unlocked) {
        const buyBtn = document.createElement('button');
        buyBtn.className = 'upgrade-buy-btn';
        buyBtn.disabled = save.embers < w.unlockCost;
        buyBtn.textContent = `锻造解锁 🔥 ${w.unlockCost}`;
        buyBtn.addEventListener('click', () => {
          const latest = SaveManager.load();
          if (latest.embers < w.unlockCost) return;
          latest.embers -= w.unlockCost;
          if (!latest.unlockedWeapons.includes(id)) latest.unlockedWeapons.push(id);
          latest.equippedWeapon = id;
          this.persistCampSave(latest);
          audio.playVictory();
          const rect = buyBtn.getBoundingClientRect();
          this.spawnFloatingBadge(rect.left + rect.width / 2, rect.top, `✨ 锻造解锁 ${w.name}!`);
          this.lastUpgradedIdx = idx;
          eventBus.emit('save:updated', latest);
          this.renderCampContent();
          this.lastUpgradedIdx = -1;
        });
        actions.appendChild(buyBtn);
      } else {
        const eqBtn = document.createElement('button');
        eqBtn.className = 'upgrade-buy-btn';
        eqBtn.disabled = equipped;
        eqBtn.textContent = equipped ? '已装备' : '装备';
        eqBtn.addEventListener('click', () => {
          const latest = SaveManager.load();
          latest.equippedWeapon = id;
          this.persistCampSave(latest);
          audio.playWeaponSwitch();
          this.lastUpgradedIdx = idx;
          eventBus.emit('save:updated', latest);
          this.renderCampContent();
          this.lastUpgradedIdx = -1;
        });

        const upBtn = document.createElement('button');
        upBtn.className = 'upgrade-buy-btn';
        upBtn.disabled = maxed || save.embers < upgradeCost;
        upBtn.textContent = maxed ? '已满级' : `精炼 🔥 ${upgradeCost}`;
        upBtn.addEventListener('click', () => {
          const latest = SaveManager.load();
          if (maxed || latest.embers < upgradeCost) return;
          latest.embers -= upgradeCost;
          const nextLv = (latest.weaponLevels[id] ?? 1) + 1;
          latest.weaponLevels[id] = nextLv;
          this.persistCampSave(latest);
          audio.playHeal();
          const rect = upBtn.getBoundingClientRect();
          let floatText = `精炼 Lv.${nextLv}!`;
          if (nextLv === 2) floatText = `一阶觉醒 · ${t1}!`;
          else if (nextLv === 4) floatText = `二阶觉醒 · ${t2}!`;
          else if (nextLv === 6) floatText = `三阶觉醒 · ${t3}!`;
          this.spawnFloatingBadge(rect.left + rect.width / 2, rect.top, floatText);
          this.lastUpgradedIdx = idx;
          eventBus.emit('save:updated', latest);
          this.renderCampContent();
          this.lastUpgradedIdx = -1;
        });

        actions.appendChild(eqBtn);
        actions.appendChild(upBtn);
      }

      this.upgradeList.appendChild(card);
    });
  }

  private renderRelicsTab(save: SaveData): void {
    this.upgradeList.innerHTML = '';
    RELICS.forEach((r, idx) => {
      const unlocked = save.unlockedRelics.includes(r.id);
      const equipped = save.equippedRelics.includes(r.id);
      const slotsFull = save.equippedRelics.length >= MAX_EQUIPPED_RELICS;

      const card = document.createElement('div');
      card.className = `upgrade-item${equipped ? ' equipped' : ''}${this.lastUpgradedIdx === idx ? ' upgrade-pop' : ''}`;
      if (this.lastUpgradedIdx !== idx) {
        card.style.animationDelay = `${idx * 32}ms`;
      }
      card.innerHTML = `
        <div>
          <div class="upgrade-title">
            <span>${r.icon} ${r.name}</span>
            <span>${equipped ? '已装配' : unlocked ? '已拥有' : '未解锁'}</span>
          </div>
          <p class="upgrade-desc">${r.desc}</p>
        </div>
        <button class="upgrade-buy-btn"></button>
      `;

      const btn = card.querySelector('button')!;
      if (!unlocked) {
        btn.disabled = save.embers < r.cost;
        btn.textContent = `解锁符文 🔥 ${r.cost}`;
        btn.addEventListener('click', () => {
          const latest = SaveManager.load();
          if (latest.embers < r.cost) return;
          latest.embers -= r.cost;
          if (!latest.unlockedRelics.includes(r.id)) latest.unlockedRelics.push(r.id);
          if (latest.equippedRelics.length < MAX_EQUIPPED_RELICS && !latest.equippedRelics.includes(r.id)) {
            latest.equippedRelics.push(r.id);
          }
          this.persistCampSave(latest);
          audio.playVictory();
          const rect = btn.getBoundingClientRect();
          this.spawnFloatingBadge(rect.left + rect.width / 2, rect.top, `🔮 符文解锁!`);
          this.lastUpgradedIdx = idx;
          eventBus.emit('save:updated', latest);
          this.renderCampContent();
          this.lastUpgradedIdx = -1;
        });
      } else if (equipped) {
        btn.textContent = '卸下符文';
        btn.addEventListener('click', () => {
          const latest = SaveManager.load();
          latest.equippedRelics = latest.equippedRelics.filter((x) => x !== r.id);
          this.persistCampSave(latest);
          audio.playWeaponSwitch();
          eventBus.emit('save:updated', latest);
          this.renderCampContent();
        });
      } else {
        btn.disabled = slotsFull;
        btn.textContent = slotsFull ? '槽位已满 (3/3)' : '装配符文';
        btn.addEventListener('click', () => {
          const latest = SaveManager.load();
          if (latest.equippedRelics.length >= MAX_EQUIPPED_RELICS) return;
          latest.equippedRelics.push(r.id);
          this.persistCampSave(latest);
          audio.playWeaponSwitch();
          this.lastUpgradedIdx = idx;
          eventBus.emit('save:updated', latest);
          this.renderCampContent();
          this.lastUpgradedIdx = -1;
        });
      }

      this.upgradeList.appendChild(card);
    });
  }
}
