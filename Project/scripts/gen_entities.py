"""One-off generator for the JPA entity classes (kept for reference; the generated sources are committed)."""
import os

BASE = os.path.join(os.path.dirname(__file__), '..', 'backend', 'src', 'main', 'java', 'com', 'payroutex', 'persistence')
os.makedirs(BASE, exist_ok=True)
HDR = "package com.payroutex.persistence;\n\n"
E = '@Enumerated(EnumType.STRING)'


def col(n):
    return f'@Column(name = "{n}")'


def ent(name, table, fields):
    out = [HDR + "import com.payroutex.model.*;\nimport jakarta.persistence.*;\nimport java.math.BigDecimal;\nimport java.time.Instant;\n\n"]
    out.append(f"/** JPA entity for table {table}; persistence layer only, mapped to API DTOs by the api package. */\n@Entity\n@Table(name = \"{table}\")\npublic class {name} {{\n")
    for ann, typ, fname in fields:
        out.append(f"    {ann}\n    public {typ} {fname};\n\n")
    out.append("}\n")
    with open(os.path.join(BASE, f'{name}.java'), 'w', encoding='utf8') as f:
        f.write(''.join(out))


ID = lambda c, t, n: (f'@Id @Column(name = "{c}")', t, n)
IDENT = lambda t, n, c='id': (f'@Id @GeneratedValue(strategy = GenerationType.IDENTITY) @Column(name = "{c}")', t, n)
S = lambda c, n, t='String': (col(c), t, n)
EN = lambda c, n, t: (E + ' ' + col(c), t, n)

ent('Merchant', 'merchant', [ID('merchant_id', 'String', 'merchantId'), S('name', 'name'), EN('status', 'status', 'MerchantStatus'), S('created_at', 'createdAt', 'Instant')])
ent('ProviderEntity', 'provider', [ID('provider_id', 'String', 'providerId'), S('name', 'name'), EN('status', 'status', 'HealthState'), S('success_rate', 'successRate', 'double'), S('avg_latency', 'avgLatency', 'double'), S('current_load', 'currentLoad', 'double'), S('base_url', 'baseUrl'), S('updated_at', 'updatedAt', 'Instant')])
ent('Payment', 'payment', [ID('payment_id', 'String', 'paymentId'), S('merchant_id', 'merchantId'), S('idempotency_key', 'idempotencyKey'), S('request_hash', 'requestHash'), S('amount', 'amount', 'BigDecimal'), EN('currency', 'currency', 'Currency'), EN('method', 'method', 'PaymentMethod'), EN('status', 'status', 'PaymentStatus'), S('final_provider_id', 'finalProviderId'), S('latency_ms', 'latencyMs', 'int'), S('attempts', 'attempts', 'int'), S('created_at', 'createdAt', 'Instant'), S('completed_at', 'completedAt', 'Instant')])
ent('PaymentAttempt', 'payment_attempt', [IDENT('Long', 'attemptId', 'attempt_id'), S('payment_id', 'paymentId'), S('attempt_no', 'attemptNo', 'int'), S('provider_id', 'providerId'), EN('status', 'status', 'AttemptStatus'), S('latency_ms', 'latencyMs', 'int'), S('error_code', 'errorCode'), S('started_at', 'startedAt', 'Instant')])
ent('RoutingDecision', 'routing_decision', [ID('decision_id', 'String', 'decisionId'), S('payment_id', 'paymentId'), S('attempt_no', 'attemptNo', 'int'), S('provider_id', 'providerId'), S('score', 'score', 'double'), S('reason', 'reason'), S('components', 'components'), S('weights', 'weights'), S('created_at', 'createdAt', 'Instant')])
ent('ProviderMetric', 'provider_metric', [IDENT('Long', 'id'), S('provider_id', 'providerId'), S('bucket_start', 'bucketStart', 'Instant'), S('requests', 'requests', 'int'), S('successes', 'successes', 'int'), S('failures', 'failures', 'int'), S('timeouts', 'timeouts', 'int'), S('avg_latency', 'avgLatency', 'double'), S('p95_latency', 'p95Latency', 'double'), S('traffic_share', 'trafficShare', 'double')])
ent('HealthTransition', 'health_transition', [IDENT('Long', 'id'), S('provider_id', 'providerId'), EN('from_state', 'fromState', 'HealthState'), EN('to_state', 'toState', 'HealthState'), S('reason', 'reason'), S('at', 'at', 'Instant')])
ent('Incident', 'incident', [ID('incident_id', 'String', 'incidentId'), S('provider_id', 'providerId'), EN('type', 'type', 'IncidentType'), EN('severity', 'severity', 'Severity'), EN('state', 'state', 'IncidentState'), S('summary', 'summary'), S('trigger_reason', 'triggerReason'), S('automated_response', 'automatedResponse'), S('action_taken', 'actionTaken'), S('started_at', 'startedAt', 'Instant'), S('resolved_at', 'resolvedAt', 'Instant'), S('resolution', 'resolution'), S('traffic_before', 'trafficBefore'), S('traffic_now', 'trafficNow'), S('recovery_checks', 'recoveryChecks')])
ent('IncidentEvent', 'incident_event', [IDENT('Long', 'id'), S('incident_id', 'incidentId'), S('at', 'at', 'Instant'), S('title', 'title'), S('detail', 'detail'), S('kind', 'kind')])
ent('Anomaly', 'anomaly', [ID('anomaly_id', 'String', 'anomalyId'), S('provider_id', 'providerId'), EN('metric', 'metric', 'AnomalyMetric'), S('observed', 'observed', 'double'), S('baseline', 'baseline', 'double'), S('unit', 'unit'), EN('severity', 'severity', 'Severity'), EN('state', 'state', 'AnomalyState'), S('detected_at', 'detectedAt', 'Instant'), S('resolved_at', 'resolvedAt', 'Instant'), S('summary', 'summary'), S('system_response', 'systemResponse'), S('self_healing_reacted', 'selfHealingReacted', 'boolean'), S('incident_id', 'incidentId'), S('detector', 'detector')])
ent('ActivityEvent', 'activity_event', [IDENT('Long', 'id'), S('at', 'at', 'Instant'), S('provider_id', 'providerId'), S('kind', 'kind'), S('severity', 'severity'), S('message', 'message')])
ent('PaymentAudit', 'payment_audit', [IDENT('Long', 'id'), S('payment_id', 'paymentId'), S('at', 'at', 'Instant'), S('actor', 'actor'), S('action', 'action')])
ent('RoutingPolicyEntity', 'routing_policy', [ID('id', 'int', 'id'), S('w_success', 'wSuccess', 'double'), S('w_latency', 'wLatency', 'double'), S('w_health', 'wHealth', 'double'), S('w_load', 'wLoad', 'double'), S('degraded_penalty', 'degradedPenalty', 'double'), S('updated_at', 'updatedAt', 'Instant')])
