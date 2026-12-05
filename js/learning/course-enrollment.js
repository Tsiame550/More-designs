export function connectCourseEnrollment(account) {
  const join = document.querySelector('[data-student-join]');
  const status = document.querySelector('[data-student-status]');

  let studentId;
  let enrollment;
  function showStudent(id) {
    studentId = id;
    join.hidden = true;
    status.textContent = '';
  }

  const lookup = account.api('/api/course-student').then(({ studentId: id }) => {
    if (id) showStudent(id);
    else join.hidden = false;
  }).catch(() => {
    join.hidden = false;
    status.textContent = 'Could not check your enrollment.';
  });

  function enroll() {
    if (studentId || enrollment) return;
    join.disabled = true;
    status.textContent = 'Enrolling…';
    enrollment = account.api('/api/course-student', 'POST').then(({ studentId: id }) => {
      showStudent(id);
    }).catch(() => {
      join.hidden = false;
      status.textContent = 'Could not enroll. Try again.';
    }).finally(() => {
      join.disabled = false;
      enrollment = null;
    });
  }

  join.addEventListener('click', enroll);
  return { startLesson: () => lookup.then(enroll) };
}
