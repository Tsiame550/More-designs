import java.util.Objects;
public class ChoicesDemo {
    enum VehicleKind {
        CAR(20), MOTORCYCLE(10), VAN(30);
        private final int hourlyUnits;
        VehicleKind(int hourlyUnits) { this.hourlyUnits = hourlyUnits; }
        int hourlyUnits() { return hourlyUnits; }
    }
    static String zone(VehicleKind kind) {
        return switch (kind) { case CAR, VAN -> "Large"; case MOTORCYCLE -> "Small"; };
    }
    interface Formatter { String format(String text); }
    static class Brackets implements Formatter { public String format(String text) { return "["+text+"]"; } }
    static class Plain implements Formatter { public String format(String text) { return text; } }
    static class Report {
        private final Formatter formatter;
        Report(Formatter formatter) { this.formatter = Objects.requireNonNull(formatter); }
        String render(String title) { return formatter.format(title); }
    }
    static class Outer {
        private int number = 7;
        static class Helper { int twice(int n) { return n*2; } }
        class Inner { int read() { return number; } }
        int localExample() {
            int base=3;
            class Local { int value() { return base+1; } }
            return new Local().value();
        }
        ContractsDemo.Printable anonymousExample() {
            return new ContractsDemo.Printable() { public String print() { return "One-off"; } };
        }
    }
    public static void main(String[] args) {
        System.out.println(VehicleKind.VAN.hourlyUnits()*2);
        System.out.println(zone(VehicleKind.VAN));
        System.out.println(new Report(new Brackets()).render("Java"));
        Outer o = new Outer();
        System.out.println(new Outer.Helper().twice(4));
        System.out.println(o.new Inner().read());
        System.out.println(o.localExample());
        System.out.println(o.anonymousExample().print());
    }
}
