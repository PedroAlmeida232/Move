package br.app.move.db;

import static org.assertj.core.api.Assertions.assertThat;

import br.app.move.TesteDeIntegracao;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

/** O Supabase expõe o schema public numa API: tabela sem RLS fica aberta, inclusive a do Flyway. */
@TesteDeIntegracao
class RlsEmTodasAsTabelasTest {

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void nenhumaTabelaDoSchemaPublicFicaSemRls() {
        assertThat(jdbc.queryForList("""
                select relname from pg_class
                where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity
                """, String.class)).isEmpty();
    }
}
