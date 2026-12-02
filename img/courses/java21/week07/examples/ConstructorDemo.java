public class ConstructorDemo {
    static class Parent {
        Parent(String name) { System.out.println("Parent: " + name); }
    }
    static class Child extends Parent {
        Child() { this("Ada"); }
        Child(String name) { super(name); System.out.println("Child: " + name); }
    }
    public static void main(String[] args) { new Child(); new Child("Neo"); }
}
