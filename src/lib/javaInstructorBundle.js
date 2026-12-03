const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { privateReader } = require('./javaWeek02Feedback');

const weeks = Array.from({ length: 16 }, (_, i) => String(i + 1).padStart(2, '0'));
const version = 'java21-1.0';
const week01File = '01/Java_Week01_Answer_Key.json';

function inventory(root) {
  // Validate the root itself before enumerating it, even if it is empty.
  privateReader(root)('manifest.json');
  const files = {};
  function visit(directory) {
    for (const entry of fs.readdirSync(path.join(root, directory), { withFileTypes: true })) {
      const relative = path.posix.join(directory, entry.name);
      if (entry.isDirectory()) visit(relative);
      else if (entry.isFile() && relative !== 'manifest.json') {
        files[relative] = createHash('sha256').update(fs.readFileSync(path.join(root, relative))).digest('hex');
      } else if (!entry.isFile()) throw new Error('Bundle entries must be regular files or directories.');
    }
  }
  for (const week of weeks) visit(week);
  return files;
}

let bundle;
function configure(root = process.env.JAVA21_INSTRUCTOR_BUNDLE_DIR) {
  if (!root) return bundle = { ready: false, reason: 'bundle-unconfigured' };
  try {
    const manifest = JSON.parse(privateReader(root)('manifest.json'));
    const actual = inventory(root);
    if (manifest.version !== version || !manifest.files || !actual[week01File]
        || Object.keys(actual).length !== Object.keys(manifest.files).length
        || Object.entries(actual).some(([name, digest]) => manifest.files[name] !== digest)) {
      return bundle = { ready: false, reason: 'bundle-integrity' };
    }
    process.env.JAVA21_WEEK01_FEEDBACK_BASE64 = Buffer.from(privateReader(root)(week01File)).toString('base64');
    process.env.JAVA21_WEEK02_FEEDBACK_DIR = path.resolve(root, '02');
    delete process.env.JAVA21_WEEK02_INSTRUCTOR_DIR;
    for (const week of weeks.slice(2)) process.env['JAVA21_WEEK' + week + '_INSTRUCTOR_DIR'] = path.resolve(root, week);
    return bundle = { ready: true, version };
  } catch {
    return bundle = { ready: false, reason: 'bundle-unreadable' };
  }
}

module.exports = { configure, inventory, version, weeks, status: () => bundle ?? configure() };
