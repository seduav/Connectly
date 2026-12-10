package com.connectly.repository;

import com.connectly.entity.Message;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MessageRepository extends JpaRepository<Message, Long> {

  Page<Message> findByConversation_IdOrderByCreatedAtDesc(Long conversationId, Pageable pageable);

  Optional<Message> findTopByConversation_IdOrderByCreatedAtDesc(Long conversationId);

  long countByConversation_IdAndSender_IdNotAndReadFalse(Long conversationId, Long senderId);
}
