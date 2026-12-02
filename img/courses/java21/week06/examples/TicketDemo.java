public class TicketDemo {
    static class Ticket {
        static final int MAX_TICKETS = 100;
        private static int created;
        private final int id;
        Ticket() {
            if (created >= MAX_TICKETS) throw new IllegalStateException("Sold out");
            id = ++created;
        }
        public int getId() { return id; }
        public static int getCreated() { return created; }
    }
    public static void main(String[] args) {
        Ticket a = new Ticket(), b = new Ticket(), c = new Ticket();
        System.out.println(a.getId()); System.out.println(b.getId());
        System.out.println(c.getId()); System.out.println(Ticket.getCreated());
    }
}
