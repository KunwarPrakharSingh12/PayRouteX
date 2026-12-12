package com.payroutex.provider;

/** Current and baseline sandbox configuration as reported by a provider's admin API. */
public record SandboxView(SandboxConfig config, SandboxConfig baseline) {}
