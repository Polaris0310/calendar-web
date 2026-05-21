package com.example.calendar.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "todos", indexes = {
    @Index(name = "idx_todo_user_date", columnList = "user_id,date")
})
public class TodoItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false)
    private LocalDate date;

    @Column(length = 8)
    private String time = "";

    @Column(length = 200)
    private String title = "";

    @Column(length = 4000)
    private String note = "";

    /** 图片：可以是 http(s) URL 或 data:image/...;base64,... */
    @Lob
    @Column(columnDefinition = "TEXT")
    private String image = "";

    @Column(length = 500)
    private String link = "";

    @Column(length = 200)
    private String location = "";

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    // getters / setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }
    public String getTime() { return time; }
    public void setTime(String time) { this.time = time == null ? "" : time; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title == null ? "" : title; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note == null ? "" : note; }
    public String getImage() { return image; }
    public void setImage(String image) { this.image = image == null ? "" : image; }
    public String getLink() { return link; }
    public void setLink(String link) { this.link = link == null ? "" : link; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location == null ? "" : location; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
