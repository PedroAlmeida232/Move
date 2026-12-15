package br.app.move.db;

import static org.assertj.core.api.Assertions.assertThat;

import br.app.move.TesteDeIntegracao;
import br.app.move.user.UserService;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

@TesteDeIntegracao
class MigracaoV7Test {

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private UserService users;

    @Test
    void migracaoV7CriaUserProfilesComRlsLigado() {
        List<Boolean> rls = jdbc.queryForList(
                "select relrowsecurity from pg_class where relname = 'user_profiles'", Boolean.class);

        assertThat(rls).as("tabela user_profiles existe").hasSize(1);
        assertThat(rls.get(0)).as("RLS ligado em user_profiles").isTrue();
    }

    @Test
    void excluirOUsuarioApagaOPerfilDoPrimeiroAcesso() {
        UUID id = users.findOrCreate("uid-" + UUID.randomUUID(), null).getId();
        jdbc.update("insert into user_profiles (user_id, onboarded_at) values (?, now())", id);

        jdbc.update("delete from users where id = ?", id);

        Integer restantes = jdbc.queryForObject(
                "select count(*) from user_profiles where user_id = ?", Integer.class, id);
        assertThat(restantes).isZero();
    }
}
