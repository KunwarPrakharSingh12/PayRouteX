package com.payroutex.health;

/** One observation of a provider call (real payment attempt or synthetic probe). */
public record Sample(long ts, boolean ok, boolean timeout, int latencyMs, boolean rateLimited, boolean probe) {

    String encode(long nonce) {
        return ts + "|" + (ok ? 1 : 0) + "|" + (timeout ? 1 : 0) + "|" + latencyMs + "|" + (rateLimited ? 1 : 0) + "|" + (probe ? 1 : 0) + "|" + nonce;
    }

    static Sample decode(String s) {
        String[] p = s.split("\|");
        return new Sample(Long.parseLong(p[0]), "1".equals(p[1]), "1".equals(p[2]), Integer.parseInt(p[3]), "1".equals(p[4]), "1".equals(p[5]));
    }
}
