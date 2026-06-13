import React from 'react';
import { Player, PlayerSlot } from '../types';
import { ShieldAlert, Trophy, UserPlus, LogOut } from 'lucide-react';

interface PlayerAreaProps {
  slotId: PlayerSlot;
  player: Player | null; // From firebase sync
  localPlayerSlot: PlayerSlot | null;
  onJoin: (slotId: PlayerSlot, name: string) => void;
  onLeave: (slotId: PlayerSlot) => void;
  onUpdateStats: (slotId: PlayerSlot, stats: { souls?: number; wounds?: number }) => void;
  style?: React.CSSProperties;
}

export const PlayerArea: React.FC<PlayerAreaProps> = ({
  slotId,
  player,
  localPlayerSlot,
  onJoin,
  onLeave,
  onUpdateStats,
  style,
}) => {
  const isLocalStorageOrActiveUser = localPlayerSlot === slotId;
  const isOccupied = player && player.joined;
  const pNum = slotId.replace('player_', '');

  const handleJoinClick = () => {
    const inputName = prompt(`Enter character / player name for Player ${pNum}:`, `Dungeon Lord ${pNum}`);
    if (inputName && inputName.trim() !== '') {
      onJoin(slotId, inputName.trim());
    }
  };

  const adjustSouls = (amount: number) => {
    if (!player) return;
    const current = player.souls || 0;
    onUpdateStats(slotId, { souls: Math.max(0, current + amount) });
  };

  const adjustWounds = (amount: number) => {
    if (!player) return;
    const current = player.wounds || 0;
    onUpdateStats(slotId, { wounds: Math.max(0, current + amount) });
  };

  // Color theme corresponding to Player
  const getThemeColors = () => {
    switch (slotId) {
      case 'player_1':
        return {
          bg: isLocalStorageOrActiveUser 
            ? 'bg-emerald-950/30 border-2 border-emerald-400/60 shadow-[0_0_30px_rgba(52,211,153,0.15)]' 
            : 'bg-black/35 border border-white/10 shadow-md',
          titleColor: 'text-emerald-400 font-bold',
          accent: 'emerald',
        };
      case 'player_2':
        return {
          bg: isLocalStorageOrActiveUser 
            ? 'bg-indigo-950/30 border-2 border-indigo-400/60 shadow-[0_0_30px_rgba(99,102,241,0.15)]' 
            : 'bg-black/35 border border-white/10 shadow-md',
          titleColor: 'text-indigo-400 font-bold',
          accent: 'indigo',
        };
      case 'player_3':
        return {
          bg: isLocalStorageOrActiveUser 
            ? 'bg-fuchsia-950/30 border-2 border-fuchsia-400/60 shadow-[0_0_30px_rgba(217,70,239,0.15)]' 
            : 'bg-black/35 border border-white/10 shadow-md',
          titleColor: 'text-fuchsia-400 font-bold',
          accent: 'fuchsia',
        };
      case 'player_4':
        return {
          bg: isLocalStorageOrActiveUser 
            ? 'bg-amber-955/30 border-2 border-amber-400/60 shadow-[0_0_30px_rgba(245,158,11,0.15)]' 
            : 'bg-black/35 border border-white/10 shadow-md',
          titleColor: 'text-amber-400 font-bold',
          accent: 'amber',
        };
      default:
        return {
          bg: 'bg-black/35 border border-white/10 shadow-lg',
          titleColor: 'text-stone-300 font-semibold',
          accent: 'slate',
        };
    }
  };

  const currentTheme = getThemeColors();

  return (
    <div 
      style={style}
      className={`flex flex-col rounded-xl overflow-hidden ${currentTheme.bg} backdrop-blur-sm p-3 transition-all duration-300 absolute`}
    >
      
      {/* 1. HEADER (JOIN & BIO CONTROLS) */}
      <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-2">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md flex items-center justify-center font-mono font-bold text-[10px] text-emerald-950 bg-emerald-400 shadow-sm">
            {pNum}
          </div>
          {isOccupied ? (
            <div className="flex items-center gap-2">
              <span className={`font-sans text-xs tracking-wide uppercase ${currentTheme.titleColor}`}>
                {player.name}
              </span>
              {isLocalStorageOrActiveUser && (
                <span className="text-[8px] bg-emerald-400/15 text-emerald-300 border border-emerald-400/30 px-1 py-0.2 rounded font-mono">
                  YOU
                </span>
              )}
            </div>
          ) : (
            <span className="text-stone-500 font-mono text-[11px] italic">
              Seat empty
            </span>
          )}
        </div>

        {/* JOIN/LEAVE SLOTS */}
        <div>
          {isOccupied ? (
            <button
              onClick={() => onLeave(slotId)}
              title="Leave Slot"
              className="text-stone-400 hover:text-red-400 transition-colors cursor-pointer p-1 rounded-md hover:bg-white/5"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={handleJoinClick}
              className="flex items-center gap-1 text-[10px] bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/20 font-mono px-2 py-0.5 rounded-md transition-all cursor-pointer shadow-sm"
            >
              <UserPlus className="w-3 h-3" />
              <span>Claim Seat</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. BODY COLUMNS (TRACKERS & DRDROP ZONE LABELS) */}
      <div className="grid grid-cols-12 gap-3 flex-grow">
        
        {/* LEFT COLUMN: COUNTERS (Souls & Wounds) - Takes 2 col-span */}
        <div className="col-span-2 flex flex-col gap-1 justify-center border-r border-white/10 pr-2">
          
          {/* SOULS TRACKER */}
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between text-[8px] uppercase text-amber-500 font-bold tracking-wider">
              <span>Souls</span>
              <span className="text-[10px]">★</span>
            </div>
            <div className="flex items-center justify-between bg-black/40 p-1 px-2 rounded-full border border-amber-500/30 h-7">
              <button
                disabled={!isOccupied}
                onClick={() => adjustSouls(-1)}
                className="w-4.5 h-4.5 flex items-center justify-center bg-white/10 hover:bg-white/20 disabled:opacity-20 rounded-full font-bold text-xs text-stone-200 transition-all active:scale-95"
              >
                -
              </button>
              <span className="font-mono font-bold text-sm text-amber-400">
                {player?.souls || 0}
              </span>
              <button
                disabled={!isOccupied}
                onClick={() => adjustSouls(1)}
                className="w-4.5 h-4.5 flex items-center justify-center bg-white/10 hover:bg-white/20 disabled:opacity-20 rounded-full font-bold text-xs text-stone-200 transition-all active:scale-95"
              >
                +
              </button>
            </div>
          </div>
 
          {/* WOUNDS TRACKER */}
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between text-[8px] uppercase text-red-400 font-bold tracking-wider">
              <span>Wounds</span>
              <span className="text-[10px]">💀</span>
            </div>
            <div className="flex items-center justify-between bg-black/40 p-1 px-2 rounded-full border border-red-500/30 h-7">
              <button
                disabled={!isOccupied}
                onClick={() => adjustWounds(-1)}
                className="w-4.5 h-4.5 flex items-center justify-center bg-white/10 hover:bg-white/20 disabled:opacity-20 rounded-full font-bold text-xs text-stone-200 transition-all active:scale-95"
              >
                -
              </button>
              <span className="font-mono font-bold text-sm text-red-400">
                {player?.wounds || 0}
              </span>
              <button
                disabled={!isOccupied}
                onClick={() => adjustWounds(1)}
                className="w-4.5 h-4.5 flex items-center justify-center bg-white/10 hover:bg-white/20 disabled:opacity-20 rounded-full font-bold text-xs text-stone-200 transition-all active:scale-95"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* MIDDLE COLUMN: 5 EXPLICIT ROOM SLOTS CHAINED HORIZONTALLY */}
        <div className="col-span-8 flex flex-col justify-between border-r border-white/10 pr-2">
          <div className="text-[8px] font-mono opacity-80 text-emerald-400 uppercase tracking-widest text-center mb-1 font-bold">
            ⚔️ Dungeon Room Slots ⚔️
          </div>
          
          <div className="grid grid-cols-5 gap-1.5 flex-grow">
            {[0, 1, 2, 3, 4].map((slotIdx) => (
              <div
                key={slotIdx}
                className="border border-dashed border-emerald-500/20 rounded-lg flex flex-col items-center justify-between py-1 bg-black/20 hover:border-emerald-400/40 transition-all relative"
              >
                <span className="text-[8px] font-mono text-emerald-300 font-bold">Slot {slotIdx + 1}</span>
                <span className="text-[11px] font-mono leading-none tracking-widest text-[#ffffff1c] uppercase font-black">ROOM</span>
                <span className="text-[6px] font-mono text-stone-500">Drag/Play Room</span>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT COLUMN: 1 DEDICATED BOSS SLOT */}
        <div className="col-span-2 flex flex-col justify-between">
          <div className="text-[8px] font-mono opacity-80 text-purple-400 uppercase tracking-widest text-center mb-1 font-bold">
            👑 Boss Slot
          </div>
          
          <div className="border border-dashed border-purple-500/30 rounded-lg flex-grow flex flex-col items-center justify-between py-1 bg-purple-950/5 hover:border-purple-400/40 transition-all relative">
            <span className="text-[8px] font-mono text-purple-300 font-bold font-semibold">BOSS</span>
            <div className="text-sm font-serif">👑</div>
            <span className="text-[6px] font-mono text-stone-500">Drag/Play Boss</span>
          </div>
        </div>

      </div>
    </div>
  );
};
