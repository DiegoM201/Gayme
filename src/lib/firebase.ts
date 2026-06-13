import { initializeApp } from 'firebase/app';
import { getFirestore, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { GameState } from '../types';
import firebaseConfig from '../../firebase-applet-config.json';

// Detect mock config to prevent crashing on unconfigured setup
const isMockConfig =
  !firebaseConfig ||
  firebaseConfig.apiKey.includes('mock_api_key') ||
  firebaseConfig.projectId === 'mock-project-id';

let db: any = null;
let app: any = null;

if (!isMockConfig) {
  try {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');
  } catch (error) {
    console.warn('Firebase failed to initialize. Falling back to Local Multi-Tab Sync.', error);
  }
}

// Global broadcast channel for instant multi-tab sync when unconfigured or offline
const CHANNEL_NAME = 'virtual_tabletop_multiplayer_sync';
let broadcastChannel: BroadcastChannel | null = null;
try {
  broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
} catch (e) {
  console.warn('BroadcastChannel not supported in this browser.', e);
}

// Local cache for Room Game States (fallback to localStorage)
const getLocalState = (roomId: string): GameState | null => {
  try {
    const data = localStorage.getItem(`vtt_game_state_${roomId}`);
    return data ? JSON.parse(data) : null;
  } catch (e) {
    return null;
  }
};

const saveLocalState = (roomId: string, state: GameState) => {
  try {
    localStorage.setItem(`vtt_game_state_${roomId}`, JSON.stringify(state));
  } catch (e) {
    // Ignore
  }
};

export const isFirebaseActive = (): boolean => {
  return db !== null;
};

/**
 * Subscribes to real-time additions, mutations, or resets of a specific game tabletop room.
 * Handlers are invoked instantly upon sync changes.
 */
export function subscribeToRoom(
  roomId: string,
  onUpdate: (state: GameState) => void,
  initialStateCreator: () => GameState
): () => void {
  // If Firestore is active and configured, use direct onSnapshot
  if (db) {
    const docRef = doc(db, 'tabletops', roomId);
    const unsubscribeDoc = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as GameState;
          onUpdate(data);
        } else {
          // Initialize room in Firestore with default values
          const initial = initialStateCreator();
          setDoc(docRef, initial).catch((err) => {
            console.error('Error creating initial Firestore sandbox document:', err);
          });
          onUpdate(initial);
        }
      },
      (error) => {
        console.warn('Firestore subscription permission denied or errored. Using local fallback:', error);
        setupFallbackSubscription(roomId, onUpdate, initialStateCreator);
      }
    );

    return unsubscribeDoc;
  }

  // Fallback: Local Storage and broadcast channel sync
  return setupFallbackSubscription(roomId, onUpdate, initialStateCreator);
}

function setupFallbackSubscription(
  roomId: string,
  onUpdate: (state: GameState) => void,
  initialStateCreator: () => GameState
): () => void {
  // Try retrieving existing state
  let currentLocal = getLocalState(roomId);
  if (!currentLocal) {
    currentLocal = initialStateCreator();
    saveLocalState(roomId, currentLocal);
  }
  
  // Prompt initial render
  onUpdate(currentLocal);

  // Broadcast channel listener
  const handleMessage = (event: MessageEvent) => {
    if (event.data && event.data.roomId === roomId && event.data.type === 'STATE_UPDATE') {
      const updatedState = event.data.state as GameState;
      saveLocalState(roomId, updatedState);
      onUpdate(updatedState);
    }
  };

  if (broadcastChannel) {
    broadcastChannel.addEventListener('message', handleMessage);
  }

  // Return unsubscribe to clean up BroadcastChannel listener
  return () => {
    if (broadcastChannel) {
      broadcastChannel.removeEventListener('message', handleMessage);
    }
  };
}

/**
 * Publishes state updates instantly to Firebase (or replicates across other clients local storage and BroadcastChannel)
 */
export async function updateRoomState(roomId: string, updatedState: GameState): Promise<void> {
  // Local write first (optimistic sync update)
  saveLocalState(roomId, updatedState);

  // Broadcast to other tabs immediately
  if (broadcastChannel) {
    broadcastChannel.postMessage({
      type: 'STATE_UPDATE',
      roomId,
      state: updatedState,
    });
  }

  // Push to remote Firestore (if available)
  if (db) {
    try {
      const docRef = doc(db, 'tabletops', roomId);
      await setDoc(docRef, updatedState);
    } catch (error) {
      console.error('Firestore update document write failed:', error);
    }
  }
}
