package br.app.move.profile;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.app.move.TesteDeIntegracao;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

@TesteDeIntegracao
class UserProfileControllerTest {

    private static final String URL = "/api/v1/me/profile";

    private static final String COMPLETO = """
            {"onboarding":"concluido","goal":"perder","sex":"m","age":29,"heightCm":178,"targetKg":78,
             "pace":"moderado","activity":"sentado","level":"intermediario","place":"academia","equipment":[],
             "trainingDays":[1,4],"minutes":60,"split":"auto","limits":["joelho"],
             "goals":{"auto":false,"kcal":2100,"proteinG":160,"waterL":2.9}}
            """;

    @Autowired
    private MockMvc mockMvc;

    private static RequestPostProcessor usuario(String uid) {
        return jwt().jwt(j -> j.subject(uid));
    }

    private static String novoUid() {
        return "uid-" + UUID.randomUUID();
    }

    private static MockHttpServletRequestBuilder putPerfil(String corpo) {
        return put(URL).contentType(MediaType.APPLICATION_JSON).content(corpo);
    }

    @Test
    void semTokenRetorna401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
        mockMvc.perform(putPerfil(COMPLETO)).andExpect(status().isUnauthorized());
    }

    @Test
    void getSemPerfilResponde200ComOPrimeiroAcessoPendente() throws Exception {
        mockMvc.perform(get(URL).with(usuario(novoUid())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.onboardedAt").value((Object) null))
                .andExpect(jsonPath("$.goal").value((Object) null))
                .andExpect(jsonPath("$.equipment", hasSize(0)))
                .andExpect(jsonPath("$.trainingDays", hasSize(0)))
                .andExpect(jsonPath("$.goals").value((Object) null));
    }

    @Test
    void putConcluidoSalvaEGetDevolveTudo() throws Exception {
        String uid = novoUid();

        mockMvc.perform(putPerfil(COMPLETO).with(usuario(uid)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.onboardedAt", notNullValue()));

        mockMvc.perform(get(URL).with(usuario(uid)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.onboardedAt", notNullValue()))
                .andExpect(jsonPath("$.goal").value("perder"))
                .andExpect(jsonPath("$.sex").value("m"))
                .andExpect(jsonPath("$.age").value(29))
                .andExpect(jsonPath("$.heightCm").value(178))
                .andExpect(jsonPath("$.targetKg").value(78.0))
                .andExpect(jsonPath("$.pace").value("moderado"))
                .andExpect(jsonPath("$.activity").value("sentado"))
                .andExpect(jsonPath("$.level").value("intermediario"))
                .andExpect(jsonPath("$.place").value("academia"))
                .andExpect(jsonPath("$.trainingDays[0]").value(1))
                .andExpect(jsonPath("$.trainingDays[1]").value(4))
                .andExpect(jsonPath("$.minutes").value(60))
                .andExpect(jsonPath("$.split").value("auto"))
                .andExpect(jsonPath("$.limits[0]").value("joelho"))
                .andExpect(jsonPath("$.goals.auto").value(false))
                .andExpect(jsonPath("$.goals.kcal").value(2100))
                .andExpect(jsonPath("$.goals.proteinG").value(160))
                .andExpect(jsonPath("$.goals.waterL").value(2.9));
    }

    @Test
    void putPuladoMarcaOPrimeiroAcessoSemRespostas() throws Exception {
        String uid = novoUid();

        mockMvc.perform(putPerfil("{\"onboarding\":\"pulado\"}").with(usuario(uid)))
                .andExpect(status().isOk());

        mockMvc.perform(get(URL).with(usuario(uid)))
                .andExpect(jsonPath("$.onboardedAt", notNullValue()))
                .andExpect(jsonPath("$.goal").value((Object) null));
    }

    @Test
    void valoresInvalidosRetornam400() throws Exception {
        String uid = novoUid();
        String[] invalidos = {
            "{}",
            "{\"onboarding\":\"talvez\"}",
            COMPLETO.replace("\"sex\":\"m\"", "\"sex\":\"x\""),
            COMPLETO.replace("\"goal\":\"perder\"", "\"goal\":\"emagrecer\""),
            COMPLETO.replace("\"age\":29", "\"age\":5"),
            COMPLETO.replace("\"heightCm\":178", "\"heightCm\":400"),
            COMPLETO.replace("\"targetKg\":78", "\"targetKg\":10"),
            COMPLETO.replace("\"minutes\":60", "\"minutes\":50"),
            COMPLETO.replace("\"trainingDays\":[1,4]", "\"trainingDays\":[7]"),
            COMPLETO.replace("\"trainingDays\":[1,4]", "\"trainingDays\":[]"),
            COMPLETO.replace("\"equipment\":[]", "\"equipment\":[\"piscina\"]"),
            COMPLETO.replace("\"limits\":[\"joelho\"]", "\"limits\":[\"cotovelo\"]"),
            COMPLETO.replace("\"kcal\":2100", "\"kcal\":-1"),
            COMPLETO.replace("\"goals\":{\"auto\":false,\"kcal\":2100,\"proteinG\":160,\"waterL\":2.9}",
                    "\"goals\":null")
        };
        for (String corpo : invalidos) {
            mockMvc.perform(putPerfil(corpo).with(usuario(uid))).andExpect(status().isBadRequest());
        }

        mockMvc.perform(get(URL).with(usuario(uid)))
                .andExpect(jsonPath("$.onboardedAt").value((Object) null));
    }

    @Test
    void cadaUsuarioSoVeEAtualizaOProprioPerfil() throws Exception {
        String ana = novoUid();
        String bia = novoUid();
        mockMvc.perform(putPerfil(COMPLETO).with(usuario(ana))).andExpect(status().isOk());

        mockMvc.perform(get(URL).with(usuario(bia)))
                .andExpect(jsonPath("$.onboardedAt").value((Object) null))
                .andExpect(jsonPath("$.goal").value((Object) null));
        mockMvc.perform(putPerfil(COMPLETO.replace("\"goal\":\"perder\"", "\"goal\":\"ganhar\""))
                        .with(usuario(bia)))
                .andExpect(status().isOk());

        mockMvc.perform(get(URL).with(usuario(ana))).andExpect(jsonPath("$.goal").value("perder"));
        mockMvc.perform(get(URL).with(usuario(bia))).andExpect(jsonPath("$.goal").value("ganhar"));
    }
}
