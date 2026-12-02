public class ReturnDemo {
    static void greet(String name) {
        System.out.println("Hello " + name);
    }
    static int square(int n) {
        return n * n;
    }
    public static void main(String[] args) {
        greet("Lerato");
        int result = square(5);
        System.out.println(result + 1);
    }
}
