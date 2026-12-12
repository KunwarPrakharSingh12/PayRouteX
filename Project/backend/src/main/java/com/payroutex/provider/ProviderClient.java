package com.payroutex.provider;

import java.time.Duration;

/** Port to the external payment providers (mock sandboxes in this project). */
public interface ProviderClient {

    CallResult charge(String providerId, ChargeRequest request, Duration timeout);

    /** Synthetic health probe: exercises the provider behaviour without creating a payment. */
    CallResult probe(String providerId, Duration timeout);

    SandboxView sandbox(String providerId);

    SandboxView updateSandbox(String providerId, SandboxConfig config);

    SandboxView recoverSandbox(String providerId);
}
