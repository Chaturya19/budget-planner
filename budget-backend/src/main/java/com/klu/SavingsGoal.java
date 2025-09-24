package com.klu;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
public class SavingsGoal {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    private Double target;
    private Double current;
    private LocalDate deadline;

    // Getters and setters
}