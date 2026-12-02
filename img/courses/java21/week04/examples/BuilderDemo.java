public class BuilderDemo {

    public static void main(String[] args) {
        String data = "red,blue,green";
        for (String part : data.split(",")) {
            System.out.println(part);
        }
        StringBuilder builder = new StringBuilder();
        for (int i = 1; i <= 3; i++) {
            builder.append(i).append(" ");
        }
        System.out.println(builder.toString().trim());
        System.out.println(new StringBuilder("abc").reverse());
    }
}
