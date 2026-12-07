
import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,  
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';

import { db } from '../firebase';

// Get the conversations belonging to one authenticated user.
function conversationsRef(userId) {
  return collection(db, 'users', userId, 'conversations');
}

// Create a new conversation.
export async function createConversation(userId) {
  const conversationRef = doc(conversationsRef(userId));

  await setDoc(conversationRef, {
    title: 'New conversation',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return conversationRef.id;
}

// Listen for the user's conversations in real time.
export function subscribeToConversations(userId, callback, onError) {
  const conversationsQuery = query(
    conversationsRef(userId),
    orderBy('updatedAt', 'desc')
  );

  return onSnapshot(
    conversationsQuery,
    (snapshot) => {
      const conversations = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      callback(conversations);
    },
    onError
  );
}

// Listen for messages in a particular conversation.
export function subscribeToMessages(
  userId,
  conversationId,
  callback,
  onError
) {
  const messagesRef = collection(
    db,
    'users',
    userId,
    'conversations',
    conversationId,
    'messages'
  );

  const messagesQuery = query(messagesRef, orderBy('createdAt', 'asc'));

  return onSnapshot(
    messagesQuery,
    (snapshot) => {
      const messages = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      callback(messages);
    },
    onError
  );
}

// Save a message and update the conversation's activity time.
export async function saveMessage(userId, conversationId, message) {
  const conversationRef = doc(
    db,
    'users',
    userId,
    'conversations',
    conversationId
  );

  const messagesRef = collection(
    conversationRef,
    'messages'
  );

  await addDoc(messagesRef, {
    sender: message.sender,
    text: message.text,
    createdAt: serverTimestamp(),
    ...(message.resources?.length
      ? { resources: message.resources }
      : {}),
  });

  await updateDoc(conversationRef, {
    updatedAt: serverTimestamp(),
  });
}

// Automatically name a conversation using its first user message.
export async function updateConversationTitle(
  userId,
  conversationId,
  firstMessage
) {
  const conversationRef = doc(
    db,
    'users',
    userId,
    'conversations',
    conversationId
  );

  const title =
    firstMessage.trim().replace(/\s+/g, ' ').slice(0, 45) ||
    'New conversation';

  await updateDoc(conversationRef, {
    title,
    updatedAt: serverTimestamp(),
  });
}

// Rename a conversation manually.
export async function renameConversation(
  userId,
  conversationId,
  newTitle
) {
  const conversationRef = doc(
    db,
    'users',
    userId,
    'conversations',
    conversationId
  );

  await updateDoc(conversationRef, {
    title: newTitle.trim().slice(0, 60),
    updatedAt: serverTimestamp(),
  });
}

// Delete a conversation and all its messages.
export async function deleteConversation(userId, conversationId) {
  const messagesRef = collection(
    db,
    'users',
    userId,
    'conversations',
    conversationId,
    'messages'
  );

  const messagesSnapshot = await getDocs(messagesRef);

  await Promise.all(
    messagesSnapshot.docs.map((messageDoc) =>
      deleteDoc(messageDoc.ref)
    )
  );

  const conversationRef = doc(
    db,
    'users',
    userId,
    'conversations',
    conversationId
  );

  await deleteDoc(conversationRef);
}

