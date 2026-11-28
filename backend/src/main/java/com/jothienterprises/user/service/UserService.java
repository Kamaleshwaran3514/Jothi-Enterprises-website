package com.jothienterprises.user.service;

import com.jothienterprises.exception.BadRequestException;
import com.jothienterprises.exception.ResourceNotFoundException;
import com.jothienterprises.user.dto.ProfileResponse;
import com.jothienterprises.user.dto.UpdateProfileRequest;
import com.jothienterprises.user.entity.Role;
import com.jothienterprises.user.entity.User;
import com.jothienterprises.user.repository.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public ProfileResponse getProfile(String identifier) {
        return toResponse(findUser(identifier));
    }

    @Transactional
    public ProfileResponse updateProfile(String identifier, UpdateProfileRequest request) {
        User user = findUser(identifier);
        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.setFullName(request.fullName().trim());
        }
        if (request.phone() != null && !request.phone().isBlank()) {
            userRepository.findByPhone(request.phone())
                    .filter(existing -> existing.getId() == null
                            ? existing != user
                            : !existing.getId().equals(user.getId()))
                    .ifPresent(existing -> {
                        throw new BadRequestException("This mobile number is already linked to another account");
                    });
            user.setPhone(request.phone());
        }
        return toResponse(userRepository.save(user));
    }

    /** Upsert used by both Firebase Google and Firebase Phone sign-in. */
    @Transactional
    public ProfileResponse upsertProfile(String identifier, UpdateProfileRequest request) {
        return updateProfile(identifier, request);
    }

    /** Resolves by Firebase UID first, then by the JWT subject (email). */
    private User findUser(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            throw new ResourceNotFoundException("User account not found");
        }
        return userRepository.findByFirebaseUid(identifier)
                .or(() -> userRepository.findByEmail(identifier))
                .orElseThrow(() -> new ResourceNotFoundException("User account not found"));
    }

    private ProfileResponse toResponse(User user) {
        List<String> roles = user.getRoles().stream().map(Role::getName).toList();
        return new ProfileResponse(user.getEmail(), user.getFullName(), user.getPhone(),
                user.getFirebaseUid(), roles);
    }
}
