import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.locks.*;
public class ConcurrencyDemo {
    static class StopFlag {
        private volatile boolean stopped;
        void requestStop() { stopped = true; }
        boolean isStopped() { return stopped; }
    }
    static class LockedCounter {
        private final Lock lock = new ReentrantLock();
        private int value;
        int increment() {
            lock.lock();
            try { return ++value; }
            finally { lock.unlock(); }
        }
    }
    static int atomicCount(int times) throws InterruptedException {
        AtomicInteger count = new AtomicInteger();
        Runnable job = () -> { for (int i=0;i<times;i++) count.incrementAndGet(); };
        Thread a = new Thread(job), b = new Thread(job);
        a.start(); b.start(); a.join(); b.join(); return count.get();
    }
    static int mapCount() throws InterruptedException {
        ConcurrentHashMap<String,Integer> map = new ConcurrentHashMap<>();
        Runnable job = () -> map.merge("Book", 1, Integer::sum);
        Thread a = new Thread(job), b = new Thread(job);
        a.start(); b.start(); a.join(); b.join(); return map.get("Book");
    }
    static int futureValue() throws Exception {
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Callable<Integer> task = () -> 20 + 30;
            return pool.submit(task).get();
        }
    }
    static int chainValue() {
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            var price = CompletableFuture.supplyAsync(() -> 100, pool);
            return price.thenApply(n -> n + 20).join();
        }
    }
    static boolean virtualTask() throws Exception {
        try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
            return executor.submit(() -> Thread.currentThread().isVirtual()).get();
        }
    }
    public static void main(String[] args) throws Exception {
        Runnable task = () -> System.out.println("Worker");
        Thread worker = new Thread(task);
        worker.start(); System.out.println("Main"); worker.join();
        System.out.println("Done");
        System.out.println("Atomic count: " + atomicCount(1000));
        System.out.println("Map count: " + mapCount());
        System.out.println("Future: " + futureValue());
        System.out.println("Chain: " + chainValue());
        System.out.println("Virtual: " + virtualTask());
        System.out.println("Recovered: " + CompletableFuture.<Integer>failedFuture(new IllegalArgumentException()).exceptionally(e -> 0).join());
    }
}
