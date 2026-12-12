package com.payroutex.persistence;

import com.payroutex.model.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/** JPA entity for table anomaly; persistence layer only, mapped to API DTOs by the api package. */
@Entity
@Table(name = "anomaly")
public class Anomaly {
    @Id @Column(name = "anomaly_id")
    public String anomalyId;

    @Column(name = "provider_id")
    public String providerId;

    @Enumerated(EnumType.STRING) @Column(name = "metric")
    public AnomalyMetric metric;

    @Column(name = "observed")
    public double observed;

    @Column(name = "baseline")
    public double baseline;

    @Column(name = "unit")
    public String unit;

    @Enumerated(EnumType.STRING) @Column(name = "severity")
    public Severity severity;

    @Enumerated(EnumType.STRING) @Column(name = "state")
    public AnomalyState state;

    @Column(name = "detected_at")
    public Instant detectedAt;

    @Column(name = "resolved_at")
    public Instant resolvedAt;

    @Column(name = "summary")
    public String summary;

    @Column(name = "system_response")
    public String systemResponse;

    @Column(name = "self_healing_reacted")
    public boolean selfHealingReacted;

    @Column(name = "incident_id")
    public String incidentId;

    @Column(name = "detector")
    public String detector;

}
