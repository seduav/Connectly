package com.connectly.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
    name = "post_images",
    uniqueConstraints = {
      @UniqueConstraint(
          name = "uk_post_image_order",
          columnNames = {"post_id", "display_order"}),
      @UniqueConstraint(
          name = "uk_post_image_image",
          columnNames = {"image_id"})
    })
@Getter
@Setter
@NoArgsConstructor
public class PostImage {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "post_id", nullable = false)
  private Post post;

  @OneToOne(
      fetch = FetchType.LAZY,
      cascade = CascadeType.ALL,
      orphanRemoval = true,
      optional = false)
  @JoinColumn(name = "image_id", nullable = false, unique = true)
  private Image image;

  @Column(name = "display_order", nullable = false)
  private int displayOrder;
}
