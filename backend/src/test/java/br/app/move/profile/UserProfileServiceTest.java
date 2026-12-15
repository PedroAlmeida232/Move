package br.app.move.profile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.app.move.TesteDeIntegracao;
import br.app.move.profile.UserProfileData.Goals;
import br.app.move.profile.UserProfileData.Request;
import br.app.move.profile.UserProfileData.Response;
import br.app.move.user.UserService;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@TesteDeIntegracao
class UserProfileServiceTest {

    @Autowired
    private UserProfileService service;

    @Autowired
    private UserService users;

    private UUID novoUsuario() {
        return users.findOrCreate("uid-" + UUID.randomUUID(), null).getId();
    }

    private static Request concluido() {
        return new Request("concluido", "perder", "m", 29, 178, new BigDecimal("78.0"), "moderado", "sentado",
                "intermediario", "academia", List.of(), List.of(1, 4), 60, "auto", List.of("joelho"),
                new Goals(false, 2100, 160, new BigDecimal("2.9")));
    }

    private static Request pulado() {
        return new Request("pulado", null, null, null, null, null, null, null, null, null, null, null, null, null,
                null, null);
    }

    private static void assertErro400(Runnable chamada) {
        assertThatThrownBy(chamada::run)
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void semPerfilTudoVemNuloEOPrimeiroAcessoPendente() {
        Response r = service.get(novoUsuario());

        assertThat(r.onboardedAt()).isNull();
        assertThat(r.goal()).isNull();
        assertThat(r.age()).isNull();
        assertThat(r.equipment()).isEmpty();
        assertThat(r.trainingDays()).isEmpty();
        assertThat(r.limits()).isEmpty();
        assertThat(r.goals()).isNull();
    }

    @Test
    void concluirGravaAsRespostasEMarcaOPrimeiroAcesso() {
        UUID id = novoUsuario();

        service.put(id, concluido());
        Response r = service.get(id);

        assertThat(r.onboardedAt()).isNotNull();
        assertThat(r.goal()).isEqualTo("perder");
        assertThat(r.sex()).isEqualTo("m");
        assertThat(r.age()).isEqualTo(29);
        assertThat(r.heightCm()).isEqualTo(178);
        assertThat(r.targetKg()).isEqualByComparingTo("78.0");
        assertThat(r.pace()).isEqualTo("moderado");
        assertThat(r.activity()).isEqualTo("sentado");
        assertThat(r.level()).isEqualTo("intermediario");
        assertThat(r.place()).isEqualTo("academia");
        assertThat(r.equipment()).isEmpty();
        assertThat(r.trainingDays()).containsExactly(1, 4);
        assertThat(r.minutes()).isEqualTo(60);
        assertThat(r.split()).isEqualTo("auto");
        assertThat(r.limits()).containsExactly("joelho");
        assertThat(r.goals().auto()).isFalse();
        assertThat(r.goals().kcal()).isEqualTo(2100);
        assertThat(r.goals().proteinG()).isEqualTo(160);
        assertThat(r.goals().waterL()).isEqualByComparingTo("2.9");
    }

    @Test
    void concluirDeNovoAtualizaAsRespostasEMantemADataDoPrimeiroAcesso() {
        UUID id = novoUsuario();
        var primeira = service.put(id, concluido()).onboardedAt();

        Request novo = new Request("concluido", "ganhar", "f", 30, 165, new BigDecimal("60.5"), "tranquilo",
                "ativo", "avancado", "casa-equip", List.of("halteres", "banco"), List.of(0, 2, 5), 45, "ppl",
                List.of(), new Goals(true, 2300, 140, new BigDecimal("2.4")));
        Response r = service.put(id, novo);

        assertThat(r.onboardedAt()).isEqualTo(primeira);
        assertThat(r.goal()).isEqualTo("ganhar");
        assertThat(r.equipment()).containsExactly("halteres", "banco");
        assertThat(r.trainingDays()).containsExactly(0, 2, 5);
        assertThat(r.limits()).isEmpty();
        assertThat(r.goals().auto()).isTrue();
    }

    @Test
    void pularMarcaOPrimeiroAcessoSemRespostas() {
        UUID id = novoUsuario();

        Response r = service.put(id, pulado());

        assertThat(r.onboardedAt()).isNotNull();
        assertThat(r.goal()).isNull();
        assertThat(r.goals()).isNull();
    }

    @Test
    void pularDepoisDeConcluirNaoApagaNada() {
        UUID id = novoUsuario();
        var primeira = service.put(id, concluido()).onboardedAt();

        Response r = service.put(id, pulado());

        assertThat(r.onboardedAt()).isEqualTo(primeira);
        assertThat(r.goal()).isEqualTo("perder");
        assertThat(r.trainingDays()).containsExactly(1, 4);
        assertThat(r.goals().kcal()).isEqualTo(2100);
    }

    @Test
    void concluirSemTodasAsRespostasEErro400EGravaNada() {
        UUID id = novoUsuario();
        Request c = concluido();
        List<Request> incompletos = List.of(
                new Request("concluido", null, c.sex(), c.age(), c.heightCm(), c.targetKg(), c.pace(),
                        c.activity(), c.level(), c.place(), c.equipment(), c.trainingDays(), c.minutes(),
                        c.split(), c.limits(), c.goals()),
                new Request("concluido", c.goal(), c.sex(), c.age(), c.heightCm(), c.targetKg(), c.pace(),
                        c.activity(), c.level(), c.place(), c.equipment(), List.of(), c.minutes(),
                        c.split(), c.limits(), c.goals()),
                new Request("concluido", c.goal(), c.sex(), c.age(), c.heightCm(), c.targetKg(), c.pace(),
                        c.activity(), c.level(), c.place(), c.equipment(), c.trainingDays(), c.minutes(),
                        c.split(), c.limits(), null));

        for (Request r : incompletos) {
            assertErro400(() -> service.put(id, r));
        }
        assertThat(service.get(id).onboardedAt()).isNull();
    }

    @Test
    void valoresForaDoPermitidoSaoErro400() {
        UUID id = novoUsuario();
        Request c = concluido();

        assertErro400(() -> service.put(id, new Request("concluido", c.goal(), c.sex(), c.age(), c.heightCm(),
                c.targetKg(), c.pace(), c.activity(), c.level(), c.place(), c.equipment(), c.trainingDays(), 50,
                c.split(), c.limits(), c.goals())));
        assertErro400(() -> service.put(id, new Request("concluido", c.goal(), c.sex(), c.age(), c.heightCm(),
                c.targetKg(), c.pace(), c.activity(), c.level(), c.place(), c.equipment(), List.of(1, 1),
                c.minutes(), c.split(), c.limits(), c.goals())));
        assertErro400(() -> service.put(id, new Request("outro", null, null, null, null, null, null, null, null,
                null, null, null, null, null, null, null)));
    }

    @Test
    void equipamentosELimitesRepetidosViramUmSo() {
        UUID id = novoUsuario();
        Request c = concluido();

        Response r = service.put(id, new Request("concluido", c.goal(), c.sex(), c.age(), c.heightCm(),
                c.targetKg(), c.pace(), c.activity(), c.level(), "casa-equip", List.of("halteres", "halteres"),
                c.trainingDays(), c.minutes(), c.split(), List.of("ombro", "ombro", "joelho"), c.goals()));

        assertThat(r.equipment()).containsExactly("halteres");
        assertThat(r.limits()).containsExactly("ombro", "joelho");
    }

    @Test
    void cadaUsuarioTemOSeuPerfil() {
        UUID ana = novoUsuario();
        UUID bia = novoUsuario();
        service.put(ana, concluido());

        assertThat(service.get(bia).onboardedAt()).isNull();
        assertThat(service.get(bia).goal()).isNull();
        assertThat(service.get(ana).goal()).isEqualTo("perder");
    }
}
