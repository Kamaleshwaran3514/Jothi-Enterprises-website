package com.jothienterprises.user;

import com.jothienterprises.exception.BadRequestException;
import com.jothienterprises.user.dto.UpdateProfileRequest;
import com.jothienterprises.user.entity.User;
import com.jothienterprises.user.repository.UserRepository;
import com.jothienterprises.user.service.UserService;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock private UserRepository userRepository;
    @InjectMocks private UserService userService;

    private User user() {
        return new User("Old Name", "user@example.com", "hash");
    }

    @Test
    void profileIsResolvedByFirebaseUid() {
        User user = user();
        user.setFirebaseUid("firebase-uid-1");
        when(userRepository.findByFirebaseUid("firebase-uid-1")).thenReturn(Optional.of(user));

        assertThat(userService.getProfile("firebase-uid-1").fullName()).isEqualTo("Old Name");
    }

    @Test
    void blankFieldsDoNotOverwriteStoredProfile() {
        User user = user();
        user.setPhone("9876543210");
        when(userRepository.findByFirebaseUid("uid")).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var result = userService.updateProfile("uid", new UpdateProfileRequest("New Name", ""));

        assertThat(result.fullName()).isEqualTo("New Name");
        assertThat(result.phone()).isEqualTo("9876543210");
    }

    @Test
    void duplicatePhoneIsRejectedClearly() {
        User user = user();
        User other = new User("Other", "other@example.com", "hash");
        when(userRepository.findByFirebaseUid("uid")).thenReturn(Optional.of(user));
        when(userRepository.findByPhone("9876543210")).thenReturn(Optional.of(other));

        assertThatThrownBy(() -> userService.updateProfile("uid",
                new UpdateProfileRequest("Name", "9876543210")))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("already linked");
    }
}
