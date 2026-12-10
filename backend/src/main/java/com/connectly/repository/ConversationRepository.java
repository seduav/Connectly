package com.connectly.repository;

import com.connectly.entity.Conversation;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {

  Optional<Conversation> findByParticipantOne_IdAndParticipantTwo_Id(
      Long participantOneId, Long participantTwoId);

  List<Conversation> findByParticipantOne_IdOrParticipantTwo_IdOrderByUpdatedAtDesc(
      Long participantOneId, Long participantTwoId);
}
