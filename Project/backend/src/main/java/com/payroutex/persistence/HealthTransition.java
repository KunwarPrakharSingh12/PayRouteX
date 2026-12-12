package com.payroutex.persistence;

import com.payroutex.model.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/** JPA entity for table health_transition; persistence layer only, mapped to API DTOs by the api package. */
@Entity
@Table(name = "health_transition")
public class HealthTransition {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) @Column(name = "id")
    public Long id;

    @Column(name = "provider_id")
    public String providerId;

    @Enumerated(EnumType.STRING) @Column(name = "from_state")
    public HealthState fromState;

    @Enumerated(EnumType.STRING) @Column(name = "to_state")
    public HealthState toState;

    @Column(name = "reason")
    public String reason;

    @Column(name = "at")
    public Instant at;

}
