public class FibonacciDemo {
    static int fib(int n) {
        if (n < 0 || n > 20) return -1;
        if (n <= 1) return n;
        return fib(n - 1) + fib(n - 2);
    }
    static int fibLoop(int n) {
        if (n < 0 || n > 20) return -1;
        int a = 0, b = 1;
        for (int i = 0; i < n; i++) {
            int next = a + b;
            a = b;
            b = next;
        }
        return a;
    }
    public static void main(String[] args) {
        System.out.println(fib(6));
        System.out.println(fibLoop(6));
    }
}
