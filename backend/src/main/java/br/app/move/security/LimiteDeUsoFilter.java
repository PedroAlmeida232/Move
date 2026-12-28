package br.app.move.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.server.ResponseStatusException;

/**
 * Impede que uma conta sozinha derrube a API: limita o tamanho do corpo e os pedidos por minuto
 * de cada usuário. A contagem fica na memória, então vale por instância da API.
 */
class LimiteDeUsoFilter extends OncePerRequestFilter {

    static final int CORPO_MAXIMO = 256 * 1024;
    static final int PEDIDOS_POR_MINUTO = 300;

    private final Map<String, Integer> pedidos = new HashMap<>();
    private long minutoAtual;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Authentication usuario = SecurityContextHolder.getContext().getAuthentication();
        if (usuario != null && contar(usuario.getName()) > PEDIDOS_POR_MINUTO) {
            response.setHeader(HttpHeaders.RETRY_AFTER, "60");
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            return;
        }
        if (request.getContentLengthLong() > CORPO_MAXIMO) {
            response.setStatus(HttpStatus.PAYLOAD_TOO_LARGE.value());
            return;
        }
        chain.doFilter(new CorpoLimitado(request), response);
    }

    private synchronized int contar(String uid) {
        long minuto = System.currentTimeMillis() / 60_000;
        if (minuto != minutoAtual) {
            pedidos.clear();
            minutoAtual = minuto;
        }
        return pedidos.merge(uid, 1, Integer::sum);
    }

    /** Sem Content-Length (envio em pedaços), o tamanho só aparece durante a leitura. */
    private static final class CorpoLimitado extends HttpServletRequestWrapper {

        CorpoLimitado(HttpServletRequest request) {
            super(request);
        }

        @Override
        public ServletInputStream getInputStream() throws IOException {
            ServletInputStream original = super.getInputStream();
            return new ServletInputStream() {
                private long lidos;

                @Override
                public int read() throws IOException {
                    int b = original.read();
                    somar(b < 0 ? 0 : 1);
                    return b;
                }

                @Override
                public int read(byte[] destino, int inicio, int tamanho) throws IOException {
                    int n = original.read(destino, inicio, tamanho);
                    somar(Math.max(n, 0));
                    return n;
                }

                private void somar(int n) {
                    lidos += n;
                    if (lidos > CORPO_MAXIMO) {
                        throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE);
                    }
                }

                @Override
                public boolean isFinished() {
                    return original.isFinished();
                }

                @Override
                public boolean isReady() {
                    return original.isReady();
                }

                @Override
                public void setReadListener(ReadListener listener) {
                    original.setReadListener(listener);
                }
            };
        }
    }
}
