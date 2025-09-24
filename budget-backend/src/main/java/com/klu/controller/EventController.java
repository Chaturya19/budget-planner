package com.klu.controller;

import com.klu.Event;
import com.klu.repository.EventRepository;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/event")
public class EventController {
    private final EventRepository repo;
    public EventController(EventRepository repo) { this.repo = repo; }

    @GetMapping
    public List<Event> getAll() { return repo.findAll(); }

    @PostMapping
    public Event add(@RequestBody Event event) { return repo.save(event); }
}