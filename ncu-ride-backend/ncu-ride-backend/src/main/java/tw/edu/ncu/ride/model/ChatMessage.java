package tw.edu.ncu.ride.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** 共乘聊天室訊息。system = true 代表系統訊息（例如「某某 加入了共乘」）。 */
@Entity
@Table(name = "chat_messages", indexes = @Index(columnList = "ride_id"))
public class ChatMessage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ride_id", nullable = false)
    private Long rideId;

    private Long senderId;

    @Column(length = 50)
    private String senderName;

    @Column(nullable = false, length = 500)
    private String text;

    @Column(name = "is_system", nullable = false)   // "system" 是 MySQL 保留字，所以換欄位名
    private boolean system;

    @Column(nullable = false)
    private LocalDateTime createdAt = TimeUtil.now();

    protected ChatMessage() {}

    private ChatMessage(Long rideId, Long senderId, String senderName, String text, boolean system) {
        this.rideId = rideId;
        this.senderId = senderId;
        this.senderName = senderName;
        this.text = text;
        this.system = system;
    }

    public static ChatMessage systemMessage(Long rideId, String text) {
        return new ChatMessage(rideId, null, null, text, true);
    }

    public static ChatMessage userMessage(Long rideId, AppUser sender, String text) {
        return new ChatMessage(rideId, sender.getId(), sender.getName(), text, false);
    }

    public Long getId() { return id; }
    public Long getRideId() { return rideId; }
    public Long getSenderId() { return senderId; }
    public String getSenderName() { return senderName; }
    public String getText() { return text; }
    public boolean isSystem() { return system; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
