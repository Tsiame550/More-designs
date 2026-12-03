public class ContractsDemo {
    interface Printable { String print(); }
    interface Identified { int id(); }
    static class Ticket implements Printable, Identified {
        public String print() { return "Ticket"; }
        public int id() { return 42; }
    }
    interface Labeled {
        default String label() { return "General"; }
        static String category() { return "Learning"; }
    }
    static class Basic implements Labeled {}
    static class Special implements Labeled { public String label() { return "Special"; } }
    sealed interface Result permits Success, Failure {}
    record Success(int score) implements Result {}
    record Failure(String reason) implements Result {}
    static String describe(Result r) {
        return switch (r) {
            case Success s -> "Score: " + s.score();
            case Failure f -> "Error: " + f.reason();
        };
    }
    public static void main(String[] args) {
        Ticket t = new Ticket(); Printable p = t; Identified i = t;
        System.out.println(p.print()); System.out.println(i.id());
        System.out.println(new Basic().label()); System.out.println(new Special().label());
        System.out.println(Labeled.category());
        System.out.println(describe(new Success(7))); System.out.println(describe(new Failure("Missing")));
    }
}
