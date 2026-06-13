import { useState, useEffect, useRef } from 'react';
import { Card, GameState, Player, PlayerSlot } from './types';
import { CARD_TEMPLATES, generateInitialCards } from './data/cards';
import { subscribeToRoom, updateRoomState, isFirebaseActive } from './lib/firebase';
import { CardItem } from './components/CardItem';
import { PlayerArea } from './components/PlayerArea';
import { 
  Trophy, 
  RefreshCw, 
  Layers, 
  Copy, 
  Check, 
  HelpCircle, 
  User, 
  Compass, 
  VolumeX, 
  Volume2, 
  BookOpen, 
  Sparkles,
  Link2
} from 'lucide-react';

export default function App() {
  const [roomId, setRoomId] = useState<string>('Lobby');
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [localPlayerSlot, setLocalPlayerSlot] = useState<PlayerSlot | null>(null);
  const [playerName, setPlayerName] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [zoomScale, setZoomScale] = useState(1.0);
  const [hoveredDeckInfo, setHoveredDeckInfo] = useState<string | null>(null);
  const [soundsEnabled, setSoundsEnabled] = useState(true);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [boardScale, setBoardScale] = useState<number>(0.85);
  const boardRef = useRef<HTMLDivElement>(null);

  // ResizeObserver / resize handler to scale the 1920x1080 tabletop board perfectly to fit the container width
  useEffect(() => {
    const handleResize = () => {
      if (!boardRef.current) return;
      const parent = boardRef.current.parentElement;
      if (!parent) return;
      const parentWidth = parent.clientWidth;
      // Map 1920px fixed coordinate width to parent container size
      const scaleValue = parentWidth / 1920;
      setBoardScale(scaleValue || 0.85);
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    const timer = setTimeout(handleResize, 150);

    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(timer);
    };
  }, []);

  // Play simple custom sound effects if supported using standard Web Audio API
  const playSound = (type: 'draw' | 'flip' | 'slide' | 'stat') => {
    if (!soundsEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      if (type === 'draw') {
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(350, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(700, audioCtx.currentTime + 0.12);
        gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.12);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.12);
      } else if (type === 'flip') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(150, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.15);
      } else if (type === 'slide') {
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(180, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(120, audioCtx.currentTime + 0.18);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.18);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.18);
      } else if (type === 'stat') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(500, audioCtx.currentTime);
        oscillator.frequency.setValueAtTime(650, audioCtx.currentTime + 0.08);
        gainNode.gain.setValueAtTime(0.12, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.2);
      }
    } catch (_) {
      // Audio context might be blocked by browser policy on load
    }
  };

  // Determine initial roomId from URL Hash
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.trim().replace(/^#/, '');
      if (hash) {
        setRoomId(encodeURIComponent(hash));
      } else {
        setRoomId('Lobby');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    handleHashChange(); // Trigger on mount

    // Load initial claimed slot from sessionStorage
    const savedSlot = sessionStorage.getItem('vtt_local_slot');
    const savedName = sessionStorage.getItem('vtt_local_name');
    if (savedSlot) {
      setLocalPlayerSlot(savedSlot as PlayerSlot);
    }
    if (savedName) {
      setPlayerName(savedName);
    }

    return () => {
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  const changeRoomId = (newId: string) => {
    const cleanId = newId.trim().replace(/[^a-zA-Z0-9_\-]/g, '');
    if (cleanId) {
      window.location.hash = `#${cleanId}`;
    }
  };

  const createInitialState = (): GameState => {
    return {
      cards: generateInitialCards(),
      playerStats: [
        { id: 'player_1', name: '', souls: 0, wounds: 0, joined: false },
        { id: 'player_2', name: '', souls: 0, wounds: 0, joined: false },
        { id: 'player_3', name: '', souls: 0, wounds: 0, joined: false },
        { id: 'player_4', name: '', souls: 0, wounds: 0, joined: false },
      ],
      lastUpdatedBy: null,
      updatedAt: Date.now(),
    };
  };

  // Subscribe to live Room State
  useEffect(() => {
    if (!roomId) return;
    
    // Subscribe and receive synced state
    const unsubscribe = subscribeToRoom(roomId, (syncedState) => {
      setGameState(syncedState);
    }, createInitialState);

    return () => {
      unsubscribe();
    };
  }, [roomId]);

  // Log feed generator
  const [localLogs, setLocalLogs] = useState<string[]>(['Tabletop initialized. Double click on decks or drag cards.']);

  const addLogMessage = (msg: string) => {
    setLocalLogs(prev => [msg, ...prev.slice(0, 14)]);
  };

  // Handle manual Card updates (Coordinates, Rotations, Flipped states)
  const handleCardUpdate = async (cardId: string, updatedFields: Partial<Card>) => {
    if (!gameState) return;
    
    // Play sound indicators based on action
    if (updatedFields.faceUp !== undefined) {
      playSound('flip');
      const termState = updatedFields.faceUp ? 'Face Up' : 'Face Down';
      const c = gameState.cards.find(x => x.id === cardId);
      addLogMessage(`Flipped [${c?.title}] ${termState}`);
    } else if (updatedFields.x !== undefined || updatedFields.y !== undefined) {
      playSound('slide');
    }

    const updatedCards = gameState.cards.map((c) => {
      if (c.id === cardId) {
        // Track visual change indicators if zone updated
        if (updatedFields.zone && updatedFields.zone !== c.zone) {
          addLogMessage(`Moved [${c.title}] from ${c.zone} to ${updatedFields.zone}`);
        }
        return { ...c, ...updatedFields };
      }
      return c;
    });

    const nextState: GameState = {
      ...gameState,
      cards: updatedCards,
      lastUpdatedBy: localPlayerSlot,
      updatedAt: Date.now(),
    };

    setGameState(nextState); // Optimistic Update
    await updateRoomState(roomId, nextState);
  };

  // Send Card to Bottom of Deck
  const handleSendToBottom = async (cardId: string, deckType: string) => {
    if (!gameState) return;
    playSound('slide');
    
    // Find absolute coordinates for that deck placement
    let defaultX = 3.5;
    if (deckType === 'DECK_ROOM') defaultX = 11.5;
    else if (deckType === 'DECK_SPELL') defaultX = 19.5;
    else if (deckType === 'DECK_BOSS') defaultX = 27.5;

    // Reset card flags
    const updatedCards = gameState.cards.map((c) => {
      if (c.id === cardId) {
        return {
          ...c,
          x: defaultX,
          y: 5.5,
          faceUp: false,
          zone: deckType,
          currentOwner: null,
        };
      }
      return c;
    });

    // To place it on the BOTTOM of our array so visual stacking draws other cards first
    const cardEl = updatedCards.find(c => c.id === cardId);
    const andRest = updatedCards.filter(c => c.id !== cardId);
    const finalOrderedArray = cardEl ? [cardEl, ...andRest] : andRest; // prepend to keep it at the absolute back/bottom layers

    const nextState: GameState = {
      ...gameState,
      cards: finalOrderedArray,
      lastUpdatedBy: localPlayerSlot,
      updatedAt: Date.now(),
    };

    setGameState(nextState);
    await updateRoomState(roomId, nextState);
    addLogMessage(`Sent Card to Bottom of ${deckType.replace('DECK_', '')} pile`);
  };

  // Seat Join handler
  const handlePlayerJoin = async (slotId: PlayerSlot, name: string) => {
    if (!gameState) return;
    playSound('stat');

    const updatedPlayers = gameState.playerStats.map((p) => {
      if (p.id === slotId) {
        return {
          ...p,
          name,
          souls: 0,
          wounds: 0,
          joined: true,
        };
      }
      return p;
    });

    const nextState: GameState = {
      ...gameState,
      playerStats: updatedPlayers,
      lastUpdatedBy: slotId,
      updatedAt: Date.now(),
    };

    // Save locally
    setLocalPlayerSlot(slotId);
    setPlayerName(name);
    sessionStorage.setItem('vtt_local_slot', slotId);
    sessionStorage.setItem('vtt_local_name', name);

    setGameState(nextState);
    await updateRoomState(roomId, nextState);
    addLogMessage(`${name} claimed Seat ${slotId.replace('player_', '')}`);
  };

  // Seat Leave handler
  const handlePlayerLeave = async (slotId: PlayerSlot) => {
    if (!gameState) return;
    playSound('flip');

    const leavingName = gameState.playerStats.find(p => p.id === slotId)?.name || 'Player';
    const updatedPlayers = gameState.playerStats.map((p) => {
      if (p.id === slotId) {
        return {
          ...p,
          name: '',
          souls: 0,
          wounds: 0,
          joined: false,
        };
      }
      return p;
    });

    const nextState: GameState = {
      ...gameState,
      playerStats: updatedPlayers,
      lastUpdatedBy: null,
      updatedAt: Date.now(),
    };

    // If I clicked Leave My Seat
    if (localPlayerSlot === slotId) {
      setLocalPlayerSlot(null);
      setPlayerName('');
      sessionStorage.removeItem('vtt_local_slot');
      sessionStorage.removeItem('vtt_local_name');
    }

    setGameState(nextState);
    await updateRoomState(roomId, nextState);
    addLogMessage(`${leavingName} left Seat ${slotId.replace('player_', '')}`);
  };

  // Player Stats Increments
  const handleUpdateStats = async (slotId: PlayerSlot, stats: { souls?: number; wounds?: number }) => {
    if (!gameState) return;
    playSound('stat');

    const p = gameState.playerStats.find(x => x.id === slotId);
    if (!p) return;

    const updatedPlayers = gameState.playerStats.map((player) => {
      if (player.id === slotId) {
        let nextSouls = player.souls;
        let nextWounds = player.wounds;
        if (stats.souls !== undefined) {
          addLogMessage(`${player.name} Souls adjusted: ${player.souls} ➜ ${stats.souls}`);
          nextSouls = stats.souls;
        }
        if (stats.wounds !== undefined) {
          addLogMessage(`${player.name} Wounds adjusted: ${player.wounds} ➜ ${stats.wounds}`);
          nextWounds = stats.wounds;
        }
        return { ...player, souls: nextSouls, wounds: nextWounds };
      }
      return player;
    });

    const nextState: GameState = {
      ...gameState,
      playerStats: updatedPlayers,
      lastUpdatedBy: localPlayerSlot,
      updatedAt: Date.now(),
    };

    setGameState(nextState);
    await updateRoomState(roomId, nextState);
  };

  // Reset Game Field to Factory/Original cards shuffles
  const resetGameTable = async () => {
    if (!window.confirm('Reset tabletop? This shuffles all cards back to decks, clears town and dungeon slots, and zeroes player HP/souls.')) return;
    playSound('draw');

    const nextState: GameState = {
      cards: generateInitialCards(),
      playerStats: (gameState?.playerStats || []).map(p => ({
        ...p,
        souls: 0,
        wounds: 0,
      })),
      lastUpdatedBy: localPlayerSlot,
      updatedAt: Date.now(),
    };

    setGameState(nextState);
    await updateRoomState(roomId, nextState);
    addLogMessage('Table cleared! All decks shuffled and score sheets zeroed out.');
  };

  // COPY ROOM INVITE LINK
  const copyInviteLink = () => {
    const link = `${window.location.origin}${window.location.pathname}#${roomId}`;
    navigator.clipboard.writeText(link).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    });
  };

  // HELPERS FOR HAND DEPLOYMENT
  const getTreasureSymbolText = (treasure?: string) => {
    switch (treasure) {
      case 'Cleric': return '✝ Cleric';
      case 'Fighter': return '⚔ Fighter';
      case 'Mage': return '🔮 Mage';
      case 'Thief': return '💰 Thief';
      default: return treasure || '';
    }
  };

  const playCardFromHand = async (card: Card, targetZone: string) => {
    if (!localPlayerSlot) return;
    playSound('slide');
    
    const pNumStr = localPlayerSlot.replace('player_', '');
    const pNum = Number(pNumStr);

    let px = 40;
    let py = 250;
    if (pNum === 1) { px = 40; py = 250; }
    else if (pNum === 2) { px = 980; py = 250; }
    else if (pNum === 3) { px = 40; py = 650; }
    else if (pNum === 4) { px = 980; py = 650; }

    let finalX = px + 190;
    let finalY = py + 100;

    if (targetZone.endsWith('_boss')) {
      finalX = px + 780;
    } else {
      const roomIdx = Number(targetZone.split('_room_')[1]) || 0;
      finalX = px + 190 + roomIdx * 115;
    }

    const updatedCards = gameState!.cards.map((c) => {
      if (c.id === card.id) {
        return {
          ...c,
          zone: targetZone,
          currentOwner: localPlayerSlot,
          faceUp: true,
          x: finalX,
          y: finalY,
          lastMoved: Date.now(),
        };
      }
      return c;
    });

    const nextState: GameState = {
      ...gameState!,
      cards: updatedCards,
      lastUpdatedBy: localPlayerSlot,
      updatedAt: Date.now(),
    };

    setGameState(nextState);
    await updateRoomState(roomId, nextState);
    addLogMessage(`Played [${card.title}] from hand into: ${targetZone.replace(`slot_player_${pNumStr}_`, '').toUpperCase()}`);
  };

  // Stack index computer for cascading advanced rooms vertically inside the slot
  const computeStackIndices = (cards: Card[]): Record<string, number> => {
    const stacks: Record<string, string[]> = {};
    cards.forEach(c => {
      if (c.zone.startsWith('slot_player_')) {
        if (!stacks[c.zone]) {
          stacks[c.zone] = [];
        }
        stacks[c.zone].push(c.id);
      }
    });
    
    const indices: Record<string, number> = {};
    Object.keys(stacks).forEach(zone => {
      stacks[zone].sort().forEach((id, idx) => {
        indices[id] = idx;
      });
    });
    
    return indices;
  };

  // DRAW ACTION ALGORITHMS (POP UP/DRAW FROM TABLE DECKS ON CLICK)
  const drawCardFromDeck = async (deckType: 'DECK_HERO' | 'DECK_EPIC_HERO' | 'DECK_ROOM' | 'DECK_SPELL' | 'DECK_BOSS') => {
    if (!gameState) return;
    
    // Find all cards matching target deck
    const cardsInDeck = gameState.cards.filter(c => c.zone === deckType);
    if (cardsInDeck.length === 0) {
      alert(`There are no cards left in the ${deckType.replace('DECK_', '')} deck!`);
      return;
    }

    playSound('draw');

    // Get topmost card (which is last in the sorted index)
    const topCard = cardsInDeck[cardsInDeck.length - 1];

    let targetZone = 'TOWN';
    let targetOwner: string | null = null;
    let targetFaceUp = true;
    let finalX = 900 + Math.random() * 200; // default center Town scatter
    let finalY = 60;                        // default Town row

    // Draw logic based on card category
    if (deckType === 'DECK_HERO' || deckType === 'DECK_EPIC_HERO') {
      // Find open Town slots automatically to snap neatly!
      // In Town, let's arrange heroes at fixed slots: x = 740+col*170, y=60
      const townCards = gameState.cards.filter(c => c.zone === 'TOWN');
      let foundUnoccupiedCol = 0;
      for (let col = 0; col < 6; col++) {
        const xSlotVal = 740 + col * 170;
        const existsNearby = townCards.some(tc => Math.abs(tc.x - xSlotVal) < 50);
        if (!existsNearby) {
          foundUnoccupiedCol = col;
          break;
        }
      }
      finalX = 740 + foundUnoccupiedCol * 170;
      finalY = 60;
      targetZone = 'TOWN';
      targetOwner = null;
    } 
    else if (deckType === 'DECK_ROOM' || deckType === 'DECK_SPELL') {
      // Rooms and Spells are dealt privately to local player's hand!
      if (localPlayerSlot) {
        const pNum = localPlayerSlot.replace('player_', '');
        targetZone = `HAND_${pNum}`;
        targetOwner = localPlayerSlot;
        targetFaceUp = true; // face up privately in my hand
        finalX = 100 + Math.random() * 300; // Hand Area bounds
        finalY = 200;
      } else {
        // Spectator draws to central Town center instead
        targetZone = 'TOWN';
        targetOwner = null;
        targetFaceUp = true;
        finalX = 950;
        finalY = 60;
        addLogMessage(`Spectator drew a ${topCard.cardType} to the Town.`);
      }
    } 
    else if (deckType === 'DECK_BOSS') {
      // Boss card picks
      if (localPlayerSlot) {
        const pNum = localPlayerSlot.replace('player_', '');
        targetZone = `HAND_${pNum}`;
        targetOwner = localPlayerSlot;
        targetFaceUp = true;
        finalX = 100 + Math.random() * 300;
        finalY = 200;
      } else {
        targetZone = 'TOWN';
        targetOwner = null;
        targetFaceUp = true;
        finalX = 950;
        finalY = 60;
      }
    }

    const updatedCards = gameState.cards.map((c) => {
      if (c.id === topCard.id) {
        return {
          ...c,
          zone: targetZone,
          currentOwner: targetOwner,
          faceUp: targetFaceUp,
          x: finalX,
          y: finalY,
          lastMoved: Date.now(),
        };
      }
      return c;
    });

    const nextState: GameState = {
      ...gameState,
      cards: updatedCards,
      lastUpdatedBy: localPlayerSlot,
      updatedAt: Date.now(),
    };

    setGameState(nextState);
    await updateRoomState(roomId, nextState);

    const destLabel = targetOwner ? `Player ${targetOwner.replace('player_','')}'s Hand` : 'The Town';
    addLogMessage(`Drew a ${topCard.cardType} card [${topCard.title}] to ${destLabel}`);
  };

  // CARD COUNTS FOR DECK PILES
  const getDeckCount = (zone: string) => {
    if (!gameState) return 0;
    return gameState.cards.filter(c => c.zone === zone).length;
  };

  return (
    <div className="min-h-screen bg-[#022c22] text-stone-200 flex flex-col font-sans select-none overflow-x-hidden antialiased bg-geometric-felt">
      
      {/* HEADER CONTROLLER HUD */}
      <header className="border-b border-white/10 bg-black/20 flex flex-wrap items-center justify-between py-2.5 px-6 backdrop-blur-md z-50">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-emerald-500 rounded flex items-center justify-center font-bold text-emerald-950 shadow-md">
            <Trophy className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-wider uppercase text-emerald-400 flex items-center gap-2">
              <span>Card Dungeon</span>
              <span className="text-[10px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-1 py-0.2 rounded font-mono normal-case tracking-normal">
                Table #{roomId}
              </span>
            </h1>
            <p className="text-[9px] text-emerald-400/50 font-mono">
              Rules-Free Deck Sandbox &amp; Counter Sync
            </p>
          </div>
        </div>

        {/* CONTROLS (ROOM, RESET, SEAT) */}
        <div className="flex flex-wrap items-center gap-2.5">
          
          {/* JOIN SEAT IDENTIFIER BAR */}
          <div className="hidden md:flex items-center gap-1.5 bg-black/35 px-3 py-1.5 rounded-lg border border-white/10">
            <User className="w-3.5 h-3.5 text-emerald-400/60" />
            <span className="text-[11px] font-mono text-stone-400">Claimed:</span>
            {localPlayerSlot ? (
              <span className="text-xs font-mono font-bold text-emerald-400">
                Player {localPlayerSlot.replace('player_', '')} ({playerName})
              </span>
            ) : (
              <span className="text-xs font-mono text-stone-500/80 italic">
                Spectating
              </span>
            )}
          </div>

          {/* ROOM SELECTION INPUT */}
          <div className="flex items-center gap-1.5 bg-black/40 rounded-lg p-1 border border-white/10 shadow-inner">
            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400/60 pl-1.5">Table ID:</span>
            <input
              type="text"
              value={roomId}
              onChange={(e) => changeRoomId(e.target.value)}
              placeholder="Room Name"
              className="bg-black/35 border-0 focus:ring-1 focus:ring-emerald-500/50 rounded px-2 py-1 text-xs font-mono text-emerald-300 w-28 focus:outline-none"
            />
          </div>

          {/* COPY INVITE LINK */}
          <button
            onClick={copyInviteLink}
            disabled={!roomId}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-3 py-2 rounded-lg transition-all cursor-pointer font-semibold shadow-lg shadow-emerald-950/20 active:scale-95 border-0"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Link2 className="w-3.5 h-3.5" />
                <span>Share Table</span>
              </>
            )}
          </button>

          {/* MANUAL SOUND TOGGLE */}
          <button
            onClick={() => setSoundsEnabled(!soundsEnabled)}
            className="p-2 bg-black/30 hover:bg-white/10 border border-white/10 rounded-lg text-stone-300 hover:text-white transition-colors cursor-pointer active:scale-95 shadow"
            title="Toggle Sound FX"
          >
            {soundsEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-stone-500" />}
          </button>

          {/* HOW TO PLAY TOGGLE */}
          <button
            onClick={() => setShowHowToPlay(!showHowToPlay)}
            className="p-2 bg-black/30 hover:bg-white/10 border border-white/10 rounded-lg text-stone-300 hover:text-white transition-colors cursor-pointer active:scale-95 shadow"
            title="How to Play Rules"
          >
            <BookOpen className="w-4 h-4 text-emerald-400" />
          </button>

          {/* RESET DECK */}
          <button
            onClick={resetGameTable}
            className="flex items-center gap-1.5 bg-red-950/30 hover:bg-red-900/50 border border-red-500/20 text-red-200 text-xs px-3 py-2 rounded-lg transition-all cursor-pointer font-semibold shadow-md active:scale-95"
          >
            <RefreshCw className="w-3.5 h-3.5 text-red-400" />
            <span>Shuffle &amp; Reset Board</span>
          </button>
        </div>
      </header>

      {/* GAME INFO BAR / CONNECTION FLAGS */}
      <div className="bg-emerald-500/5 border-b border-emerald-500/10 px-4 py-1.5 text-center flex items-center justify-between gap-4 z-40">
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <p className="text-[11px] font-mono text-stone-300 text-left">
            {!isFirebaseActive() ? (
              <>
                <strong className="text-emerald-400">Local Real-time Sync active!</strong> Open a <a href={window.location.href} target="_blank" rel="noopener noreferrer" className="underline text-sky-400 hover:text-sky-300 font-bold">second tab</a> to play multiplayer side-by-side.
              </>
            ) : (
              <>
                <strong className="text-emerald-400">Firebase Cloud Database active!</strong> Perfect multi-user board tracking across the planet.
              </>
            )}
          </p>
        </div>

        <div className="hidden lg:flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-emerald-400" />
          <span className="text-[10px] text-stone-400 font-mono">
            Protip: Right-click cards to quickly dispatch options or adjust position coordinates.
          </span>
        </div>
      </div>

      {/* DETAILED INFORMATION BOX modal overlay */}
      {showHowToPlay && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#022c22] border border-emerald-500/30 rounded-xl p-6 max-w-lg w-full text-stone-100 shadow-2xl relative">
            <button
              onClick={() => setShowHowToPlay(false)}
              className="absolute top-4 right-4 text-emerald-400 hover:text-white font-mono font-bold text-lg cursor-pointer"
            >
              ✕
            </button>
            <h2 className="font-serif font-bold text-xl text-emerald-400 border-b border-white/10 pb-2 mb-4 flex items-center gap-2">
              <Compass className="w-6 h-6 text-emerald-400" />
              <span>Tabletop Instructions</span>
            </h2>
            <div className="text-xs space-y-3 font-sans leading-relaxed text-stone-300">
              <p>
                Welcome to the <strong>Dungeon Builders Virtual Tabletop Sandbox</strong>! This is a 100% freeform, rules-free playing arena. There are no automated algorithms enforcing constraints—players move cards, flip deck pieces, and update HP counters manually just like a physical table.
              </p>
              <h3 className="font-sans font-bold text-sm text-slate-100 mt-4 uppercase tracking-wider">How to interact:</h3>
              <ul className="list-disc pl-5 font-sans text-[11px] space-y-1 text-stone-400">
                <li><strong>Drag-and-Drop:</strong> Click or touch and drag ANY card to glide it across the fields.</li>
                <li><strong>Draw Card:</strong> Click or Double-click on any of the four major piles (Hero, Room, Spell, Boss) to automatically draw a card directly to your private region or Town!</li>
                <li><strong>Flip Cards:</strong> Double-click a card to toggle its face-up or face-down state immediately.</li>
                <li><strong>Right-Click Menu:</strong> Right-click cards to access advanced configurations: [Send to Hand, Send to Town, Send to Bottom of Deck].</li>
                <li><strong>Stat Counter:</strong> Claim a Seat at any of the bottom 4 color modules and adjust your Souls and Wounds tracking using <kbd className="px-1 py-0.5 bg-black/40 font-bold rounded shadow">+</kbd> and <kbd className="px-1 py-0.5 bg-black/40 font-bold rounded border border-white/5 shadow">-</kbd>.</li>
              </ul>
              <h3 className="font-sans font-bold text-sm text-slate-100 mt-4 uppercase tracking-wider">Secret Information:</h3>
              <p className="font-sans text-[11px] text-stone-400">
                Cards placed inside a Player's designated <strong>Secret Hand Zone</strong> (left panel of player slot) are masked with an opaque card-backing graphic for all rivals! Only the claimed owner of that player number can examine the face of cards inside their Hand slot.
              </p>
            </div>
            <button
              onClick={() => setShowHowToPlay(false)}
              className="mt-6 w-full cursor-pointer bg-emerald-600 hover:bg-emerald-500 text-white font-sans font-bold text-xs py-2 rounded-lg transition-colors uppercase tracking-wider shadow-lg"
            >
              Enter Sandbox
            </button>
          </div>
        </div>
      )}

      {/* MAIN CONTAINER WITH ASPECT RATIO BOARD SCALING */}
      <div className="flex-grow flex flex-col p-4 gap-4 overflow-hidden relative select-none justify-start items-center">
        
        {/* VIEWPORT CONTROLLER MATCHING FIXED 1920x1080 ASPECT */}
        <div 
          className="w-full relative shadow-2xl rounded-2xl border-[6px] border-zinc-900 overflow-hidden" 
          style={{ 
            height: `${1080 * boardScale}px`,
            maxWidth: '1920px',
            backgroundColor: '#052e16' // fallback emerald felt green
          }}
        >
          {/* THE ACTUAL FIXED 1920x1080 CANVAS TABLETOP BOARD */}
          <div 
            ref={boardRef}
            style={{
              width: '1920px',
              height: '1080px',
              transform: `scale(${boardScale})`,
              transformOrigin: 'top left',
            }}
            className="absolute left-0 top-0 bg-geometric-felt tabletop-board select-none animate-fade-in"
          >
            {/* THE WOOD FELT WOODEN BORDERS TEXTURE LINES */}
            <div className="absolute inset-0 border border-white/5 pointer-events-none rounded-xl m-1"></div>
            
            {/* ========================================================= */}
            {/* TOP SECTION: DRAW PILES (LEFT) & THE TOWN ROW (RIGHT) */}
            {/* ========================================================= */}
            
            {/* 1. DECKS AND PILES HOLDER */}
            <div 
              style={{ left: '40px', top: '40px', width: '600px', height: '180px' }}
              className="absolute border border-white/10 bg-black/40 backdrop-blur-sm rounded-xl p-3 flex flex-col justify-between select-none shadow-lg z-10"
            >
              <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-400/80 font-bold text-center mb-1 pb-1.5 border-b border-white/10">
                Boss Monster Decks &amp; Draw Piles
              </span>
              
              <div className="grid grid-cols-5 gap-1.5 flex-grow items-center text-center">
                
                {/* HERO DECK */}
                <div 
                  onMouseEnter={() => setHoveredDeckInfo('HERO')}
                  onMouseLeave={() => setHoveredDeckInfo(null)}
                  onClick={() => drawCardFromDeck('DECK_HERO')}
                  className="group relative cursor-pointer border-2 border-dashed border-slate-500/20 hover:border-emerald-500/40 rounded-lg flex flex-col h-[105px] items-center justify-between p-1 transition-all bg-black/30 select-none"
                >
                  <span className="text-[7.5px] font-mono text-zinc-400 font-bold uppercase tracking-wider">HEROES</span>
                  <div className="text-lg font-serif text-slate-400 group-hover:scale-110 transition-transform">⚔️</div>
                  <div className="text-[10px] font-mono font-black text-slate-100 bg-slate-500/20 px-1 py-0.5 rounded shadow">
                    {getDeckCount('DECK_HERO')}
                  </div>
                  <span className="absolute -bottom-3 text-[5px] font-mono opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap text-emerald-400">
                    To Town
                  </span>
                </div>

                {/* EPIC HERO DECK */}
                <div 
                  onMouseEnter={() => setHoveredDeckInfo('EPIC_HERO')}
                  onMouseLeave={() => setHoveredDeckInfo(null)}
                  onClick={() => drawCardFromDeck('DECK_EPIC_HERO')}
                  className="group relative cursor-pointer border-2 border-dashed border-yellow-500/20 hover:border-emerald-500/40 rounded-lg flex flex-col h-[105px] items-center justify-between p-1 transition-all bg-black/30 select-none"
                >
                  <span className="text-[7.5px] font-mono text-yellow-500 font-bold uppercase tracking-wider">EPIC HERO</span>
                  <div className="text-lg font-serif text-yellow-500 group-hover:scale-110 transition-transform">👑</div>
                  <div className="text-[10px] font-mono font-black text-yellow-400 bg-yellow-500/10 px-1 py-0.5 rounded border border-yellow-500/20 shadow">
                    {getDeckCount('DECK_EPIC_HERO')}
                  </div>
                  <span className="absolute -bottom-3 text-[5px] font-mono opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap text-emerald-400">
                    To Town
                  </span>
                </div>

                {/* ROOM DECK */}
                <div 
                  onMouseEnter={() => setHoveredDeckInfo('ROOM')}
                  onMouseLeave={() => setHoveredDeckInfo(null)}
                  onClick={() => drawCardFromDeck('DECK_ROOM')}
                  className="group relative cursor-pointer border-2 border-dashed border-amber-600/20 hover:border-emerald-500/40 rounded-lg flex flex-col h-[105px] items-center justify-between p-1 transition-all bg-black/30 select-none"
                >
                  <span className="text-[7.5px] font-mono text-amber-500 font-bold uppercase tracking-wider">ROOMS</span>
                  <div className="text-lg font-serif text-amber-500 group-hover:scale-110 transition-transform">🚪</div>
                  <div className="text-[10px] font-mono font-black text-amber-400 bg-amber-500/10 px-1 py-0.5 rounded border border-amber-500/20 shadow">
                    {getDeckCount('DECK_ROOM')}
                  </div>
                  <span className="absolute -bottom-3 text-[5px] font-mono opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap text-emerald-400">
                    To Hand
                  </span>
                </div>

                {/* SPELL DECK */}
                <div 
                  onMouseEnter={() => setHoveredDeckInfo('SPELL')}
                  onMouseLeave={() => setHoveredDeckInfo(null)}
                  onClick={() => drawCardFromDeck('DECK_SPELL')}
                  className="group relative cursor-pointer border-2 border-dashed border-rose-500/20 hover:border-emerald-500/40 rounded-lg flex flex-col h-[105px] items-center justify-between p-1 transition-all bg-black/30 select-none"
                >
                  <span className="text-[7.5px] font-mono text-rose-400 font-bold uppercase tracking-wider">SPELLS</span>
                  <div className="text-lg font-serif text-rose-400 group-hover:scale-110 transition-transform">⚡</div>
                  <div className="text-[10px] font-mono font-black text-rose-300 bg-rose-500/10 px-1 py-0.5 rounded border border-rose-500/20 shadow">
                    {getDeckCount('DECK_SPELL')}
                  </div>
                  <span className="absolute -bottom-3 text-[5px] font-mono opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap text-emerald-400">
                    To Hand
                  </span>
                </div>

                {/* BOSS DECK */}
                <div 
                  onMouseEnter={() => setHoveredDeckInfo('BOSS')}
                  onMouseLeave={() => setHoveredDeckInfo(null)}
                  onClick={() => drawCardFromDeck('DECK_BOSS')}
                  className="group relative cursor-pointer border-2 border-dashed border-purple-500/20 hover:border-emerald-500/40 rounded-lg flex flex-col h-[105px] items-center justify-between p-1 transition-all bg-black/30 select-none"
                >
                  <span className="text-[7.5px] font-mono text-purple-400 font-bold uppercase tracking-wider">BOSSES</span>
                  <div className="text-lg font-serif text-purple-400 group-hover:scale-110 transition-transform">🎭</div>
                  <div className="text-[10px] font-mono font-black text-purple-300 bg-purple-500/10 px-1 py-0.5 rounded border border-purple-500/20 shadow">
                    {getDeckCount('DECK_BOSS')}
                  </div>
                  <span className="absolute -bottom-3 text-[5px] font-mono opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap text-emerald-400">
                    To Hand
                  </span>
                </div>

              </div>
            </div>

            {/* 2. THE TOWN MIDDLE AREA (SHARED) */}
            <div 
              style={{ left: '680px', top: '40px', width: '1200px', height: '180px' }}
              className="absolute border border-white/10 bg-black/40 backdrop-blur-sm rounded-xl p-3 flex flex-col justify-between select-none group shadow-lg z-10"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-2">
                <span className="text-[10px] font-mono text-emerald-400 font-bold tracking-widest uppercase pl-1">
                  The Town (Shared Hero Gathering Staging)
                </span>
                <span className="text-[8px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-1.5 rounded">
                  Max 6 Slots
                </span>
              </div>
              
              <div className="grid grid-cols-6 gap-2 flex-grow items-stretch select-none relative">
                {[0, 1, 2, 3, 4, 5].map((colIdx) => (
                  <div
                    key={colIdx}
                    className="border border-dashed border-emerald-500/10 rounded-lg flex flex-col justify-between py-2 items-center bg-emerald-950/10 opacity-30 group-hover:opacity-60 transition-opacity"
                  >
                    <span className="text-[8px] font-mono text-emerald-300 font-semibold">Slot {colIdx + 1}</span>
                    <span className="text-[11px] font-serif text-emerald-500/30">🚪</span>
                  </div>
                ))}
              </div>
            </div>

            {/* ========================================================= */}
            {/* ABSOLUTE FLOATING CARD CANVAS CONTAINER (THE GAME FIELD OVERLAY) */}
            {/* ========================================================= */}
            {gameState && (
              <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-25">
                {gameState.cards
                  .filter(card => !card.zone.startsWith('HAND_')) // Hand cards are in the private bottom tray instead!
                  .sort((a, b) => (a.lastMoved || 0) - (b.lastMoved || 0)) // Touch and depth layering sorted first!
                  .map((card, sortedIdx) => {
                    return (
                      <div key={card.id} className="pointer-events-auto">
                        <CardItem
                          card={card}
                          currentPlayerSlot={localPlayerSlot}
                          onUpdate={(fields) => handleCardUpdate(card.id, fields)}
                          onSendToBottom={handleSendToBottom}
                          zIndex={50 + sortedIdx}
                        />
                      </div>
                    );
                  })}
              </div>
            )}

            {/* ========================================================= */}
            {/* PLAYER DUNGEONS AREAS (ABSOLUTE 2X2 GRID SECTIONS) */}
            {/* ========================================================= */}
            
            {/* PLAYER AREA 1 (Top Left) */}
            <PlayerArea
              slotId="player_1"
              player={gameState?.playerStats.find(p => p.id === 'player_1') || null}
              localPlayerSlot={localPlayerSlot}
              onJoin={handlePlayerJoin}
              onLeave={handlePlayerLeave}
              onUpdateStats={handleUpdateStats}
              style={{ left: '40px', top: '250px', width: '900px', height: '360px' }}
            />

            {/* PLAYER AREA 2 (Top Right) */}
            <PlayerArea
              slotId="player_2"
              player={gameState?.playerStats.find(p => p.id === 'player_2') || null}
              localPlayerSlot={localPlayerSlot}
              onJoin={handlePlayerJoin}
              onLeave={handlePlayerLeave}
              onUpdateStats={handleUpdateStats}
              style={{ left: '980px', top: '250px', width: '900px', height: '360px' }}
            />

            {/* PLAYER AREA 3 (Bottom Left) */}
            <PlayerArea
              slotId="player_3"
              player={gameState?.playerStats.find(p => p.id === 'player_3') || null}
              localPlayerSlot={localPlayerSlot}
              onJoin={handlePlayerJoin}
              onLeave={handlePlayerLeave}
              onUpdateStats={handleUpdateStats}
              style={{ left: '40px', top: '650px', width: '900px', height: '360px' }}
            />

            {/* PLAYER AREA 4 (Bottom Right) */}
            <PlayerArea
              slotId="player_4"
              player={gameState?.playerStats.find(p => p.id === 'player_4') || null}
              localPlayerSlot={localPlayerSlot}
              onJoin={handlePlayerJoin}
              onLeave={handlePlayerLeave}
              onUpdateStats={handleUpdateStats}
              style={{ left: '980px', top: '650px', width: '900px', height: '360px' }}
            />

          </div>
        </div>

        {/* ========================================================= */}
        {/* PHYSICAL PRIVATE HAND TRAY FOR ACTIVE LOCAL SEAT */}
        {/* ========================================================= */}
        {localPlayerSlot && gameState && (
          <div className="bg-zinc-950/90 border-2 border-emerald-500/30 rounded-2xl p-4 select-none relative shadow-2xl backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between border-b border-white/5 pb-2 mb-2 gap-2">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center font-bold text-slate-950 text-xs">
                  👋
                </div>
                <h3 className="text-xs font-bold font-mono uppercase text-emerald-400 tracking-wider">
                  Your Private Hand Tray ({playerName}) – Hidden from rival players!
                </h3>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 px-2 py-0.5 rounded-full font-mono font-bold">
                  {gameState.cards.filter(c => c.zone === `HAND_${localPlayerSlot.replace('player_','')}`).length} Cards
                </span>
              </div>
              <span className="text-[10px] text-zinc-400 font-mono">
                Deploy cards directly from slot shortcuts to auto-snap!
              </span>
            </div>

            <div className="flex gap-4 overflow-x-auto py-3 px-1 scrollbar-thin scrollbar-thumb-zinc-800">
              {gameState.cards
                .filter(c => c.zone === `HAND_${localPlayerSlot.replace('player_','')}`)
                .map(card => (
                  <div 
                    key={card.id} 
                    className="relative group/hand flex-shrink-0 w-44 bg-zinc-900 border border-white/10 rounded-xl p-3 flex flex-col justify-between hover:border-emerald-500/50 hover:scale-[1.03] transition-all shadow-xl"
                  >
                    <div className="flex justify-between items-start gap-1 mb-1">
                      <span className="text-xs font-bold text-white font-serif tracking-tight truncate w-26">{card.title}</span>
                      {card.hp !== undefined && <span className="text-[8px] bg-red-600 px-1 py-0.5 rounded font-mono font-bold text-white">❤️{card.hp}</span>}
                      {card.xp !== undefined && <span className="text-[8px] bg-amber-500 text-stone-950 font-mono font-black px-1 py-0.5 rounded">👑{card.xp}</span>}
                      {card.damage !== undefined && <span className="text-[8px] bg-red-950 text-red-200 border border-red-500/25 px-1 py-0.5 rounded font-mono font-bold">🗡️{card.damage}</span>}
                    </div>
                    
                    <div className="text-[8px] font-mono text-emerald-400 font-bold mb-1 uppercase tracking-wider">{card.subType || card.cardType}</div>
                    
                    <div className="text-[9px] font-mono text-amber-400 leading-none mb-1.5 bg-black/30 p-1 rounded border border-white/5">
                      Treasure: {card.treasure ? getTreasureSymbolText(card.treasure) : 'None'}
                    </div>
                    
                    <p className="text-[9.5px] leading-relaxed text-stone-300 font-sans line-clamp-3 mb-3 flex-grow">
                      {card.effectText || card.description}
                    </p>
                    
                    {/* Dynamic deploy buttons */}
                    <div className="flex flex-col gap-1 mt-auto pt-2 border-t border-white/5">
                      {card.cardType === 'room' && (
                        <div className="grid grid-cols-5 gap-1">
                          {[0, 1, 2, 3, 4].map(idx => (
                            <button
                              key={idx}
                              onClick={() => playCardFromHand(card, `slot_${localPlayerSlot}_room_${idx}`)}
                              className="text-[8px] tracking-tight bg-emerald-600/10 hover:bg-emerald-600/60 hover:text-white text-emerald-300 font-mono py-1 rounded border border-emerald-500/20 active:scale-95 transition-all text-center cursor-pointer"
                              title={`Play Room to Slot ${idx + 1}`}
                            >
                              S{idx + 1}
                            </button>
                          ))}
                        </div>
                      )}
                      
                      {card.cardType === 'boss' && (
                        <button
                          onClick={() => playCardFromHand(card, `slot_${localPlayerSlot}_boss`)}
                          className="text-[9px] bg-purple-600/15 hover:bg-purple-600/60 hover:text-white text-purple-300 font-sans py-1 rounded border border-purple-500/20 active:scale-95 transition-all text-center font-bold cursor-pointer"
                        >
                          👑 Build to Boss Slot
                        </button>
                      )}

                      {card.cardType === 'spell' && (
                        <div className="flex flex-col gap-1">
                          <span className="text-[7.5px] text-stone-500 font-mono text-center">Spells card plays are rules-free</span>
                          <button
                            onClick={() => {
                              handleCardUpdate(card.id, { zone: 'TOWN', faceUp: true, x: 45 + Math.random() * 10, y: 12 });
                              playSound('slide');
                            }}
                            className="text-[8px] bg-stone-700/30 hover:bg-stone-600 text-stone-300 py-1 rounded border border-white/5 cursor-pointer text-center"
                          >
                            Discard or Play to Board
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              {gameState.cards.filter(c => c.zone === `HAND_${localPlayerSlot.replace('player_','')}`).length === 0 && (
                <div className="flex-grow text-center text-stone-500 font-mono py-10 text-xs italic">
                  Your private hand is empty. Use the draw action cards of the top decks to draw Rooms or Spells!
                </div>
              )}
            </div>
          </div>
        )}

        {/* FEED AND INFORMATION SUBHEADER HUD (DESCRIPTORS AND LOG FEED) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          
          {/* HISTORICAL ACTIONS TICKER LOG OVERLAY */}
          <div className="md:col-span-8 bg-black/30 border border-white/10 rounded-xl p-3 shadow-md">
            <h3 className="font-mono text-xs font-bold text-emerald-400 uppercase tracking-widest border-b border-white/10 pb-1 mb-2">
              Game Activity Feed (Synced live logs)
            </h3>
            <div className="h-24 overflow-y-auto space-y-1 font-mono text-[10px] text-stone-300 pr-1 select-none">
              {localLogs.length === 0 ? (
                <div className="italic text-stone-500">No events logged yet. Drag a card or edit scores to interact!</div>
              ) : (
                localLogs.map((log, index) => (
                  <div key={index} className={`flex items-start gap-1 py-0.5 border-b border-stone-800/10 ${index === 0 ? 'text-emerald-300 font-semibold text-[11px]' : 'text-stone-400'}`}>
                    <span className="text-emerald-500/40">➜</span>
                    <span>{log}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* HELP PANEL & STATISTICS SHORTCUT OVERLAY */}
          <div className="md:col-span-4 bg-black/30 border border-white/10 rounded-xl p-3 shadow-md flex flex-col justify-between">
            <h4 className="font-mono text-xs font-bold text-emerald-400 uppercase tracking-widest border-b border-white/10 pb-1 mb-2">
              Sandbox Quick Helpers
            </h4>
            
            <div className="space-y-1 text-[10px] font-sans text-stone-400">
              <div className="flex justify-between">
                <span className="font-bold text-stone-300">Double Click:</span>
                <span>Flips card up/down</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-stone-300">Right Click:</span>
                <span>Send to Hand/Town/Deck bottom</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-stone-300">Secret Hand:</span>
                <span>Hand Tray at screen's edge keeps them hidden</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-stone-300">Stacking Rooms:</span>
                <span>Drop advanced rooms over existing slots</span>
              </div>
            </div>

            <div className="border-t border-white/10 pt-2 mt-2 flex items-center justify-between text-[10px] font-mono text-emerald-400">
              <div className="flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 text-emerald-400" />
                <span>Room Coordinates System</span>
              </div>
              <span className="text-[9px] bg-emerald-500/10 px-1.5 border border-emerald-500/20 text-emerald-300 rounded">
                Active
              </span>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
