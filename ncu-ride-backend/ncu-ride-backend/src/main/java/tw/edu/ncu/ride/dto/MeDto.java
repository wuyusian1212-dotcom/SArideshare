package tw.edu.ncu.ride.dto;

import tw.edu.ncu.ride.model.AppUser;

public record MeDto(String uid, String displayName, String email, int points) {
    public static MeDto from(AppUser u) {
        return new MeDto(String.valueOf(u.getId()), u.getName(), u.getEmail(), u.getPoints());
    }
}
