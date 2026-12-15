package br.app.move.profile;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Formato JSON de /api/v1/me/profile. Os valores aceitos são os do app
 * (mobile/src/domain/profile.ts). Dias de treino: 0 = domingo.
 */
public final class UserProfileData {

    static final String GOAL = "perder|ganhar|forca|condicionamento|saude";
    static final String SEX = "f|m";
    static final String PACE = "tranquilo|moderado|acelerado";
    static final String ACTIVITY = "sentado|misto|ativo";
    static final String LEVEL = "iniciante|basico|intermediario|avancado";
    static final String PLACE = "academia|casa-equip|casa-livre|livre";
    static final String EQUIPMENT = "halteres|elasticos|barra|kettlebell|banco|corda";
    static final String SPLIT = "auto|corpo|supinf|ppl|grupo";
    static final String LIMIT = "pescoco|ombro|lombar|punho|quadril|joelho";

    private UserProfileData() {
    }

    /**
     * "pulado" só marca o primeiro acesso como feito; "concluido" exige todas as respostas
     * (a exigência é conferida no serviço, para devolver 400 com a mensagem do que falta).
     */
    public record Request(
            @NotNull @Pattern(regexp = "pulado|concluido") String onboarding,
            @Pattern(regexp = GOAL) String goal,
            @Pattern(regexp = SEX) String sex,
            @Min(14) @Max(90) Integer age,
            @Min(120) @Max(220) Integer heightCm,
            @DecimalMin("35") @DecimalMax("250") @Digits(integer = 3, fraction = 1) BigDecimal targetKg,
            @Pattern(regexp = PACE) String pace,
            @Pattern(regexp = ACTIVITY) String activity,
            @Pattern(regexp = LEVEL) String level,
            @Pattern(regexp = PLACE) String place,
            List<@NotNull @Pattern(regexp = EQUIPMENT) String> equipment,
            List<@NotNull @Min(0) @Max(6) Integer> trainingDays,
            Integer minutes,
            @Pattern(regexp = SPLIT) String split,
            List<@NotNull @Pattern(regexp = LIMIT) String> limits,
            @Valid Goals goals) {
    }

    /** Metas do dia: calculadas pelo app (auto) ou definidas pela pessoa. */
    public record Goals(
            @NotNull Boolean auto,
            @NotNull @Min(0) @Max(10000) Integer kcal,
            @NotNull @Min(0) @Max(1000) Integer proteinG,
            @NotNull @DecimalMin("0") @DecimalMax("20") @Digits(integer = 2, fraction = 1) BigDecimal waterL) {
    }

    /** Sem perfil, os campos vêm nulos (listas vazias) e onboardedAt nulo: o primeiro acesso está pendente. */
    public record Response(
            Instant onboardedAt,
            String goal,
            String sex,
            Integer age,
            Integer heightCm,
            BigDecimal targetKg,
            String pace,
            String activity,
            String level,
            String place,
            List<String> equipment,
            List<Integer> trainingDays,
            Integer minutes,
            String split,
            List<String> limits,
            Goals goals) {
    }
}
