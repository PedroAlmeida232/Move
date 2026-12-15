package br.app.move.profile;

import br.app.move.profile.UserProfileData.Request;
import br.app.move.profile.UserProfileData.Response;
import br.app.move.user.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** O usuário vem sempre do token; nada enviado pelo cliente escolhe de quem é o perfil. */
@RestController
@RequestMapping("/api/v1/me/profile")
public class UserProfileController {

    private final UserService userService;
    private final UserProfileService profileService;

    public UserProfileController(UserService userService, UserProfileService profileService) {
        this.userService = userService;
        this.profileService = profileService;
    }

    @GetMapping
    public Response get(@AuthenticationPrincipal Jwt jwt) {
        return profileService.get(userService.fromToken(jwt).getId());
    }

    @PutMapping
    public Response put(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody Request request) {
        return profileService.put(userService.fromToken(jwt).getId(), request);
    }
}
