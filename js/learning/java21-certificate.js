const path = '/api/java21-completion';
const status = document.querySelector('#completion-status');
const issue = document.querySelector('#issue');
const grade = document.querySelector('#grade');
const certificate = document.querySelector('#certificate');

function showCertificate(record) {
  if (!record) return;
  const link = document.createElement('a');
  link.href = path + '/verify/' + encodeURIComponent(record.id);
  link.textContent = 'Verify certificate ' + record.id;
  const title = document.createElement('strong');
  title.textContent = 'Java 21 Certificate of Completion';
  const date = document.createElement('p');
  date.textContent =
    'Issued ' + new Date(record.issued_at).toLocaleDateString();
  const print = document.createElement('button');
  print.type = 'button';
  print.textContent = 'Print certificate';
  print.onclick = () => window.print();
  certificate.replaceChildren(title, date, link, ' ', print);
  issue.hidden = true;
}

async function load() {
  try {
    const result = await AccountPages.api(path);
    const labels = {
      quizzes: 'Quizzes (15)',
      labs: 'Labs and assignments (20)',
      projects: 'Projects (30)',
      midterm: 'Mid-course exam (10)',
      capstone: 'Capstone (25)',
    };
    for (const [id, label] of Object.entries(labels)) {
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = label;
      description.textContent =
        result.components[id] == null
          ? 'Awaiting verified grade'
          : result.components[id].toFixed(2) + ' points';
      grade.append(term, description);
    }
    status.textContent =
      result.grade == null
        ? 'Your final grade is awaiting verified results.'
        : 'Overall grade ' +
          result.grade.toFixed(2) +
          '%. ' +
          (result.eligible
            ? 'Eligible for a free certificate.'
            : 'Passing requires at least 70% and a submitted capstone.');
    issue.hidden = !result.eligible;
    showCertificate(result.certificate);
  } catch (error) {
    status.textContent = error.message;
  }
}

issue.onclick = async () => {
  issue.disabled = true;
  try {
    showCertificate(await AccountPages.api(path, 'POST', {}));
  } catch (error) {
    status.textContent = error.message;
  } finally {
    issue.disabled = false;
  }
};
void load();
