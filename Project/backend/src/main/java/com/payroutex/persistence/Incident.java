package com.payroutex.persistence;

import com.payroutex.model.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/** JPA entity for table incident; persistence layer only, mapped to API DTOs by the api package. */
@Entity
@Table(name = "incident")
public class Incident {
    @Id @Column(name = "incident_id")
    public String incidentId;

    @Column(name = "provider_id")
    public String providerId;

    @Enumerated(EnumType.STRING) @Column(name = "type")
    public IncidentType type;

    @Enumerated(EnumType.STRING) @Column(name = "severity")
    public Severity severity;

    @Enumerated(EnumType.STRING) @Column(name = "state")
    public IncidentState state;

    @Column(name = "summary")
    public String summary;

    @Column(name = "trigger_reason")
    public String triggerReason;

    @Column(name = "automated_response")
    public String automatedResponse;

    @Column(name = "action_taken")
    public String actionTaken;

    @Column(name = "started_at")
    public Instant startedAt;

    @Column(name = "resolved_at")
    public Instant resolvedAt;

    @Column(name = "resolution")
    public String resolution;

    @Column(name = "traffic_before")
    public String trafficBefore;

    @Column(name = "traffic_now")
    public String trafficNow;

    @Column(name = "recovery_checks")
    public String recoveryChecks;

}
