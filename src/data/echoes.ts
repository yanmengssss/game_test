export type EchoId =
  | 'parry_refresh'
  | 'switch_surge'
  | 'resonance_amp'
  | 'cd_haste'
  | 'aerial_dancer'
  | 'execution_edge'
  | 'ult_refund'
  | 'vampiric_skill';

export interface EchoDef {
  id: EchoId;
  name: string;
  tag: string;
  icon: string;
  color: string;
  desc: string;
}

export const ECHOES: EchoDef[] = [
  {
    id: 'parry_refresh',
    name: '弹反瞬息',
    tag: '博弈流',
    icon: '🛡️',
    color: '#ffe066',
    desc: '完美弹反成功时，立即刷新当前武器 [Q] 冷却并额外回复 15 体力。',
  },
  {
    id: 'switch_surge',
    name: '切武剑气',
    tag: '切武流',
    icon: '⚔️',
    color: '#52e5ff',
    desc: '每次触发「切武连斩」必定暴击，并向前斩出一道穿透余烬剑气！',
  },
  {
    id: 'resonance_amp',
    name: '共鸣增幅',
    tag: '元素流',
    icon: '⚛️',
    color: '#c77dff',
    desc: '触发元素共鸣（融化/超导/过载）时，伤害额外 +30% 并获得 +8% 大招能量。',
  },
  {
    id: 'cd_haste',
    name: '余烬极速',
    tag: '技能流',
    icon: '⏱️',
    color: '#7bf1a8',
    desc: '全部四柄武器的 [Q]/[W]/[E] 小技能冷却回复速度加快 20%！',
  },
  {
    id: 'aerial_dancer',
    name: '浮空剑舞',
    tag: '空战流',
    icon: '🪽',
    color: '#80ecff',
    desc: '空中攻击伤害提升 +20%，且空中命中敌人立即刷新冲刺冷却。',
  },
  {
    id: 'execution_edge',
    name: '斩杀锋芒',
    tag: '爆发流',
    icon: '🩸',
    color: '#ff4d5a',
    desc: '对生命值低于 35% 的敌人和 Boss 造成的所有伤害提升 +25%！',
  },
  {
    id: 'ult_refund',
    name: '炉核回流',
    tag: '大招流',
    icon: '☀️',
    color: '#ffbe0b',
    desc: '释放 [R] 终极大招后立即返还 18% 大招能量，并回复 12 点生命值。',
  },
  {
    id: 'vampiric_skill',
    name: '汲魂战技',
    tag: '续航流',
    icon: '💚',
    color: '#52ff9b',
    desc: '使用 [Q]/[W]/[E] 武器小技能时回复 4 点生命值（每 3 秒至多触发一次）。',
  },
];

export function getEchoDef(id: EchoId): EchoDef | undefined {
  return ECHOES.find((e) => e.id === id);
}

export function rollEchoChoices(owned: EchoId[], count = 3): EchoDef[] {
  const pool = ECHOES.filter((e) => !owned.includes(e.id));
  const source = pool.length >= count ? [...pool] : [...ECHOES];
  for (let i = source.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [source[i], source[j]] = [source[j], source[i]];
  }
  return source.slice(0, count);
}
