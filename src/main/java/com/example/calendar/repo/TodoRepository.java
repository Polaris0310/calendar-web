package com.example.calendar.repo;

import com.example.calendar.model.TodoItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface TodoRepository extends JpaRepository<TodoItem, Long> {
    List<TodoItem> findByUserIdOrderByDateAscTimeAsc(Long userId);
    List<TodoItem> findByUserIdAndDateOrderByTimeAsc(Long userId, LocalDate date);
    List<TodoItem> findByUserIdAndDateBetweenOrderByDateAscTimeAsc(Long userId, LocalDate start, LocalDate end);
}
