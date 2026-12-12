package com.payroutex.persistence;

import com.payroutex.model.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/** JPA entity for table activity_event; persistence layer only, mapped to API DTOs by the api package. */
@Entity
@Table(name = "activity_event")
public class ActivityEvent {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) @Column(name = "id")
    public Long id;

    @Column(name = "at")
    public Instant at;

    @Column(name = "provider_id")
    public String providerId;

    @Column(name = "kind")
    public String kind;

    @Column(name = "severity")
    public String severity;

    @Column(name = "message")
    public String message;

}
