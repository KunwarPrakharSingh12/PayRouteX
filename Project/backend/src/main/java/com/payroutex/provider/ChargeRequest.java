package com.payroutex.provider;

import java.math.BigDecimal;

/** Payload sent to a (mock) provider. Synthetic data only. */
public record ChargeRequest(String paymentId, int attempt, BigDecimal amount, String currency, String method) {}
