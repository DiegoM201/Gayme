import { Card } from '../types';

export interface CardTemplate {
  cardType: 'hero' | 'epic_hero' | 'room' | 'boss' | 'spell';
  subType: 'Monster Room' | 'Trap Room' | 'Advanced Monster Room' | 'Advanced Trap Room' | 'Boss' | 'Basic Hero' | 'Epic Hero' | 'Spell';
  title: string;
  subtitle: string;
  description: string;
  color: string; // Tailwind class
  
  xp?: number;
  damage?: number;
  hp?: number;
  treasure?: string; // Cleric (✝), Fighter (⚔), Mage (🔮), Thief (💰)
  effectText?: string;
}

export const CARD_TEMPLATES: CardTemplate[] = [
  // --- BOSS CARDS ---
  {
    cardType: 'boss',
    subType: 'Boss',
    title: 'Draculord',
    subtitle: 'Boss • Cleric (✝)',
    description: '900 XP • Cleric (✝). Level Up: Search the discard pile for a Room card.',
    color: 'from-purple-950 via-slate-900 to-purple-950 border-purple-500',
    xp: 900,
    treasure: 'Cleric',
    effectText: 'Level Up: Search the discard pile for a Room card.'
  },
  {
    cardType: 'boss',
    subType: 'Boss',
    title: 'King Croak',
    subtitle: 'Boss • Fighter (⚔)',
    description: '800 XP • Fighter (⚔). Level Up: Build another Room immediately.',
    color: 'from-emerald-950 via-zinc-900 to-emerald-950 border-emerald-500',
    xp: 800,
    treasure: 'Fighter',
    effectText: 'Level Up: Build another Room immediately.'
  },
  {
    cardType: 'boss',
    subType: 'Boss',
    title: 'Seducia',
    subtitle: 'Boss • Mage (🔮)',
    description: '600 XP • Mage (🔮). Level Up: Draw 2 Spell cards.',
    color: 'from-rose-950 via-neutral-900 to-rose-950 border-rose-500',
    xp: 600,
    treasure: 'Mage',
    effectText: 'Level Up: Draw 2 Spell cards.'
  },
  {
    cardType: 'boss',
    subType: 'Boss',
    title: 'Robobo',
    subtitle: 'Boss • Fighter (⚔)',
    description: '400 XP • Fighter (⚔). Level Up: Add +1 damage to all your rooms this turn.',
    color: 'from-blue-950 via-stone-900 to-blue-950 border-blue-500',
    xp: 400,
    treasure: 'Fighter',
    effectText: 'Level Up: Add +1 damage to all your rooms this turn.'
  },

  // --- ORDINARY ROOMS ---
  {
    cardType: 'room',
    subType: 'Monster Room',
    title: 'Dark Altar',
    subtitle: 'Monster Room (✝ • Cleric)',
    description: '1 Cleric (✝) • 1 DMG. At the end of your turn, look at the top Spell.',
    color: 'from-zinc-900 via-purple-950 to-zinc-950 border-purple-500/50',
    damage: 1,
    treasure: 'Cleric',
    effectText: 'At the end of your turn, look at the top Spell card.'
  },
  {
    cardType: 'room',
    subType: 'Monster Room',
    title: 'Goblin Armory',
    subtitle: 'Monster Room (⚔ • Fighter)',
    description: '2 Fighter (⚔) • 1 DMG. Fighter rooms deal +1 extra DMG.',
    color: 'from-zinc-900 via-stone-900 to-zinc-950 border-amber-600/50',
    damage: 1,
    treasure: 'Fighter',
    effectText: 'If this room is in your dungeon, your Fighter rooms deal +1 damage.'
  },
  {
    cardType: 'room',
    subType: 'Monster Room',
    title: 'Golem Factory',
    subtitle: 'Monster Room (⚔ • Fighter)',
    description: '2 Fighter (⚔) • 2 DMG. Deactivate a Hero once per turn.',
    color: 'from-zinc-900 via-slate-900 to-zinc-950 border-blue-500/50',
    damage: 2,
    treasure: 'Fighter',
    effectText: 'Once per turn, you can deactivate a Hero entering this room.'
  },
  {
    cardType: 'room',
    subType: 'Trap Room',
    title: "Witch's Kitchen",
    subtitle: 'Trap Room (🔮 • Mage)',
    description: '1 Mage (🔮) • 1 DMG. Discard a Room to deal +2 extra DMG.',
    color: 'from-zinc-900 via-rose-950 to-zinc-950 border-rose-500/50',
    damage: 1,
    treasure: 'Mage',
    effectText: 'Discard a Room card: Deal +2 damage to a Hero in this room.'
  },
  {
    cardType: 'room',
    subType: 'Trap Room',
    title: 'Spike Pit',
    subtitle: 'Trap Room (💰 • Thief)',
    description: '1 Thief (💰) • 2 DMG. Simple trap for sneaky thieves.',
    color: 'from-zinc-900 via-yellow-950 to-zinc-950 border-yellow-500/50',
    damage: 2,
    treasure: 'Thief',
    effectText: 'Provides 1 Thief (💰) treasure and deals 2 damage. Simple trap for sneaky thieves.'
  },
  {
    cardType: 'room',
    subType: 'Monster Room',
    title: 'Vampire Lair',
    subtitle: 'Monster Room (✝ • Cleric)',
    description: '1 Cleric (✝) • 3 DMG. Blood-drinking bats await.',
    color: 'from-zinc-900 via-red-950 to-zinc-950 border-red-500/50',
    damage: 3,
    treasure: 'Cleric',
    effectText: 'Provides 1 Cleric (✝) treasure and deals 3 damage. Blood-drinking bats await.'
  },

  // --- BASIC HERO CARDS ---
  {
    cardType: 'hero',
    subType: 'Basic Hero',
    title: 'Cleric Priest',
    subtitle: 'Basic Cleric Hero',
    description: '4 HP • Cleric (✝). Attracted to holy rooms.',
    color: 'from-amber-100 to-yellow-100 text-amber-950 border-amber-400',
    hp: 4,
    treasure: 'Cleric',
    effectText: 'Attracted to dungeons with highest Cleric (✝) treasure.'
  },
  {
    cardType: 'hero',
    subType: 'Basic Hero',
    title: 'Fighter Warrior',
    subtitle: 'Basic Fighter Hero',
    description: '6 HP • Fighter (⚔). Brave swordsman.',
    color: 'from-slate-100 to-slate-200 text-slate-900 border-slate-400',
    hp: 6,
    treasure: 'Fighter',
    effectText: 'Attracted to dungeons with highest Fighter (⚔) treasure.'
  },
  {
    cardType: 'hero',
    subType: 'Basic Hero',
    title: 'Mage Spellcaster',
    subtitle: 'Basic Mage Hero',
    description: '5 HP • Mage (🔮). Seeks spellcraft rooms.',
    color: 'from-purple-100 to-indigo-200 text-slate-950 border-purple-400',
    hp: 5,
    treasure: 'Mage',
    effectText: 'Attracted to dungeons with highest Mage (🔮) treasure.'
  },
  {
    cardType: 'hero',
    subType: 'Basic Hero',
    title: 'Thief Rogue',
    subtitle: 'Basic Thief Hero',
    description: '4 HP • Thief (💰). Enters quietly.',
    color: 'from-emerald-100 to-teal-200 text-teal-950 border-emerald-400',
    hp: 4,
    treasure: 'Thief',
    effectText: 'Attracted to dungeons with highest Thief (💰) treasure.'
  },

  // --- EPIC HERO CARDS ---
  {
    cardType: 'epic_hero',
    subType: 'Epic Hero',
    title: 'High Templar',
    subtitle: 'Epic Cleric Hero',
    description: '11 HP • Cleric (✝). Extremely holy champion!',
    color: 'from-yellow-250 via-amber-200 to-yellow-100 text-amber-950 border-amber-500 shadow-yellow-500/20 shadow-lg',
    hp: 11,
    treasure: 'Cleric',
    effectText: 'Attracted to maximum Cleric (✝) dungeons. Deals 2 wounds if he survives.'
  },
  {
    cardType: 'epic_hero',
    subType: 'Epic Hero',
    title: 'Ironborn Knight',
    subtitle: 'Epic Fighter Hero',
    description: '13 HP • Fighter (⚔). Unbreakable armor!',
    color: 'from-slate-250 via-zinc-200 to-slate-100 text-zinc-950 border-zinc-500 shadow-zinc-500/20 shadow-lg',
    hp: 13,
    treasure: 'Fighter',
    effectText: 'Attracted to maximum Fighter (⚔) dungeons. Deals 2 wounds if he survives.'
  },
  {
    cardType: 'epic_hero',
    subType: 'Epic Hero',
    title: 'Archmage Zephyr',
    subtitle: 'Epic Mage Hero',
    description: '12 HP • Mage (🔮). Spells are useless.',
    color: 'from-violet-250 via-purple-200 to-violet-100 text-purple-950 border-purple-500 shadow-purple-500/20 shadow-lg',
    hp: 12,
    treasure: 'Mage',
    effectText: 'Attracted to maximum Mage (🔮) dungeons. Immune to Spell cards played by players.'
  },
  {
    cardType: 'epic_hero',
    subType: 'Epic Hero',
    title: 'Shadow Assassin',
    subtitle: 'Epic Thief Hero',
    description: '10 HP • Thief (💰). Striking from shadows.',
    color: 'from-emerald-250 via-teal-200 to-emerald-100 text-teal-950 border-teal-500 shadow-teal-500/20 shadow-lg',
    hp: 10,
    treasure: 'Thief',
    effectText: 'Attracted to maximum Thief (💰) dungeons. Bypasses the first room in the dungeon.'
  },

  // --- SPELLS ---
  {
    cardType: 'spell',
    subType: 'Spell',
    title: 'Freeze',
    subtitle: 'Spell Card',
    description: 'Deactivate any single Room in an opponent\'s dungeon this turn.',
    color: 'from-indigo-900 via-slate-900 to-indigo-900 border-cyan-400 text-blue-100',
    effectText: 'Deactivate any single Room in an opponent\'s dungeon this turn.'
  },
  {
    cardType: 'spell',
    subType: 'Spell',
    title: 'Cave-In',
    subtitle: 'Spell Card',
    description: 'Deal 3 damage to any Hero inside your dungeon.',
    color: 'from-orange-900 via-zinc-900 to-orange-950 border-orange-500 text-orange-100',
    effectText: 'Deal 3 damage to any Hero inside your dungeon.'
  },
  {
    cardType: 'spell',
    subType: 'Spell',
    title: 'Motivate',
    subtitle: 'Spell Card',
    description: 'Double the treasure rating of one of your rooms for attraction.',
    color: 'from-yellow-800 via-stone-900 to-yellow-950 border-yellow-500 text-yellow-105',
    effectText: 'Double the treasure rating of one of your rooms for attraction.'
  }
];

export function generateInitialCards(): Card[] {
  const cards: Card[] = [];
  let cardIdCounter = 1;

  const shuffle = <T>(array: T[]): T[] => {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const bossTemplates = CARD_TEMPLATES.filter(t => t.cardType === 'boss');
  const roomTemplates = CARD_TEMPLATES.filter(t => t.cardType === 'room');
  const basicHeroTemplates = CARD_TEMPLATES.filter(t => t.cardType === 'hero');
  const epicHeroTemplates = CARD_TEMPLATES.filter(t => t.cardType === 'epic_hero');
  const spellTemplates = CARD_TEMPLATES.filter(t => t.cardType === 'spell');

  // Let's create realistic decks
  const Heroes = shuffle([...basicHeroTemplates, ...basicHeroTemplates, ...basicHeroTemplates, ...basicHeroTemplates]); // 16 basic heroes
  const EpicHeroes = shuffle([...epicHeroTemplates, ...epicHeroTemplates, ...epicHeroTemplates]); // 12 epic heroes
  const Rooms = shuffle([...roomTemplates, ...roomTemplates, ...roomTemplates]); // 18 rooms
  const Spells = shuffle([...spellTemplates, ...spellTemplates, ...spellTemplates]); // 9 spells
  const Bosses = shuffle([...bossTemplates]);

  // Staggering cards visually in their decks on a 1920x1080 canvas
  // Basic Heroes Deck
  Heroes.forEach((t, i) => {
    cards.push({
      id: `hero_${cardIdCounter++}`,
      x: 55 + i * 0.3, 
      y: 60 - i * 0.3,
      faceUp: false,
      zone: 'DECK_HERO',
      currentOwner: null,
      cardType: t.cardType,
      subType: t.subType,
      title: t.title,
      subtitle: t.subtitle,
      description: t.description,
      color: t.color,
      hp: t.hp,
      treasure: t.treasure,
      effectText: t.effectText
    });
  });

  // Epic Heroes Deck
  EpicHeroes.forEach((t, i) => {
    cards.push({
      id: `epic_hero_${cardIdCounter++}`,
      x: 170 + i * 0.3,
      y: 60 - i * 0.3,
      faceUp: false,
      zone: 'DECK_EPIC_HERO',
      currentOwner: null,
      cardType: t.cardType,
      subType: t.subType,
      title: t.title,
      subtitle: t.subtitle,
      description: t.description,
      color: t.color,
      hp: t.hp,
      treasure: t.treasure,
      effectText: t.effectText
    });
  });

  // Rooms Deck
  Rooms.forEach((t, i) => {
    cards.push({
      id: `room_${cardIdCounter++}`,
      x: 285 + i * 0.3,
      y: 60 - i * 0.3,
      faceUp: false,
      zone: 'DECK_ROOM',
      currentOwner: null,
      cardType: t.cardType,
      subType: t.subType,
      title: t.title,
      subtitle: t.subtitle,
      description: t.description,
      color: t.color,
      damage: t.damage,
      treasure: t.treasure,
      effectText: t.effectText
    });
  });

  // Spells Deck
  Spells.forEach((t, i) => {
    cards.push({
      id: `spell_${cardIdCounter++}`,
      x: 400 + i * 0.3,
      y: 60 - i * 0.3,
      faceUp: false,
      zone: 'DECK_SPELL',
      currentOwner: null,
      cardType: t.cardType,
      subType: t.subType,
      title: t.title,
      subtitle: t.subtitle,
      description: t.description,
      color: t.color,
      effectText: t.effectText
    });
  });

  // Boss Deck
  Bosses.forEach((t, i) => {
    cards.push({
      id: `boss_${cardIdCounter++}`,
      x: 515 + i * 0.3,
      y: 60 - i * 0.3,
      faceUp: false,
      zone: 'DECK_BOSS',
      currentOwner: null,
      cardType: t.cardType,
      subType: t.subType,
      title: t.title,
      subtitle: t.subtitle,
      description: t.description,
      color: t.color,
      xp: t.xp,
      treasure: t.treasure,
      effectText: t.effectText
    });
  });

  return cards;
}
