const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');

const active = new Set();
const activityId = 'java21-w13-a01';
const reportStart = '\nMORE_COVERAGE_REPORT\n';
const script = `
set -eu
cd /work
cp /opt/coverage/pom.xml .
mkdir -p src/test/java/education/more/coverage
ln -s /opt/coverage/src/main src/main
cat > src/test/java/education/more/coverage/LoanPolicyTest.java
result=0
mvn -B -o -ntp -Dstyle.color=never -Dmaven.repo.local=/opt/dependencies clean verify > build.log 2>&1 || result=$?
if ! cmp -s pom.xml /opt/coverage/pom.xml || [ "$(readlink src/main)" != /opt/coverage/src/main ]; then
  exit 1
fi
tail -c 12000 build.log
if [ -f target/site/jacoco/jacoco.xml ]; then
  printf '\\nMORE_COVERAGE_REPORT\\n'
  head -c 24000 target/site/jacoco/jacoco.xml
fi
exit "$result"
`;

function parseReport(output, exitCode) {
  const separator = output.lastIndexOf(reportStart);
  const log = separator < 0 ? output : output.slice(0, separator);
  const xml = separator < 0 ? '' : output.slice(separator + reportStart.length);
  const counters = [...xml.matchAll(/<counter type="LINE" missed="(\d+)" covered="(\d+)"\/>/g)];
  const classes = [...xml.matchAll(/<class name="([^"]+)"/g)];
  const values = counters.at(-1);
  const valid = classes.length === 1 && classes[0][1] === 'education/more/coverage/LoanPolicy'
    && /<\/report>\s*$/.test(xml) && values;
  const missed = valid ? Number(values[1]) : null;
  const covered = valid ? Number(values[2]) : null;
  const totals = [...log.matchAll(/Tests run: (\d+), Failures: (\d+), Errors: (\d+), Skipped: (\d+)(?:\r?\n|\s*$)/g)].at(-1);
  const tests = totals ? Number(totals[1]) - Number(totals[4]) : 0;
  const total = covered + missed;
  return { covered, missed, tests, passed: exitCode === 0 && tests > 0 && Number(totals[2]) === 0
    && Number(totals[3]) === 0 && total > 0 && covered * 5 >= total * 4 };
}

async function verify(source, userId) {
  const image = process.env.COURSE_MAVEN_IMAGE;
  if (!image) return { unavailable: true };
  if (active.has(userId) || active.size >= 2) return { busy: true };
  active.add(userId);
  try {
    return await new Promise(resolve => {
      const name = 'more-coverage-' + randomUUID();
      const worker = spawn('docker', ['run', '--rm', '--pull=never', '--name', name, '-i',
        '--network=none', '--read-only', '--cap-drop=ALL', '--security-opt=no-new-privileges',
        '--user=65534:65534', '--memory=640m', '--memory-swap=640m', '--cpus=1', '--pids-limit=96',
        '--tmpfs=/work:rw,noexec,nosuid,nodev,size=64m,mode=1777',
        '--tmpfs=/tmp:rw,noexec,nosuid,nodev,size=16m,mode=1777',
        '--env=MAVEN_OPTS=-Xmx192m -Duser.home=/tmp',
        '--entrypoint=/usr/bin/timeout', image, '-k', '2', '35', '/bin/sh', '-c', script],
      { stdio: ['pipe', 'pipe', 'pipe'] });
      let output = '';
      let stopped = false;
      let unavailable = false;
      const stop = () => {
        if (stopped) return;
        stopped = true;
        spawn('docker', ['rm', '-f', name], { stdio: 'ignore' }).on('error', () => {});
        worker.kill();
      };
      const timer = setTimeout(stop, 42000);
      for (const stream of [worker.stdout, worker.stderr]) {
        stream.setEncoding('utf8');
        stream.on('data', chunk => {
          output += chunk;
          if (output.length > 40000) stop();
        });
      }
      worker.stdin.on('error', () => {});
      worker.stdin.end(source);
      worker.on('error', () => { unavailable = true; });
      worker.on('close', code => {
        clearTimeout(timer);
        if (unavailable || code === 125) resolve({ unavailable: true });
        else if (stopped || code === 124 || code === 137) resolve({ passed: false, timedOut: true });
        else resolve(parseReport(output, code));
      });
    });
  } finally {
    active.delete(userId);
  }
}

module.exports = { activityId, verify };
