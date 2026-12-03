public class ExceptionDemo {
 static int parse(String text){return Integer.parseInt(text);}
 static void show(String text){System.out.println(parse(text));System.out.println("Done");}
 static String classify(String text){String result;try{result="Value: "+Integer.parseInt(text);}catch(NumberFormatException e){result="Invalid integer";}finally{System.out.println("Finished");}return result;}
 static class InvalidLoanException extends Exception {InvalidLoanException(String message){super(message);}}
 static int borrow(int copies)throws InvalidLoanException{if(copies<=0)throw new InvalidLoanException("No copies available");return copies-1;}
 public static void main(String[] args){show("42");System.out.println(classify("oops"));}
}
