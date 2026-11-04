/**
 * writer/templates.js — First-party Writer starters (Phase 3).
 */
const WriterTemplates = (/** Initialize the templates module in its private scope. */ () => {
  'use strict';

  /** Compute m. Returns writer model. */
  function M() { return WriterModel; }

  /** Pack title and blocks and opts. Returns doc. */
  function pack(title, blocks, opts) {
    opts = opts || {};
    const doc = {
      product: 'writer',
      schemaVersion: 1,
      pageSetup: {
        size: 'letter', width: 816, height: 1056, orientation: 'portrait',
        margins: { top: 96, right: 96, bottom: 96, left: 96 }, columns: 1, background: '#ffffff',
      },
      content: blocks,
      objects: [],
      citations: { style: 'apa', sources: [] },
      fields: [],
      meta: { title: title, locale: 'en' },
    };
    if (opts.landscape) {
      doc.pageSetup.orientation = 'landscape';
      doc.pageSetup.width = 1056;
      doc.pageSetup.height = 816;
    }
    if (typeof WriterModel !== 'undefined' && WriterModel.ensureDoc) WriterModel.ensureDoc(doc);
    return doc;
  }

  /** Compute list. Returns an array. */
  function list() {
    return [
      { id: 'blank', name: 'Blank', blurb: 'Empty letter page with header and footer.' },
      { id: 'letter', name: 'Business letter', blurb: 'Date, address, greeting, and close.' },
      { id: 'proposal', name: 'Project proposal', blurb: 'Summary, scope, timeline, and next step.' },
      { id: 'agency', name: 'Agency proposal', blurb: 'Branded scope with signature field ready for FormBuilder.' },
      { id: 'invoice', name: 'Invoice', blurb: 'Bill to, line items table, and totals row.' },
      { id: 'client_invoice', name: 'Client invoice', blurb: 'Table, payment fields, and stamp ready close.' },
      { id: 'contract', name: 'Contract / SOW', blurb: 'Headings and checkboxes you can send to FormBuilder.' },
      { id: 'notes', name: 'Meeting notes', blurb: 'Attendees, agenda, decisions, and actions.' },
      { id: 'press', name: 'Press release', blurb: 'Headline, dateline, and quote block.' },
      { id: 'editorial', name: 'Editorial brief', blurb: 'Edition brief for Studio handoff.' },
      { id: 'onboarding', name: 'Onboarding form', blurb: 'Field heavy intake. One click to FormBuilder.' },
      { id: 'report', name: 'One page report', blurb: 'Finding, evidence, and recommendation.' },
    ];
  }

  /** Pack with fields. Returns doc. */
  function packWithFields(title, blocks, fieldOpts) {
    const doc = pack(title, blocks);
    (fieldOpts || []).forEach(/** Apply M.fieldBlock and M to this entry. */ function (opts) {
      const f = M().fieldBlock(opts);
      doc.content.push(f);
      if (typeof WriterForms !== 'undefined' && WriterForms.upsertField) WriterForms.upsertField(doc, f);
    });
    return doc;
  }

  /** Build id. Returns blank. */
  function build(id) {
    const m = M();
    if (id === 'letter') {
      return pack('Business letter', [
        m.headingBlock(1, 'more Studio'),
        m.emptyParagraph(),
        { id: 'l-date', type: 'paragraph', styleId: 'normal', text: 'September 10, 2026', marks: [] },
        m.emptyParagraph(),
        { id: 'l-to', type: 'paragraph', styleId: 'normal', text: 'Alex Rivera', marks: [] },
        { id: 'l-co', type: 'paragraph', styleId: 'normal', text: 'Northwind Partners', marks: [] },
        m.emptyParagraph(),
        { id: 'l-hi', type: 'paragraph', styleId: 'normal', text: 'Dear Alex,', marks: [] },
        { id: 'l-b1', type: 'paragraph', styleId: 'normal', text: 'Thank you for the brief. We can design the site in more, export code your team owns, and publish to the host you already use.', marks: [] },
        { id: 'l-b2', type: 'paragraph', styleId: 'normal', text: 'I have attached a one page outline of scope, timeline, and the live URL we will ship in the first session.', marks: [] },
        m.emptyParagraph(),
        { id: 'l-cl', type: 'paragraph', styleId: 'normal', text: 'Sincerely,', marks: [] },
        { id: 'l-nm', type: 'paragraph', styleId: 'normal', text: 'Jordan Hale', marks: [] },
        { id: 'l-rl', type: 'paragraph', styleId: 'normal', text: 'Producer, more', marks: [] },
      ]);
    }
    if (id === 'proposal') {
      return pack('Project proposal', [
        m.headingBlock(1, 'Website redesign proposal'),
        m.headingBlock(2, 'Summary'),
        { id: 'p-s', type: 'paragraph', styleId: 'normal', text: 'Replace the current marketing site with a more Design file your developers can merge, then deploy to your own infrastructure.', marks: [] },
        m.headingBlock(2, 'Scope'),
        m.listItemBlock(false, 'Home, product, pricing, and contact'),
        m.listItemBlock(false, 'Brand kit tokens as CSS'),
        m.listItemBlock(false, 'Export HTML/CSS/React plus a live preview URL'),
        m.headingBlock(2, 'Timeline'),
        m.listItemBlock(true, 'Week 1 — structure and copy'),
        m.listItemBlock(true, 'Week 2 — visual system and pages'),
        m.listItemBlock(true, 'Week 3 — export, QA, and handoff'),
        m.headingBlock(2, 'Next step'),
        { id: 'p-n', type: 'paragraph', styleId: 'normal', text: 'Approve this outline and we open a more file the same day.', marks: [] },
      ]);
    }
    if (id === 'agency') {
      return packWithFields('Agency proposal', [
        m.headingBlock(1, 'Agency proposal'),
        m.headingBlock(2, 'Brand'),
        { id: 'a-b', type: 'paragraph', styleId: 'normal', text: 'Northwind Partners  ·  Design it. Ship it. Own it.', marks: [] },
        m.headingBlock(2, 'Engagement'),
        m.listItemBlock(false, 'Marketing site in Design with ownable code export'),
        m.listItemBlock(false, 'Writer documents for proposals, invoices, and contracts'),
        m.listItemBlock(false, 'Live URL on your host or more hosting'),
        m.headingBlock(2, 'Investment'),
        { id: 'a-i', type: 'paragraph', styleId: 'normal', text: 'Fixed fee for the first ship session. Retainer optional after launch.', marks: [] },
        m.headingBlock(2, 'Acceptance'),
        { id: 'a-x', type: 'paragraph', styleId: 'normal', text: 'Sign below to approve kickoff. Send fields to FormBuilder when you need a fillable copy.', marks: [] },
      ], [
        { kind: 'text', label: 'Client name', name: 'client_name', required: true },
        { kind: 'date', label: 'Kickoff date', name: 'kickoff' },
        { kind: 'signature', label: 'Authorized signature', name: 'signature', required: true },
      ]);
    }
    if (id === 'invoice') {
      const tbl = m.tableBlock(4, 4, {
        headerRow: true, footerRow: true, lastCol: true, striped: true, stripe: 'row',
        borders: 'horizontal', headerFill: '#111827', headerColor: '#ffffff',
        caption: 'Professional services',
      });
      tbl.rows[0][0].text = 'Item';
      tbl.rows[0][1].text = 'Qty';
      tbl.rows[0][2].text = 'Rate';
      tbl.rows[0][3].text = 'Amount';
      tbl.rows[1][0].text = 'Design and ship';
      tbl.rows[1][1].text = '1';
      tbl.rows[1][2].text = '4,800';
      tbl.rows[1][3].text = '4,800';
      tbl.rows[2][0].text = 'Template pack';
      tbl.rows[2][1].text = '1';
      tbl.rows[2][2].text = '900';
      tbl.rows[2][3].text = '900';
      tbl.rows[3][0].text = 'Total';
      tbl.rows[3][3].text = '5,700';
      return pack('Invoice', [
        m.headingBlock(1, 'Invoice'),
        { id: 'i-n', type: 'paragraph', styleId: 'normal', text: 'Invoice 1042  ·  Due October 10, 2026', marks: [] },
        m.headingBlock(3, 'Bill to'),
        { id: 'i-b', type: 'paragraph', styleId: 'normal', text: 'Northwind Partners, 88 Market Street', marks: [] },
        tbl,
        { id: 'i-n2', type: 'paragraph', styleId: 'normal', text: 'Pay by bank transfer. Reference invoice 1042.', marks: [] },
      ]);
    }
    if (id === 'client_invoice') {
      const tbl = m.tableBlock(4, 4, {
        headerRow: true, footerRow: true, lastCol: true, striped: true, stripe: 'row',
        borders: 'horizontal', headerFill: '#0F172A', headerColor: '#ffffff',
        caption: 'Billable work',
      });
      tbl.rows[0][0].text = 'Item';
      tbl.rows[0][1].text = 'Qty';
      tbl.rows[0][2].text = 'Rate';
      tbl.rows[0][3].text = 'Amount';
      tbl.rows[1][0].text = 'Ship session';
      tbl.rows[1][1].text = '1';
      tbl.rows[1][2].text = '6,200';
      tbl.rows[1][3].text = '6,200';
      tbl.rows[2][0].text = 'FormBuilder handoff';
      tbl.rows[2][1].text = '1';
      tbl.rows[2][2].text = '800';
      tbl.rows[2][3].text = '800';
      tbl.rows[3][0].text = 'Total';
      tbl.rows[3][3].text = '7,000';
      return packWithFields('Client invoice', [
        m.headingBlock(1, 'Invoice'),
        { id: 'ci-n', type: 'paragraph', styleId: 'normal', text: 'Invoice 2108  ·  Net 15', marks: [] },
        m.headingBlock(3, 'Bill to'),
        { id: 'ci-b', type: 'paragraph', styleId: 'normal', text: 'Client company and billing contact', marks: [] },
        tbl,
        { id: 'ci-p', type: 'paragraph', styleId: 'normal', text: 'Mark paid with a stamp after transfer clears. Collect remittance details below.', marks: [] },
      ], [
        { kind: 'text', label: 'Remittance email', name: 'remit_email', required: true },
        { kind: 'date', label: 'Payment date', name: 'paid_on' },
        { kind: 'checkbox', label: 'Payment received', name: 'paid' },
      ]);
    }
    if (id === 'contract') {
      return packWithFields('Statement of work', [
        m.headingBlock(1, 'Statement of work'),
        m.headingBlock(2, 'Parties'),
        { id: 'c-p', type: 'paragraph', styleId: 'normal', text: 'This SOW is between more Studio and the Client named below.', marks: [] },
        m.headingBlock(2, 'Deliverables'),
        m.listItemBlock(false, 'Design file with ownable HTML/CSS/React export'),
        m.listItemBlock(false, 'Writer documents for proposals and invoices'),
        m.listItemBlock(false, 'One live URL on Client or more hosting'),
        m.headingBlock(2, 'Terms'),
        { id: 'c-t', type: 'paragraph', styleId: 'normal', text: 'Work begins when this SOW is signed. Changes after kickoff are scoped separately.', marks: [] },
      ], [
        { kind: 'text', label: 'Client legal name', name: 'client_legal', required: true },
        { kind: 'checkbox', label: 'I agree to the deliverables', name: 'agree_deliverables', required: true },
        { kind: 'checkbox', label: 'I agree to the payment terms', name: 'agree_payment', required: true },
        { kind: 'signature', label: 'Client signature', name: 'client_sig', required: true },
      ]);
    }
    if (id === 'notes') {
      return pack('Meeting notes', [
        m.headingBlock(1, 'Weekly production'),
        { id: 'n-m', type: 'paragraph', styleId: 'normal', text: 'September 10, 2026  ·  30 minutes', marks: [] },
        m.headingBlock(2, 'Attendees'),
        { id: 'n-a', type: 'paragraph', styleId: 'normal', text: 'Jordan, Alex, Sam', marks: [] },
        m.headingBlock(2, 'Agenda'),
        m.listItemBlock(true, 'Ship status'),
        m.listItemBlock(true, 'Copy freeze'),
        m.listItemBlock(true, 'Open risks'),
        m.headingBlock(2, 'Decisions'),
        m.listItemBlock(false, 'Export path stays on the customer host'),
        m.headingBlock(2, 'Actions'),
        m.listItemBlock(false, 'Jordan: send live URL after QA'),
        m.listItemBlock(false, 'Alex: confirm brand kit tokens'),
      ]);
    }
    if (id === 'press') {
      return pack('Press release', [
        m.headingBlock(3, 'FOR IMMEDIATE RELEASE'),
        m.headingBlock(1, 'more Writer ships documents you own'),
        { id: 'pr-d', type: 'paragraph', styleId: 'normal', text: 'CITY — September 10, 2026 — more today opened Writer, a document workspace on the same Spine as Design and Studio.', marks: [] },
        { id: 'pr-b', type: 'paragraph', styleId: 'normal', text: 'Teams can write, stamp, sign, and export DOCX, PDF, and HTML, then send copy into Design or Studio without leaving the account.', marks: [] },
        m.headingBlock(2, 'Quote'),
        { id: 'pr-q', type: 'paragraph', styleId: 'normal', text: '“Design it. Ship it. Own it. Writer is the last mile for the words that go with the site.”', marks: [] },
        { id: 'pr-c', type: 'paragraph', styleId: 'normal', text: 'Media contact: press@more.app', marks: [] },
      ]);
    }
    if (id === 'editorial') {
      return pack('Editorial brief', [
        m.headingBlock(1, 'Edition brief'),
        m.headingBlock(2, 'Issue'),
        { id: 'e-i', type: 'paragraph', styleId: 'normal', text: 'Spring ship issue — design to live URL stories for agencies.', marks: [] },
        m.headingBlock(2, 'Lead feature'),
        { id: 'e-l', type: 'paragraph', styleId: 'normal', text: 'How a three page marketing site left more as code the client owns, hosted on their Netlify account.', marks: [] },
        m.headingBlock(2, 'Departments'),
        m.listItemBlock(false, 'Front of book: product notes'),
        m.listItemBlock(false, 'Well: case study with pull quotes'),
        m.listItemBlock(false, 'Back: template pack checklist'),
        m.headingBlock(2, 'Handoff'),
        { id: 'e-h', type: 'paragraph', styleId: 'normal', text: 'Send this brief to Studio when art direction is locked.', marks: [] },
      ]);
    }
    if (id === 'onboarding') {
      return packWithFields('Client onboarding', [
        m.headingBlock(1, 'Client onboarding'),
        { id: 'o-i', type: 'paragraph', styleId: 'normal', text: 'Complete these fields, then use Export → Send fields to FormBuilder for a fillable live form.', marks: [] },
        m.headingBlock(2, 'Project'),
        { id: 'o-p', type: 'paragraph', styleId: 'normal', text: 'Tell us where the work ships and who owns hosting.', marks: [] },
      ], [
        { kind: 'text', label: 'Company', name: 'company', required: true },
        { kind: 'text', label: 'Primary contact', name: 'contact', required: true },
        { kind: 'text', label: 'Work email', name: 'email', required: true, placeholder: 'you@company.com' },
        { kind: 'select', label: 'Host preference', name: 'host', options: ['Client Netlify', 'Client Vercel', 'more hosting', 'FTP'], required: true },
        { kind: 'date', label: 'Desired go live', name: 'go_live' },
        { kind: 'checkbox', label: 'Brand kit is ready in more', name: 'brand_ready' },
        { kind: 'signature', label: 'Authorized by', name: 'authorized', required: true },
      ]);
    }
    if (id === 'report') {
      return pack('One page report', [
        m.headingBlock(1, 'Launch readiness'),
        m.headingBlock(2, 'Finding'),
        { id: 'r-f', type: 'paragraph', styleId: 'normal', text: 'The site can go live this week if export, deploy, and the Writer handoff stay in one session.', marks: [] },
        m.headingBlock(2, 'Evidence'),
        m.listItemBlock(false, 'Multi page nav works in canvas, preview, and the browser'),
        m.listItemBlock(false, 'Code export is mergeable'),
        m.listItemBlock(false, 'Documents now leave Writer as DOCX, PDF, and HTML'),
        m.headingBlock(2, 'Recommendation'),
        { id: 'r-r', type: 'paragraph', styleId: 'normal', text: 'Ship the marketing site and keep Writer as the source for letters, invoices, and press copy.', marks: [] },
      ]);
    }
    const blank = pack('Untitled document', [m.emptyParagraph()]);
    blank.meta.title = 'Untitled document';
    return blank;
  }

  return { list, build };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterTemplates = WriterTemplates;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterTemplates;
