package com.example.calendar.web;

import com.example.calendar.model.TodoItem;
import com.example.calendar.repo.TodoRepository;
import com.example.calendar.security.JwtAuthFilter.AuthUser;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/todos")
public class TodoController {

    private final TodoRepository todos;

    public TodoController(TodoRepository todos) { this.todos = todos; }

    /** 列表：可按起止日期过滤 */
    @GetMapping
    public List<TodoItem> list(@AuthenticationPrincipal AuthUser me,
                               @RequestParam(required = false) String start,
                               @RequestParam(required = false) String end) {
        if (start != null && end != null) {
            return todos.findByUserIdAndDateBetweenOrderByDateAscTimeAsc(
                    me.id(), LocalDate.parse(start), LocalDate.parse(end));
        }
        return todos.findByUserIdOrderByDateAscTimeAsc(me.id());
    }

    @GetMapping("/by-date/{date}")
    public List<TodoItem> byDate(@AuthenticationPrincipal AuthUser me, @PathVariable String date) {
        return todos.findByUserIdAndDateOrderByTimeAsc(me.id(), LocalDate.parse(date));
    }

    @PostMapping
    public TodoItem create(@AuthenticationPrincipal AuthUser me, @RequestBody TodoItem body) {
        body.setId(null);
        body.setUserId(me.id());
        body.setUpdatedAt(Instant.now());
        return todos.save(body);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@AuthenticationPrincipal AuthUser me,
                                    @PathVariable Long id,
                                    @RequestBody TodoItem body) {
        var opt = todos.findById(id);
        if (opt.isEmpty() || !opt.get().getUserId().equals(me.id())) {
            return ResponseEntity.status(404).body(Map.of("error", "未找到"));
        }
        TodoItem t = opt.get();
        t.setDate(body.getDate());
        t.setTime(body.getTime());
        t.setTitle(body.getTitle());
        t.setNote(body.getNote());
        t.setImage(body.getImage());
        t.setLink(body.getLink());
        t.setLocation(body.getLocation());
        t.setUpdatedAt(Instant.now());
        return ResponseEntity.ok(todos.save(t));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        var opt = todos.findById(id);
        if (opt.isEmpty() || !opt.get().getUserId().equals(me.id())) {
            return ResponseEntity.status(404).body(Map.of("error", "未找到"));
        }
        todos.deleteById(id);
        return ResponseEntity.ok(Map.of("ok", true));
    }
}
