package education.more.coverage;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Objects;
public final class LoanPolicy {
    public LocalDate dueDate(LocalDate borrowed, boolean referenceBook) {
        Objects.requireNonNull(borrowed, "borrowed");
        if (referenceBook) {
            return borrowed.plusDays(3);
        }
        return borrowed.plusDays(14);
    }
    public boolean isOverdue(LocalDate due, LocalDate today) {
        Objects.requireNonNull(due, "due");
        Objects.requireNonNull(today, "today");
        return today.isAfter(due);
    }
    public int lateFee(LocalDate due, LocalDate returned) {
        Objects.requireNonNull(due, "due");
        Objects.requireNonNull(returned, "returned");
        long days = ChronoUnit.DAYS.between(due, returned);
        if (days <= 0) {
            return 0;
        }
        if (days >= 5) {
            return 1000;
        }
        return (int) days * 200;
    }
    public boolean canBorrow(int activeLoans, int availableCopies) {
        if (activeLoans < 0 || availableCopies < 0) {
            throw new IllegalArgumentException("Counts cannot be negative");
        }
        return activeLoans < 2 && availableCopies > 0;
    }
}
