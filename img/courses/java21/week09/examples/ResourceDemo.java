import java.io.IOException;
public class ResourceDemo {
 static class Resource implements AutoCloseable {
  final String name; final StringBuilder log; final boolean fail;
  Resource(String name,StringBuilder log,boolean fail){this.name=name;this.log=log;this.fail=fail;log.append("open ").append(name).append("\n");}
  public void close() throws IOException {log.append("close ").append(name).append("\n");if(fail)throw new IOException("close "+name+" failed");}
 }
 static String trace(boolean bodyFails,boolean closeFails){var log=new StringBuilder();try(Resource a=new Resource("A",log,false);Resource b=new Resource("B",log,closeFails)){log.append("body\n");if(bodyFails)throw new IOException("body failed");}catch(IOException e){log.append(e.getMessage()).append("; suppressed=").append(e.getSuppressed().length).append('\n');}return log.toString();}
 public static void main(String[] args){System.out.print(trace(true,true));}
}
