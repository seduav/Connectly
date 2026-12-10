import api from './api';
import { API_ENDPOINTS } from '../constants/apiConstants';

const messageService = {
  async getConversations() {
    const response = await api.get(API_ENDPOINTS.CONVERSATIONS);
    return response.data;
  },

  async createConversation(recipientUserId) {
    const response = await api.post(API_ENDPOINTS.CONVERSATIONS, null, {
      params: { recipientUserId },
    });
    return response.data;
  },

  async getMessages(conversationId, page = 0, size = 30) {
    const response = await api.get(API_ENDPOINTS.CONVERSATION_MESSAGES(conversationId), {
      params: {
        page,
        size,
        sort: 'createdAt,desc',
      },
    });

    return response.data;
  },

  async sendMessage(conversationId, content) {
    const response = await api.post(API_ENDPOINTS.SEND_MESSAGE(conversationId), { content });

    return response.data;
  },

  async markMessageAsRead(conversationId, messageId) {
    await api.put(API_ENDPOINTS.MARK_MESSAGE_READ(conversationId, messageId));
  },

  async deleteMessage(conversationId, messageId) {
    await api.delete(API_ENDPOINTS.DELETE_MESSAGE(conversationId, messageId));
  },

  async getUnreadCount() {
    const response = await api.get(API_ENDPOINTS.UNREAD_MESSAGES);
    return response.data;
  },
};

export default messageService;
