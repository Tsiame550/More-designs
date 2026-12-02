public class DispatchDemo {
    static class Animal { public String speak() { return "sound"; } }
    static class Dog extends Animal {
        @Override public String speak() { return "woof"; }
        public String parentSound() { return super.speak(); }
    }
    static class Cat extends Animal { @Override public String speak() { return "meow"; } }
    static class ParentPrinter { public String show(Object value) { return "parent object"; } }
    static class ChildPrinter extends ParentPrinter {
        @Override public String show(Object value) { return "child object"; }
        public String show(String value) { return "child string"; }
    }
    static String pattern(Animal a) {
        if (a instanceof Dog dog) return dog.speak();
        return "Not a dog";
    }
    static String cast(Animal a) {
        // Exception handling is previewed here; taught fully in Week 09.
        try { Dog d = (Dog) a; return d == null ? "null" : "Dog"; }
        catch (ClassCastException e) { return "ClassCastException"; }
    }
    public static void main(String[] args) {
        Dog d = new Dog();
        System.out.println(d.speak()); System.out.println(d.parentSound());
        ParentPrinter p = new ChildPrinter();
        ChildPrinter c = new ChildPrinter();
        System.out.println(p.show("Java")); System.out.println(c.show("Java"));
        for (Animal a : new Animal[]{new Dog(), new Cat(), new Animal()}) System.out.println(a.speak());
        for (Animal a : new Animal[]{new Dog(), new Cat(), null}) {
            System.out.println(cast(a)); System.out.println(pattern(a));
        }
    }
}
