public class CopyDemo {
    static void change(int n) {
        n = 99;
        System.out.println(n);
    }
    public static void main(String[] args) {
        int x = 7;
        change(x);
        System.out.println(x);
    }
}
