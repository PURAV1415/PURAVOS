package com.purav.portfolio.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Resolves the client address used for public contact rate limiting.
 *
 * <p>{@code X-Forwarded-For} is only honoured when the TCP peer is a configured trusted
 * proxy (loopback and private networks by default, i.e. the bundled Nginx container or an
 * internal platform proxy). Requests arriving directly from the public internet use the
 * socket peer address, so a caller cannot bypass the rate limit by sending a forged
 * forwarding header. Configure the allowed proxies with {@code TRUSTED_PROXIES}
 * (comma-separated IPs or CIDR blocks; a wildcard {@code /0} block is rejected at startup).
 * The edge proxy should overwrite or sanitise incoming forwarding headers.</p>
 */
@Component
public class ClientIpResolver {

    private static final String DEFAULT_TRUSTED_PROXIES =
            "127.0.0.1/32,::1/128,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,169.254.0.0/16,fc00::/7";

    /** Strict IPv4 literal; parsed manually so no name lookup is ever attempted. */
    private static final Pattern IPV4 = Pattern.compile("^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$");

    /** Characters allowed in an IPv6 literal (must contain at least one colon). */
    private static final Pattern IPV6_CHARS = Pattern.compile("^[0-9A-Fa-f:]+$");

    private final List<CidrBlock> trustedProxies;

    public ClientIpResolver(@Value("${app.contact.trusted-proxies:" + DEFAULT_TRUSTED_PROXIES + "}") String trustedProxies) {
        this.trustedProxies = parseBlocks(trustedProxies);
    }

    /** Returns the best available client address (never null or blank). */
    public String resolve(HttpServletRequest request) {
        String remote = normalize(request.getRemoteAddr());
        if (remote == null) {
            return "unknown";
        }
        if (!isTrusted(remote)) {
            return remote;
        }

        List<String> forwarded = new ArrayList<>();
        String header = request.getHeader("X-Forwarded-For");
        if (header != null) {
            for (String part : header.split(",")) {
                String candidate = normalize(part);
                if (candidate != null) {
                    forwarded.add(candidate);
                }
            }
        }
        if (forwarded.isEmpty()) {
            return remote;
        }
        // Walk from the right (closest hop) and skip trusted proxies; the first address that
        // is not a trusted proxy is the client as seen by the first trusted hop.
        for (int i = forwarded.size() - 1; i >= 0; i--) {
            String candidate = forwarded.get(i);
            if (!isTrusted(candidate)) {
                return candidate;
            }
        }
        // Every hop is a private/trusted address (for example a LAN client behind the proxy);
        // the left-most entry is the original client.
        return forwarded.get(0);
    }

    private boolean isTrusted(String address) {
        InetAddress inet = parseAddress(address);
        if (inet == null) {
            return false;
        }
        for (CidrBlock block : trustedProxies) {
            if (block.matches(inet)) {
                return true;
            }
        }
        return false;
    }

    private static String normalize(String value) {
        if (value == null) {
            return null;
        }
        String candidate = value.trim();
        if (candidate.isEmpty()) {
            return null;
        }
        // Strip an optional port from IPv4:port or [IPv6]:port forms.
        if (candidate.startsWith("[")) {
            int closing = candidate.indexOf(']');
            if (closing > 1) {
                candidate = candidate.substring(1, closing);
            }
        } else {
            int firstColon = candidate.indexOf(':');
            int lastColon = candidate.lastIndexOf(':');
            if (firstColon > 0 && firstColon == lastColon) {
                candidate = candidate.substring(0, firstColon);
            }
        }
        if (candidate.isEmpty() || candidate.length() > 45) {
            return null;
        }
        return parseAddress(candidate) == null ? null : candidate.toLowerCase(Locale.ROOT);
    }

    private static InetAddress parseAddress(String literal) {
        if (literal == null || literal.isEmpty() || literal.length() > 45) {
            return null;
        }
        Matcher ipv4 = IPV4.matcher(literal);
        if (ipv4.matches()) {
            byte[] bytes = new byte[4];
            for (int i = 0; i < 4; i++) {
                int octet;
                try {
                    octet = Integer.parseInt(ipv4.group(i + 1));
                } catch (NumberFormatException ex) {
                    return null;
                }
                if (octet > 255) {
                    return null;
                }
                bytes[i] = (byte) octet;
            }
            try {
                return InetAddress.getByAddress(bytes);
            } catch (UnknownHostException ex) {
                return null;
            }
        }
        // IPv6 parsing only runs when the literal contains a colon, so the JDK treats it
        // as a numeric address and never performs a DNS lookup.
        if (literal.indexOf(':') < 0 || !IPV6_CHARS.matcher(literal).matches()) {
            return null;
        }
        try {
            return InetAddress.getByName(literal);
        } catch (UnknownHostException ex) {
            return null;
        }
    }

    private static List<CidrBlock> parseBlocks(String configured) {
        List<CidrBlock> blocks = new ArrayList<>();
        if (configured == null || configured.isBlank()) {
            return blocks;
        }
        for (String raw : configured.split(",")) {
            String token = raw.trim();
            if (token.isEmpty()) {
                continue;
            }
            CidrBlock block = CidrBlock.parse(token);
            if (block == null) {
                throw new IllegalArgumentException("Invalid entry in app.contact.trusted-proxies: '" + token + "'");
            }
            blocks.add(block);
        }
        return List.copyOf(blocks);
    }

    private record CidrBlock(byte[] network, int prefixLength) {

        static CidrBlock parse(String token) {
            String addressPart = token;
            Integer prefix = null;
            int slash = token.indexOf('/');
            if (slash >= 0) {
                addressPart = token.substring(0, slash).trim();
                try {
                    prefix = Integer.parseInt(token.substring(slash + 1).trim());
                } catch (NumberFormatException ex) {
                    return null;
                }
            }
            InetAddress address = parseAddress(addressPart);
            if (address == null) {
                return null;
            }
            byte[] bytes = address.getAddress();
            int maxPrefix = bytes.length * 8;
            int length = prefix == null ? maxPrefix : prefix;
            if (length <= 0 || length > maxPrefix) {
                // A /0 block would trust every peer (wildcard) and let anyone spoof forwarding headers.
                return null;
            }
            byte[] network = new byte[bytes.length];
            for (int i = 0; i < bytes.length; i++) {
                int remaining = length - i * 8;
                if (remaining >= 8) {
                    network[i] = bytes[i];
                } else if (remaining > 0) {
                    int mask = (0xFF << (8 - remaining)) & 0xFF;
                    network[i] = (byte) (bytes[i] & mask);
                } else {
                    network[i] = 0;
                }
            }
            return new CidrBlock(network, length);
        }

        boolean matches(InetAddress address) {
            byte[] bytes = address.getAddress();
            if (bytes.length != network.length) {
                return false;
            }
            for (int i = 0; i < bytes.length; i++) {
                int remaining = prefixLength - i * 8;
                if (remaining >= 8) {
                    if (bytes[i] != network[i]) {
                        return false;
                    }
                } else if (remaining > 0) {
                    int mask = (0xFF << (8 - remaining)) & 0xFF;
                    if ((bytes[i] & mask) != (network[i] & mask)) {
                        return false;
                    }
                } else {
                    return true;
                }
            }
            return true;
        }
    }
}
