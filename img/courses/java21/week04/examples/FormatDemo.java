public class FormatDemo {

    public static void main(String[] args) {
        String menu = """
                1. Add
                2. Exit
                """;
        System.out.print(menu);
        System.out.printf(java.util.Locale.ROOT, "%s: %.2f%n", "Total", 12.345);
        String label = String.format(java.util.Locale.ROOT, "%03d", 7);
        System.out.println(label);
    }
}
