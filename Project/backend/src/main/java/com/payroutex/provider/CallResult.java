package com.payroutex.provider;

import com.payroutex.model.AttemptStatus;

/** Outcome of one call to a provider. {@code performed} is false when the call was short-circuited locally. */
public record CallResult(AttemptStatus status, int latencyMs, String errorCode, String providerRef, boolean performed) {

    public static CallResult rejected(String errorCode) {
        return new CallResult(AttemptStatus.FAILED, 0, errorCode, null, false);
    }

    public boolean success() {
        return status == AttemptStatus.SUCCESS;
    }
}
