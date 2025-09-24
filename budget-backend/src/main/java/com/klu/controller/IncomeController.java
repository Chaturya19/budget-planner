package com.klu.controller;

import com.klu.Income;
import com.klu.repository.IncomeRepository;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/income")
public class IncomeController {
    private final IncomeRepository repo;
    public IncomeController(IncomeRepository repo) { this.repo = repo; }

    @GetMapping
    public List<Income> getAll() { return repo.findAll(); }

    @PostMapping
    public Income add(@RequestBody Income income) { return repo.save(income); }

    // Add this PUT endpoint below
    @PutMapping("/{id}")
    public Income update(@PathVariable Long id, @RequestBody Income updatedIncome) {
        return repo.findById(id)
            .map(income -> {
                income.setSource(updatedIncome.getSource());
                income.setAmount(updatedIncome.getAmount());
                income.setDate(updatedIncome.getDate());
                return repo.save(income);
            })
            .orElseThrow(() -> new RuntimeException("Income not found"));
    }
}