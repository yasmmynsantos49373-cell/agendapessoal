import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  serverTimestamp,
  Timestamp,
  getDoc,
  setDoc
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { AgendaEvent, FirestoreErrorInfo, OperationType } from '../types';

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const EVENTS_COLLECTION = 'events';
const USERS_COLLECTION = 'users';

export const agendaService = {
  // Sync User Profile
  async syncUserProfile(user: any) {
    const userRef = doc(db, USERS_COLLECTION, user.uid);
    try {
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          createdAt: serverTimestamp()
        });
      }
    } catch (error) {
      handleFirestoreError(error, 'write', `${USERS_COLLECTION}/${user.uid}`);
    }
  },

  // Events CRUD
  async createEvent(event: Omit<AgendaEvent, 'id' | 'createdAt' | 'updatedAt' | 'userId'>) {
    if (!auth.currentUser) throw new Error('User not authenticated');
    
    try {
      const newEvent: any = {
        ...event,
        userId: auth.currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      const docRef = await addDoc(collection(db, EVENTS_COLLECTION), newEvent);
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, 'create', EVENTS_COLLECTION);
    }
  },

  async updateEvent(eventId: string, updates: Partial<AgendaEvent>) {
    const docRef = doc(db, EVENTS_COLLECTION, eventId);
    try {
      await updateDoc(docRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, 'update', `${EVENTS_COLLECTION}/${eventId}`);
    }
  },

  async deleteEvent(eventId: string) {
    const docRef = doc(db, EVENTS_COLLECTION, eventId);
    try {
      await deleteDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, 'delete', `${EVENTS_COLLECTION}/${eventId}`);
    }
  },

  subscribeToEvents(userId: string, callback: (events: AgendaEvent[]) => void) {
    const q = query(
      collection(db, EVENTS_COLLECTION),
      where('userId', '==', userId),
      orderBy('start', 'asc')
    );

    return onSnapshot(q, (snapshot) => {
      const events = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as AgendaEvent[];
      callback(events);
    }, (error) => {
      handleFirestoreError(error, 'list', EVENTS_COLLECTION);
    });
  }
};
