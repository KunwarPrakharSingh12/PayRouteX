package com.payroutex.persistence;

import com.payroutex.model.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/** JPA entity for table incident_event; persistence layer only, mapped to API DTOs by the api package. */
@Entity
@Table(name = "incident_event")
public class IncidentEvent {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) @Column(name = "id")
    public Long id;

    @Column(name = "incident_id")
    public String incidentId;

    @Column(name = "at")
    public Instant at;

    @Column(name = "title")
    public String title;

    @Column(name = "detail")
    public String detail;

    @Column(name = "kind")
    public String kind;

}
