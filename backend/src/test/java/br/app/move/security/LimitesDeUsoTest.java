package br.app.move.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.app.move.TesteDeIntegracao;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.web.server.ResponseStatusException;

/** Uma conta sozinha não pode derrubar a API para as outras. */
@TesteDeIntegracao
class LimitesDeUsoTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private final String uid = "uid-" + UUID.randomUUID();

    private static RequestPostProcessor usuario(String uid) {
        return jwt().jwt(j -> j.subject(uid));
    }

    private static String treino(String quando) {
        return """
                {"performedAt":"%s","name":"Peito","sets":[{"exercise":"Supino","weightKg":20,"reps":10}]}
                """.formatted(quando);
    }

    @Test
    void corpoMaiorQueOLimiteRetorna413() throws Exception {
        String corpo = "{\"lixo\":\"" + "x".repeat(LimiteDeUsoFilter.CORPO_MAXIMO) + "\"}";

        mockMvc.perform(post("/api/v1/workouts").with(usuario(uid))
                        .contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isPayloadTooLarge());
    }

    @Test
    void corpoGrandeEmPedacosSemContentLengthTambemEBarrado() {
        MockHttpServletRequest pedido = new MockHttpServletRequest() {
            @Override
            public long getContentLengthLong() {
                return -1;
            }
        };
        pedido.setContent(new byte[LimiteDeUsoFilter.CORPO_MAXIMO + 1]);

        assertThatThrownBy(() -> new LimiteDeUsoFilter().doFilter(pedido, new MockHttpServletResponse(),
                (req, res) -> req.getInputStream().readAllBytes()))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.PAYLOAD_TOO_LARGE));
    }

    @Test
    void acimaDoLimitePorMinutoRetorna429SoParaQuemAbusou() throws Exception {
        for (int i = 0; i < LimiteDeUsoFilter.PEDIDOS_POR_MINUTO * 2; i++) {
            mockMvc.perform(get("/api/v1/me").with(usuario(uid)));
        }

        // O dobro garante o estouro mesmo que o minuto vire no meio do laço.
        mockMvc.perform(get("/api/v1/me").with(usuario(uid)))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "60"));
        mockMvc.perform(get("/api/v1/me").with(usuario("outro-" + uid))).andExpect(status().isOk());
    }

    @ParameterizedTest
    @ValueSource(strings = {"1999-12-31T23:59:59Z", "2101-01-01T00:00:00Z", "-4000-01-01T00:00:00Z"})
    void treinoComDataForaDoRazoavelRetorna400(String quando) throws Exception {
        mockMvc.perform(post("/api/v1/workouts").with(usuario(uid))
                        .contentType(MediaType.APPLICATION_JSON).content(treino(quando)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void refeicaoEPesoComDataForaDoRazoavelRetornam400() throws Exception {
        mockMvc.perform(post("/api/v1/meals").with(usuario(uid)).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"date":"1999-12-31","name":"Café","kcal":1,"proteinG":1,"carbsG":1,"fatG":1}
                                """))
                .andExpect(status().isBadRequest());
        mockMvc.perform(put("/api/v1/weight/2101-01-01").with(usuario(uid))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"weightKg\":80}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void contaComSeriesDemaisNaoGravaMaisTreinos() throws Exception {
        mockMvc.perform(post("/api/v1/workouts").with(usuario(uid))
                        .contentType(MediaType.APPLICATION_JSON).content(treino("2026-11-16T10:00:00Z")))
                .andExpect(status().isCreated());
        jdbc.update("""
                insert into workout_sets (id, session_id, position, exercise_name, weight_kg, reps)
                select gen_random_uuid(), s.id, n, 'Supino', 20, 10
                from workout_sessions s join users u on u.id = s.user_id, generate_series(1, 99999) n
                where u.firebase_uid = ?
                """, uid);

        mockMvc.perform(post("/api/v1/workouts").with(usuario(uid))
                        .contentType(MediaType.APPLICATION_JSON).content(treino("2026-11-17T10:00:00Z")))
                .andExpect(status().isConflict());
    }
}
