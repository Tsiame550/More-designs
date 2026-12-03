import java.util.ArrayList;
import java.util.Objects;
public class ObserverDemo {
    enum Configuration { INSTANCE; String theme() { return "light"; } }
    interface Listener { void changed(String message); }
    static class NoticeBoard {
        private final ArrayList<Listener> listeners=new ArrayList<>();
        void subscribe(Listener l) { listeners.add(Objects.requireNonNull(l)); }
        void unsubscribe(Listener l) { listeners.remove(l); }
        void publish(String message) {
            for(Listener l:new ArrayList<>(listeners)) l.changed(message);
        }
    }
    public static void main(String[] args) {
        System.out.println(Configuration.INSTANCE==Configuration.INSTANCE);
        Listener a=new Listener(){public void changed(String m){System.out.println("A: "+m);}};
        Listener b=new Listener(){public void changed(String m){System.out.println("B: "+m);}};
        NoticeBoard board=new NoticeBoard();board.subscribe(a);board.subscribe(b);
        board.publish("Ready");board.unsubscribe(b);board.publish("Again");
    }
}
