import React, { useState, useEffect, useRef } from 'react';
import { Card, PlayerSlot } from '../types';
import { RotateCcw, FlipHorizontal, Home, HelpCircle, Eye, ArrowDown } from 'lucide-react';

interface CardItemProps {
  card: Card;
  currentPlayerSlot: PlayerSlot | null;
  onUpdate: (updatedFields: Partial<Card>) => void;
  onSendToBottom: (cardId: string, deckType: string) => void;
  scale?: number;
  zIndex?: number;
}

export const CardItem: React.FC<CardItemProps> = ({
  card,
  currentPlayerSlot,
  onUpdate,
  onSendToBottom,
  scale = 1,
  zIndex = 20,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [cardPosition, setCardPosition] = useState({ x: card.x, y: card.y });
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [contextMenuPos, setContextMenuPos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // Sync positions when updated from database
  useEffect(() => {
    if (!isDragging) {
      setCardPosition({ x: card.x, y: card.y });
    }
  }, [card.x, card.y, isDragging]);

  const isCardInHand = card.zone.startsWith('HAND_');
  const cardHandNumber = isCardInHand ? card.zone.replace('HAND_', '') : null;
  const isHandOwner = cardHandNumber && currentPlayerSlot === `player_${cardHandNumber}`;
  
  // Rule: If card is inside ANY hand zone, it is private.
  // It is visible face-up to its hand owner, but to all other players it's seen as a card-back!
  const isCurrentlyMasked = isCardInHand && !isHandOwner;

  // Render front of card if face-up AND not masked. 
  // Show face-up if in own hand (even if database says faceDown, the owner should see it, but others see backing)
  const isRevealed = card.faceUp && !isCurrentlyMasked;

  // Drag Handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return; // Only left click
    e.preventDefault();
    startDrag(e.clientX, e.clientY);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    startDrag(touch.clientX, touch.clientY);
  };

  const startDrag = (clientX: number, clientY: number) => {
    setIsDragging(true);
    setShowContextMenu(false);
    
    // Find the board container's size to calculate proportional movement
    const cardEl = cardRef.current;
    if (!cardEl) return;
    
    const boardEl = cardEl.closest('.tabletop-board');
    if (!boardEl) return;
    
    const rect = boardEl.getBoundingClientRect();
    
    // Position of cursor relative to board in terms of pixel coords (0 to 1920, 0 to 1080)
    const cursorX = ((clientX - rect.left) / rect.width) * 1920;
    const cursorY = ((clientY - rect.top) / rect.height) * 1080;
    
    setDragStart({
      x: cursorX - card.x,
      y: cursorY - card.y
    });
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      moveDrag(e.clientX, e.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      moveDrag(e.touches[0].clientX, e.touches[0].clientY);
    };

    const moveDrag = (clientX: number, clientY: number) => {
      const cardEl = cardRef.current;
      if (!cardEl) return;
      const boardEl = cardEl.closest('.tabletop-board');
      if (!boardEl) return;
      
      const rect = boardEl.getBoundingClientRect();
      const cursorX = ((clientX - rect.left) / rect.width) * 1920;
      const cursorY = ((clientY - rect.top) / rect.height) * 1080;
      
      let newX = cursorX - dragStart.x;
      let newY = cursorY - dragStart.y;
      
      // Clamp cards inside table bounds (width: 100px, height: 140px)
      newX = Math.max(0, Math.min(1920 - 100, newX));
      newY = Math.max(0, Math.min(1080 - 140, newY));
      
      setCardPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      endDrag();
    };

    const endDrag = () => {
      setIsDragging(false);
      
      const cardEl = cardRef.current;
      if (!cardEl) return;
      const boardEl = cardEl.closest('.tabletop-board');
      if (!boardEl) return;

      const finalX = cardPosition.x;
      const finalY = cardPosition.y;
      
      let targetZone = 'BOARD';
      let targetOwner: string | null = null;

      // Group logical zones based on final unscaled pixel coordinates
      if (finalY >= 40 && finalY <= 220 && finalX >= 40 && finalX <= 640) {
        if (card.cardType === 'hero') targetZone = 'DECK_HERO';
        else if (card.cardType === 'epic_hero') targetZone = 'DECK_EPIC_HERO';
        else if (card.cardType === 'room') targetZone = 'DECK_ROOM';
        else if (card.cardType === 'spell') targetZone = 'DECK_SPELL';
        else if (card.cardType === 'boss') targetZone = 'DECK_BOSS';
      } else if (finalY >= 40 && finalY <= 220 && finalX >= 680 && finalX <= 1880) {
        targetZone = 'TOWN';
      } else if (finalY >= 250 && finalY <= 610 && finalX >= 40 && finalX <= 940) {
        targetZone = 'BOARD_PLAYER_1';
        targetOwner = 'player_1';
      } else if (finalY >= 250 && finalY <= 610 && finalX >= 980 && finalX <= 1880) {
        targetZone = 'BOARD_PLAYER_2';
        targetOwner = 'player_2';
      } else if (finalY >= 650 && finalY <= 1010 && finalX >= 40 && finalX <= 940) {
        targetZone = 'BOARD_PLAYER_3';
        targetOwner = 'player_3';
      } else if (finalY >= 650 && finalY <= 1010 && finalX >= 980 && finalX <= 1880) {
        targetZone = 'BOARD_PLAYER_4';
        targetOwner = 'player_4';
      }

      onUpdate({
        x: finalX,
        y: finalY,
        zone: targetZone,
        currentOwner: targetOwner,
        lastMoved: Date.now(),
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchend', handleMouseUp);
    window.addEventListener('touchmove', handleTouchMove);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchend', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
    };
  }, [isDragging, cardPosition, card.zone, card.currentOwner, dragStart]);

  // Double-Click -> Flip
  const handleDoubleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    onUpdate({ faceUp: !card.faceUp });
  };

  // Context Menu -> Right Click
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    const boardEl = cardRef.current?.closest('.tabletop-board');
    if (!boardEl) return;
    
    const rect = boardEl.getBoundingClientRect();
    setContextMenuPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
    setShowContextMenu(true);
  };

  // Close context menu on external click
  useEffect(() => {
    if (!showContextMenu) return;
    const hideMenu = () => setShowContextMenu(false);
    window.addEventListener('click', hideMenu);
    return () => window.removeEventListener('click', hideMenu);
  }, [showContextMenu]);

  // Card coloring themes based on category
  const getCardTheme = () => {
    if (!isRevealed) {
      // Elegant Geometric Balance backing with dark emerald core
      return 'bg-radial from-emerald-950 via-zinc-950 to-emerald-950 border-2 border-emerald-500/40 text-emerald-400 shadow-xl shadow-black/40';
    }
    
    switch (card.cardType) {
      case 'boss':
        return 'bg-gradient-to-br from-zinc-900 via-purple-950 to-neutral-950 border-2 border-purple-500/50 text-slate-100 shadow-xl';
      case 'room':
        return 'bg-gradient-to-br from-zinc-900 via-amber-950 to-neutral-950 border-2 border-amber-600/50 text-amber-100 shadow-lg';
      case 'hero':
        // Hero theme: Light-colored with elegant borders
        return 'bg-gradient-to-br from-slate-50 via-zinc-100 to-stone-200 border-2 border-stone-400/50 text-stone-900 shadow-lg';
      case 'spell':
        return 'bg-gradient-to-br from-zinc-900 via-rose-950 to-neutral-950 border-2 border-rose-500/50 text-rose-100 shadow-lg';
      default:
        return 'bg-zinc-900 border border-white/10 text-white';
    }
  };

  const getTreasureSymbol = (treasure?: string) => {
    switch (treasure) {
      case 'Cleric': return '✝ Cleric';
      case 'Fighter': return '⚔ Fighter';
      case 'Mage': return '🔮 Mage';
      case 'Thief': return '💰 Thief';
      default: return treasure || '';
    }
  };

  return (
    <>
      <div
        id={`card-${card.id}`}
        ref={cardRef}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onDoubleClick={handleDoubleClick}
        onContextMenu={handleContextMenu}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          left: `${cardPosition.x}px`,
          top: `${cardPosition.y}px`,
          width: '100px',
          height: '140px',
          zIndex: isDragging ? 1000 : zIndex,
          transform: isDragging ? 'scale(1.05) rotate(2deg)' : '',
        }}
        className={`absolute rounded-md cursor-grab active:cursor-grabbing transition-shadow flex flex-col p-1 select-none overflow-hidden ${getCardTheme()} ${
          isDragging ? 'shadow-2xl opacity-90' : 'hover:shadow-md'
        }`}
      >
        {!isRevealed ? (
          // CARD BACKING DESIGN
          <div className="w-full h-full flex flex-col items-center justify-between border border-amber-600/30 rounded p-1 text-center bg-stone-950/40 relative">
            <div className="text-[9px] font-mono tracking-widest text-amber-600/50 uppercase mt-1">Boss Monster</div>
            <div className="my-auto flex flex-col items-center">
              <div className="w-6 h-6 border border-amber-500/60 rounded-full flex items-center justify-center transform rotate-45 mb-1 bg-stone-900">
                <div className="w-3.5 h-3.5 bg-amber-500/80 rounded-sm"></div>
              </div>
              <div className="text-[10px] font-semibold text-amber-500/80 font-serif leading-tight tracking-wide">
                {isCurrentlyMasked ? 'HIDDEN' : 'DECK CARD'}
              </div>
              {isCurrentlyMasked && (
                <div className="text-[7px] text-amber-600/40 font-mono mt-0.5 uppercase">Player {cardHandNumber}'s Hand</div>
              )}
            </div>
            <div className="text-[8px] font-mono text-amber-600/30">Face Down</div>
          </div>
        ) : (
          // CARD FRONT DESIGN
          <div className="w-full h-full flex flex-col justify-between border border-white/10 rounded p-1 bg-black/20 text-left relative">
            <div className="flex justify-between items-start gap-1">
              <span className="text-[9px] font-bold font-serif leading-tight tracking-tight line-clamp-1 text-white">
                {card.title}
              </span>
              
              {/* Status badges (HP for heroes, XP for bosses, Damage for rooms) */}
              {card.hp !== undefined && (
                <span className="text-[7.5px] font-mono font-bold px-1 rounded-sm leading-none py-0.5 bg-red-600 text-white whitespace-nowrap">
                  ❤️{card.hp}
                </span>
              )}
              {card.xp !== undefined && (
                <span className="text-[7.5px] font-mono font-bold px-1 rounded-sm leading-none py-0.5 bg-amber-500 text-slate-950 whitespace-nowrap">
                  👑{card.xp}
                </span>
              )}
              {card.damage !== undefined && (
                <span className="text-[7.5px] font-mono font-bold px-1 rounded-sm leading-none py-0.5 bg-red-950 text-red-200 border border-red-500/20 whitespace-nowrap">
                  🗡️{card.damage}
                </span>
              )}
            </div>

            {/* Subtype/Label */}
            <div className="text-[7px] font-mono text-emerald-400 opacity-90 leading-none mt-0.5 uppercase tracking-wide">
              {card.subType || card.cardType}
            </div>

            {/* Middle decorative Divider or Treasure symbols */}
            <div className="flex-grow flex items-center justify-between my-0.5 px-0.5 border-y border-white/5 py-0.5">
              {card.treasure ? (
                <div className="text-[9px] font-mono text-amber-400 font-bold leading-none">
                  {card.treasure === 'Cleric' && '✝'}
                  {card.treasure === 'Fighter' && '⚔'}
                  {card.treasure === 'Mage' && '🔮'}
                  {card.treasure === 'Thief' && '💰'}
                </div>
              ) : (
                <div className="text-[9px] text-zinc-600">•</div>
              )}
              <div className="text-[8px] opacity-70">
                {card.cardType === 'boss' && '👑'}
                {card.cardType === 'hero' && '⚔️'}
                {card.cardType === 'room' && '🚪'}
                {card.cardType === 'spell' && '⚡'}
              </div>
            </div>

            {/* Description Text */}
            <p className="text-[6.2px] leading-[7.5px] tracking-tight font-sans line-clamp-2 opacity-85">
              {card.effectText || card.description}
            </p>

            {/* Bottom Panel Rewards */}
            <div className="flex items-center justify-between text-[6.5px] font-mono border-t border-white/10 pt-0.5 mt-0.5">
              <span className="capitalize text-[6.5px] font-mono opacity-50">
                {card.cardType}
              </span>
              <div className="flex gap-1">
                {card.souls && <span className="text-yellow-400 font-bold">★{card.souls}</span>}
                {card.wounds && <span className="text-red-500 font-bold">💀{card.wounds}</span>}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MAGNIFIER SCALE-UP EFFECT ON HOVER */}
      {isHovered && !isDragging && (
        <div
          style={{
            left: `${card.x + 3}%`,
            top: `${card.y - 12}%`,
            zIndex: 100,
          }}
          className={`absolute rounded-xl p-4 w-64 pointer-events-none transition-all border-2 shadow-2xl flex flex-col gap-2 ${
            card.cardType === 'boss' ? 'bg-zinc-950 border-purple-500 text-zinc-100' :
            card.cardType === 'room' ? 'bg-stone-900 border-amber-600 text-amber-100' :
            card.cardType === 'hero' || card.cardType === 'epic_hero' ? 'bg-zinc-90 w-64 text-zinc-900 border-amber-500 shadow-amber-500/50 bg-stone-50' :
            'bg-slate-950 border-rose-500 text-rose-100'
          }`}
        >
          {isRevealed ? (
            <>
              <div className="flex justify-between items-start gap-1">
                <h4 className="font-serif font-bold text-sm tracking-tight leading-tight">{card.title}</h4>
                {card.hp !== undefined && (
                  <span className="bg-red-600 text-white font-mono text-xs font-bold px-2 py-0.5 rounded shadow whitespace-nowrap">
                    ❤️ {card.hp} HP
                  </span>
                )}
                {card.xp !== undefined && (
                  <span className="bg-amber-500 text-slate-950 font-mono text-xs font-black px-2 py-0.5 rounded shadow whitespace-nowrap">
                    👑 {card.xp} XP
                  </span>
                )}
                {card.damage !== undefined && (
                  <span className="bg-red-950 text-red-200 border border-red-700/50 font-mono text-xs font-bold px-1.5 py-0.5 rounded shadow whitespace-nowrap">
                    🗡️ {card.damage} DMG
                  </span>
                )}
              </div>
              
              <div className="flex items-center justify-between text-[10px] font-mono opacity-80 uppercase border-b border-white/10 pb-1.5 -mt-1">
                <span className="text-emerald-400 font-bold">{card.subType}</span>
                {card.treasure && (
                  <span className="bg-white/10 px-1.5 py-0.5 rounded border border-white/5 text-amber-400">
                    {getTreasureSymbol(card.treasure)}
                  </span>
                )}
              </div>

              <div className="text-xs font-sans leading-relaxed py-1 whitespace-pre-wrap">
                {card.effectText || card.description}
              </div>

              <div className="flex justify-between items-center text-[10px] font-mono border-t border-white/10 pt-1.5 mt-1">
                <span className="opacity-50 uppercase tracking-wider">{card.cardType}</span>
                <span className="text-stone-400">ID: {card.id.split('_').pop()}</span>
              </div>
            </>
          ) : (
            <div className="text-center py-4 flex flex-col items-center">
              <HelpCircle className="w-6 h-6 text-amber-500 mb-1" />
              <p className="text-xs text-amber-500 font-mono font-bold">Mystery Card ({card.cardType})</p>
              <p className="text-[10px] text-stone-500 mt-1">Unlock or flip to reveal specs</p>
            </div>
          )}
        </div>
      )}

      {/* RIGHT-CLICK CONTEXT MENU */}
      {showContextMenu && (
        <div
          style={{
            left: `${contextMenuPos.x}px`,
            top: `${contextMenuPos.y}px`,
            zIndex: 99,
          }}
          className="absolute bg-stone-900/95 border border-amber-500/30 rounded-lg shadow-2xl p-1.5 w-44 text-stone-200 text-xs flex flex-col gap-0.5"
        >
          <div className="text-[9px] font-mono font-bold text-amber-500 px-2 py-0.5 border-b border-stone-800 uppercase tracking-widest leading-none mb-1">
            Card Options
          </div>
          
          <button
            onClick={() => onUpdate({ faceUp: !card.faceUp })}
            className="flex items-center gap-2 w-full text-left px-2 py-1.5 rounded hover:bg-stone-800 hover:text-white transition-colors"
          >
            <FlipHorizontal className="w-3.5 h-3.5 text-blue-400" />
            <span>{card.faceUp ? 'Flip Face Down' : 'Flip Face Up'}</span>
          </button>

          {currentPlayerSlot && (
            <button
              onClick={() => {
                const pIndex = currentPlayerSlot.replace('player_', '');
                onUpdate({
                  zone: `HAND_${pIndex}`,
                  currentOwner: currentPlayerSlot,
                  faceUp: true, // Auto face up in hand for the owner
                });
              }}
              className="flex items-center gap-2 w-full text-left px-2 py-1.5 rounded hover:bg-stone-800 hover:text-white transition-colors"
            >
              <Eye className="w-3.5 h-3.5 text-purple-400" />
              <span>Send to My Hand</span>
            </button>
          )}

          <button
            onClick={() => onUpdate({ zone: 'TOWN', currentOwner: null, faceUp: true })}
            className="flex items-center gap-2 w-full text-left px-2 py-1.5 rounded hover:bg-stone-800 hover:text-white transition-colors"
          >
            <Home className="w-3.5 h-3.5 text-emerald-400" />
            <span>Send to The Town</span>
          </button>

          <button
            onClick={() => {
              // Extract deck type
              let deckType = 'DECK_HERO';
              if (card.cardType === 'room') deckType = 'DECK_ROOM';
              else if (card.cardType === 'spell') deckType = 'DECK_SPELL';
              else if (card.cardType === 'boss') deckType = 'DECK_BOSS';
              onSendToBottom(card.id, deckType);
            }}
            className="flex items-center gap-2 w-full text-left px-2 py-1.5 rounded hover:bg-stone-800 hover:text-white transition-colors"
          >
            <ArrowDown className="w-3.5 h-3.5 text-yellow-500" />
            <span>Send to Bottom of Deck</span>
          </button>

          <div className="border-t border-stone-800 my-0.5"></div>

          <div className="text-[8px] font-mono text-stone-500 px-2 pt-0.5 leading-none">
            Id: {card.id}
          </div>
        </div>
      )}
    </>
  );
};
