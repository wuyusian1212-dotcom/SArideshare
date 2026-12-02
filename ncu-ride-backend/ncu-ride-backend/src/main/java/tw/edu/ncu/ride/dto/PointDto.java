package tw.edu.ncu.ride.dto;

import tw.edu.ncu.ride.model.PointTransaction;

public record PointDto(String icon, String desc, int amount) {
    public static PointDto from(PointTransaction p) {
        return new PointDto(p.getIcon(), p.getDescription(), p.getAmount());
    }
}
