package br.app.move.profile;

import br.app.move.profile.UserProfileData.Request;
import br.app.move.profile.UserProfileData.Response;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UserProfileService {

    private static final Set<Integer> MINUTES = Set.of(30, 45, 60, 90);

    private final UserProfileRepository profiles;

    public UserProfileService(UserProfileRepository profiles) {
        this.profiles = profiles;
    }

    /** Sem perfil não é erro: o app precisa saber que o primeiro acesso está pendente. */
    @Transactional(readOnly = true)
    public Response get(UUID userId) {
        return profiles.findById(userId).map(UserProfile::toResponse).orElseGet(UserProfile::empty);
    }

    /**
     * "pulado" só marca o primeiro acesso como feito e não mexe em respostas que já existam.
     * "concluido" troca todas as respostas e as metas.
     */
    @Transactional
    public Response put(UUID userId, Request request) {
        boolean concluido = "concluido".equals(request.onboarding());
        if (!concluido && !"pulado".equals(request.onboarding())) {
            throw invalido("onboarding deve ser pulado ou concluido");
        }
        if (concluido) {
            conferir(request);
        }

        UserProfile profile = profiles.findById(userId).orElseGet(() -> new UserProfile(userId));
        if (concluido) {
            profile.answer(request);
        }
        profile.markOnboarded(Instant.now());
        return profiles.save(profile).toResponse();
    }

    private static void conferir(Request r) {
        Object[] obrigatorios = {r.goal(), r.sex(), r.age(), r.heightCm(), r.targetKg(), r.pace(), r.activity(),
                r.level(), r.place(), r.minutes(), r.split(), r.goals()};
        for (Object campo : obrigatorios) {
            if (campo == null) {
                throw invalido("Faltam respostas para concluir o primeiro acesso");
            }
        }
        if (!MINUTES.contains(r.minutes())) {
            throw invalido("minutes deve ser 30, 45, 60 ou 90");
        }
        if (r.trainingDays() == null || r.trainingDays().isEmpty()) {
            throw invalido("Escolha ao menos um dia de treino");
        }
        if (new HashSet<>(r.trainingDays()).size() != r.trainingDays().size()) {
            throw invalido("Dia de treino repetido");
        }
    }

    private static ResponseStatusException invalido(String motivo) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, motivo);
    }
}
