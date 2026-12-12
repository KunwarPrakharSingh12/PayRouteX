package com.payroutex.provider;

/** Raised when a provider's admin API cannot be reached (distinct from payment failures). */
public class ProviderUnavailableException extends RuntimeException {
    private final String providerId;

    public ProviderUnavailableException(String providerId, String message) {
        super(message);
        this.providerId = providerId;
    }

    public String providerId() {
        return providerId;
    }
}
