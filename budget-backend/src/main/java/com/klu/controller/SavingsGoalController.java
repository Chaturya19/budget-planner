package com.klu.controller;

import com.klu.SavingsGoal;
import com.klu.repository.SavingsGoalRepository;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/savingsgoal")
public class SavingsGoalController {
    private final SavingsGoalRepository repo;
    public SavingsGoalController(SavingsGoalRepository repo) { this.repo = repo; }

    @GetMapping
    public List<SavingsGoal> getAll() { return repo.findAll(); }

    @PostMapping
    public SavingsGoal add(@RequestBody SavingsGoal goal) { return repo.save(goal); }
}