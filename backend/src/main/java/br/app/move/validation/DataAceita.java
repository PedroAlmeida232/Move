package br.app.move.validation;

import java.time.LocalDate;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Datas absurdas estouram o banco e tornam caros os cálculos sobre o histórico. */
public final class DataAceita {

    private static final LocalDate MINIMA = LocalDate.of(2000, 1, 1);
    private static final LocalDate MAXIMA = LocalDate.of(2100, 12, 31);

    private DataAceita() {
    }

    public static void conferir(LocalDate data) {
        if (data.isBefore(MINIMA) || data.isAfter(MAXIMA)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Data inválida");
        }
    }
}
