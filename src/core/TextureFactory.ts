import Phaser from 'phaser';

/**
 * 程序化生成高品质像素风/暗黑奇幻贴图，无需外部图片即可开箱运行
 */
export function generateGameTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('player')) return;

  // 1. 玩家：人偶骑士 (40x52)
  const pG = scene.make.graphics({ x: 0, y: 0 }, false);
  // 披风
  pG.fillStyle(0xb83227);
  pG.fillRoundedRect(4, 16, 14, 28, 4);
  // 身体护甲
  pG.fillStyle(0x3a3f52);
  pG.fillRoundedRect(12, 16, 18, 22, 4);
  // 胸口炉心发光
  pG.fillStyle(0xff8c42);
  pG.fillCircle(23, 25, 4);
  pG.fillStyle(0xfff0c2);
  pG.fillCircle(23, 25, 2);
  // 头盔
  pG.fillStyle(0x525970);
  pG.fillRoundedRect(11, 2, 19, 15, 5);
  // 发光眼缝
  pG.fillStyle(0x52e5ff);
  pG.fillRect(21, 8, 7, 3);
  // 腿部
  pG.fillStyle(0x272a38);
  pG.fillRect(14, 38, 6, 13);
  pG.fillRect(22, 38, 6, 13);
  // 佩剑（背/手持暗示）
  pG.fillStyle(0xdbe4ee);
  pG.fillRect(29, 18, 4, 18);
  pG.fillStyle(0xffa94d);
  pG.fillRect(27, 32, 8, 3);
  pG.generateTexture('player', 40, 52);
  pG.destroy();

  // 2. 轻攻击挥砍弧光 (74x58)
  const slashG = scene.make.graphics({ x: 0, y: 0 }, false);
  slashG.lineStyle(8, 0xff9f43, 0.95);
  slashG.beginPath();
  slashG.arc(14, 29, 44, -Math.PI * 0.42, Math.PI * 0.42, false);
  slashG.strokePath();
  slashG.lineStyle(4, 0xfff3d6, 1);
  slashG.beginPath();
  slashG.arc(16, 29, 40, -Math.PI * 0.36, Math.PI * 0.36, false);
  slashG.strokePath();
  slashG.generateTexture('slash_arc', 74, 58);
  slashG.destroy();

  // 3. 剑气波 (38x24)
  const waveG = scene.make.graphics({ x: 0, y: 0 }, false);
  waveG.fillStyle(0x45d1ff, 0.35);
  waveG.fillEllipse(19, 12, 36, 22);
  waveG.fillStyle(0x80ecff, 0.9);
  waveG.fillEllipse(21, 12, 24, 14);
  waveG.fillStyle(0xffffff, 1);
  waveG.fillEllipse(24, 12, 12, 7);
  waveG.generateTexture('energy_wave', 38, 24);
  waveG.destroy();

  // 4. 小怪 A：巡逻锈铁步兵 (38x46)
  const patrolG = scene.make.graphics({ x: 0, y: 0 }, false);
  patrolG.fillStyle(0x5c3c31);
  patrolG.fillRoundedRect(8, 14, 22, 22, 4);
  patrolG.fillStyle(0x7c4f3e);
  patrolG.fillRoundedRect(9, 2, 20, 14, 4);
  patrolG.fillStyle(0xff4d4d);
  patrolG.fillRect(11, 7, 6, 3);
  patrolG.fillRect(21, 7, 6, 3);
  patrolG.fillStyle(0x3b2620);
  patrolG.fillRect(11, 36, 6, 10);
  patrolG.fillRect(21, 36, 6, 10);
  patrolG.generateTexture('enemy_patrol', 38, 46);
  patrolG.destroy();

  // 5. 小怪 B：狂暴冲锋怪 (46x42)
  const chargerG = scene.make.graphics({ x: 0, y: 0 }, false);
  chargerG.fillStyle(0x6e2824);
  chargerG.fillRoundedRect(6, 10, 34, 24, 8);
  // 尖角
  chargerG.fillStyle(0xd9b99b);
  chargerG.fillTriangle(4, 14, 12, 6, 14, 18);
  chargerG.fillTriangle(42, 14, 34, 6, 32, 18);
  // 发光红眼
  chargerG.fillStyle(0xffbe0b);
  chargerG.fillCircle(16, 20, 3);
  chargerG.fillCircle(30, 20, 3);
  chargerG.fillStyle(0x3a1514);
  chargerG.fillRect(10, 34, 8, 8);
  chargerG.fillRect(28, 34, 8, 8);
  chargerG.generateTexture('enemy_charger', 46, 42);
  chargerG.destroy();

  // 6. 小怪 C：远程矿道炮台 (36x40)
  const turretG = scene.make.graphics({ x: 0, y: 0 }, false);
  turretG.fillStyle(0x3d384f);
  turretG.fillRoundedRect(4, 16, 28, 22, 5);
  turretG.fillStyle(0x5a5275);
  turretG.fillCircle(18, 16, 12);
  turretG.fillStyle(0xc77dff);
  turretG.fillCircle(18, 16, 6);
  turretG.fillStyle(0xffffff);
  turretG.fillCircle(18, 16, 2.5);
  turretG.generateTexture('enemy_turret', 36, 40);
  turretG.destroy();

  // 7. 敌方弹幕 (16x16)
  const bulletG = scene.make.graphics({ x: 0, y: 0 }, false);
  bulletG.fillStyle(0xc77dff, 0.45);
  bulletG.fillCircle(8, 8, 8);
  bulletG.fillStyle(0xff70a6, 0.95);
  bulletG.fillCircle(8, 8, 5);
  bulletG.fillStyle(0xffffff, 1);
  bulletG.fillCircle(8, 8, 2);
  bulletG.generateTexture('enemy_bullet', 16, 16);
  bulletG.destroy();

  // 8. Boss：锈铁掘墓者 (96x112)
  const bossG = scene.make.graphics({ x: 0, y: 0 }, false);
  // 巨大肩甲与躯干
  bossG.fillStyle(0x472822);
  bossG.fillRoundedRect(14, 24, 68, 60, 12);
  bossG.fillStyle(0x693a2e);
  bossG.fillRoundedRect(6, 22, 26, 26, 8);
  bossG.fillRoundedRect(64, 22, 26, 26, 8);
  // 炉心熔炉
  bossG.fillStyle(0xff4d00);
  bossG.fillCircle(48, 54, 15);
  bossG.fillStyle(0xffbe0b);
  bossG.fillCircle(48, 54, 9);
  bossG.fillStyle(0xfff5d6);
  bossG.fillCircle(48, 54, 4);
  // 头颅与铁面罩
  bossG.fillStyle(0x2f1d1b);
  bossG.fillRoundedRect(30, 4, 36, 26, 8);
  bossG.fillStyle(0xff3838);
  bossG.fillRect(36, 14, 9, 5);
  bossG.fillRect(51, 14, 9, 5);
  // 粗壮双腿
  bossG.fillStyle(0x2b1b18);
  bossG.fillRect(22, 84, 18, 28);
  bossG.fillRect(56, 84, 18, 28);
  bossG.generateTexture('boss_gravedigger', 96, 112);
  bossG.destroy();

  // 9. Boss 震荡波 (44x28)
  const shockG = scene.make.graphics({ x: 0, y: 0 }, false);
  shockG.fillStyle(0xff5400, 0.85);
  shockG.fillTriangle(4, 28, 22, 2, 40, 28);
  shockG.fillStyle(0xffd166, 0.95);
  shockG.fillTriangle(12, 28, 22, 10, 32, 28);
  shockG.generateTexture('boss_shockwave', 44, 28);
  shockG.destroy();

  // 10. NPC 引路人维拉 (36x52)
  const npcG = scene.make.graphics({ x: 0, y: 0 }, false);
  npcG.fillStyle(0x2e4057);
  npcG.fillRoundedRect(6, 16, 24, 34, 8);
  npcG.fillStyle(0x4f6d7a);
  npcG.fillCircle(18, 12, 9);
  // 手中提灯
  npcG.fillStyle(0xffd166);
  npcG.fillCircle(31, 28, 5);
  npcG.fillStyle(0xffffff);
  npcG.fillCircle(31, 28, 2);
  npcG.generateTexture('npc_vera', 36, 52);
  npcG.destroy();

  // 11. 营地篝火 / 存档点 (42x46)
  const campG = scene.make.graphics({ x: 0, y: 0 }, false);
  campG.fillStyle(0x4a3525);
  campG.fillRect(6, 36, 30, 8);
  campG.fillStyle(0xff5e1a, 0.9);
  campG.fillTriangle(8, 36, 21, 6, 34, 36);
  campG.fillStyle(0xffd166, 0.95);
  campG.fillTriangle(13, 36, 21, 16, 29, 36);
  campG.generateTexture('bonfire', 42, 46);
  campG.destroy();

  // 12. 矿道石砖平台贴图 (64x32)
  const tileG = scene.make.graphics({ x: 0, y: 0 }, false);
  tileG.fillStyle(0x26222e);
  tileG.fillRect(0, 0, 64, 32);
  tileG.fillStyle(0x3a3347);
  tileG.fillRect(0, 0, 64, 6);
  tileG.lineStyle(1, 0x18151e, 1);
  tileG.strokeRect(1, 1, 30, 14);
  tileG.strokeRect(33, 1, 30, 14);
  tileG.strokeRect(15, 16, 34, 15);
  tileG.generateTexture('stone_tile', 64, 32);
  tileG.destroy();

  // 13. 地刺陷阱 (32x18)
  const spikeG = scene.make.graphics({ x: 0, y: 0 }, false);
  spikeG.fillStyle(0x8d99ae);
  spikeG.fillTriangle(0, 18, 8, 2, 16, 18);
  spikeG.fillTriangle(16, 18, 24, 2, 32, 18);
  spikeG.fillStyle(0xef233c);
  spikeG.fillTriangle(6, 6, 8, 2, 10, 6);
  spikeG.fillTriangle(22, 6, 24, 2, 26, 6);
  spikeG.generateTexture('spikes', 32, 18);
  spikeG.destroy();

  // 14. 余烬微粒 (8x8)
  const sparkG = scene.make.graphics({ x: 0, y: 0 }, false);
  sparkG.fillStyle(0xffffff, 1);
  sparkG.fillCircle(4, 4, 4);
  sparkG.generateTexture('spark', 8, 8);
  sparkG.destroy();

  // 15. 空中下劈半月斩 (68x42)
  const downG = scene.make.graphics({ x: 0, y: 0 }, false);
  downG.lineStyle(8, 0x52e5ff, 0.92);
  downG.beginPath();
  downG.arc(34, 8, 28, Math.PI * 0.12, Math.PI * 0.88, false);
  downG.strokePath();
  downG.lineStyle(4, 0xffffff, 1);
  downG.beginPath();
  downG.arc(34, 10, 24, Math.PI * 0.18, Math.PI * 0.82, false);
  downG.strokePath();
  downG.generateTexture('down_slash', 68, 42);
  downG.destroy();

  // 16. 弹反/格挡光环 (64x64)
  const parryG = scene.make.graphics({ x: 0, y: 0 }, false);
  parryG.lineStyle(4, 0xffd166, 0.95);
  parryG.strokeCircle(32, 32, 26);
  parryG.fillStyle(0xffd166, 0.14);
  parryG.fillCircle(32, 32, 25);
  parryG.generateTexture('parry_ring', 64, 64);
  parryG.destroy();

  // 17. 小怪 D：空中余烬巡游者 (34x34)
  const droneG = scene.make.graphics({ x: 0, y: 0 }, false);
  droneG.fillStyle(0x4b2c5e);
  droneG.fillCircle(17, 17, 13);
  droneG.lineStyle(2, 0xff9f43, 0.9);
  droneG.strokeCircle(17, 17, 15);
  droneG.fillStyle(0xffbe0b);
  droneG.fillCircle(17, 17, 6);
  droneG.fillStyle(0xffffff);
  droneG.fillCircle(17, 17, 2.5);
  droneG.generateTexture('enemy_drone', 34, 34);
  droneG.destroy();

  // 18. 小怪 E：重盾时计护卫 (44x52)
  const shieldG = scene.make.graphics({ x: 0, y: 0 }, false);
  shieldG.fillStyle(0x2b3a55);
  shieldG.fillRoundedRect(10, 14, 22, 26, 4);
  shieldG.fillStyle(0x425a82);
  shieldG.fillRoundedRect(11, 2, 20, 14, 4);
  shieldG.fillStyle(0x52e5ff);
  shieldG.fillRect(14, 7, 14, 3);
  // 前方厚重能量盾
  shieldG.fillStyle(0x8ecae6);
  shieldG.fillRoundedRect(31, 10, 10, 34, 3);
  shieldG.lineStyle(2, 0x52e5ff, 1);
  shieldG.strokeRoundedRect(31, 10, 10, 34, 3);
  shieldG.fillStyle(0x1b2436);
  shieldG.fillRect(13, 40, 6, 12);
  shieldG.fillRect(23, 40, 6, 12);
  shieldG.generateTexture('enemy_shield', 44, 52);
  shieldG.destroy();

  // 19. 第二章 Boss：失序时计师 (84x104)
  const chronoG = scene.make.graphics({ x: 0, y: 0 }, false);
  // 悬浮法袍与背后星环
  chronoG.lineStyle(3, 0x52e5ff, 0.8);
  chronoG.strokeCircle(42, 46, 36);
  chronoG.lineStyle(2, 0xc77dff, 0.7);
  chronoG.strokeCircle(42, 46, 28);
  // 长袍身躯
  chronoG.fillStyle(0x1e2240);
  chronoG.fillTriangle(18, 96, 42, 22, 66, 96);
  chronoG.fillStyle(0x3a2e6d);
  chronoG.fillRoundedRect(26, 28, 32, 42, 10);
  // 时钟核心
  chronoG.fillStyle(0x52e5ff);
  chronoG.fillCircle(42, 48, 11);
  chronoG.fillStyle(0xffffff);
  chronoG.fillCircle(42, 48, 5);
  // 兜帽与发光双瞳
  chronoG.fillStyle(0x161930);
  chronoG.fillCircle(42, 18, 14);
  chronoG.fillStyle(0xffbe0b);
  chronoG.fillRect(34, 16, 6, 3);
  chronoG.fillRect(44, 16, 6, 3);
  chronoG.generateTexture('boss_chronomancer', 84, 104);
  chronoG.destroy();

  // 20. 第二章石砖 & 机械齿轮移动平台 (64x32 / 96x20)
  const ctTile = scene.make.graphics({ x: 0, y: 0 }, false);
  ctTile.fillStyle(0x1c2238);
  ctTile.fillRect(0, 0, 64, 32);
  ctTile.fillStyle(0x34446b);
  ctTile.fillRect(0, 0, 64, 6);
  ctTile.lineStyle(1, 0x111524, 1);
  ctTile.strokeRect(1, 1, 30, 14);
  ctTile.strokeRect(33, 1, 30, 14);
  ctTile.strokeRect(14, 16, 36, 15);
  ctTile.generateTexture('clock_tile', 64, 32);
  ctTile.destroy();

  const gearPlat = scene.make.graphics({ x: 0, y: 0 }, false);
  gearPlat.fillStyle(0x4a3d2a);
  gearPlat.fillRoundedRect(0, 2, 96, 18, 4);
  gearPlat.fillStyle(0xd4a359);
  gearPlat.fillRect(4, 0, 88, 5);
  gearPlat.fillStyle(0x52e5ff);
  gearPlat.fillCircle(16, 11, 3);
  gearPlat.fillCircle(48, 11, 3);
  gearPlat.fillCircle(80, 11, 3);
  gearPlat.generateTexture('moving_platform', 96, 20);
  gearPlat.destroy();

  // 21. 宝箱与记忆石碑
  const chestG = scene.make.graphics({ x: 0, y: 0 }, false);
  chestG.fillStyle(0x6b4423);
  chestG.fillRoundedRect(2, 10, 32, 22, 4);
  chestG.fillStyle(0xffbe0b);
  chestG.fillRect(2, 16, 32, 4);
  chestG.fillRect(15, 13, 6, 10);
  chestG.generateTexture('chest_closed', 36, 32);
  chestG.destroy();

  const chestOpenG = scene.make.graphics({ x: 0, y: 0 }, false);
  chestOpenG.fillStyle(0x4a2f18);
  chestOpenG.fillRoundedRect(2, 16, 32, 16, 3);
  chestOpenG.fillStyle(0x8c5a2b);
  chestOpenG.fillRect(2, 6, 32, 10);
  chestOpenG.generateTexture('chest_open', 36, 32);
  chestOpenG.destroy();

  const tabletG = scene.make.graphics({ x: 0, y: 0 }, false);
  tabletG.fillStyle(0x3a3f58);
  tabletG.fillRoundedRect(6, 4, 24, 44, 6);
  tabletG.fillStyle(0x52e5ff, 0.85);
  tabletG.fillRect(12, 12, 12, 3);
  tabletG.fillRect(10, 20, 16, 3);
  tabletG.fillRect(13, 28, 10, 3);
  tabletG.generateTexture('lore_tablet', 36, 48);
  tabletG.destroy();

  // 22. 时计师光柱 (42x360)
  const beamG = scene.make.graphics({ x: 0, y: 0 }, false);
  beamG.fillStyle(0x52e5ff, 0.35);
  beamG.fillRect(0, 0, 42, 360);
  beamG.fillStyle(0x9bf6ff, 0.85);
  beamG.fillRect(10, 0, 22, 360);
  beamG.fillStyle(0xffffff, 1);
  beamG.fillRect(17, 0, 8, 360);
  beamG.generateTexture('chrono_beam', 42, 360);
  beamG.destroy();

  // 23. 蒸汽弹跳垫 (48x18)
  const padG = scene.make.graphics({ x: 0, y: 0 }, false);
  padG.fillStyle(0x3a3f52);
  padG.fillRect(4, 10, 40, 8);
  padG.fillStyle(0x06d6a0);
  padG.fillRoundedRect(2, 2, 44, 9, 4);
  padG.fillStyle(0xb7ffe8);
  padG.fillRect(10, 4, 28, 3);
  padG.generateTexture('bounce_pad', 48, 18);
  padG.destroy();

  // 24. 以太冲刺水晶 (26x34)
  const crysG = scene.make.graphics({ x: 0, y: 0 }, false);
  crysG.fillStyle(0x52e5ff, 0.9);
  crysG.fillTriangle(13, 0, 25, 17, 13, 34);
  crysG.fillTriangle(13, 0, 1, 17, 13, 34);
  crysG.fillStyle(0xffffff, 0.95);
  crysG.fillTriangle(13, 7, 19, 17, 13, 27);
  crysG.fillTriangle(13, 7, 7, 17, 13, 27);
  crysG.generateTexture('dash_crystal', 26, 34);
  crysG.destroy();

  // 25. 脆性坍塌踏板 (64x22)
  const crumG = scene.make.graphics({ x: 0, y: 0 }, false);
  crumG.fillStyle(0x5c4b51);
  crumG.fillRoundedRect(0, 0, 64, 22, 3);
  crumG.lineStyle(2, 0xff9f43, 0.75);
  crumG.beginPath();
  crumG.moveTo(16, 0);
  crumG.lineTo(24, 11);
  crumG.lineTo(18, 22);
  crumG.moveTo(46, 0);
  crumG.lineTo(39, 13);
  crumG.lineTo(48, 22);
  crumG.strokePath();
  crumG.generateTexture('crumble_tile', 64, 22);
  crumG.destroy();

  // 26. 生命微粒 (16x16)
  const orbG = scene.make.graphics({ x: 0, y: 0 }, false);
  orbG.fillStyle(0x06d6a0, 0.45);
  orbG.fillCircle(8, 8, 8);
  orbG.fillStyle(0x52ff9b, 0.95);
  orbG.fillCircle(8, 8, 5);
  orbG.fillStyle(0xffffff, 1);
  orbG.fillCircle(8, 8, 2);
  orbG.generateTexture('health_orb', 16, 16);
  orbG.destroy();

  // 27. 第 3/4/5 章地面石砖
  const makeThemedTile = (key: string, bodyCol: number, topCol: number, lineCol: number) => {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(bodyCol);
    g.fillRect(0, 0, 64, 32);
    g.fillStyle(topCol);
    g.fillRect(0, 0, 64, 6);
    g.lineStyle(1, lineCol, 1);
    g.strokeRect(1, 1, 30, 14);
    g.strokeRect(33, 1, 30, 14);
    g.strokeRect(14, 16, 36, 15);
    g.generateTexture(key, 64, 32);
    g.destroy();
  };
  makeThemedTile('forge_tile', 0x2d1816, 0x6b281c, 0x1a0d0c);
  makeThemedTile('astral_tile', 0x241b3d, 0x5d4399, 0x150f24);
  makeThemedTile('throne_tile', 0x291a1f, 0x8c5c2e, 0x170e11);
  makeThemedTile('frost_tile', 0x14283b, 0x4cc9f0, 0x0b1926);
  makeThemedTile('void_tile', 0x160f24, 0x7209b7, 0x0b0714);
  makeThemedTile('core_tile', 0x261414, 0xff9f1c, 0x140808);

  // 27b. 新关卡机关贴图：寒冰滑面 / 裂隙传送门 / 相位闪烁平台
  const iceG = scene.make.graphics({ x: 0, y: 0 }, false);
  iceG.fillStyle(0x3a86ff, 0.78);
  iceG.fillRoundedRect(0, 0, 64, 24, 4);
  iceG.fillStyle(0xa8f9ff, 0.92);
  iceG.fillRect(2, 0, 60, 6);
  iceG.lineStyle(2, 0xe0fbff, 0.7);
  iceG.lineBetween(10, 14, 24, 6);
  iceG.lineBetween(36, 18, 52, 8);
  iceG.generateTexture('ice_tile', 64, 24);
  iceG.destroy();

  const portG = scene.make.graphics({ x: 0, y: 0 }, false);
  portG.fillStyle(0x7209b7, 0.35);
  portG.fillEllipse(22, 32, 42, 62);
  portG.lineStyle(3, 0xb5179e, 0.9);
  portG.strokeEllipse(22, 32, 34, 52);
  portG.lineStyle(2, 0x4cc9f0, 0.95);
  portG.strokeEllipse(22, 32, 22, 36);
  portG.fillStyle(0xffffff, 0.9);
  portG.fillEllipse(22, 32, 10, 18);
  portG.generateTexture('warp_portal', 44, 64);
  portG.destroy();

  const makePhaseTile = (key: string, fill: number, edge: number) => {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(fill, 0.85);
    g.fillRoundedRect(0, 0, 64, 22, 4);
    g.lineStyle(2, edge, 1);
    g.strokeRoundedRect(1, 1, 62, 20, 4);
    g.fillStyle(0xffffff, 0.85);
    g.fillRect(10, 9, 44, 3);
    g.generateTexture(key, 64, 22);
    g.destroy();
  };
  makePhaseTile('phase_tile_a', 0xff9f1c, 0xffe066);
  makePhaseTile('phase_tile_b', 0x4361ee, 0x52e5ff);

  // 27c. 第六/七/八章 Boss 贴图
  // 永冬织霜者 (92x112)
  const frBoss = scene.make.graphics({ x: 0, y: 0 }, false);
  frBoss.lineStyle(3, 0x90e0ef, 0.85);
  frBoss.strokeCircle(46, 48, 38);
  frBoss.fillStyle(0x12355b);
  frBoss.fillTriangle(14, 106, 46, 18, 78, 106);
  frBoss.fillStyle(0x00b4d8);
  frBoss.fillRoundedRect(28, 32, 36, 42, 8);
  frBoss.fillStyle(0xe0fbff);
  frBoss.fillTriangle(46, 2, 34, 26, 58, 26);
  frBoss.fillStyle(0xffffff);
  frBoss.fillCircle(46, 52, 10);
  frBoss.fillStyle(0x48cae4);
  frBoss.fillRect(36, 20, 7, 4);
  frBoss.fillRect(49, 20, 7, 4);
  frBoss.generateTexture('boss_frostweaver', 92, 112);
  frBoss.destroy();

  // 虚空吞噬者 (96x114)
  const vdBoss = scene.make.graphics({ x: 0, y: 0 }, false);
  vdBoss.lineStyle(4, 0x9d4edd, 0.9);
  vdBoss.strokeCircle(48, 52, 42);
  vdBoss.fillStyle(0x10002b);
  vdBoss.fillCircle(48, 52, 34);
  vdBoss.fillStyle(0x3c096c);
  vdBoss.fillTriangle(10, 108, 48, 24, 86, 108);
  vdBoss.fillStyle(0x52e5ff);
  vdBoss.fillCircle(48, 52, 12);
  vdBoss.fillStyle(0xff2a85);
  vdBoss.fillRect(34, 30, 10, 5);
  vdBoss.fillRect(52, 30, 10, 5);
  vdBoss.generateTexture('boss_voidlord', 96, 114);
  vdBoss.destroy();

  // 原初炉心·终焉化身 (112x128)
  const prBoss = scene.make.graphics({ x: 0, y: 0 }, false);
  prBoss.lineStyle(4, 0xffbe0b, 0.9);
  prBoss.strokeCircle(56, 58, 48);
  prBoss.lineStyle(3, 0xff5400, 0.85);
  prBoss.strokeCircle(56, 58, 38);
  prBoss.fillStyle(0x2b0a12);
  prBoss.fillRoundedRect(24, 26, 64, 72, 14);
  prBoss.fillStyle(0xffbe0b);
  prBoss.fillTriangle(32, 24, 42, 2, 52, 24);
  prBoss.fillTriangle(48, 24, 56, 0, 64, 24);
  prBoss.fillTriangle(60, 24, 70, 2, 80, 24);
  prBoss.fillStyle(0xff5400);
  prBoss.fillCircle(56, 60, 18);
  prBoss.fillStyle(0xfff5d6);
  prBoss.fillCircle(56, 60, 10);
  prBoss.fillStyle(0x52e5ff);
  prBoss.fillRect(40, 34, 11, 5);
  prBoss.fillRect(61, 34, 11, 5);
  prBoss.fillStyle(0x1f070c);
  prBoss.fillRect(30, 98, 18, 26);
  prBoss.fillRect(64, 98, 18, 26);
  prBoss.generateTexture('boss_primordial', 112, 128);
  prBoss.destroy();

  // 28. 第三章 Boss：熔火锻造主 (102x116)
  const fBoss = scene.make.graphics({ x: 0, y: 0 }, false);
  fBoss.fillStyle(0x3b1512);
  fBoss.fillRoundedRect(12, 24, 78, 66, 14);
  fBoss.fillStyle(0xff5400);
  fBoss.fillRoundedRect(26, 38, 50, 36, 8);
  fBoss.fillStyle(0xffd166);
  fBoss.fillCircle(51, 56, 12);
  fBoss.fillStyle(0x521d18);
  fBoss.fillRoundedRect(30, 4, 42, 24, 6);
  fBoss.fillStyle(0xfff0c2);
  fBoss.fillRect(38, 13, 26, 5);
  fBoss.fillStyle(0x260d0b);
  fBoss.fillRect(22, 90, 20, 26);
  fBoss.fillRect(60, 90, 20, 26);
  fBoss.generateTexture('boss_forgelord', 102, 116);
  fBoss.destroy();

  // 29. 第四章 Boss：圣殿审判官 (88x108)
  const aBoss = scene.make.graphics({ x: 0, y: 0 }, false);
  aBoss.lineStyle(3, 0xffd166, 0.9);
  aBoss.strokeCircle(44, 24, 20);
  aBoss.fillStyle(0x2d1e4f);
  aBoss.fillTriangle(14, 102, 44, 20, 74, 102);
  aBoss.fillStyle(0x9d4edd);
  aBoss.fillRoundedRect(28, 34, 32, 42, 8);
  aBoss.fillStyle(0xffd166);
  aBoss.fillCircle(44, 52, 9);
  aBoss.fillStyle(0xffffff);
  aBoss.fillCircle(44, 24, 10);
  aBoss.fillStyle(0x52e5ff);
  aBoss.fillRect(37, 22, 14, 4);
  aBoss.generateTexture('boss_inquisitor', 88, 108);
  aBoss.destroy();

  // 30. 第五章最终 Boss：熄灭之王 (106x124)
  const kBoss = scene.make.graphics({ x: 0, y: 0 }, false);
  // 王冠与披风
  kBoss.fillStyle(0x6e0d1c);
  kBoss.fillTriangle(8, 120, 53, 18, 98, 120);
  kBoss.fillStyle(0x221b26);
  kBoss.fillRoundedRect(24, 28, 58, 66, 10);
  // 炽金王冠
  kBoss.fillStyle(0xffbe0b);
  kBoss.fillTriangle(32, 24, 38, 4, 45, 24);
  kBoss.fillTriangle(46, 24, 53, 0, 60, 24);
  kBoss.fillTriangle(61, 24, 68, 4, 74, 24);
  // 熄灭炉核
  kBoss.fillStyle(0xff4d00);
  kBoss.fillCircle(53, 56, 15);
  kBoss.fillStyle(0xfff5d6);
  kBoss.fillCircle(53, 56, 7);
  // 双眼
  kBoss.fillStyle(0xff3838);
  kBoss.fillRect(39, 32, 10, 4);
  kBoss.fillRect(57, 32, 10, 4);
  kBoss.generateTexture('boss_king', 106, 124);
  kBoss.destroy();

  // 31. 新小怪 F：暗影刺客 (38x46)
  const assG = scene.make.graphics({ x: 0, y: 0 }, false);
  assG.fillStyle(0x231936);
  assG.fillTriangle(4, 44, 19, 10, 34, 44);
  assG.fillStyle(0x3a2559);
  assG.fillRoundedRect(10, 4, 18, 16, 6);
  assG.fillStyle(0xd966ff);
  assG.fillRect(13, 10, 5, 3);
  assG.fillRect(21, 10, 5, 3);
  // 双匕首
  assG.fillStyle(0x52e5ff);
  assG.fillTriangle(28, 22, 38, 16, 34, 28);
  assG.fillTriangle(10, 22, 0, 16, 4, 28);
  assG.generateTexture('enemy_assassin', 38, 46);
  assG.destroy();

  // 32. 新小怪 G：自爆熔蛛 (36x32)
  const bombG = scene.make.graphics({ x: 0, y: 0 }, false);
  bombG.fillStyle(0x3b1818);
  bombG.fillCircle(18, 16, 12);
  bombG.fillStyle(0xff4d00);
  bombG.fillCircle(18, 15, 8);
  bombG.fillStyle(0xffe066);
  bombG.fillCircle(18, 15, 4);
  bombG.lineStyle(2, 0x2a1010, 1);
  bombG.lineBetween(4, 28, 10, 20);
  bombG.lineBetween(32, 28, 26, 20);
  bombG.lineBetween(10, 30, 14, 24);
  bombG.lineBetween(26, 30, 22, 24);
  bombG.generateTexture('enemy_bomber', 36, 32);
  bombG.destroy();

  // 33. 新小怪 H：以太祭司 (40x52)
  const mageG = scene.make.graphics({ x: 0, y: 0 }, false);
  mageG.lineStyle(2, 0x52e5ff, 0.75);
  mageG.strokeCircle(20, 18, 15);
  mageG.fillStyle(0x1f254d);
  mageG.fillTriangle(6, 50, 20, 14, 34, 50);
  mageG.fillStyle(0x4b3b8c);
  mageG.fillCircle(20, 14, 10);
  mageG.fillStyle(0x80ecff);
  mageG.fillCircle(20, 14, 4);
  mageG.fillStyle(0xffbe0b);
  mageG.fillCircle(34, 24, 4);
  mageG.generateTexture('enemy_mage', 40, 52);
  mageG.destroy();

  // 34. 新小怪 I：星穹狙击手 (40x48)
  const snipG = scene.make.graphics({ x: 0, y: 0 }, false);
  snipG.fillStyle(0x2c2f42);
  snipG.fillRoundedRect(10, 14, 18, 22, 4);
  snipG.fillStyle(0x494f6e);
  snipG.fillRoundedRect(11, 2, 16, 13, 5);
  snipG.fillStyle(0xff2a55);
  snipG.fillRect(18, 6, 9, 4);
  // 狙击长枪
  snipG.fillStyle(0xa0aec0);
  snipG.fillRect(14, 20, 26, 5);
  snipG.fillStyle(0xff2a55);
  snipG.fillRect(36, 19, 4, 7);
  snipG.fillStyle(0x1d202e);
  snipG.fillRect(12, 36, 5, 12);
  snipG.fillRect(21, 36, 5, 12);
  snipG.generateTexture('enemy_sniper', 40, 48);
  snipG.destroy();

  // 35. 新小怪 J：重甲巨锤兵 (58x68)
  const bruteG = scene.make.graphics({ x: 0, y: 0 }, false);
  bruteG.fillStyle(0x4a251d);
  bruteG.fillRoundedRect(8, 16, 42, 38, 8);
  bruteG.fillStyle(0x70382a);
  bruteG.fillRoundedRect(4, 14, 16, 18, 5);
  bruteG.fillRoundedRect(38, 14, 16, 18, 5);
  bruteG.fillStyle(0xff6b35);
  bruteG.fillCircle(29, 34, 8);
  bruteG.fillStyle(0xffe066);
  bruteG.fillCircle(29, 34, 4);
  bruteG.fillStyle(0x2e1814);
  bruteG.fillRoundedRect(18, 2, 22, 16, 5);
  bruteG.fillStyle(0xff3838);
  bruteG.fillRect(22, 8, 14, 4);
  bruteG.fillStyle(0x261310);
  bruteG.fillRect(14, 54, 11, 14);
  bruteG.fillRect(33, 54, 11, 14);
  bruteG.generateTexture('enemy_brute', 58, 68);
  bruteG.destroy();

  // 36. 武器弹幕：雷鸣飞刃 (28x14)
  const dagG = scene.make.graphics({ x: 0, y: 0 }, false);
  dagG.fillStyle(0x52e5ff, 0.5);
  dagG.fillTriangle(0, 7, 28, 2, 28, 12);
  dagG.fillStyle(0xffe066, 1);
  dagG.fillTriangle(4, 7, 26, 4, 26, 10);
  dagG.generateTexture('lightning_dagger', 28, 14);
  dagG.destroy();

  // 37. 武器弹幕：裂地熔震波 (48x30)
  const magG = scene.make.graphics({ x: 0, y: 0 }, false);
  magG.fillStyle(0xff3b00, 0.9);
  magG.fillTriangle(2, 30, 24, 2, 46, 30);
  magG.fillStyle(0xffbe0b, 0.95);
  magG.fillTriangle(12, 30, 24, 10, 36, 30);
  magG.generateTexture('magma_wave', 48, 30);
  magG.destroy();

  // 38. 武器弹幕：回旋星镰 (44x44)
  const scyG = scene.make.graphics({ x: 0, y: 0 }, false);
  scyG.lineStyle(6, 0xc77dff, 0.95);
  scyG.beginPath();
  scyG.arc(22, 22, 17, 0, Math.PI * 1.35, false);
  scyG.strokePath();
  scyG.lineStyle(3, 0x52e5ff, 1);
  scyG.beginPath();
  scyG.arc(22, 22, 14, Math.PI, Math.PI * 2.2, false);
  scyG.strokePath();
  scyG.fillStyle(0xffffff, 0.95);
  scyG.fillCircle(22, 22, 5);
  scyG.generateTexture('scythe_proj', 44, 44);
  scyG.destroy();

  // 39. 疾影残影炸弹 (32x42)
  const decG = scene.make.graphics({ x: 0, y: 0 }, false);
  decG.fillStyle(0xff6b35, 0.55);
  decG.fillRoundedRect(6, 4, 20, 34, 8);
  decG.lineStyle(2, 0xffe066, 0.9);
  decG.strokeRoundedRect(6, 4, 20, 34, 8);
  decG.generateTexture('shadow_decoy', 32, 42);
  decG.destroy();

  // 40. 余烬超载光环 (128x128)
  const ovG = scene.make.graphics({ x: 0, y: 0 }, false);
  ovG.lineStyle(6, 0xffbe0b, 0.95);
  ovG.strokeCircle(64, 64, 56);
  ovG.lineStyle(4, 0xff5400, 0.8);
  ovG.strokeCircle(64, 64, 44);
  ovG.fillStyle(0xff9f43, 0.18);
  ovG.fillCircle(64, 64, 52);
  ovG.generateTexture('overdrive_ring', 128, 128);
  ovG.destroy();

  // 41. 关卡机关：上升气流风口 (64x22)
  const ventG = scene.make.graphics({ x: 0, y: 0 }, false);
  ventG.fillStyle(0x2a3548);
  ventG.fillRoundedRect(2, 8, 60, 14, 4);
  ventG.fillStyle(0x52e5ff, 0.85);
  ventG.fillRect(8, 4, 12, 5);
  ventG.fillRect(26, 4, 12, 5);
  ventG.fillRect(44, 4, 12, 5);
  ventG.generateTexture('updraft_vent', 64, 22);
  ventG.destroy();

  // 42. 关卡机关：脉冲激光发射器 (32x20) & 光束 (16x260)
  const emG = scene.make.graphics({ x: 0, y: 0 }, false);
  emG.fillStyle(0x3b354a);
  emG.fillRoundedRect(2, 0, 28, 14, 4);
  emG.fillStyle(0xff2a55);
  emG.fillCircle(16, 15, 5);
  emG.generateTexture('laser_emitter', 32, 20);
  emG.destroy();

  const lbG = scene.make.graphics({ x: 0, y: 0 }, false);
  lbG.fillStyle(0xff2a55, 0.35);
  lbG.fillRect(0, 0, 16, 260);
  lbG.fillStyle(0xff5e7e, 0.85);
  lbG.fillRect(4, 0, 8, 260);
  lbG.fillStyle(0xffffff, 1);
  lbG.fillRect(6, 0, 4, 260);
  lbG.generateTexture('laser_beam', 16, 260);
  lbG.destroy();

  // 43. 四柄武器手持外观贴图（太刀 / 弓箭 / 长枪 / 巨锤）
  // 绯焰太刀 (42x14)
  const wKt = scene.make.graphics({ x: 0, y: 0 }, false);
  wKt.fillStyle(0x2b1922);
  wKt.fillRect(0, 6, 10, 3);
  wKt.fillStyle(0xffbe0b);
  wKt.fillRect(9, 2, 3, 11);
  wKt.fillStyle(0xf8fafc);
  wKt.fillTriangle(12, 4, 42, 3, 12, 9);
  wKt.fillStyle(0xff2a55);
  wKt.fillRect(12, 6, 26, 2);
  wKt.generateTexture('weapon_katana', 42, 14);
  wKt.destroy();

  // 逐风长弓 (22x44)
  const wBw = scene.make.graphics({ x: 0, y: 0 }, false);
  wBw.lineStyle(4, 0xd4a359, 1);
  wBw.beginPath();
  wBw.arc(4, 22, 17, -Math.PI * 0.44, Math.PI * 0.44, false);
  wBw.strokePath();
  wBw.lineStyle(2, 0x52e5ff, 0.95);
  wBw.lineBetween(7, 6, 7, 38);
  wBw.fillStyle(0xffe066);
  wBw.fillRect(6, 20, 14, 3);
  wBw.generateTexture('weapon_bow', 22, 44);
  wBw.destroy();

  // 苍穹长枪 (56x14)
  const wSp = scene.make.graphics({ x: 0, y: 0 }, false);
  wSp.fillStyle(0x64748b);
  wSp.fillRect(0, 6, 38, 3);
  wSp.fillStyle(0xc77dff);
  wSp.fillRect(32, 8, 6, 5);
  wSp.fillStyle(0x52e5ff);
  wSp.fillTriangle(36, 2, 56, 7, 36, 12);
  wSp.fillStyle(0xffffff);
  wSp.fillTriangle(40, 5, 54, 7, 40, 9);
  wSp.generateTexture('weapon_spear', 56, 14);
  wSp.destroy();

  // 熔核巨锤 (44x28)
  const wHm = scene.make.graphics({ x: 0, y: 0 }, false);
  wHm.fillStyle(0x4a3525);
  wHm.fillRect(0, 12, 26, 4);
  wHm.fillStyle(0x3b1818);
  wHm.fillRoundedRect(22, 2, 20, 24, 4);
  wHm.fillStyle(0xff5400);
  wHm.fillRect(25, 5, 14, 18);
  wHm.fillStyle(0xffe066);
  wHm.fillCircle(32, 14, 4.5);
  wHm.generateTexture('weapon_hammer', 44, 28);
  wHm.destroy();

  // 44. 四柄武器专属攻击与技能特效贴图
  // 绯焰太刀：凌厉居合绯红斩 (84x58)
  const sKt = scene.make.graphics({ x: 0, y: 0 }, false);
  sKt.lineStyle(8, 0xff2a55, 0.9);
  sKt.beginPath();
  sKt.arc(16, 29, 48, -Math.PI * 0.4, Math.PI * 0.4, false);
  sKt.strokePath();
  sKt.lineStyle(3, 0xfff3d6, 1);
  sKt.beginPath();
  sKt.arc(18, 29, 44, -Math.PI * 0.34, Math.PI * 0.34, false);
  sKt.strokePath();
  sKt.generateTexture('slash_katana', 84, 58);
  sKt.destroy();

  // 弓箭普通箭矢 (34x10)
  const arrG = scene.make.graphics({ x: 0, y: 0 }, false);
  arrG.fillStyle(0x52e5ff, 0.5);
  arrG.fillRect(0, 2, 26, 6);
  arrG.fillStyle(0xe2e8f0, 1);
  arrG.fillRect(4, 4, 22, 2);
  arrG.fillStyle(0x52e5ff, 1);
  arrG.fillTriangle(24, 1, 34, 5, 24, 9);
  arrG.fillStyle(0xffe066, 1);
  arrG.fillTriangle(0, 1, 7, 5, 0, 9);
  arrG.generateTexture('arrow_proj', 34, 10);
  arrG.destroy();

  // 弓箭穿透雷爆箭 (44x14)
  const arrH = scene.make.graphics({ x: 0, y: 0 }, false);
  arrH.fillStyle(0xffe066, 0.55);
  arrH.fillEllipse(20, 7, 36, 12);
  arrH.fillStyle(0xffffff, 1);
  arrH.fillRect(4, 5, 28, 4);
  arrH.fillStyle(0x52e5ff, 1);
  arrH.fillTriangle(30, 1, 44, 7, 30, 13);
  arrH.generateTexture('arrow_heavy', 44, 14);
  arrH.destroy();

  // 长枪超长突刺光枪 (138x26)
  const spT = scene.make.graphics({ x: 0, y: 0 }, false);
  spT.fillStyle(0x52e5ff, 0.32);
  spT.fillTriangle(0, 6, 138, 13, 0, 20);
  spT.fillStyle(0xc77dff, 0.8);
  spT.fillTriangle(8, 9, 136, 13, 8, 17);
  spT.fillStyle(0xffffff, 1);
  spT.fillTriangle(26, 11, 138, 13, 26, 15);
  spT.generateTexture('spear_thrust', 138, 26);
  spT.destroy();

  // 长枪旋风枪阵光环 (140x140)
  const spW = scene.make.graphics({ x: 0, y: 0 }, false);
  spW.lineStyle(6, 0x52e5ff, 0.85);
  spW.strokeCircle(70, 70, 62);
  spW.lineStyle(4, 0xc77dff, 0.85);
  spW.strokeCircle(70, 70, 48);
  spW.fillStyle(0x52e5ff, 0.14);
  spW.fillCircle(70, 70, 60);
  spW.generateTexture('spear_whirl', 140, 140);
  spW.destroy();

  // 熔核巨锤：重锤炽焰砸击弧 (96x80)
  const sHm = scene.make.graphics({ x: 0, y: 0 }, false);
  sHm.fillStyle(0xff4500, 0.32);
  sHm.fillCircle(46, 44, 34);
  sHm.lineStyle(12, 0xff5400, 0.92);
  sHm.beginPath();
  sHm.arc(24, 48, 52, -Math.PI * 0.48, Math.PI * 0.25, false);
  sHm.strokePath();
  sHm.lineStyle(5, 0xffe066, 1);
  sHm.beginPath();
  sHm.arc(26, 48, 46, -Math.PI * 0.42, Math.PI * 0.2, false);
  sHm.strokePath();
  sHm.generateTexture('slash_hammer', 96, 80);
  sHm.destroy();

  // 熔核火山冲天火柱 (42x180)
  const lpG = scene.make.graphics({ x: 0, y: 0 }, false);
  lpG.fillStyle(0xff3b00, 0.45);
  lpG.fillRoundedRect(0, 0, 42, 180, 12);
  lpG.fillStyle(0xff7b00, 0.88);
  lpG.fillRoundedRect(8, 8, 26, 172, 8);
  lpG.fillStyle(0xffe066, 0.96);
  lpG.fillRoundedRect(15, 20, 12, 160, 6);
  lpG.generateTexture('lava_pillar', 42, 180);
  lpG.destroy();

  // 45. 新技能特效：雷霆绊索陷阱 (32x18) / 陨龙巨枪 (44x150) / 巨锤大风车光环 (136x136)
  const trG = scene.make.graphics({ x: 0, y: 0 }, false);
  trG.fillStyle(0x1e293b);
  trG.fillRoundedRect(2, 8, 28, 10, 3);
  trG.fillStyle(0x52e5ff);
  trG.fillCircle(16, 8, 6);
  trG.fillStyle(0xffe066);
  trG.fillCircle(16, 8, 3);
  trG.generateTexture('bow_trap', 32, 18);
  trG.destroy();

  const mlG = scene.make.graphics({ x: 0, y: 0 }, false);
  mlG.fillStyle(0x52e5ff, 0.4);
  mlG.fillTriangle(4, 0, 40, 0, 22, 150);
  mlG.fillStyle(0xc77dff, 0.85);
  mlG.fillTriangle(12, 0, 32, 0, 22, 146);
  mlG.fillStyle(0xffffff, 1);
  mlG.fillTriangle(17, 10, 27, 10, 22, 142);
  mlG.generateTexture('meteor_lance', 44, 150);
  mlG.destroy();

  const hsG = scene.make.graphics({ x: 0, y: 0 }, false);
  hsG.lineStyle(10, 0xff5400, 0.8);
  hsG.strokeCircle(68, 68, 56);
  hsG.lineStyle(4, 0xffe066, 0.95);
  hsG.strokeCircle(68, 68, 48);
  hsG.fillStyle(0xff5400, 0.16);
  hsG.fillCircle(68, 68, 54);
  hsG.generateTexture('hammer_spin', 136, 136);
  hsG.destroy();

  // 46. 重构 Boss 专属召唤物与机制贴图
  // 掘墓者滚石 (38x38)
  const bldG = scene.make.graphics({ x: 0, y: 0 }, false);
  bldG.fillStyle(0x4a2f27);
  bldG.fillCircle(19, 19, 17);
  bldG.lineStyle(3, 0xff6b35, 0.9);
  bldG.strokeCircle(19, 19, 16);
  bldG.fillStyle(0x2a1814);
  bldG.fillCircle(13, 14, 5);
  bldG.fillCircle(25, 22, 4);
  bldG.fillStyle(0xffbe0b, 0.9);
  bldG.fillCircle(19, 19, 4);
  bldG.generateTexture('boss_boulder', 38, 38);
  bldG.destroy();

  // 时计师时间齿轮 (38x38)
  const grG = scene.make.graphics({ x: 0, y: 0 }, false);
  grG.lineStyle(4, 0xd4a359, 1);
  grG.strokeCircle(19, 19, 13);
  grG.fillStyle(0x1f2747, 0.95);
  grG.fillCircle(19, 19, 10);
  grG.fillStyle(0x52e5ff, 1);
  grG.fillCircle(19, 19, 5);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    grG.fillStyle(0xffbe0b, 1);
    grG.fillRect(19 + Math.cos(a) * 14 - 2, 19 + Math.sin(a) * 14 - 2, 4, 4);
  }
  grG.generateTexture('boss_gear', 38, 38);
  grG.destroy();

  // 锻造主过热矿核 (44x44)
  const mcG = scene.make.graphics({ x: 0, y: 0 }, false);
  mcG.fillStyle(0x3b1210);
  mcG.fillCircle(22, 22, 20);
  mcG.lineStyle(3, 0xff5400, 1);
  mcG.strokeCircle(22, 22, 19);
  mcG.fillStyle(0xff6b35, 0.95);
  mcG.fillCircle(22, 22, 13);
  mcG.fillStyle(0xfff3d6, 1);
  mcG.fillCircle(22, 22, 6);
  mcG.generateTexture('boss_magma_core', 44, 44);
  mcG.destroy();

  // 审判官星辉光剑 (56x14)
  const lsG = scene.make.graphics({ x: 0, y: 0 }, false);
  lsG.fillStyle(0xffd166, 0.45);
  lsG.fillTriangle(4, 2, 56, 7, 4, 12);
  lsG.fillStyle(0xfff3d6, 1);
  lsG.fillTriangle(12, 4, 54, 7, 12, 10);
  lsG.fillStyle(0xc77dff, 1);
  lsG.fillRect(0, 5, 14, 4);
  lsG.fillStyle(0xffbe0b, 1);
  lsG.fillRect(11, 2, 3, 10);
  lsG.generateTexture('boss_light_sword', 56, 14);
  lsG.destroy();

  // 织霜者冰晶棱镜 (36x48)
  const ipG = scene.make.graphics({ x: 0, y: 0 }, false);
  ipG.fillStyle(0x48cae4, 0.85);
  ipG.fillTriangle(18, 0, 35, 24, 18, 48);
  ipG.fillTriangle(18, 0, 1, 24, 18, 48);
  ipG.lineStyle(2, 0xe0fbff, 1);
  ipG.strokeTriangle(18, 2, 33, 24, 18, 46);
  ipG.fillStyle(0xffffff, 0.95);
  ipG.fillCircle(18, 24, 5);
  ipG.generateTexture('boss_ice_prism', 36, 48);
  ipG.destroy();

  // 织霜者避风冰柱 (44x98)
  const pilG = scene.make.graphics({ x: 0, y: 0 }, false);
  pilG.fillStyle(0x1b4965, 0.92);
  pilG.fillRoundedRect(4, 8, 36, 90, 6);
  pilG.fillStyle(0x62b6cb, 0.88);
  pilG.fillTriangle(4, 12, 22, 0, 40, 12);
  pilG.fillStyle(0xcae9ff, 0.75);
  pilG.fillRect(12, 14, 7, 78);
  pilG.lineStyle(2, 0xe0fbff, 0.95);
  pilG.strokeRoundedRect(4, 8, 36, 90, 6);
  pilG.generateTexture('boss_ice_pillar', 44, 98);
  pilG.destroy();

  // 织霜者尖锐冰锥 (20x40)
  const icG = scene.make.graphics({ x: 0, y: 0 }, false);
  icG.fillStyle(0x4cc9f0, 0.9);
  icG.fillTriangle(2, 0, 18, 0, 10, 40);
  icG.fillStyle(0xe0fbff, 1);
  icG.fillTriangle(6, 2, 14, 2, 10, 34);
  icG.generateTexture('boss_icicle', 20, 40);
  icG.destroy();

  // 虚空裂隙 (48x78)
  const vrG = scene.make.graphics({ x: 0, y: 0 }, false);
  vrG.fillStyle(0x7209b7, 0.35);
  vrG.fillEllipse(24, 39, 44, 74);
  vrG.lineStyle(3, 0xb5179e, 0.95);
  vrG.strokeEllipse(24, 39, 32, 60);
  vrG.fillStyle(0x10002b, 0.95);
  vrG.fillEllipse(24, 39, 18, 44);
  vrG.lineStyle(2, 0x52e5ff, 0.9);
  vrG.strokeEllipse(24, 39, 14, 38);
  vrG.generateTexture('boss_void_rift', 48, 78);
  vrG.destroy();

  // 虚空黑洞 (68x68)
  const bhG = scene.make.graphics({ x: 0, y: 0 }, false);
  bhG.fillStyle(0x7209b7, 0.25);
  bhG.fillCircle(34, 34, 33);
  bhG.lineStyle(3, 0xb5179e, 0.9);
  bhG.strokeCircle(34, 34, 26);
  bhG.lineStyle(2, 0x52e5ff, 0.85);
  bhG.strokeCircle(34, 34, 19);
  bhG.fillStyle(0x05000f, 1);
  bhG.fillCircle(34, 34, 14);
  bhG.generateTexture('boss_blackhole', 68, 68);
  bhG.destroy();

  // 原初共鸣火种 (30x30)
  const roG = scene.make.graphics({ x: 0, y: 0 }, false);
  roG.fillStyle(0xffbe0b, 0.35);
  roG.fillCircle(15, 15, 14);
  roG.fillStyle(0xff9f1c, 0.95);
  roG.fillCircle(15, 15, 9);
  roG.fillStyle(0xffffff, 1);
  roG.fillCircle(15, 15, 4);
  roG.generateTexture('boss_resonance_orb', 30, 30);
  roG.destroy();

  // 地面灼烧火带 (96x18)
  const fzG = scene.make.graphics({ x: 0, y: 0 }, false);
  fzG.fillStyle(0xff4500, 0.65);
  fzG.fillRoundedRect(0, 6, 96, 12, 4);
  fzG.fillStyle(0xffbe0b, 0.9);
  for (let i = 6; i < 90; i += 14) {
    fzG.fillTriangle(i, 12, i + 6, 0, i + 12, 12);
  }
  fzG.generateTexture('boss_fire_zone', 96, 18);
  fzG.destroy();

  // 横向扫射激光 (360x26)
  const hbG = scene.make.graphics({ x: 0, y: 0 }, false);
  hbG.fillStyle(0xffbe0b, 0.32);
  hbG.fillRect(0, 0, 360, 26);
  hbG.fillStyle(0xffe066, 0.85);
  hbG.fillRect(0, 6, 360, 14);
  hbG.fillStyle(0xffffff, 1);
  hbG.fillRect(0, 10, 360, 6);
  hbG.generateTexture('boss_hbeam', 360, 26);
  hbG.destroy();
}
