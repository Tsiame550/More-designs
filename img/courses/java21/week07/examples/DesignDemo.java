public class DesignDemo {
    static class AccountLabel { public final String category() { return "Learning account"; } }
    static final class FixedLabel extends AccountLabel { }
    static class Printer { public String format(String text) { return "[" + text + "]"; } }
    static class Report {
        private final Printer printer;
        Report(Printer printer) { this.printer = java.util.Objects.requireNonNull(printer); }
        public String render(String title) { return printer.format(title); }
    }
    public static void main(String[] args) {
        System.out.println(new FixedLabel().category());
        System.out.println(new Report(new Printer()).render("Java"));
        System.out.println(new FixedLabel().getClass().getSimpleName());
    }
}
