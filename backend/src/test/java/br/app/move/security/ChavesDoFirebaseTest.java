package br.app.move.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.JwtDecoder;

/** Chaves públicas servidas por um servidor local; nunca o Google de verdade. */
class ChavesDoFirebaseTest {

    private final AtomicInteger buscas = new AtomicInteger();
    private RSAKey chave;
    private HttpServer servidor;
    private JwtDecoder decoder;

    @BeforeEach
    void subirServidor() throws Exception {
        chave = new RSAKeyGenerator(2048).keyID("chave-1").generate();
        byte[] corpo = new JWKSet(chave.toPublicJWK()).toString().getBytes(StandardCharsets.UTF_8);
        servidor = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        servidor.createContext("/", troca -> {
            buscas.incrementAndGet();
            troca.getResponseHeaders().add("Content-Type", "application/json");
            troca.sendResponseHeaders(200, corpo.length);
            troca.getResponseBody().write(corpo);
            troca.close();
        });
        servidor.start();
        decoder = SecurityConfig.decoder(
                "http://127.0.0.1:" + servidor.getAddress().getPort() + "/", "move-teste");
    }

    @AfterEach
    void pararServidor() {
        servidor.stop(0);
    }

    private String token(String kid) throws Exception {
        SignedJWT jwt = new SignedJWT(
                new JWSHeader.Builder(JWSAlgorithm.RS256).type(JOSEObjectType.JWT).keyID(kid).build(),
                new JWTClaimsSet.Builder()
                        .issuer("https://securetoken.google.com/move-teste")
                        .audience("move-teste")
                        .subject("uid-1")
                        .issueTime(Date.from(Instant.now().minusSeconds(60)))
                        .expirationTime(Date.from(Instant.now().plusSeconds(3600)))
                        .build());
        jwt.sign(new RSASSASigner(chave));
        return jwt.serialize();
    }

    @Test
    void aceitaTokenAssinadoComAChavePublicada() throws Exception {
        assertThat(decoder.decode(token("chave-1")).getSubject()).isEqualTo("uid-1");
    }

    @Test
    void tokensForjadosNaoDisparamUmaBuscaDeChavesCadaUm() throws Exception {
        decoder.decode(token("chave-1"));

        for (int i = 0; i < 20; i++) {
            String forjado = token("inventada-" + i);
            assertThatThrownBy(() -> decoder.decode(forjado)).isInstanceOf(BadJwtException.class);
        }

        assertThat(buscas.get()).isLessThanOrEqualTo(3);
        assertThat(decoder.decode(token("chave-1")).getSubject()).isEqualTo("uid-1");
    }
}
