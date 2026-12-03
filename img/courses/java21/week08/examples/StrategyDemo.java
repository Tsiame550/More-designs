public class StrategyDemo {
    interface PaymentStrategy { boolean pay(int units); }
    static class Voucher implements PaymentStrategy { public boolean pay(int units) { return units>0 && units<=50; } }
    static class ClassroomCredit implements PaymentStrategy { public boolean pay(int units) { return units>0 && units<=100; } }
    enum PaymentKind { VOUCHER,CREDIT }
    static class PaymentFactory {
        static PaymentStrategy create(PaymentKind kind) {
            return switch(kind) {case VOUCHER -> new Voucher(); case CREDIT -> new ClassroomCredit();};
        }
    }
    static class Checkout {
        boolean checkout(PaymentStrategy strategy,int units) { return java.util.Objects.requireNonNull(strategy).pay(units); }
    }
    public static void main(String[] args) {
        Checkout c=new Checkout();
        System.out.println(c.checkout(PaymentFactory.create(PaymentKind.VOUCHER),60));
        System.out.println(c.checkout(PaymentFactory.create(PaymentKind.CREDIT),60));
    }
}
