public class RegexDemo {

    public static void main(String[] args) {
        System.out.println("123".matches("[0-9]{3}"));
        System.out.println("12a".matches("[0-9]{3}"));
        System.out.println("AB-123".matches("[A-Z]{2}-[0-9]{3}"));
        System.out.println("a.b".replace(".", "-"));
        System.out.println("a  b".replaceAll("\\s+", " "));
    }
}
