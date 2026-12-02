package tw.edu.ncu.ride.dto;

import tw.edu.ncu.ride.model.ChatMessage;
import tw.edu.ncu.ride.model.TimeUtil;

public record MessageDto(String id, String text, String senderId, String senderName,
                         boolean system, String timestamp) {
    public static MessageDto from(ChatMessage m) {
        return new MessageDto(
                String.valueOf(m.getId()),
                m.getText(),
                m.getSenderId() == null ? null : String.valueOf(m.getSenderId()),
                m.getSenderName(),
                m.isSystem(),
                m.getCreatedAt().atZone(TimeUtil.TAIPEI).toOffsetDateTime().toString());
    }
}
