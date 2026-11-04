/**
 * writer/coach.js — Local readability and prose checks. No AI, no invented facts.
 */
const WriterCoach = (/** Initialize the coach module in its private scope. */ () => {
  'use strict';

  /** Check whether text. */
  function isText(b) {
    return b && (b.type === 'paragraph' || b.type === 'heading' || b.type === 'listItem');
  }

  /** Compute words of. Returns a derived array. */
  function wordsOf(s) {
    return String(s || '').trim().split(/\s+/).filter(Boolean);
  }

  /** Compute sentences of. Returns a derived array. */
  function sentencesOf(s) {
    return String(s || '').split(/(?<=[.!?])\s+/).map(/** Trim the supplied value. */ function (x) { return x.trim(); }).filter(Boolean);
  }

  /** Compute count syllables. Returns the result of Math.max. */
  function countSyllables(word) {
    const w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return 0;
    if (w.length <= 3) return 1;
    const core = w.replace(/e$/i, '');
    const groups = core.match(/[aeiouy]+/g);
    return Math.max(1, groups ? groups.length : 1);
  }

  /** Collect text. Returns blocks. */
  function collectText(doc) {
    const blocks = [];
    (doc.content || []).forEach(/** Apply isText and String to this entry. */ function (b) {
      if (!isText(b)) return;
      const text = String(b.text || '');
      if (!text.trim()) return;
      blocks.push({ id: b.id, type: b.type, text: text });
    });
    return blocks;
  }

  /** Compute stats. Returns an object containing words, sentences, syllables, chars, wordsPerSentence, flesch. */
  function stats(doc) {
    const blocks = collectText(doc);
    let words = 0;
    let sentences = 0;
    let syllables = 0;
    let chars = 0;
    blocks.forEach(/** Update words, sentences, chars from blocks. */ function (b) {
      const ws = wordsOf(b.text);
      const ss = sentencesOf(b.text);
      words += ws.length;
      sentences += Math.max(ss.length, ws.length ? 1 : 0);
      chars += b.text.replace(/\s/g, '').length;
      ws.forEach(/** Update syllables from ws. */ function (w) { syllables += countSyllables(w); });
    });
    const wps = sentences ? (words / sentences) : 0;
    const spw = words ? (syllables / words) : 0;
    const flesch = words && sentences
      ? Math.round((206.835 - (1.015 * wps) - (84.6 * spw)) * 10) / 10
      : 0;
    const grade = words && sentences
      ? Math.round(((0.39 * wps) + (11.8 * spw) - 15.59) * 10) / 10
      : 0;
    const minutes = Math.max(1, Math.round(words / 220));
    return {
      words: words,
      sentences: sentences,
      syllables: syllables,
      chars: chars,
      wordsPerSentence: Math.round(wps * 10) / 10,
      flesch: flesch,
      grade: Math.max(0, grade),
      readingMinutes: words ? minutes : 0,
      gradeLabel: gradeLabel(grade),
      fleschLabel: fleschLabel(flesch),
    };
  }

  /** Compute flesch label. */
  function fleschLabel(n) {
    if (n >= 80) return 'Very easy';
    if (n >= 70) return 'Easy';
    if (n >= 60) return 'Plain';
    if (n >= 50) return 'Fairly difficult';
    if (n >= 30) return 'Difficult';
    return 'Very difficult';
  }

  /** Compute grade label. */
  function gradeLabel(n) {
    if (n <= 6) return 'Grade 6';
    if (n <= 8) return 'Grade 8';
    if (n <= 10) return 'Grade 10';
    if (n <= 12) return 'Grade 12';
    if (n <= 14) return 'College';
    return 'Graduate';
  }

  /** Check whether passive. Returns the result of test. */
  function isPassive(sentence) {
    return /\b(?:is|are|was|were|be|been|being)\s+\w+ed\b/i.test(sentence);
  }

  /** Compute scan. Returns issues. */
  function scan(doc) {
    const issues = [];
    const seen = {};
    collectText(doc).forEach(/** Apply sentencesOf and wordsOf to this entry. */ function (b) {
      sentencesOf(b.text).forEach(/** Apply wordsOf and b.text.indexOf to this entry. */ function (sent) {
        const wc = wordsOf(sent).length;
        const from = b.text.indexOf(sent);
        const to = from >= 0 ? from + sent.length : sent.length;
        if (wc >= 28) {
          issues.push({
            id: 'long:' + b.id + ':' + from,
            kind: 'long',
            blockId: b.id,
            from: Math.max(0, from),
            to: to,
            message: 'Long sentence (' + wc + ' words)',
          });
        }
        if (isPassive(sent) && wc >= 8) {
          issues.push({
            id: 'passive:' + b.id + ':' + from,
            kind: 'passive',
            blockId: b.id,
            from: Math.max(0, from),
            to: to,
            message: 'Possible passive voice',
          });
        }
      });
      wordsOf(b.text).forEach(/** Update seen.key, seen.key.count from wordsOf. */ function (w) {
        const key = w.toLowerCase().replace(/[^a-z0-9']/g, '');
        if (key.length < 5) return;
        if (!seen[key]) seen[key] = { count: 0, blockId: b.id };
        seen[key].count += 1;
      });
    });
    Object.keys(seen).forEach(/** Collect this entry in issues. */ function (word) {
      if (seen[word].count >= 8) {
        issues.push({
          id: 'repeat:' + word,
          kind: 'repeat',
          blockId: seen[word].blockId,
          from: 0,
          to: 0,
          message: '"' + word + '" appears ' + seen[word].count + ' times',
        });
      }
    });
    return issues;
  }

  /** Report doc. Returns an object containing stats, issues, line. */
  function report(doc) {
    const s = stats(doc);
    const issues = scan(doc);
    return {
      stats: s,
      issues: issues,
      line: s.words
        ? (s.words + ' words · ' + s.readingMinutes + ' min read · ' + s.fleschLabel)
        : 'Empty document',
    };
  }

  /** Optional auto-fix for coach issues (passive/long → suggest only; no invented rewrite). */
  function actionFor(issue, doc) {
    if (!issue) return null;
    if (issue.kind === 'passive' && issue.to > issue.from) {
      return {
        id: issue.id,
        kind: 'suggest',
        label: 'Suggest rewrite',
        blockId: issue.blockId,
        from: issue.from,
        to: issue.to,
        hint: 'Select this span and replace with active voice, or turn on Track changes.',
      };
    }
    if (issue.kind === 'long' && issue.to > issue.from) {
      return {
        id: issue.id,
        kind: 'select',
        label: 'Select sentence',
        blockId: issue.blockId,
        from: issue.from,
        to: issue.to,
        hint: 'Split into two sentences for clarity.',
      };
    }
    if (issue.kind === 'repeat') {
      return {
        id: issue.id,
        kind: 'select',
        label: 'Find repeats',
        blockId: issue.blockId,
        from: 0,
        to: 0,
        hint: issue.message,
      };
    }
    return null;
  }

  return { wordsOf, sentencesOf, countSyllables, stats, scan, report, actionFor, fleschLabel, gradeLabel };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterCoach = WriterCoach;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterCoach;
