import java.util.HashMap;
import java.util.Map;

// Intentionally incorrect classroom starter: fictional units only.
// The check and updates are not coordinated. Do not use in a real system.
public class BrokenLedger {
    private final Map<String, Long> balances = new HashMap<>();

    public BrokenLedger() {
        balances.put("A", 100L);
        balances.put("B", 0L);
    }

    public boolean transfer(String from, String to, long amount) {
        long a = balances.get(from);
        long b = balances.get(to);
        if (a < amount) return false;
        balances.put(from, a - amount);
        balances.put(to, b + amount);
        return true;
    }

    public long balance(String id) {
        return balances.get(id);
    }
}
