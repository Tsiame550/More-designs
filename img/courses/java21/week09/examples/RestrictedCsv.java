public class RestrictedCsv {
 record Entry(String id,String title,int copies){}
 static boolean field(String s){return s!=null&&!s.isBlank()&&!s.matches("(?s).*[,\"\r\n].*");}
 static Entry parse(String row){String[] p=row.split(",",-1);if(p.length!=3||!p[0].matches("B[0-9]+")||!field(p[1]))throw new IllegalArgumentException("Invalid fields");int copies=Integer.parseInt(p[2]);if(copies<0)throw new IllegalArgumentException("Negative copies");return new Entry(p[0],p[1],copies);}
 static String format(Entry e){return parse(e.id()+","+e.title()+","+e.copies()).id()+","+e.title()+","+e.copies();}
 public static void main(String[] args){System.out.println(parse("B1,Java,3"));}
}
