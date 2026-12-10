package com.connectly.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.Check;

@Entity
@Table(
    name = "conversations",
    uniqueConstraints = {
      @UniqueConstraint(
          name = "uk_conversation_participants",
          columnNames = {"participant_one_id", "participant_two_id"})
    },
    indexes = {
      @Index(name = "idx_conversation_participant_one", columnList = "participant_one_id"),
      @Index(name = "idx_conversation_participant_two", columnList = "participant_two_id")
    })
@Check(constraints = "participant_one_id < participant_two_id")
@Getter
@Setter
@NoArgsConstructor
public class Conversation {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "participant_one_id", nullable = false)
  private User participantOne;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "participant_two_id", nullable = false)
  private User participantTwo;

  @Column(nullable = false, updatable = false)
  private LocalDateTime createdAt;

  @Column(nullable = false)
  private LocalDateTime updatedAt;

  @PrePersist
  protected void onCreate() {
    LocalDateTime now = LocalDateTime.now();
    createdAt = now;
    updatedAt = now;
  }

  @PreUpdate
  protected void onUpdate() {
    updatedAt = LocalDateTime.now();
  }
}
