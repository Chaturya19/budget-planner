package com.klu.controller;
import com.klu.Expense;
import com.klu.repository.ExpenseRepository;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/expense")
public class ExpenseController {
    private final ExpenseRepository repo;
    public ExpenseController(ExpenseRepository repo) { this.repo = repo; }

    @GetMapping
    public List<Expense> getAll() { return repo.findAll(); }

    @PostMapping
    public Expense add(@RequestBody Expense expense) { return repo.save(expense); }
}