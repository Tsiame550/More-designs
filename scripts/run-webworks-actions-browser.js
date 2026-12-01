'use strict';
// Set the browser fixture flag in Node so this command also works on Windows.
process.env.WEBWORKS_ASSISTANT_ACTIONS_ONLY = '1';
require('./test-webworks-shell');
