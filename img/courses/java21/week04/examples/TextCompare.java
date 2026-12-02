public class TextCompare {

    public static void main(String[] args) {
        String name = "  Java  ";
        String clean = name.trim();
        System.out.println("[" + name + "]");
        System.out.println(clean.replace("J", "L"));
        String a = "Java";
        String b = new String("Java");
        System.out.println(a == b);
        System.out.println(a.equals(b));
        System.out.println("ant".compareTo("bat") < 0);
    }
}
