package com.payroutex.persistence;

import com.payroutex.model.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/** JPA entity for table provider; persistence layer only, mapped to API DTOs by the api package. */
@Entity
@Table(name = "provider")
public class ProviderEntity {
    @Id @Column(name = "provider_id")
    public String providerId;

    @Column(name = "name")
    public String name;

    @Enumerated(EnumType.STRING) @Column(name = "status")
    public HealthState status;

    @Column(name = "success_rate")
    public double successRate;

    @Column(name = "avg_latency")
    public double avgLatency;

    @Column(name = "current_load")
    public double currentLoad;

    @Column(name = "base_url")
    public String baseUrl;

    @Column(name = "updated_at")
    public Instant updatedAt;

}
