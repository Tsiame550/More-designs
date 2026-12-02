public class OverloadDemo {
    static int area(int side) {
        return side * side;
    }
    static int area(int width, int height) {
        return width * height;
    }
    static int sum(int... values) {
        int total = 0;
        for (int value : values) {
            total += value;
        }
        return total;
    }
    public static void main(String[] args) {
        System.out.println(area(4));
        System.out.println(area(4, 5));
        System.out.println(sum(2, 3, 4));
        System.out.println(sum());
    }
}
