export function connectStudentCard(account, user) {
  const rail = document.querySelector('[data-course-student]');
  const badge = rail.querySelector('[data-student-badge]');
  const join = rail.querySelector('[data-student-join]');
  const status = rail.querySelector('[data-student-status]');
  const photo = rail.querySelector('[data-student-photo]');
  const name = user.name || 'Student';

  rail.querySelector('[data-student-name]').textContent = name;
  photo.textContent = Array.from(name)[0].toUpperCase();
  if (user.avatar_url) {
    const image = new Image();
    image.alt = '';
    image.addEventListener('load', () => photo.replaceChildren(image), { once: true });
    image.src = user.avatar_url;
  }

  let studentId;
  let enrollment;
  function showStudent(id) {
    studentId = id;
    rail.querySelector('[data-student-id]').textContent = id;
    badge.hidden = false;
    join.hidden = true;
    status.textContent = '';
    rail.hidden = false;
  }

  const lookup = account.api('/api/course-student').then(({ studentId: id }) => {
    if (id) showStudent(id);
    else {
      rail.hidden = false;
      join.hidden = false;
    }
  }).catch(() => {
    rail.hidden = false;
    join.hidden = false;
    status.textContent = 'Could not load your student card.';
  });

  function enroll() {
    if (studentId || enrollment) return;
    rail.hidden = false;
    join.disabled = true;
    status.textContent = 'Getting your student ID…';
    enrollment = account.api('/api/course-student', 'POST').then(({ studentId: id }) => {
      showStudent(id);
    }).catch(() => {
      join.hidden = false;
      status.textContent = 'Could not issue your student ID. Try again.';
    }).finally(() => {
      join.disabled = false;
      enrollment = null;
    });
  }

  join.addEventListener('click', enroll);
  return { startLesson: () => lookup.then(enroll) };
}
