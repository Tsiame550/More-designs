import java.time.*;
public class WorkflowDemo {
    public static void main(String[] args) {
        LocalDate borrowed = LocalDate.of(2026,12,3);
        LocalDate due = borrowed.plusDays(14);
        System.out.println(due);
        Instant i = Instant.parse("2026-12-03T08:00:00Z");
        System.out.println(i.atZone(ZoneId.of("Africa/Maseru")).toLocalTime());
        System.out.println(i.atZone(ZoneOffset.UTC).toLocalTime());
        System.out.println(Duration.between(i,i.plusSeconds(5400)).toMinutes());
    }
}
