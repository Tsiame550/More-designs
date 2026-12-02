public class Example07 {
    public static void main(String[] args) {
        Object item = "Java";
        String description = switch (item) {
            case null -> "Missing";
            case String s when s.isEmpty() -> "Empty text";
            case String s -> "Text: " + s;
            case Integer n -> "Integer: " + n;
            default -> "Other";
        };
        System.out.println(description);
    }
}
