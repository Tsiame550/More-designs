const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { privateReader } = require('./javaWeek02Feedback');

const extraChecks = require('../private/learning/java-week16-extra-checks.json');
const active = new Set();
const script =
  'set -eu; cd /work; head -c "$1" > Solution.java; cat > Judge.java; ' +
  'javac -J-Xmx128m -proc:none Solution.java Judge.java; rm Judge.java; java -Xmx96m -cp /work Judge';

async function grade(activity, source, user) {
  const image = process.env.COURSE_JAVA_IMAGE;
  if (!image || !process.env.JAVA21_WEEK16_INSTRUCTOR_DIR)
    return { error: 'The Java practice runner is unavailable.', status: 503 };
  if (!source.trim() || Buffer.byteLength(source) > 24000)
    return { error: 'Enter Java source up to 24 KB.', status: 400 };
  if (active.has(user) || active.size >= 2)
    return {
      error: 'The practice runner is busy. Try again shortly.',
      status: 429,
    };
  let record;
  try {
    record = JSON.parse(
      privateReader(process.env.JAVA21_WEEK16_INSTRUCTOR_DIR)(
        'private/interview_records.json',
      ),
    ).find((item) => 'java21-w16-' + item.id.toLowerCase() === activity);
  } catch {
    return { error: 'The practice test bank is unavailable.', status: 503 };
  }
  if (!record?.testExpressions?.length)
    return { error: 'The practice test bank is unavailable.', status: 503 };
  const name = 'more-interview-' + randomUUID();
  const nonce = randomUUID();
  const checks = [...record.testExpressions, extraChecks[record.id]]
    .map(
      (expression) => 'if (!(' + expression + ')) throw new AssertionError();',
    )
    .join('\n');
  const moveZerosCheck =
    record.id === 'P15'
      ? `static boolean checkMoveZeros() {
   int[] a={0,2,0,1}; moveZeros(a);
   int[] b={0,0}; moveZeros(b);
   return Arrays.equals(a,new int[]{2,1,0,0}) && Arrays.equals(b,new int[]{0,0});
 }`
      : '';
  const harness = `import java.util.*;
class Judge extends Solution {
 ${moveZerosCheck}
 ${record.id === 'P15' ? 'static boolean checkExtraMoveZeros() { int[] a={-1,0,4,0,-2}; moveZeros(a); return Arrays.equals(a,new int[]{-1,4,-2,0,0}); }' : ''}
 public static void main(String[] args) {
   ${checks}
   System.out.println("${nonce}");
 }
}`;
  active.add(user);
  try {
    return await new Promise((resolve) => {
      const child = spawn('docker', [
        'run',
        '--rm',
        '--pull=never',
        '--name',
        name,
        '-i',
        '--network=none',
        '--read-only',
        '--cap-drop=ALL',
        '--security-opt=no-new-privileges',
        '--user=65534:65534',
        '--memory=320m',
        '--memory-swap=320m',
        '--cpus=0.5',
        '--pids-limit=64',
        '--tmpfs=/work:rw,noexec,nosuid,nodev,size=8m,mode=1777',
        '--tmpfs=/tmp:rw,noexec,nosuid,nodev,size=8m,mode=1777',
        '--entrypoint=/usr/bin/timeout',
        image,
        '-k',
        '1',
        '9',
        '/bin/sh',
        '-c',
        script,
        'course-interview',
        String(Buffer.byteLength(source)),
      ]);
      let output = '';
      let size = 0;
      let unavailable = false;
      let stopped = false;
      const stop = () => {
        if (stopped) return;
        stopped = true;
        spawn('docker', ['rm', '-f', name], { stdio: 'ignore' }).on(
          'error',
          () => {},
        );
        child.kill();
      };
      const timer = setTimeout(stop, 14000);
      for (const stream of [child.stdout, child.stderr])
        stream.on('data', (chunk) => {
          size += chunk.length;
          if (size > 16000) stop();
          else if (stream === child.stdout) output += chunk.toString();
        });
      child.on('error', () => {
        unavailable = true;
      });
      child.stdin.on('error', () => {});
      child.stdin.end(source + harness);
      child.on('close', (code) => {
        clearTimeout(timer);
        if (unavailable || code === 125)
          return resolve({
            error: 'The Java practice runner is unavailable.',
            status: 503,
          });
        const passed =
          !stopped &&
          code === 0 &&
          output.trim().split(/\r?\n/).at(-1) === nonce;
        resolve({
          passed,
          feedback: passed
            ? 'Your implementation passed the behavioral checks.'
            : 'The solution did not pass verification. Check compilation, boundary cases and the method signature.',
        });
      });
    });
  } finally {
    active.delete(user);
  }
}
module.exports = { grade };
