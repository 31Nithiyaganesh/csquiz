import { useEffect, useState, useCallback } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { firestoreDb, isFirebaseClientConfigured } from '../config/firebase';
import { api, getApiBase } from '../services/api';

export function useRoomRealtime(roomCode) {
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchRoom = useCallback(async () => {
    if (!roomCode) return;
    try {
      const data = await api.getRoomByCode(roomCode);
      setRoom(data.room);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load competition room');
    } finally {
      setLoading(false);
    }
  }, [roomCode]);

  useEffect(() => {
    if (!roomCode) return;
    setLoading(true);
    fetchRoom();

    const upperCode = roomCode.toUpperCase();

    // 1. SSE listener from backend for instant status & participant updates
    const eventSource = new EventSource(`${getApiBase()}/rooms/${encodeURIComponent(upperCode)}/events`);
    const handleUpdate = () => {
      fetchRoom();
    };
    eventSource.addEventListener('room_active', handleUpdate);
    eventSource.addEventListener('room_closed', handleUpdate);
    eventSource.addEventListener('room_completed', handleUpdate);
    eventSource.addEventListener('participant_joined', handleUpdate);
    eventSource.addEventListener('submission_received', handleUpdate);

    // 2. Optional Firestore real-time listener when Firebase client config is provided
    let unsubFirestore = null;
    if (isFirebaseClientConfigured && firestoreDb) {
      const q = query(collection(firestoreDb, 'rooms'), where('roomCode', '==', upperCode));
      unsubFirestore = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const d = snapshot.docs[0].data();
          setRoom((prev) => ({
            ...prev,
            status: d.status,
            startedAt: d.startedAt?.toDate ? d.startedAt.toDate().toISOString() : d.startedAt,
          }));
        }
      });
    }

    // 3. Light fallback poll every 5s in case SSE drops
    const poll = setInterval(fetchRoom, 5000);

    return () => {
      eventSource.close();
      if (unsubFirestore) unsubFirestore();
      clearInterval(poll);
    };
  }, [roomCode, fetchRoom]);

  return { room, loading, error, refresh: fetchRoom };
}
