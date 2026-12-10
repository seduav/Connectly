import { useCallback, useEffect, useState } from 'react';
import messageService from '../services/messageService';

function useMessages() {
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const fetchConversations = useCallback(async () => {
    try {
      setError('');

      const data = await messageService.getConversations();

      setConversations(Array.isArray(data) ? data : []);

      return data;
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load conversations.');

      throw err;
    } finally {
      setLoadingConversations(false);
    }
  }, []);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const count = await messageService.getUnreadCount();

      setUnreadCount(Number(count) || 0);
    } catch (err) {
      console.error('Unable to fetch unread messages:', err);
    }
  }, []);

  const fetchMessages = useCallback(
    async (conversationId) => {
      if (!conversationId) return;

      setLoadingMessages(true);
      setError('');

      try {
        const data = await messageService.getMessages(conversationId);

        const orderedMessages = [...(data.content || [])].reverse();

        setMessages(orderedMessages);

        const unreadMessages = orderedMessages.filter(
          (message) => !message.read && message.senderId !== undefined,
        );

        for (const message of unreadMessages) {
          try {
            await messageService.markMessageAsRead(conversationId, message.id);

            message.read = true;
          } catch (err) {
            console.error('Unable to mark message as read:', err);
          }
        }

        setMessages([...orderedMessages]);

        await Promise.all([fetchUnreadCount(), fetchConversations()]);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load messages.');
      } finally {
        setLoadingMessages(false);
      }
    },
    [fetchConversations, fetchUnreadCount],
  );

  const selectConversation = useCallback(
    async (conversation) => {
      setSelectedConversation(conversation);
      setMessages([]);

      await fetchMessages(conversation.id);
    },
    [fetchMessages],
  );

  const startConversation = useCallback(
    async (recipientUserId) => {
      try {
        setError('');

        const conversation = await messageService.createConversation(recipientUserId);

        await fetchConversations();
        await selectConversation(conversation);

        return conversation;
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to start conversation.');

        throw err;
      }
    },
    [fetchConversations, selectConversation],
  );

  const sendMessage = useCallback(
    async (content) => {
      if (!selectedConversation || !content.trim()) return;

      setSending(true);
      setError('');

      try {
        const message = await messageService.sendMessage(selectedConversation.id, content.trim());

        setMessages((previous) => [...previous, message]);

        await Promise.all([fetchConversations(), fetchUnreadCount()]);

        return message;
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to send message.');

        throw err;
      } finally {
        setSending(false);
      }
    },
    [selectedConversation, fetchConversations, fetchUnreadCount],
  );

  const deleteMessage = useCallback(
    async (messageId) => {
      if (!selectedConversation) return;

      try {
        await messageService.deleteMessage(selectedConversation.id, messageId);

        setMessages((previous) => previous.filter((message) => message.id !== messageId));

        await fetchConversations();
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to delete message.');

        throw err;
      }
    },
    [selectedConversation, fetchConversations],
  );

  // Initialize messages asynchronously.
  useEffect(() => {
    let cancelled = false;

    const initializeMessages = async () => {
      await Promise.resolve();

      if (cancelled) return;

      Promise.all([fetchConversations().catch(() => {}), fetchUnreadCount()]).catch((err) => {
        console.error('Unable to initialize messages:', err);
      });
    };

    initializeMessages();

    return () => {
      cancelled = true;
    };
  }, [fetchConversations, fetchUnreadCount]);

  return {
    conversations,
    messages,
    selectedConversation,
    unreadCount,
    loadingConversations,
    loadingMessages,
    sending,
    error,
    fetchConversations,
    fetchMessages,
    fetchUnreadCount,
    selectConversation,
    startConversation,
    sendMessage,
    deleteMessage,
  };
}

export default useMessages;
