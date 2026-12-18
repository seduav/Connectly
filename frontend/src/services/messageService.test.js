import { describe, it, expect, vi, beforeEach } from 'vitest';
import api from './api';
import messageService from './messageService';
import { API_ENDPOINTS } from '../constants/apiConstants';

vi.mock('./api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('messageService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getConversations', () => {
    it('fetches all conversations', async () => {
      const conversations = [
        { id: 1, name: 'John' },
        { id: 2, name: 'Jane' },
      ];

      api.get.mockResolvedValue({ data: conversations });

      const result = await messageService.getConversations();

      expect(api.get).toHaveBeenCalledWith(API_ENDPOINTS.CONVERSATIONS);
      expect(result).toEqual(conversations);
    });

    it('propagates errors when fetching conversations fails', async () => {
      api.get.mockRejectedValue(new Error('Fetch failed'));

      await expect(messageService.getConversations()).rejects.toThrow('Fetch failed');
    });
  });

  describe('createConversation', () => {
    it('creates a conversation with the recipient user ID', async () => {
      const recipientUserId = 5;
      const conversation = { id: 10, recipientUserId };

      api.post.mockResolvedValue({ data: conversation });

      const result = await messageService.createConversation(recipientUserId);

      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.CONVERSATIONS, null, {
        params: { recipientUserId },
      });

      expect(result).toEqual(conversation);
    });

    it('propagates errors when conversation creation fails', async () => {
      api.post.mockRejectedValue(new Error('Creation failed'));

      await expect(messageService.createConversation(5)).rejects.toThrow('Creation failed');
    });
  });

  describe('getMessages', () => {
    it('fetches messages using default pagination values', async () => {
      const conversationId = 10;
      const messages = [
        { id: 1, content: 'Hello' },
        { id: 2, content: 'Hi' },
      ];

      api.get.mockResolvedValue({ data: messages });

      const result = await messageService.getMessages(conversationId);

      expect(api.get).toHaveBeenCalledWith(API_ENDPOINTS.CONVERSATION_MESSAGES(conversationId), {
        params: {
          page: 0,
          size: 30,
          sort: 'createdAt,desc',
        },
      });

      expect(result).toEqual(messages);
    });

    it('uses custom pagination values', async () => {
      const conversationId = 10;

      api.get.mockResolvedValue({ data: [] });

      await messageService.getMessages(conversationId, 2, 15);

      expect(api.get).toHaveBeenCalledWith(API_ENDPOINTS.CONVERSATION_MESSAGES(conversationId), {
        params: {
          page: 2,
          size: 15,
          sort: 'createdAt,desc',
        },
      });
    });

    it('propagates errors when fetching messages fails', async () => {
      api.get.mockRejectedValue(new Error('Messages fetch failed'));

      await expect(messageService.getMessages(10)).rejects.toThrow('Messages fetch failed');
    });
  });

  describe('sendMessage', () => {
    it('sends a message to a conversation', async () => {
      const conversationId = 10;
      const content = 'Hello Connectly!';
      const message = { id: 1, conversationId, content };

      api.post.mockResolvedValue({ data: message });

      const result = await messageService.sendMessage(conversationId, content);

      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.SEND_MESSAGE(conversationId), {
        content,
      });

      expect(result).toEqual(message);
    });

    it('propagates errors when sending a message fails', async () => {
      api.post.mockRejectedValue(new Error('Send failed'));

      await expect(messageService.sendMessage(10, 'Hello')).rejects.toThrow('Send failed');
    });
  });

  describe('markMessageAsRead', () => {
    it('marks a message as read', async () => {
      const conversationId = 10;
      const messageId = 25;

      api.put.mockResolvedValue({});

      await messageService.markMessageAsRead(conversationId, messageId);

      expect(api.put).toHaveBeenCalledWith(
        API_ENDPOINTS.MARK_MESSAGE_READ(conversationId, messageId),
      );
    });

    it('returns undefined after successfully marking a message as read', async () => {
      api.put.mockResolvedValue({
        data: { success: true },
      });

      const result = await messageService.markMessageAsRead(10, 25);

      expect(result).toBeUndefined();
    });

    it('propagates errors when marking a message as read fails', async () => {
      api.put.mockRejectedValue(new Error('Mark as read failed'));

      await expect(messageService.markMessageAsRead(10, 25)).rejects.toThrow('Mark as read failed');
    });
  });

  describe('deleteMessage', () => {
    it('deletes a message from a conversation', async () => {
      const conversationId = 10;
      const messageId = 25;

      api.delete.mockResolvedValue({});

      await messageService.deleteMessage(conversationId, messageId);

      expect(api.delete).toHaveBeenCalledWith(
        API_ENDPOINTS.DELETE_MESSAGE(conversationId, messageId),
      );
    });

    it('returns undefined after successfully deleting a message', async () => {
      api.delete.mockResolvedValue({
        data: { success: true },
      });

      const result = await messageService.deleteMessage(10, 25);

      expect(result).toBeUndefined();
    });

    it('propagates errors when deleting a message fails', async () => {
      api.delete.mockRejectedValue(new Error('Delete failed'));

      await expect(messageService.deleteMessage(10, 25)).rejects.toThrow('Delete failed');
    });
  });

  describe('getUnreadCount', () => {
    it('fetches the unread message count', async () => {
      api.get.mockResolvedValue({ data: 5 });

      const result = await messageService.getUnreadCount();

      expect(api.get).toHaveBeenCalledWith(API_ENDPOINTS.UNREAD_MESSAGES);

      expect(result).toBe(5);
    });

    it('returns zero when there are no unread messages', async () => {
      api.get.mockResolvedValue({ data: 0 });

      const result = await messageService.getUnreadCount();

      expect(result).toBe(0);
    });

    it('propagates errors when fetching the unread count fails', async () => {
      api.get.mockRejectedValue(new Error('Unread count failed'));

      await expect(messageService.getUnreadCount()).rejects.toThrow('Unread count failed');
    });
  });
});
