package com.connectly.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "images")
@Getter
@Setter
@NoArgsConstructor
public class Image {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Basic(fetch = FetchType.LAZY)
  @Column(name = "image_data", nullable = false, columnDefinition = "BYTEA")
  private byte[] imageData;

  @Column(nullable = false, length = 100)
  private String contentType;

  @Column(nullable = false)
  private long fileSize;

  @Column(nullable = false, updatable = false)
  private LocalDateTime createdAt;

  @PrePersist
  protected void onCreate() {
    createdAt = LocalDateTime.now();
  }
}
