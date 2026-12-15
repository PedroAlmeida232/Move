package br.app.move.profile;

import br.app.move.profile.UserProfileData.Goals;
import br.app.move.profile.UserProfileData.Request;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Respostas do primeiro acesso. Dado de saúde sensível: só o próprio usuário lê e grava. */
@Entity
@Table(name = "user_profiles")
public class UserProfile {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "onboarded_at")
    private Instant onboardedAt;

    private String goal;

    private String sex;

    private Integer age;

    @Column(name = "height_cm")
    private Integer heightCm;

    @Column(name = "target_kg")
    private BigDecimal targetKg;

    private String pace;

    private String activity;

    private String level;

    private String place;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(columnDefinition = "text[]")
    private List<String> equipment = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "training_days", columnDefinition = "integer[]")
    private List<Integer> trainingDays = new ArrayList<>();

    private Integer minutes;

    private String split;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(columnDefinition = "text[]")
    private List<String> limits = new ArrayList<>();

    @Column(name = "goals_auto")
    private Boolean goalsAuto;

    @Column(name = "goals_kcal")
    private Integer goalsKcal;

    @Column(name = "goals_protein_g")
    private Integer goalsProteinG;

    @Column(name = "goals_water_l")
    private BigDecimal goalsWaterL;

    protected UserProfile() {
    }

    public UserProfile(UUID userId) {
        this.userId = userId;
    }

    public Instant getOnboardedAt() {
        return onboardedAt;
    }

    /** A data do primeiro acesso é a primeira vez; refazer o questionário não a muda. */
    public void markOnboarded(Instant now) {
        if (onboardedAt == null) {
            // O Postgres guarda microssegundos; a resposta já sai igual ao que será lido depois.
            onboardedAt = now.truncatedTo(ChronoUnit.MICROS);
        }
    }

    /** Troca todas as respostas; o pedido já foi conferido pelo serviço. */
    public void answer(Request r) {
        goal = r.goal();
        sex = r.sex();
        age = r.age();
        heightCm = r.heightCm();
        targetKg = r.targetKg();
        pace = r.pace();
        activity = r.activity();
        level = r.level();
        place = r.place();
        equipment = r.equipment() == null ? new ArrayList<>() : new ArrayList<>(r.equipment().stream().distinct().toList());
        trainingDays = new ArrayList<>(r.trainingDays().stream().sorted(Comparator.naturalOrder()).toList());
        minutes = r.minutes();
        split = r.split();
        limits = r.limits() == null ? new ArrayList<>() : new ArrayList<>(r.limits().stream().distinct().toList());
        goalsAuto = r.goals().auto();
        goalsKcal = r.goals().kcal();
        goalsProteinG = r.goals().proteinG();
        goalsWaterL = r.goals().waterL();
    }

    public UserProfileData.Response toResponse() {
        Goals goals = goalsAuto == null ? null : new Goals(goalsAuto, goalsKcal, goalsProteinG, goalsWaterL);
        return new UserProfileData.Response(onboardedAt, goal, sex, age, heightCm, targetKg, pace, activity, level,
                place, List.copyOf(equipment), List.copyOf(trainingDays), minutes, split, List.copyOf(limits), goals);
    }

    /** Resposta de quem ainda não tem perfil. */
    public static UserProfileData.Response empty() {
        return new UserProfile(null).toResponse();
    }
}
