package tw.edu.ncu.ride.model;

import jakarta.persistence.*;

/** 使用者（乘客）。資料表名稱：users */
@Entity
@Table(name = "users")
public class AppUser {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    private String name;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(nullable = false)
    private int points;

    protected AppUser() {}

    public AppUser(String name, String email, int points) {
        this.name = name;
        this.email = email;
        this.points = points;
    }

    /** 名字第一個字，用來顯示頭像 */
    public String initial() { return name.isEmpty() ? "?" : name.substring(0, 1); }

    public void addPoints(int amount) { this.points += amount; }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public int getPoints() { return points; }
}
