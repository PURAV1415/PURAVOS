package com.purav.portfolio.security;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ClientIpResolverTest {

    private final ClientIpResolver resolver = new ClientIpResolver(
            "127.0.0.1/32,::1/128,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,fc00::/7");

    private MockHttpServletRequest request(String remoteAddr, String forwardedFor) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr(remoteAddr);
        if (forwardedFor != null) {
            request.addHeader("X-Forwarded-For", forwardedFor);
        }
        return request;
    }

    @Test
    void directPublicClientCannotSpoofForwardedFor() {
        assertThat(resolver.resolve(request("198.51.100.20", "203.0.113.9")))
                .isEqualTo("198.51.100.20");
    }

    @Test
    void trustedProxyUsesForwardedClientAddress() {
        assertThat(resolver.resolve(request("172.18.0.4", "203.0.113.7")))
                .isEqualTo("203.0.113.7");
    }

    @Test
    void trustedProxyIgnoresSpoofedLeftEntriesAppendedByProxy() {
        assertThat(resolver.resolve(request("10.0.0.5", "198.51.100.99, 203.0.113.7")))
                .isEqualTo("203.0.113.7");
    }

    @Test
    void proxyChainSkipsTrustedHops() {
        assertThat(resolver.resolve(request("10.0.0.5", "203.0.113.7, 10.0.0.9")))
                .isEqualTo("203.0.113.7");
    }

    @Test
    void privateClientBehindProxyKeepsItsAddress() {
        assertThat(resolver.resolve(request("172.18.0.4", "192.168.1.50")))
                .isEqualTo("192.168.1.50");
    }

    @Test
    void invalidForwardedHeaderFallsBackToProxyAddress() {
        assertThat(resolver.resolve(request("172.18.0.4", "not-an-ip, <script>")))
                .isEqualTo("172.18.0.4");
        assertThat(resolver.resolve(request("172.18.0.4", "localhost")))
                .isEqualTo("172.18.0.4");
    }

    @Test
    void outOfRangeIpv4IsRejected() {
        assertThat(resolver.resolve(request("172.18.0.4", "999.1.1.1")))
                .isEqualTo("172.18.0.4");
    }

    @Test
    void portsInForwardedHeaderAreStripped() {
        assertThat(resolver.resolve(request("172.18.0.4", "203.0.113.7:51234")))
                .isEqualTo("203.0.113.7");
        assertThat(resolver.resolve(request("172.18.0.4", "[2001:db8::5]:443")))
                .isEqualTo("2001:db8::5");
    }

    @Test
    void emptyTrustedProxyListUsesSocketPeerOnly() {
        ClientIpResolver directOnly = new ClientIpResolver("");
        assertThat(directOnly.resolve(request("198.51.100.20", "203.0.113.9")))
                .isEqualTo("198.51.100.20");
    }

    @Test
    void invalidTrustedProxyConfigurationFailsFast() {
        assertThatThrownBy(() -> new ClientIpResolver("not-a-cidr"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("trusted-proxies");
    }

    @Test
    void wildcardTrustedProxyBlocksAreRejected() {
        assertThatThrownBy(() -> new ClientIpResolver("0.0.0.0/0"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("trusted-proxies");
        assertThatThrownBy(() -> new ClientIpResolver("::/0"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("trusted-proxies");
        assertThatThrownBy(() -> new ClientIpResolver("10.0.0.0/8,0.0.0.0/0"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("trusted-proxies");
    }
}
