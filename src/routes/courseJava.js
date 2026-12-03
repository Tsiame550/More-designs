const express = require('express');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { requireAuth, blockImpersonateWrites } = require('../middleware/auth');

const router = express.Router();
const active = new Set();
const image = () => process.env.COURSE_JAVA_IMAGE;
const program = 'cd /work && head -c "$1" > "$2.java" && cat > input.txt && ' +
  '(javac -J-Xmx128m -proc:none "$2.java" || exit 2) && java -Xmx96m -cp /work "$2" < input.txt';

router.get('/', (_req, res) => res.json({ enabled: Boolean(image()) }));
router.post('/', requireAuth, blockImpersonateWrites, (req, res) => {
  if (!image()) return res.status(503).json({ error: 'The Java runner is unavailable.' });
  const { source, input = '', exercise, className = 'Main' } = req.body || {};
  if (typeof source !== 'string' || !source.trim() || typeof input !== 'string'
      || Buffer.byteLength(source) > 24000 || Buffer.byteLength(input) > 4000) {
    return res.status(400).json({ error: 'Enter Java source up to 24 KB and console input up to 4 KB.' });
  }
  if (typeof className !== 'string' || !/^[A-Za-z][A-Za-z0-9_]{0,79}$/.test(className)) {
    return res.status(400).json({ error: 'Enter a valid Java class name.' });
  }
  if (exercise !== undefined && (exercise !== 'week01-main' || className !== 'Main')) {
    return res.status(400).json({ error: 'Unknown Java practice exercise.' });
  }
  const user = req.user.id;
  if (active.has(user) || active.size >= 2) return res.status(429).json({ error: 'The runner is busy. Try again shortly.' });
  active.add(user);
  const name = 'more-java-' + randomUUID();
  const child = spawn('docker', ['run', '--rm', '--pull=never', '--name', name, '-i',
    '--network=none', '--read-only', '--cap-drop=ALL', '--security-opt=no-new-privileges',
    '--user=65534:65534', '--memory=320m', '--memory-swap=320m', '--cpus=0.5', '--pids-limit=64',
    '--tmpfs=/work:rw,noexec,nosuid,nodev,size=8m,mode=1777',
    '--tmpfs=/tmp:rw,noexec,nosuid,nodev,size=8m,mode=1777',
    '--entrypoint=/usr/bin/timeout', image(), '-k', '1', '9', '/bin/sh', '-c', program,
    'course-java', String(Buffer.byteLength(source)), className], { stdio: ['pipe', 'pipe', 'pipe'] });

  let output = '';
  let stdout = '';
  let bytes = 0;
  let reason;
  function stop(message) {
    if (reason) return;
    reason = message;
    const cleanup = spawn('docker', ['rm', '-f', name], { stdio: 'ignore' });
    cleanup.on('error', () => {});
    child.kill();
  }
  const timer = setTimeout(() => stop('Run timed out.'), 14000);
  res.on('close', () => { if (!res.writableEnded) stop('Run cancelled.'); });
  child.stdin.on('error', () => {});
  child.stdin.end(source + (exercise ? '' : input));
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding('utf8');
    stream.on('data', chunk => {
      bytes += Buffer.byteLength(chunk);
      if (bytes <= 16000) {
        output += chunk;
        if (stream === child.stdout) stdout += chunk;
      }
      else stop('Output limit reached.');
    });
  }
  child.on('error', () => { reason = 'The Java runner is unavailable.'; });
  child.on('close', code => {
    clearTimeout(timer);
    active.delete(user);
    if (!res.destroyed) {
      if (code === 125 || code === null && !reason) return res.status(503).json({ error: 'The Java runner is unavailable.' });
      const succeeded = code === 0 && !reason;
      const expected = 'Hello, Java!';
      const passed = succeeded && stdout.replace(/\r\n/g, '\n').replace(/\n$/, '') === expected;
      const check = exercise && {
        passed, expected,
        hint: passed ? 'Your program printed the expected greeting.'
          : succeeded ? 'Compare the spelling, capitalization, space, and punctuation. Print the greeting once with System.out.println.'
            : 'Read the console message, fix the reported problem, and check again.',
      };
      res.json({ output, check, status: reason || (code === 0 ? 'Finished.' : code === 124 || code === 137
        ? 'Run timed out or exceeded its resource limit.' : 'Run failed.') });
    }
  });
});

module.exports = router;
