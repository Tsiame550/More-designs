// @name        Form Flow Kit
// @version     1.0.0
// @description Drop complete login, signup, or contact forms with wired Form refs,
//              submit/reset buttons, and semantic form-container — ready for proto & export.
// @permissions read, write
// @author      more

const manifest = {
  name: 'Form Flow Kit',
  menu: [
    { name: 'Login form',    command: 'login' },
    { name: 'Signup form',   command: 'signup' },
    { name: 'Contact form',  command: 'contact' },
  ],
};

/** Compute place form. */
async function placeForm(more, cfg) {
  const fw = (await more.frameWidth) || 1440;
  const fh = (await more.frameHeight) || 900;
  const w = 360;
  let x = Math.round(fw / 2 - w / 2);
  let y = Math.round(fh / 2 - 200);

  try {
    const sel = await more.getSelection();
    if (sel && sel.length) {
      const s = sel[0];
      x = Math.round((s.x || 0) + 20);
      y = Math.round((s.y || 0) + (s.height || 0) + 24);
    }
  } catch (_) {}

  const formName = cfg.formName;
  const fieldH = 44;
  const gap = 12;
  const btnH = 44;
  const pad = 16;
  const totalH = pad * 2 + cfg.fields.length * (fieldH + gap) + btnH + gap;

  await more.createRect({
    type: 'form-container',
    label: cfg.title,
    formName,
    x, y, width: w, height: totalH,
    fill: 'rgba(239,246,255,0.35)',
    borderRadius: 8,
    padding: 12,
  });

  let fy = y + pad + 28;
  for (const f of cfg.fields) {
    await more.createRect({
      type: f.type || 'form-input',
      label: f.label,
      formRef: formName,
      name: f.name,
      field: f.name,
      inputType: f.inputType || 'text',
      placeholder: f.placeholder || f.label,
      required: !!f.required,
      x: x + pad, y: fy, width: w - pad * 2, height: fieldH,
      fill: '#F9FAFB', borderColor: '#D1D5DB', cornerRadius: 8,
    });
    fy += fieldH + gap;
  }

  const btnW = Math.floor((w - pad * 2 - gap) / 2);
  await more.createRect({
    type: 'form-button',
    label: cfg.submitLabel || 'Submit',
    buttonType: 'submit',
    formRef: formName,
    variant: 'primary',
    x: x + pad, y: fy, width: btnW, height: btnH,
    fill: '#4f46e5', color: '#ffffff', cornerRadius: 8,
  });
  await more.createRect({
    type: 'form-button',
    label: 'Reset',
    buttonType: 'reset',
    formRef: formName,
    variant: 'secondary',
    x: x + pad + btnW + gap, y: fy, width: btnW, height: btnH,
    fill: '#f3f4f6', color: '#111827', cornerRadius: 8,
  });
}

exports.__commands = {
  login: /** Compute login. */ async (more) => {
    await placeForm(more, {
      title: 'Login',
      formName: 'login-form',
      fields: [
        { label: 'Email', name: 'email', inputType: 'email', placeholder: 'you@example.com', required: true },
        { label: 'Password', name: 'password', inputType: 'password', placeholder: '••••••••', required: true },
      ],
    });
    more.notify('✓ Login form added — wire On Submit in proto mode');
  },
  signup: /** Compute signup. */ async (more) => {
    await placeForm(more, {
      title: 'Sign up',
      formName: 'signup-form',
      fields: [
        { label: 'Full name', name: 'name', inputType: 'text', required: true },
        { label: 'Email', name: 'email', inputType: 'email', required: true },
        { label: 'Password', name: 'password', inputType: 'password', required: true },
      ],
    });
    more.notify('✓ Signup form added — all fields linked via Form ref');
  },
  contact: /** Compute contact. */ async (more) => {
    await placeForm(more, {
      title: 'Contact us',
      formName: 'contact-form',
      submitLabel: 'Send message',
      fields: [
        { label: 'Name', name: 'name', inputType: 'text', required: true },
        { label: 'Email', name: 'email', inputType: 'email', required: true },
        { label: 'Message', name: 'message', type: 'form-textarea', placeholder: 'Your message…', required: true },
      ],
    });
    more.notify('✓ Contact form added');
  },
};
