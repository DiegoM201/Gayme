export interface Card {
  id: string;
  x: number; // percentage or absolute pixels.
  y: number;
  faceUp: boolean;
  zone: string; // 'TOWN', 'DECK_HERO', 'DECK_EPIC_HERO', 'DECK_ROOM', 'DECK_SPELL', 'DECK_BOSS' or 'HAND_player_1' etc., or slot-snapped slots like 'slot_player_1_room_0' ... 'slot_player_1_boss'
  currentOwner: string | null; // player slot ID: 'player_1', 'player_2', 'player_3', 'player_4', or null
  cardType: 'hero' | 'epic_hero' | 'room' | 'boss' | 'spell';
  title: string;
  subtitle?: string;
  description?: string;
  color: string; // Tailwind class
  
  // Boss Monster Card Attributes
  subType?: 'Monster Room' | 'Trap Room' | 'Advanced Monster Room' | 'Advanced Trap Room' | 'Boss' | 'Basic Hero' | 'Epic Hero' | 'Spell';
  xp?: number; // Boss XP value (e.g., 900)
  damage?: number; // Room Damage value (e.g., 2)
  hp?: number; // Hero Health Points (e.g., 6)
  treasure?: string; // Treasure symbols: Cleric (✝), Fighter (⚔), Mage (🔮), Thief (💰)
  effectText?: string;
  image?: string;
  lastMoved?: number; // timestamp of last interaction for z-layer sorting
}

export interface Player {
  id: string; // 'player_1', 'player_2', 'player_3', 'player_4'
  name: string;
  souls: number;
  wounds: number;
  joined: boolean;
}

export interface GameState {
  cards: Card[];
  playerStats: Player[];
  lastUpdatedBy: string | null;
  updatedAt: number;
}

export type PlayerSlot = 'player_1' | 'player_2' | 'player_3' | 'player_4';
